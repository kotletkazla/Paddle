import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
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
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Avatar } from '../../src/components/Avatar';
import { AvatarUpload } from '../../src/components/AvatarUpload';
import { VenuePicker } from '../../src/components/VenuePicker';
import { StatsBar } from '../../src/components/StatsBar';
import { useMatchHistory, usePlayerStats, useUpdateProfile } from '../../src/hooks/useProfile';
import { supabase } from '../../src/lib/supabase';
import { useAuthStore } from '../../src/store/useAuthStore';
import { SkillLevel } from '../../src/types/database';

const SKILL_LEVELS: { label: string; value: SkillLevel }[] = [
  { label: 'debutant', value: 'beginner' },
  { label: 'intermediaire', value: 'intermediate' },
  { label: 'avance', value: 'advanced' },
];

export default function ProfileScreen() {
  const { profile, setProfile, isLoading } = useAuthStore();
  const router = useRouter();
  const { data: stats } = usePlayerStats();
  const { data: history } = useMatchHistory();
  const updateProfile = useUpdateProfile();
  const [editing, setEditing] = useState(false);
  const [displayName, setDisplayName] = useState(profile?.display_name ?? '');
  const [bio, setBio] = useState(profile?.bio ?? '');
  const [locationName, setLocationName] = useState(profile?.location_name ?? '');
  const [preferredVenueId, setPreferredVenueId] = useState<string | null>(profile?.preferred_venue_id ?? null);
  const [skillLevel, setSkillLevel] = useState<SkillLevel>(profile?.skill_level ?? 'beginner');
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatar_url ?? null);

  useEffect(() => {
    if (!profile) {
      return;
    }

    setEditing(false);
    setDisplayName(profile.display_name);
    setBio(profile.bio ?? '');
    setLocationName(profile.location_name ?? '');
    setPreferredVenueId(profile.preferred_venue_id ?? null);
    setSkillLevel(profile.skill_level);
    setAvatarUrl(profile.avatar_url ?? null);
  }, [profile]);

  async function saveChanges() {
    if (!displayName.trim()) return;
    try {
      await updateProfile.mutateAsync({
        display_name: displayName,
        bio,
        location_name: locationName,
        preferred_venue_id: preferredVenueId,
        skill_level: skillLevel,
        avatar_url: avatarUrl,
      });
      setEditing(false);
    } catch (e: any) {
      Alert.alert('Erreur', e.message);
    }
  }

  async function signOut() {
    await supabase.auth.signOut();
  }

  if (!profile) {
    return (
      <SafeAreaView className="flex-1 bg-[#f4f4f4]" edges={['top']}>
        <View className="flex-1 items-center justify-center px-6">
          <Text className="text-[#111111] text-xl font-semibold mt-4 text-center">
            {isLoading ? 'Chargement de votre profil...' : 'Impossible de charger votre profil.'}
          </Text>
          <Text className="text-[#8a8a8a] text-sm text-center mt-2">
            {isLoading
              ? 'Veuillez patienter pendant la synchronisation.'
              : 'Deconnectez-vous puis reconnectez-vous si le probleme persiste.'}
          </Text>
          {!isLoading && (
            <Pressable onPress={signOut} className="mt-6 bg-[#2b8df0] rounded-xl px-5 py-3">
              <Text className="text-white font-semibold">Se deconnecter</Text>
            </Pressable>
          )}
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-[#f4f4f4]" edges={['top']}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
          <View className="flex-row justify-end">
            <Ionicons name="menu-outline" size={28} color="#111111" />
          </View>

          <View className="items-center mt-4 mb-5">
            {editing ? (
              <AvatarUpload
                currentUri={avatarUrl}
                displayName={displayName}
                onUploaded={(url) => { setAvatarUrl(url); setProfile({ ...profile!, avatar_url: url }); }}
              />
            ) : (
              <>
                <Avatar uri={profile.avatar_url} name={profile.display_name} size={112} />
                <Text className="text-[#111111] text-4xl font-semibold" style={{ fontSize: 48 }}>{profile.display_name}</Text>
                <Text className="text-[#8a8a8a] mt-2" style={{ fontSize: 33 }}>
                  {stats?.followers_count ?? 0} abonnes     {stats?.following_count ?? 0} suivis
                </Text>
                {profile.bio && (
                  <Text className="text-[#666666] text-sm mt-2 text-center">{profile.bio}</Text>
                )}

                <View className="flex-row gap-3 mt-5 w-full">
                  <Pressable
                    onPress={() => setEditing(true)}
                    className="flex-1 bg-[#151619] rounded-xl py-2 items-center"
                  >
                    <Text className="text-white" style={{ fontSize: 15 }}>modifier mon profil</Text>
                  </Pressable>
                  <Pressable className="flex-1 bg-[#2b8df0] rounded-xl py-2 items-center">
                    <Text className="text-white" style={{ fontSize: 15 }}>partager</Text>
                  </Pressable>
                </View>
              </>
            )}
          </View>

          {editing && (
            <View className="gap-3 mb-5">
              <TextInput
                className="bg-[#e8e8e8] text-[#111111] rounded-xl px-4 py-3"
                placeholder="Nom affiche"
                placeholderTextColor="#8a8a8a"
                value={displayName}
                onChangeText={setDisplayName}
              />
              <TextInput
                className="bg-[#e8e8e8] text-[#111111] rounded-xl px-4 py-3"
                placeholder="Bio"
                placeholderTextColor="#8a8a8a"
                value={bio}
                onChangeText={setBio}
                multiline
              />
              <TextInput
                className="bg-[#e8e8e8] text-[#111111] rounded-xl px-4 py-3"
                placeholder="Ville / zone"
                placeholderTextColor="#8a8a8a"
                value={locationName}
                onChangeText={setLocationName}
              />
              <VenuePicker value={preferredVenueId} onChange={setPreferredVenueId} />
              <View className="flex-row gap-2">
                {SKILL_LEVELS.map(({ label, value }) => (
                  <Pressable
                    key={value}
                    onPress={() => setSkillLevel(value)}
                    className={`flex-1 py-2.5 rounded-xl items-center border ${skillLevel === value ? 'bg-[#2b8df0] border-[#2b8df0]' : 'bg-[#f4f4f4] border-[#d2d2d2]'}`}
                  >
                    <Text className={`${skillLevel === value ? 'text-white' : 'text-[#111111]'} text-xs`}>{label}</Text>
                  </Pressable>
                ))}
              </View>

              <View className="flex-row gap-2 mt-1">
                <Pressable
                  onPress={() => setEditing(false)}
                  className="flex-1 rounded-xl border border-[#d2d2d2] py-3 items-center"
                >
                  <Text className="text-[#111111] font-semibold">Annuler</Text>
                </Pressable>
                <Pressable
                  onPress={saveChanges}
                  className="flex-1 rounded-xl bg-[#2b8df0] py-3 items-center"
                >
                  <Text className="text-white font-semibold">
                    {updateProfile.isPending ? 'Enregistrement...' : 'Enregistrer'}
                  </Text>
                </Pressable>
              </View>
            </View>
          )}

          {stats && (
            <View className="bg-white rounded-2xl p-4 border border-[#dddddd] mb-4">
              <StatsBar wins={stats.wins} losses={stats.losses} totalMatches={stats.total_matches} />
              <View className="flex-row justify-around mt-3 pt-3 border-t border-[#ebebeb]">
                <View className="items-center">
                  <Text className="text-[#111111] font-bold text-lg">{stats.followers_count}</Text>
                  <Text className="text-[#8a8a8a] text-xs">abonnes</Text>
                </View>
                <View className="items-center">
                  <Text className="text-[#111111] font-bold text-lg">{stats.following_count}</Text>
                  <Text className="text-[#8a8a8a] text-xs">suivis</Text>
                </View>
                <View className="items-center">
                  <Text className="text-[#111111] font-bold text-lg">{stats.endorsements_count}</Text>
                  <Text className="text-[#8a8a8a] text-xs">reco</Text>
                </View>
              </View>
            </View>
          )}

          {history && history.length > 0 && (
            <View className="mb-6">
              <Text className="text-[#111111] font-semibold text-base mb-3">Derniers matchs</Text>
              {history.slice(0, 5).map((match: any) => {
                const isChallenger = match.challenger_id === profile.id;
                const opponent = isChallenger ? match.opponent : match.challenger;
                const won = match.winner_id === profile.id;
                return (
                  <View key={match.id} className="flex-row items-center bg-white rounded-xl p-3 mb-2 border border-[#e2e2e2]">
                    <Text className={`text-lg font-bold mr-3 ${won ? 'text-green-500' : 'text-red-500'}`}>
                      {won ? 'W' : 'L'}
                    </Text>
                    <Text className="text-[#111111] flex-1">{opponent?.display_name}</Text>
                    <Text className="text-[#8a8a8a] text-xs">
                      {match.played_at ? new Date(match.played_at).toLocaleDateString() : ''}
                    </Text>
                  </View>
                );
              })}
            </View>
          )}

          <Pressable
            onPress={signOut}
            className="border border-[#dc8f8f] rounded-xl py-3 items-center mt-2"
          >
            <Text className="text-[#c63f3f] font-semibold">Se deconnecter</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
