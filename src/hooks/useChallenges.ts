import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/useAuthStore';
import { MatchStatus, MatchWithProfiles } from '../types/database';

const MATCH_WITH_VENUE_SELECT = `
  *,
  challenger:profiles!matches_challenger_id_fkey(id, username, display_name, avatar_url),
  opponent:profiles!matches_opponent_id_fkey(id, username, display_name, avatar_url),
  venue:venues!matches_venue_id_fkey(id, name, address, city)
`;

const MATCH_BASE_SELECT = `
  *,
  challenger:profiles!matches_challenger_id_fkey(id, username, display_name, avatar_url),
  opponent:profiles!matches_opponent_id_fkey(id, username, display_name, avatar_url)
`;

function isVenueSchemaError(error: unknown) {
  const message =
    typeof error === 'object' && error !== null && 'message' in error
      ? String((error as { message?: unknown }).message ?? '')
      : error instanceof Error
        ? error.message
        : String(error ?? '');

  return /venue_id|venues!matches_venue_id_fkey|could not find/i.test(message);
}

export function useChallenges() {
  const { profile } = useAuthStore();
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ['challenges', profile?.id],
    queryFn: async () => {
      const queryWithVenue = supabase
        .from('matches')
        .select(MATCH_WITH_VENUE_SELECT)
        .or(`challenger_id.eq.${profile!.id},opponent_id.eq.${profile!.id}`)
        .neq('status', 'completed')
        .order('created_at', { ascending: false });

      const { data, error } = await queryWithVenue;
      if (!error) {
        return data as MatchWithProfiles[];
      }

      if (!isVenueSchemaError(error)) {
        throw error;
      }

      const { data: fallbackData, error: fallbackError } = await supabase
        .from('matches')
        .select(MATCH_BASE_SELECT)
        .or(`challenger_id.eq.${profile!.id},opponent_id.eq.${profile!.id}`)
        .neq('status', 'completed')
        .order('created_at', { ascending: false });
      if (fallbackError) throw fallbackError;
      return fallbackData as MatchWithProfiles[];
    },
    enabled: !!profile?.id,
  });

  // Realtime subscription for live challenge updates
  useEffect(() => {
    if (!profile?.id) return;

    const channelName = `challenges-${profile.id}-${Math.random().toString(36).slice(2)}`;
    const channel = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'matches',
          filter: `challenger_id=eq.${profile.id}`,
        },
        () => qc.invalidateQueries({ queryKey: ['challenges', profile.id] })
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'matches',
          filter: `opponent_id=eq.${profile.id}`,
        },
        () => qc.invalidateQueries({ queryKey: ['challenges', profile.id] })
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [profile?.id]);

  return query;
}

export function useChallenge(matchId: string) {
  return useQuery({
    queryKey: ['challenge', matchId],
    queryFn: async () => {
      const queryWithVenue = supabase
        .from('matches')
        .select(MATCH_WITH_VENUE_SELECT)
        .eq('id', matchId)
        .single();

      const { data, error } = await queryWithVenue;
      if (!error) {
        return data as MatchWithProfiles;
      }

      if (!isVenueSchemaError(error)) {
        throw error;
      }

      const { data: fallbackData, error: fallbackError } = await supabase
        .from('matches')
        .select(MATCH_BASE_SELECT)
        .eq('id', matchId)
        .single();
      if (fallbackError) throw fallbackError;
      return fallbackData as MatchWithProfiles;
    },
    enabled: !!matchId,
  });
}

export function useSendChallenge() {
  const { profile } = useAuthStore();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({
      opponentId,
      venueId,
      venueName,
      message,
    }: {
      opponentId: string;
      venueId?: string | null;
      venueName?: string;
      message?: string;
    }) => {
      const insertValues: Record<string, unknown> = {
        challenger_id: profile!.id,
        opponent_id: opponentId,
        status: 'pending',
        message: message ?? null,
        winner_id: null,
        result_submitted_by: null,
        played_at: null,
      };

      if (venueId) {
        insertValues.venue_id = venueId;
      }

      const { data, error } = await supabase
        .from('matches')
        .insert(insertValues)
        .select()
        .single();

      if (error) {
        if (venueId && isVenueSchemaError(error)) {
          throw new Error('The matches table is missing venue support. Run the venue migration first.');
        }

        throw error;
      }

      const match = data as MatchWithProfiles;

      // Notify opponent
      await supabase.from('notifications').insert({
        user_id: opponentId,
        type: 'challenge_received',
        payload: {
          match_id: match.id,
          venue_id: match.venue_id,
          venue_name: venueName,
          challenger_id: profile!.id,
          challenger_username: profile!.username,
          challenger_display_name: profile!.display_name,
          message,
        },
        is_read: false,
      });

      return match;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['challenges', profile?.id] });
    },
  });
}

export function useRespondToChallenge() {
  const { profile } = useAuthStore();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ matchId, status }: { matchId: string; status: 'accepted' | 'declined' }) => {
      const { data, error } = await supabase
        .from('matches')
        .update({ status })
        .eq('id', matchId)
        .select(`*, challenger:profiles!matches_challenger_id_fkey(id)`)
        .single();
      if (error) throw error;

      const notifType = status === 'accepted' ? 'challenge_accepted' : 'challenge_declined';
      await supabase.from('notifications').insert({
        user_id: (data.challenger as any).id,
        type: notifType,
        payload: {
          match_id: matchId,
          opponent_username: profile!.username,
          opponent_display_name: profile!.display_name,
        },
        is_read: false,
      });

      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['challenges', profile?.id] });
    },
  });
}

export function useSubmitResult() {
  const { profile } = useAuthStore();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ matchId, winnerId, opponentId }: { matchId: string; winnerId: string; opponentId: string }) => {
      const { data, error } = await supabase
        .from('matches')
        .update({
          status: 'completed' as MatchStatus,
          winner_id: winnerId,
          result_submitted_by: profile!.id,
          played_at: new Date().toISOString(),
        })
        .eq('id', matchId)
        .select()
        .single();
      if (error) throw error;

      // Notify opponent
      await supabase.from('notifications').insert({
        user_id: opponentId,
        type: 'match_result',
        payload: {
          match_id: matchId,
          winner_id: winnerId,
          submitted_by: profile!.username,
        },
        is_read: false,
      });

      return data;
    },
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ['challenges', profile?.id] });
      qc.invalidateQueries({ queryKey: ['challenge', data.id] });
      qc.invalidateQueries({ queryKey: ['player-stats', profile?.id] });
      qc.invalidateQueries({ queryKey: ['match-history', profile?.id] });
    },
  });
}

export function useUpdateChallengeVenue() {
  const { profile } = useAuthStore();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ matchId, venueId }: { matchId: string; venueId: string | null }) => {
      const { data, error } = await supabase
        .from('matches')
        .update({ venue_id: venueId })
        .eq('id', matchId)
        .select(MATCH_WITH_VENUE_SELECT)
        .single();

      if (error) throw error;
      return data as MatchWithProfiles;
    },
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ['challenges', profile?.id] });
      qc.invalidateQueries({ queryKey: ['challenge', data.id] });
    },
  });
}
