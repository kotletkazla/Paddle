-- Add shared venues (courts) and link challenges to a venue.
-- This enables "play on the same nearby court" challenge flows.

CREATE TABLE IF NOT EXISTS public.venues (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  address text,
  city text,
  location geography(POINT, 4326) NOT NULL,
  provider_source text,
  provider_place_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER venues_updated_at
  BEFORE UPDATE ON public.venues
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE UNIQUE INDEX IF NOT EXISTS venues_provider_place_id_uidx
  ON public.venues(provider_place_id)
  WHERE provider_place_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS venues_city_idx ON public.venues(city);
CREATE INDEX IF NOT EXISTS venues_location_gix ON public.venues USING GIST(location);

ALTER TABLE public.matches
  ADD COLUMN IF NOT EXISTS venue_id uuid REFERENCES public.venues(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS matches_venue_idx ON public.matches(venue_id);

ALTER TABLE public.venues ENABLE ROW LEVEL SECURITY;

CREATE POLICY "venues_read_all" ON public.venues FOR SELECT USING (true);

-- Suggest nearby shared venues for a pair of players.
-- Prioritizes low combined travel distance.
CREATE OR REPLACE FUNCTION public.suggest_match_venues(
  challenger_profile_id uuid,
  opponent_profile_id uuid,
  radius_km float DEFAULT 20,
  max_results int DEFAULT 8
)
RETURNS TABLE (
  id uuid,
  name text,
  address text,
  city text,
  distance_from_challenger_km float,
  distance_from_opponent_km float,
  total_distance_km float
) AS $$
DECLARE
  challenger_loc geography;
  opponent_loc geography;
BEGIN
  SELECT p.location INTO challenger_loc
  FROM public.profiles p
  WHERE p.id = challenger_profile_id;

  SELECT p.location INTO opponent_loc
  FROM public.profiles p
  WHERE p.id = opponent_profile_id;

  IF challenger_loc IS NULL AND opponent_loc IS NULL THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    v.id,
    v.name,
    v.address,
    v.city,
    CASE
      WHEN challenger_loc IS NULL THEN NULL
      ELSE ROUND((ST_Distance(v.location, challenger_loc) / 1000)::numeric, 1)::float
    END AS distance_from_challenger_km,
    CASE
      WHEN opponent_loc IS NULL THEN NULL
      ELSE ROUND((ST_Distance(v.location, opponent_loc) / 1000)::numeric, 1)::float
    END AS distance_from_opponent_km,
    ROUND((
      COALESCE(ST_Distance(v.location, challenger_loc), 0) +
      COALESCE(ST_Distance(v.location, opponent_loc), 0)
    ) / 1000::numeric, 1)::float AS total_distance_km
  FROM public.venues v
  WHERE
    (challenger_loc IS NULL OR ST_DWithin(v.location, challenger_loc, radius_km * 1000))
    AND (opponent_loc IS NULL OR ST_DWithin(v.location, opponent_loc, radius_km * 1000))
  ORDER BY
    total_distance_km ASC,
    v.created_at DESC
  LIMIT GREATEST(max_results, 1);
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;
