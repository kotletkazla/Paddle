-- Include optional signup metadata when auto-creating profile rows.
-- This avoids client-side profile inserts that can fail under RLS before a session exists.

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, username, display_name, location_name, skill_level)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'username', split_part(NEW.email, '@', 1)),
    COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1)),
    NULLIF(NEW.raw_user_meta_data->>'location_name', ''),
    CASE
      WHEN NEW.raw_user_meta_data->>'skill_level' IN ('beginner', 'intermediate', 'advanced')
        THEN NEW.raw_user_meta_data->>'skill_level'
      ELSE 'beginner'
    END
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
