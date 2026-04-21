import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { VenuePicker } from '../../src/components/VenuePicker';
import { supabase } from '../../src/lib/supabase';
import { SkillLevel } from '../../src/types/database';

const SKILL_LEVELS: { label: string; value: SkillLevel }[] = [
  { label: '🌱 Beginner', value: 'beginner' },
  { label: '⚡ Intermediate', value: 'intermediate' },
  { label: '🔥 Advanced', value: 'advanced' },
];

export default function RegisterScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [locationName, setLocationName] = useState('');
  const [preferredVenueId, setPreferredVenueId] = useState<string | null>(null);
  const [skillLevel, setSkillLevel] = useState<SkillLevel>('beginner');
  const [loading, setLoading] = useState(false);

  async function clearExistingSession() {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (session) {
      await supabase.auth.signOut({ scope: 'local' });
    }
  }

  async function register() {
    if (loading) return;

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedDisplayName = displayName.trim();

    if (!normalizedEmail || !password || !username || !normalizedDisplayName) {
      Alert.alert('Missing fields', 'Please fill in all required fields.');
      return;
    }
    const normalizedUsername = username.toLowerCase().trim();

    if (normalizedUsername.length < 3) {
      Alert.alert('Username too short', 'Username must be at least 3 characters.');
      return;
    }
    if (!/^[a-z0-9_]+$/.test(normalizedUsername)) {
      Alert.alert('Invalid username', 'Use only lowercase letters, numbers, and underscores.');
      return;
    }

    setLoading(true);

    try {
      await clearExistingSession();
    } catch (sessionError: any) {
      setLoading(false);
      Alert.alert('Error', sessionError?.message ?? 'Could not reset previous session.');
      return;
    }

    const { data: existing, error: existingError } = await supabase
      .from('profiles')
      .select('id')
      .eq('username', normalizedUsername)
      .limit(1);

    if (existingError) {
      setLoading(false);
      Alert.alert('Error', existingError.message);
      return;
    }

    if (existing && existing.length > 0) {
      setLoading(false);
      Alert.alert('Username taken', 'Please choose another username.');
      return;
    }

    const { data, error } = await supabase.auth.signUp({
      email: normalizedEmail,
      password,
      options: {
        data: {
          username: normalizedUsername,
          display_name: normalizedDisplayName,
          location_name: locationName || null,
            preferred_venue_id: preferredVenueId,
          skill_level: skillLevel,
        },
      },
    });

    if (error) {
      setLoading(false);
      const message = error.message.toLowerCase();

      if (message.includes('already registered')) {
        Alert.alert('Email already used', 'This email is already registered. Try signing in instead.');
        return;
      }

      if (message.includes('rate limit')) {
        Alert.alert('Too many attempts', 'Please wait a few minutes, then try again.');
        return;
      }

      if (message.includes('database error saving new user')) {
        Alert.alert(
          'Signup failed',
          'This can happen if the username is already taken. Try a different username and try again.'
        );
        return;
      }

      Alert.alert('Error', error.message);
      return;
    }

    if (data.user && !data.session) {
      // Keep auth state clean when email confirmation is required.
      await supabase.auth.signOut({ scope: 'local' });
      Alert.alert(
        'Verify your email',
        'Check your inbox and verify your email to finish creating your account.'
      );
      router.replace('/(auth)/login');
    }

    setLoading(false);
  }

  return (
    <LinearGradient colors={['#0f172a', '#1e3a8a']} style={{ flex: 1 }}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={{ flexGrow: 1, padding: 24, paddingTop: 60 }}
          keyboardShouldPersistTaps="handled"
        >
          <Pressable onPress={() => router.back()} className="mb-6">
            <Text className="text-blue-400 text-base">← Back</Text>
          </Pressable>

          <Text className="text-3xl font-bold text-white mb-2">Create account</Text>
          <Text className="text-slate-400 mb-8">Join the padel community</Text>

          <View className="gap-3 mb-6">
            <TextInput
              className="bg-slate-800 text-white rounded-xl px-4 py-4 text-base"
              placeholder="Email *"
              placeholderTextColor="#64748b"
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
            />
            <TextInput
              className="bg-slate-800 text-white rounded-xl px-4 py-4 text-base"
              placeholder="Password *"
              placeholderTextColor="#64748b"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
            />
            <TextInput
              className="bg-slate-800 text-white rounded-xl px-4 py-4 text-base"
              placeholder="Username * (e.g. alex_padel)"
              placeholderTextColor="#64748b"
              autoCapitalize="none"
              value={username}
              onChangeText={(t) => setUsername(t.toLowerCase().replace(/\s/g, '_'))}
            />
            <TextInput
              className="bg-slate-800 text-white rounded-xl px-4 py-4 text-base"
              placeholder="Display name * (e.g. Alex García)"
              placeholderTextColor="#64748b"
              value={displayName}
              onChangeText={setDisplayName}
            />
            <TextInput
              className="bg-slate-800 text-white rounded-xl px-4 py-4 text-base"
              placeholder="City / area (optional)"
              placeholderTextColor="#64748b"
              value={locationName}
              onChangeText={setLocationName}
            />
          </View>

          <View className="mb-6">
            <VenuePicker value={preferredVenueId} onChange={setPreferredVenueId} />
          </View>

          {/* Skill level picker */}
          <Text className="text-white font-semibold mb-3">Skill level</Text>
          <View className="flex-row gap-2 mb-8">
            {SKILL_LEVELS.map(({ label, value }) => (
              <Pressable
                key={value}
                onPress={() => setSkillLevel(value)}
                className={`flex-1 py-3 rounded-xl items-center border ${
                  skillLevel === value
                    ? 'bg-blue-600 border-blue-500'
                    : 'bg-slate-800 border-slate-700'
                }`}
              >
                <Text className="text-white text-xs font-medium">{label}</Text>
              </Pressable>
            ))}
          </View>

          <Pressable
            className="bg-blue-600 rounded-xl py-4 items-center"
            onPress={register}
            disabled={loading}
          >
            <Text className="text-white font-semibold text-base">
              {loading ? 'Creating account…' : 'Create account'}
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}
