import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/useAuthStore';

export function useIsFollowing(targetId: string) {
  const { profile } = useAuthStore();

  return useQuery({
    queryKey: ['is-following', profile?.id, targetId],
    queryFn: async () => {
      const { data } = await supabase
        .from('follows')
        .select('follower_id')
        .eq('follower_id', profile!.id)
        .eq('following_id', targetId)
        .maybeSingle();
      return !!data;
    },
    enabled: !!profile?.id && !!targetId,
  });
}

export function useToggleFollow(targetId: string) {
  const { profile } = useAuthStore();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (isFollowing: boolean) => {
      if (isFollowing) {
        const { error } = await supabase
          .from('follows')
          .delete()
          .eq('follower_id', profile!.id)
          .eq('following_id', targetId);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('follows')
          .insert({ follower_id: profile!.id, following_id: targetId, created_at: new Date().toISOString() });
        if (error) throw error;

        // Create notification
        await supabase.from('notifications').insert({
          user_id: targetId,
          type: 'new_follower',
          payload: { follower_id: profile!.id, follower_username: profile!.username, follower_display_name: profile!.display_name },
          is_read: false,
        });
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['is-following', profile?.id, targetId] });
      qc.invalidateQueries({ queryKey: ['player-stats', targetId] });
    },
  });
}

export function useIsEndorsed(targetId: string) {
  const { profile } = useAuthStore();

  return useQuery({
    queryKey: ['is-endorsed', profile?.id, targetId],
    queryFn: async () => {
      const { data } = await supabase
        .from('endorsements')
        .select('endorser_id')
        .eq('endorser_id', profile!.id)
        .eq('endorsed_id', targetId)
        .maybeSingle();
      return !!data;
    },
    enabled: !!profile?.id && !!targetId,
  });
}

export function useToggleEndorse(targetId: string) {
  const { profile } = useAuthStore();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (isEndorsed: boolean) => {
      if (isEndorsed) {
        const { error } = await supabase
          .from('endorsements')
          .delete()
          .eq('endorser_id', profile!.id)
          .eq('endorsed_id', targetId);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('endorsements')
          .insert({ endorser_id: profile!.id, endorsed_id: targetId, created_at: new Date().toISOString() });
        if (error) throw error;

        await supabase.from('notifications').insert({
          user_id: targetId,
          type: 'endorsement',
          payload: { endorser_id: profile!.id, endorser_username: profile!.username },
          is_read: false,
        });
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['is-endorsed', profile?.id, targetId] });
      qc.invalidateQueries({ queryKey: ['player-stats', targetId] });
    },
  });
}
