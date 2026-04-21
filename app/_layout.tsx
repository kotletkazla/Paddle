import '../global.css';
import { QueryClientProvider } from '@tanstack/react-query';
import { Slot, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { queryClient } from '../src/lib/queryClient';
import { supabase } from '../src/lib/supabase';
import { useAuthStore } from '../src/store/useAuthStore';
import { Profile, SkillLevel } from '../src/types/database';
import { Session } from '@supabase/supabase-js';

SplashScreen.preventAutoHideAsync();

function normalizeUsername(value: string | null | undefined) {
  const normalized = (value ?? 'player')
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '');

  return normalized || 'player';
}

async function createProfileFromSession(session: Session): Promise<Profile> {
  const metadata = session.user.user_metadata ?? {};
  const baseUsername = normalizeUsername(metadata.username ?? session.user.email?.split('@')[0]);
  const displayName =
    typeof metadata.display_name === 'string' && metadata.display_name.trim()
      ? metadata.display_name.trim()
      : baseUsername;
  const locationName =
    typeof metadata.location_name === 'string' && metadata.location_name.trim()
      ? metadata.location_name.trim()
      : null;
  const preferredVenueId =
    typeof metadata.preferred_venue_id === 'string' && metadata.preferred_venue_id.trim()
      ? metadata.preferred_venue_id.trim()
      : null;
  const skillLevel: SkillLevel =
    metadata.skill_level === 'beginner' ||
    metadata.skill_level === 'intermediate' ||
    metadata.skill_level === 'advanced'
      ? metadata.skill_level
      : 'beginner';

  for (let suffix = 0; suffix < 20; suffix += 1) {
    const candidateUsername = suffix === 0 ? baseUsername : `${baseUsername}_${suffix}`;

    const { data: existing } = await supabase
      .from('profiles')
      .select('id')
      .eq('username', candidateUsername)
      .maybeSingle();

    if (existing) {
      continue;
    }

    const { data, error } = await supabase
      .from('profiles')
      .insert({
        id: session.user.id,
        username: candidateUsername,
        display_name: displayName,
        location_name: locationName,
        preferred_venue_id: preferredVenueId,
        skill_level: skillLevel,
      } as any)
      .select('*')
      .single();

    if (error) {
      throw error;
    }

    return data as Profile;
  }

  throw new Error('Unable to create a profile for this account.');
}

function AuthGate() {
  const { session, isLoading, setSession, setProfile, setLoading } = useAuthStore();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    const syncProfile = async (newSession: typeof session) => {
      setSession(newSession);

      if (newSession?.user) {
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', newSession.user.id)
          .maybeSingle();

        if (error) {
          throw error;
        }

        if (data) {
          setProfile(data);
          return;
        }

        const createdProfile = await createProfileFromSession(newSession);
        setProfile(createdProfile);
      } else {
        setProfile(null);
      }
    };

    const bootstrap = async () => {
      try {
        const {
          data: { session: initialSession },
        } = await supabase.auth.getSession();
        await syncProfile(initialSession);
      } catch (error) {
        console.error('Auth bootstrap failed', error);
        setSession(null);
        setProfile(null);
      } finally {
        setLoading(false);
        SplashScreen.hideAsync();
      }
    };

    bootstrap();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, newSession) => {
      try {
        await syncProfile(newSession);
      } catch (error) {
        console.error('Auth state sync failed', error);
      } finally {
        setLoading(false);
        SplashScreen.hideAsync();
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === '(auth)';

    if (!session && !inAuthGroup) {
      router.replace('/(auth)/login');
    } else if (session && inAuthGroup) {
      router.replace('/(tabs)');
    }
  }, [session, isLoading, segments]);

  return <Slot />;
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <AuthGate />
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}
