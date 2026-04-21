import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { Venue } from '../types/database';

function isVenueOptionalColumnError(error: unknown) {
  const message =
    typeof error === 'object' && error !== null && 'message' in error
      ? String((error as { message?: unknown }).message ?? '')
      : error instanceof Error
        ? error.message
        : String(error ?? '');

  return /provider_source|provider_place_id|created_at|updated_at|column/i.test(message);
}

export function useVenues() {
  return useQuery({
    queryKey: ['venues'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('venues')
        .select('id, name, address, city, provider_source, provider_place_id, created_at, updated_at')
        .order('city', { ascending: true })
        .order('name', { ascending: true });

      if (!error) {
        return (data ?? []) as Venue[];
      }

      if (!isVenueOptionalColumnError(error)) {
        throw error;
      }

      const { data: fallbackData, error: fallbackError } = await supabase
        .from('venues')
        .select('id, name, address, city')
        .order('city', { ascending: true })
        .order('name', { ascending: true });

      if (fallbackError) {
        throw fallbackError;
      }

      return (fallbackData ?? []) as Venue[];
    },
  });
}