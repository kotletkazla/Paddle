-- Store an optional preferred venue on profiles so users can choose where they like to play.

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS preferred_venue_id uuid REFERENCES public.venues(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS profiles_preferred_venue_idx
  ON public.profiles(preferred_venue_id);

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  base_username text;
  candidate_username text;
  candidate_display_name text;
  suffix integer := 0;
BEGIN
  base_username := lower(
    regexp_replace(
      COALESCE(NULLIF(NEW.raw_user_meta_data->>'username', ''), split_part(NEW.email, '@', 1)),
      '[^a-z0-9_]+',
      '_',
      'g'
    )
  );

  base_username := trim(both '_' from base_username);
  IF base_username = '' THEN
    base_username := 'player';
  END IF;

  candidate_display_name := COALESCE(
    NULLIF(NEW.raw_user_meta_data->>'display_name', ''),
    split_part(NEW.email, '@', 1),
    base_username
  );

  LOOP
    candidate_username :=
      CASE WHEN suffix = 0 THEN base_username ELSE base_username || '_' || suffix::text END;

    BEGIN
      INSERT INTO public.profiles (id, username, display_name, location_name, preferred_venue_id, skill_level)
      VALUES (
        NEW.id,
        candidate_username,
        candidate_display_name,
        NULLIF(NEW.raw_user_meta_data->>'location_name', ''),
        NULLIF(NEW.raw_user_meta_data->>'preferred_venue_id', '')::uuid,
        CASE
          WHEN NEW.raw_user_meta_data->>'skill_level' IN ('beginner', 'intermediate', 'advanced')
            THEN NEW.raw_user_meta_data->>'skill_level'
          ELSE 'beginner'
        END
      )
      ON CONFLICT (id) DO NOTHING;

      EXIT;
    EXCEPTION
      WHEN unique_violation THEN
        suffix := suffix + 1;
    END;
  END LOOP;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;