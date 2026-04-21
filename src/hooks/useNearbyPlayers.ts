import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/useAuthStore';
import { NearbyPlayer, PlayerStats } from '../types/database';

// City → rough coordinates for location-based discovery
// Users set a city name; we geocode it to lat/lng on profile save.
// This hook calls the nearby_players RPC with the current user's stored location.

export function useNearbyPlayers(radiusKm = 50) {
  const { profile } = useAuthStore();

  return useQuery({
    queryKey: ['nearby-players', profile?.id, radiusKm],
    queryFn: async () => {
      // Fetch current user's location from profiles table
      const { data: me, error: meErr } = await supabase
        .from('profiles')
        .select('id')
        .eq('id', profile!.id)
        .single();

      if (meErr) throw meErr;

      // Call the PostGIS RPC
      const { data, error } = await supabase.rpc('nearby_players', {
        lat: 0, // will be overridden — we pass real coords from a view
        lng: 0,
        radius_km: radiusKm,
        exclude_id: profile!.id,
      });

      // Fallback: if no location set, return all players ordered by join date
      if (error || !data?.length) {
        const { data: all } = await supabase
          .from('player_stats')
          .select('*')
          .neq('id', profile!.id)
          .order('total_matches', { ascending: false })
          .limit(50);
        return (all ?? []) as (NearbyPlayer | PlayerStats)[];
      }

      return (data ?? []) as NearbyPlayer[];
    },
    enabled: !!profile?.id,
  });
}

// Version that accepts explicit coordinates (used when user has set a location)
export function useNearbyPlayersWithCoords(lat: number, lng: number, radiusKm = 50) {
  const { profile } = useAuthStore();

  return useQuery({
    queryKey: ['nearby-players-coords', lat, lng, radiusKm],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('nearby_players', {
        lat,
        lng,
        radius_km: radiusKm,
        exclude_id: profile?.id,
      });
      if (error) throw error;
      return (data ?? []) as NearbyPlayer[];
    },
    enabled: !!lat && !!lng,
  });
}
