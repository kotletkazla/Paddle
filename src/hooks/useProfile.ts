import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/useAuthStore';
import { PlayerStats, Profile } from '../types/database';

export function useProfile(userId?: string) {
  const { profile: myProfile } = useAuthStore();
  const id = userId ?? myProfile?.id;

  return useQuery({
    queryKey: ['profile', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', id!)
        .single();
      if (error) throw error;
      return data as Profile;
    },
    enabled: !!id,
  });
}

export function usePlayerStats(userId?: string) {
  const { profile: myProfile } = useAuthStore();
  const id = userId ?? myProfile?.id;

  return useQuery({
    queryKey: ['player-stats', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('player_stats')
        .select('*')
        .eq('id', id!)
        .single();
      if (error) throw error;
      return data as PlayerStats;
    },
    enabled: !!id,
  });
}

export function useUpdateProfile() {
  const qc = useQueryClient();
  const { profile, setProfile } = useAuthStore();

  return useMutation({
    mutationFn: async (updates: Partial<Profile>) => {
      const { data, error } = await supabase
        .from('profiles')
        .update(updates)
        .eq('id', profile!.id)
        .select()
        .single();
      if (error) throw error;
      return data as Profile;
    },
    onSuccess: (updated) => {
      setProfile(updated);
      qc.invalidateQueries({ queryKey: ['profile', updated.id] });
      qc.invalidateQueries({ queryKey: ['player-stats', updated.id] });
    },
  });
}

export function useMatchHistory(userId?: string) {
  const { profile } = useAuthStore();
  const id = userId ?? profile?.id;

  return useQuery({
    queryKey: ['match-history', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('matches')
        .select(`
          *,
          challenger:profiles!matches_challenger_id_fkey(id, username, display_name, avatar_url),
          opponent:profiles!matches_opponent_id_fkey(id, username, display_name, avatar_url)
        `)
        .or(`challenger_id.eq.${id},opponent_id.eq.${id}`)
        .eq('status', 'completed')
        .order('played_at', { ascending: false })
        .limit(30);
      if (error) throw error;
      return data;
    },
    enabled: !!id,
  });
}
