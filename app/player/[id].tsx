import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState } from 'react';
import { ChallengeVenueModal } from '../../src/components/ChallengeVenueModal';
import { Avatar } from '../../src/components/Avatar';
import { StatsBar } from '../../src/components/StatsBar';
import { useIsEndorsed, useIsFollowing, useToggleEndorse, useToggleFollow } from '../../src/hooks/useFollow';
import { useMatchHistory, usePlayerStats } from '../../src/hooks/useProfile';
import { useAuthStore } from '../../src/store/useAuthStore';

export default function PlayerProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { profile: myProfile } = useAuthStore();
  const { data: stats, isLoading } = usePlayerStats(id);
  const { data: history } = useMatchHistory(id);
  const { data: isFollowing } = useIsFollowing(id);
  const { data: isEndorsed } = useIsEndorsed(id);
  const toggleFollow = useToggleFollow(id);
  const toggleEndorse = useToggleEndorse(id);
  const [challengeOpen, setChallengeOpen] = useState(false);

  const isMe = id === myProfile?.id;

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-slate-900 items-center justify-center">
        <ActivityIndicator color="#3b82f6" />
      </SafeAreaView>
    );
  }

  if (!stats) {
    return (
      <SafeAreaView className="flex-1 bg-slate-900 items-center justify-center">
        <Text className="text-slate-400">Player not found</Text>
      </SafeAreaView>
    );
  }

  async function handleChallenge() {
    setChallengeOpen(true);
  }

  const SKILL_BADGE: Record<string, string> = {
    beginner: '🌱 Beginner',
    intermediate: '⚡ Intermediate',
    advanced: '🔥 Advanced',
  };

  return (
    <SafeAreaView className="flex-1 bg-slate-900" edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: 20 }}>
        {/* Back */}
        <Pressable onPress={() => router.back()} className="mb-4">
          <Text className="text-blue-400">← Back</Text>
        </Pressable>

        {/* Profile header */}
        <View className="items-center mb-6">
          <Avatar uri={stats.avatar_url} name={stats.display_name} size={88} />
          <Text className="text-white text-2xl font-bold mt-3">{stats.display_name}</Text>
          <Text className="text-slate-400">@{stats.username}</Text>
          <Text className="text-slate-500 text-sm mt-1">{SKILL_BADGE[stats.skill_level]}</Text>
          {stats.location_name && (
            <Text className="text-slate-500 text-sm">📍 {stats.location_name}</Text>
          )}
        </View>

        {/* Social counts */}
        <View className="flex-row justify-around bg-slate-800 rounded-2xl p-4 border border-slate-700 mb-4">
          <View className="items-center">
            <Text className="text-white font-bold text-lg">{stats.followers_count}</Text>
            <Text className="text-slate-500 text-xs">Followers</Text>
          </View>
          <View className="items-center">
            <Text className="text-white font-bold text-lg">{stats.following_count}</Text>
            <Text className="text-slate-500 text-xs">Following</Text>
          </View>
          <View className="items-center">
            <Text className="text-white font-bold text-lg">{stats.endorsements_count}</Text>
            <Text className="text-slate-500 text-xs">Endorsements</Text>
          </View>
        </View>

        {/* Stats */}
        <View className="bg-slate-800 rounded-2xl p-4 border border-slate-700 mb-4">
          <StatsBar wins={stats.wins} losses={stats.losses} totalMatches={stats.total_matches} />
        </View>

        {/* Action buttons — only for other players */}
        {!isMe && (
          <View className="flex-row gap-3 mb-6">
            <Pressable
              onPress={() => toggleFollow.mutate(!!isFollowing)}
              disabled={toggleFollow.isPending}
              className={`flex-1 rounded-xl py-3 items-center border ${isFollowing ? 'bg-slate-700 border-slate-600' : 'bg-blue-600 border-blue-500'}`}
            >
              <Text className="text-white font-semibold">
                {isFollowing ? '✓ Following' : '+ Follow'}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => toggleEndorse.mutate(!!isEndorsed)}
              disabled={toggleEndorse.isPending}
              className={`flex-1 rounded-xl py-3 items-center border ${isEndorsed ? 'bg-yellow-900/40 border-yellow-700' : 'bg-slate-800 border-slate-700'}`}
            >
              <Text className="text-white font-semibold">
                {isEndorsed ? '⭐ Endorsed' : '☆ Endorse'}
              </Text>
            </Pressable>

            <Pressable
              onPress={handleChallenge}
              className="flex-1 bg-orange-600 rounded-xl py-3 items-center border border-orange-500"
            >
              <Text className="text-white font-semibold">⚔️ Challenge</Text>
            </Pressable>
          </View>
        )}

        {/* Match history */}
        {history && history.length > 0 && (
          <View>
            <Text className="text-white font-semibold text-base mb-3">Recent matches</Text>
            {history.slice(0, 5).map((match: any) => {
              const isChallenger = match.challenger_id === id;
              const opponent = isChallenger ? match.opponent : match.challenger;
              const won = match.winner_id === id;
              return (
                <View key={match.id} className="flex-row items-center bg-slate-800 rounded-xl p-3 mb-2 border border-slate-700">
                  <Text className={`text-lg font-bold mr-3 ${won ? 'text-green-400' : 'text-red-400'}`}>
                    {won ? 'W' : 'L'}
                  </Text>
                  <Text className="text-white flex-1">vs {opponent?.display_name}</Text>
                  <Text className="text-slate-500 text-xs">
                    {match.played_at ? new Date(match.played_at).toLocaleDateString() : ''}
                  </Text>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      <ChallengeVenueModal
        visible={challengeOpen}
        opponentId={id}
        opponentName={stats.display_name}
        onClose={() => setChallengeOpen(false)}
      />
    </SafeAreaView>
  );
}
