-- ============================================================
-- PADEL SOCIAL APP — INITIAL SCHEMA
-- Run this in the Supabase SQL Editor after enabling PostGIS
-- ============================================================

-- Enable PostGIS for location queries
CREATE EXTENSION IF NOT EXISTS postgis;

-- ============================================================
-- PROFILES
-- Extends auth.users (created automatically on signup)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id             uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username       text UNIQUE NOT NULL,
  display_name   text NOT NULL,
  avatar_url     text,
  bio            text,
  location_name  text,
  location       geography(POINT, 4326),
  skill_level    text CHECK (skill_level IN ('beginner', 'intermediate', 'advanced')) DEFAULT 'beginner',
  expo_push_token text,
  created_at     timestamptz DEFAULT now(),
  updated_at     timestamptz DEFAULT now()
);

-- Trigger: auto-update updated_at
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Trigger: auto-create profile row on auth.users insert
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, username, display_name)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'username', split_part(NEW.email, '@', 1)),
    COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1))
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================
-- MATCHES
-- ============================================================
CREATE TABLE IF NOT EXISTS public.matches (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  challenger_id         uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  opponent_id           uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  winner_id             uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  status                text NOT NULL DEFAULT 'pending'
                          CHECK (status IN ('pending','accepted','declined','completed','cancelled')),
  result_submitted_by   uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  message               text,
  played_at             timestamptz,
  created_at            timestamptz DEFAULT now(),
  CONSTRAINT no_self_challenge CHECK (challenger_id <> opponent_id)
);

CREATE INDEX matches_challenger_idx ON public.matches(challenger_id);
CREATE INDEX matches_opponent_idx   ON public.matches(opponent_id);
CREATE INDEX matches_status_idx     ON public.matches(status);

-- ============================================================
-- FOLLOWS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.follows (
  follower_id   uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  following_id  uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at    timestamptz DEFAULT now(),
  PRIMARY KEY (follower_id, following_id),
  CONSTRAINT no_self_follow CHECK (follower_id <> following_id)
);

CREATE INDEX follows_following_idx ON public.follows(following_id);

-- ============================================================
-- ENDORSEMENTS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.endorsements (
  endorser_id   uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  endorsed_id   uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at    timestamptz DEFAULT now(),
  PRIMARY KEY (endorser_id, endorsed_id),
  CONSTRAINT no_self_endorse CHECK (endorser_id <> endorsed_id)
);

CREATE INDEX endorsements_endorsed_idx ON public.endorsements(endorsed_id);

-- ============================================================
-- NOTIFICATIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.notifications (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type        text NOT NULL CHECK (type IN (
                'challenge_received',
                'challenge_accepted',
                'challenge_declined',
                'match_result',
                'new_follower',
                'endorsement'
              )),
  payload     jsonb NOT NULL DEFAULT '{}',
  is_read     boolean NOT NULL DEFAULT false,
  created_at  timestamptz DEFAULT now()
);

CREATE INDEX notifications_user_unread_idx ON public.notifications(user_id, is_read);

-- ============================================================
-- STATS VIEW (computed W/L per player)
-- ============================================================
CREATE OR REPLACE VIEW public.player_stats AS
SELECT
  p.id,
  p.username,
  p.display_name,
  p.avatar_url,
  p.location_name,
  p.skill_level,
  COUNT(CASE WHEN m.winner_id = p.id THEN 1 END) AS wins,
  COUNT(CASE WHEN m.status = 'completed' AND (m.challenger_id = p.id OR m.opponent_id = p.id) AND m.winner_id <> p.id THEN 1 END) AS losses,
  COUNT(CASE WHEN m.status = 'completed' AND (m.challenger_id = p.id OR m.opponent_id = p.id) THEN 1 END) AS total_matches,
  (SELECT COUNT(*) FROM public.follows f WHERE f.following_id = p.id) AS followers_count,
  (SELECT COUNT(*) FROM public.follows f WHERE f.follower_id = p.id) AS following_count,
  (SELECT COUNT(*) FROM public.endorsements e WHERE e.endorsed_id = p.id) AS endorsements_count
FROM public.profiles p
LEFT JOIN public.matches m
  ON (m.challenger_id = p.id OR m.opponent_id = p.id) AND m.status = 'completed'
GROUP BY p.id;

-- ============================================================
-- NEARBY PLAYERS FUNCTION
-- Returns players within radius_km of a given point
-- ============================================================
CREATE OR REPLACE FUNCTION public.nearby_players(
  lat       float,
  lng       float,
  radius_km float DEFAULT 50,
  exclude_id uuid DEFAULT NULL
)
RETURNS TABLE (
  id              uuid,
  username        text,
  display_name    text,
  avatar_url      text,
  location_name   text,
  skill_level     text,
  wins            bigint,
  losses          bigint,
  total_matches   bigint,
  followers_count bigint,
  endorsements_count bigint,
  distance_km     float
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    ps.id,
    ps.username,
    ps.display_name,
    ps.avatar_url,
    ps.location_name,
    ps.skill_level,
    ps.wins,
    ps.losses,
    ps.total_matches,
    ps.followers_count,
    ps.endorsements_count,
    ROUND((ST_Distance(p.location, ST_MakePoint(lng, lat)::geography) / 1000)::numeric, 1)::float AS distance_km
  FROM public.profiles p
  JOIN public.player_stats ps ON ps.id = p.id
  WHERE
    p.location IS NOT NULL
    AND ST_DWithin(p.location, ST_MakePoint(lng, lat)::geography, radius_km * 1000)
    AND (exclude_id IS NULL OR p.id <> exclude_id)
  ORDER BY distance_km ASC;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

ALTER TABLE public.profiles      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.matches        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.follows        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.endorsements   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications  ENABLE ROW LEVEL SECURITY;

-- profiles: public read, self write
CREATE POLICY "profiles_read_all"   ON public.profiles FOR SELECT USING (true);
CREATE POLICY "profiles_insert_own" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "profiles_update_own" ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- matches: participants read, challenger inserts, participants update
CREATE POLICY "matches_read_participants" ON public.matches FOR SELECT
  USING (auth.uid() = challenger_id OR auth.uid() = opponent_id);
CREATE POLICY "matches_insert_challenger" ON public.matches FOR INSERT
  WITH CHECK (auth.uid() = challenger_id);
CREATE POLICY "matches_update_participants" ON public.matches FOR UPDATE
  USING (auth.uid() = challenger_id OR auth.uid() = opponent_id);

-- follows: public read, self manage
CREATE POLICY "follows_read_all"  ON public.follows FOR SELECT USING (true);
CREATE POLICY "follows_insert_own" ON public.follows FOR INSERT WITH CHECK (auth.uid() = follower_id);
CREATE POLICY "follows_delete_own" ON public.follows FOR DELETE USING (auth.uid() = follower_id);

-- endorsements: public read, self manage
CREATE POLICY "endorsements_read_all"   ON public.endorsements FOR SELECT USING (true);
CREATE POLICY "endorsements_insert_own" ON public.endorsements FOR INSERT WITH CHECK (auth.uid() = endorser_id);
CREATE POLICY "endorsements_delete_own" ON public.endorsements FOR DELETE USING (auth.uid() = endorser_id);

-- notifications: only recipient
CREATE POLICY "notifications_read_own"   ON public.notifications FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "notifications_update_own" ON public.notifications FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "notifications_insert_system" ON public.notifications FOR INSERT WITH CHECK (true);

-- ============================================================
-- REALTIME: enable for live notifications and challenges
-- ============================================================
ALTER PUBLICATION supabase_realtime ADD TABLE public.matches;
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
