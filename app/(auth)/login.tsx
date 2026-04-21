import * as AppleAuthentication from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';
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
import { supabase } from '../../src/lib/supabase';

export default function LoginScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function clearExistingSession() {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (session) {
      await supabase.auth.signOut({ scope: 'local' });
    }
  }

  async function signInWithEmail() {
    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail || !password) return;
    setLoading(true);

    try {
      await clearExistingSession();
    } catch (sessionError: any) {
      setLoading(false);
      Alert.alert('Error', sessionError?.message ?? 'Could not reset previous session.');
      return;
    }

    const { error } = await supabase.auth.signInWithPassword({ email: normalizedEmail, password });
    setLoading(false);

    if (error) Alert.alert('Error', error.message);
  }

  async function signInWithApple() {
    try {
      const rawNonce = Crypto.randomUUID();
      const hashedNonce = await Crypto.digestStringAsync(
        Crypto.CryptoDigestAlgorithm.SHA256,
        rawNonce
      );

      const credential = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
        nonce: hashedNonce,
      });

      if (!credential.identityToken) {
        Alert.alert('Error', 'Apple did not return an identity token. Please try again.');
        return;
      }

      const { error } = await supabase.auth.signInWithIdToken({
        provider: 'apple',
        token: credential.identityToken,
        nonce: rawNonce,
      });

      if (error) {
        if (error.message.toLowerCase().includes('issuer https://appleid.apple.com is not enabled')) {
          Alert.alert(
            'Apple Sign-In Not Configured',
            'Supabase Apple provider is disabled for this project. Enable Apple in Supabase Auth > Providers and add your Apple Service ID/secret, then try again.'
          );
          return;
        }

        Alert.alert('Error', error.message);
      }
    } catch (e: any) {
      if (e.code !== 'ERR_REQUEST_CANCELED') {
        Alert.alert('Error', e.message);
      }
    }
  }

  return (
    <LinearGradient colors={['#0f172a', '#1e3a8a']} style={{ flex: 1 }}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24 }}
          keyboardShouldPersistTaps="handled"
        >
          {/* Logo / Title */}
          <View className="mb-12 items-center">
            <Text className="text-5xl font-bold text-white mb-2">🎾</Text>
            <Text className="text-3xl font-bold text-white">Padel Social</Text>
            <Text className="text-slate-400 mt-2 text-center">
              Find players. Challenge them. Dominate.
            </Text>
          </View>

          {/* Email / Password */}
          <View className="gap-3 mb-4">
            <TextInput
              className="bg-slate-800 text-white rounded-xl px-4 py-4 text-base"
              placeholder="Email"
              placeholderTextColor="#64748b"
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
            />
            <TextInput
              className="bg-slate-800 text-white rounded-xl px-4 py-4 text-base"
              placeholder="Password"
              placeholderTextColor="#64748b"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
            />
          </View>

          <Pressable
            className="bg-blue-600 rounded-xl py-4 items-center mb-3"
            onPress={signInWithEmail}
            disabled={loading}
          >
            <Text className="text-white font-semibold text-base">
              {loading ? 'Signing in…' : 'Sign in'}
            </Text>
          </Pressable>

          {/* Divider */}
          <View className="flex-row items-center my-4">
            <View className="flex-1 h-px bg-slate-700" />
            <Text className="text-slate-500 mx-3">or</Text>
            <View className="flex-1 h-px bg-slate-700" />
          </View>

          {/* Apple Sign In — iOS only */}
          {Platform.OS === 'ios' && (
            <AppleAuthentication.AppleAuthenticationButton
              buttonType={AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN}
              buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.WHITE}
              cornerRadius={12}
              style={{ height: 52, marginBottom: 12 }}
              onPress={signInWithApple}
            />
          )}

          {/* Register link */}
          <Pressable onPress={() => router.push('/(auth)/register')} className="mt-4 items-center">
            <Text className="text-slate-400">
              New here?{' '}
              <Text className="text-blue-400 font-semibold">Create an account</Text>
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}
