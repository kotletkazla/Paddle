import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Avatar } from '../../src/components/Avatar';
import { ChallengeVenueModal } from '../../src/components/ChallengeVenueModal';
import { useChallenges, useRespondToChallenge } from '../../src/hooks/useChallenges';
import { useNearbyPlayers } from '../../src/hooks/useNearbyPlayers';
import { useAuthStore } from '../../src/store/useAuthStore';
import { useState } from 'react';

type HomeTab = 'suggestion' | 'en_cours' | 'classement';

export default function HomeScreen() {
  const { profile } = useAuthStore();
  const router = useRouter();
  const { data: nearby } = useNearbyPlayers();
  const { data: challenges } = useChallenges();
  const respond = useRespondToChallenge();
  const [challengeTarget, setChallengeTarget] = useState<{ opponentId: string; opponentName: string } | null>(null);
  const [activeTab, setActiveTab] = useState<HomeTab>('suggestion');

  const pendingReceived = (challenges ?? []).filter(
    (m) => m.opponent_id === profile?.id && m.status === 'pending'
  );
  const activeChallenges = (challenges ?? []).filter(
    (m) =>
      (m.challenger_id === profile?.id || m.opponent_id === profile?.id) &&
      m.status === 'accepted'
  );

  const leaderboard = [...(nearby ?? [])].sort((a, b) => {
    if (b.wins !== a.wins) return b.wins - a.wins;
    return b.total_matches - a.total_matches;
  });

  const currentMatch = activeChallenges[0];
  const currentOpponent = currentMatch
    ? (currentMatch.challenger_id === profile?.id ? (currentMatch as any).opponent : (currentMatch as any).challenger)
    : null;

  async function handleChallenge(opponentId: string, name: string) {
    setChallengeTarget({ opponentId, opponentName: name });
  }

  return (
    <SafeAreaView className="flex-1 bg-[#f4f4f4]" edges={['top']}>
      <ScrollView contentContainerStyle={{ paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
        <View className="px-4 pt-2 pb-1 flex-row items-center justify-between">
          <Ionicons name="menu-outline" size={28} color="#111111" />
          <Text className="text-[42px] font-extrabold text-[#111111]" style={{ fontSize: 42 }}>PADELme</Text>
          <Pressable onPress={() => router.push('/(tabs)/profile')}>
            <Avatar uri={profile?.avatar_url} name={profile?.display_name ?? 'Moi'} size={38} />
          </Pressable>
        </View>

        <View className="px-4 mt-3 flex-row gap-3">
          {([
            ['suggestion', 'suggestion'],
            ['en_cours', 'en cours'],
            ['classement', 'classement'],
          ] as [HomeTab, string][]).map(([key, label]) => {
            const active = activeTab === key;
            return (
              <Pressable
                key={key}
                onPress={() => setActiveTab(key)}
                className={`px-6 py-2 rounded-full ${active ? 'bg-[#151619]' : 'bg-[#e7e7e7]'}`}
              >
                <Text className={`${active ? 'text-white' : 'text-[#111111]'} text-[18px] font-medium`}>{label}</Text>
              </Pressable>
            );
          })}
        </View>

        <View className="mx-4 mt-5 rounded-2xl border border-[#d2d2d2] p-4 min-h-[560px] bg-[#f4f4f4]">
          {activeTab === 'suggestion' && (
            <>
              <Text className="text-[#111111] text-[34px] font-bold mb-3" style={{ fontSize: 34 }}>suggestion pour vous</Text>
              {(nearby ?? []).slice(0, 8).map((player) => (
                <Pressable
                  key={player.id}
                  onPress={() => handleChallenge(player.id, player.display_name)}
                  className="flex-row items-center py-3"
                >
                  <Avatar uri={player.avatar_url} name={player.display_name} size={58} />
                  <View className="ml-3">
                    <Text className="text-[#111111] text-[34px]" style={{ fontSize: 34 }}>{player.display_name}</Text>
                    <Text className="text-[#8a8a8a] text-[28px]" style={{ fontSize: 28 }}>{player.username}</Text>
                  </View>
                </Pressable>
              ))}

              {(nearby ?? []).length === 0 && (
                <Text className="text-[#787878] text-[28px] mt-4" style={{ fontSize: 28 }}>
                  Aucun joueur proche pour le moment.
                </Text>
              )}
            </>
          )}

          {activeTab === 'en_cours' && (
            <>
              <Text className="text-[#111111] text-[36px] font-bold mb-4" style={{ fontSize: 36 }}>en cours</Text>
              {currentMatch && currentOpponent ? (
                <View className="flex-row items-center justify-between px-5 py-6">
                  <View className="items-center">
                    <Avatar uri={profile?.avatar_url} name={profile?.display_name ?? 'Moi'} size={92} />
                    <Text className="text-[#111111] text-[36px] mt-2" style={{ fontSize: 36 }}>MOI</Text>
                  </View>
                  <Text className="text-[#111111] font-black text-[44px]" style={{ fontSize: 44 }}>VS</Text>
                  <View className="items-center">
                    <Avatar uri={currentOpponent.avatar_url} name={currentOpponent.display_name} size={92} />
                    <Text className="text-[#111111] text-[36px] mt-2" style={{ fontSize: 36 }}>{currentOpponent.display_name}</Text>
                  </View>
                </View>
              ) : (
                <Text className="text-[#787878] text-[30px] mt-4" style={{ fontSize: 30 }}>
                  Aucun match en cours.
                </Text>
              )}
            </>
          )}

          {activeTab === 'classement' && (
            <>
              <Text className="text-[#111111] text-[36px] font-bold mb-3" style={{ fontSize: 36 }}>classement</Text>
              {leaderboard.slice(0, 8).map((player, index) => (
                <Pressable key={player.id} onPress={() => router.push(`/player/${player.id}`)} className="flex-row items-center py-3">
                  <Text className="text-[#111111] font-semibold w-9 text-[30px]" style={{ fontSize: 30 }}>{index + 1}</Text>
                  <Avatar uri={player.avatar_url} name={player.display_name} size={52} />
                  <View className="ml-3 flex-1">
                    <Text className="text-[#111111] text-[31px]" style={{ fontSize: 31 }}>{player.display_name}</Text>
                    <Text className="text-[#8a8a8a] text-[24px]" style={{ fontSize: 24 }}>{`@${player.username}`}</Text>
                  </View>
                  <Text className="text-[#111111] font-semibold text-[26px]" style={{ fontSize: 26 }}>{player.wins}V</Text>
                </Pressable>
              ))}
            </>
          )}

          {pendingReceived.length > 0 && activeTab === 'suggestion' && (
            <View className="mt-4 border-t border-[#d8d8d8] pt-3">
              <Text className="text-[#111111] text-[30px] font-semibold mb-2" style={{ fontSize: 30 }}>
                demandes recues
              </Text>
              {pendingReceived.slice(0, 2).map((match) => {
                const challenger = (match as any).challenger;
                return (
                  <View key={match.id} className="flex-row items-center justify-between py-2">
                    <View className="flex-row items-center flex-1">
                      <Avatar uri={challenger?.avatar_url} name={challenger?.display_name ?? '?'} size={42} />
                      <Text className="text-[#111111] text-[28px] ml-2" style={{ fontSize: 28 }}>{challenger?.display_name}</Text>
                    </View>
                    <View className="flex-row gap-2">
                      <Pressable
                        onPress={() => respond.mutate({ matchId: match.id, status: 'accepted' })}
                        className="bg-[#2b8df0] px-3 py-1.5 rounded-xl"
                      >
                        <Text className="text-white font-semibold text-[22px]" style={{ fontSize: 22 }}>accepter</Text>
                      </Pressable>
                      <Pressable
                        onPress={() => respond.mutate({ matchId: match.id, status: 'declined' })}
                        className="bg-[#ececec] px-3 py-1.5 rounded-xl"
                      >
                        <Text className="text-[#111111] font-semibold text-[22px]" style={{ fontSize: 22 }}>refuser</Text>
                      </Pressable>
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>

      <ChallengeVenueModal
        visible={!!challengeTarget}
        opponentId={challengeTarget?.opponentId ?? null}
        opponentName={challengeTarget?.opponentName}
        onClose={() => setChallengeTarget(null)}
      />
    </SafeAreaView>
  );
}
