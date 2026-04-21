import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/useAuthStore';
import { SuggestedVenue } from '../types/database';

function isVenueRpcUnavailable(error: unknown) {
  const message =
    typeof error === 'object' && error !== null && 'message' in error
      ? String((error as { message?: unknown }).message ?? '')
      : String(error ?? '');

  return /suggest_match_venues|venue_id|could not find/i.test(message);
}

export function useNearbyVenues(opponentId?: string, radiusKm = 20, maxResults = 8) {
  const { profile } = useAuthStore();

  return useQuery({
    queryKey: ['suggested-venues', profile?.id, opponentId, radiusKm, maxResults],
    queryFn: async () => {
      if (!profile?.id || !opponentId) return [] as SuggestedVenue[];

      const { data, error } = await supabase.rpc('suggest_match_venues', {
        challenger_profile_id: profile.id,
        opponent_profile_id: opponentId,
        radius_km: radiusKm,
        max_results: maxResults,
      });

      if (error) {
        if (isVenueRpcUnavailable(error)) {
          return [] as SuggestedVenue[];
        }
        throw error;
      }

      return (data ?? []) as SuggestedVenue[];
    },
    enabled: !!profile?.id && !!opponentId,
  });
}
