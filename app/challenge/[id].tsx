import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Avatar } from '../../src/components/Avatar';
import {
  useChallenge,
  useRespondToChallenge,
  useSubmitResult,
  useUpdateChallengeVenue,
} from '../../src/hooks/useChallenges';
import { useAuthStore } from '../../src/store/useAuthStore';
import { useState } from 'react';
import { useNearbyVenues as useNearbyVenueSuggestions } from '../../src/hooks/useNearbyVenues';

const STATUS_INFO: Record<string, { label: string; color: string; emoji: string }> = {
  pending: { label: 'Awaiting response', color: 'text-yellow-400', emoji: '⏳' },
  accepted: { label: 'Challenge accepted — go play!', color: 'text-green-400', emoji: '🎾' },
  declined: { label: 'Challenge declined', color: 'text-red-400', emoji: '❌' },
  cancelled: { label: 'Challenge cancelled', color: 'text-slate-400', emoji: '🚫' },
  completed: { label: 'Match completed', color: 'text-blue-400', emoji: '🏆' },
};

export default function ChallengeDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { profile } = useAuthStore();
  const { data: match, isLoading } = useChallenge(id);
  const respond = useRespondToChallenge();
  const submitResult = useSubmitResult();
  const updateVenue = useUpdateChallengeVenue();
  const [venuePickerOpen, setVenuePickerOpen] = useState(false);
  const [radiusKm, setRadiusKm] = useState(20);
  const [selectedVenueId, setSelectedVenueId] = useState<string | null>(null);

  const opponentId = match
    ? (match.challenger_id === profile?.id ? match.opponent_id : match.challenger_id)
    : undefined;

  const {
    data: suggestedVenues,
    isLoading: isLoadingVenues,
    refetch: refetchVenues,
  } = useNearbyVenueSuggestions(opponentId, radiusKm);

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-slate-900 items-center justify-center">
        <ActivityIndicator color="#3b82f6" />
      </SafeAreaView>
    );
  }

  if (!match) {
    return (
      <SafeAreaView className="flex-1 bg-slate-900 items-center justify-center">
        <Text className="text-slate-400">Challenge not found</Text>
      </SafeAreaView>
    );
  }

  const isChallenger = match.challenger_id === profile?.id;
  const challenger = (match as any).challenger;
  const opponent = (match as any).opponent;
  const me = isChallenger ? challenger : opponent;
  const other = isChallenger ? opponent : challenger;
  const venue = (match as any).venue;
  const status = STATUS_INFO[match.status] ?? { label: match.status, color: 'text-white', emoji: '❓' };

  async function handleRespond(decision: 'accepted' | 'declined') {
    try {
      await respond.mutateAsync({ matchId: id, status: decision });
    } catch (e: any) {
      Alert.alert('Error', e.message);
    }
  }

  async function handleSubmitResult(winnerId: string) {
    const opponentId = isChallenger ? match!.opponent_id : match!.challenger_id;
    try {
      await submitResult.mutateAsync({ matchId: id, winnerId, opponentId });
      Alert.alert('Result submitted!', 'Stats have been updated.');
      router.back();
    } catch (e: any) {
      Alert.alert('Error', e.message);
    }
  }

  async function handleSaveVenue() {
    try {
      await updateVenue.mutateAsync({ matchId: id, venueId: selectedVenueId });
      setVenuePickerOpen(false);
      Alert.alert('Venue updated', 'Both players can now see the shared court.');
    } catch (e: any) {
      Alert.alert('Error', e.message);
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-slate-900" edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: 20 }}>
        <Pressable onPress={() => router.back()} className="mb-4">
          <Text className="text-blue-400">← Back</Text>
        </Pressable>

        <Text className="text-white text-2xl font-bold mb-6">Challenge</Text>

        {/* Players */}
        <View className="bg-slate-800 rounded-2xl p-5 border border-slate-700 mb-4">
          <View className="flex-row items-center justify-between">
            <View className="items-center flex-1">
              <Avatar uri={challenger?.avatar_url} name={challenger?.display_name ?? '?'} size={64} />
              <Text className="text-white font-semibold mt-2 text-center" numberOfLines={1}>
                {challenger?.display_name}
              </Text>
              <Text className="text-slate-400 text-xs">Challenger</Text>
            </View>

            <Text className="text-4xl">⚔️</Text>

            <View className="items-center flex-1">
              <Avatar uri={opponent?.avatar_url} name={opponent?.display_name ?? '?'} size={64} />
              <Text className="text-white font-semibold mt-2 text-center" numberOfLines={1}>
                {opponent?.display_name}
              </Text>
              <Text className="text-slate-400 text-xs">Opponent</Text>
            </View>
          </View>

          {match.message && (
            <View className="mt-4 pt-4 border-t border-slate-700">
              <Text className="text-slate-400 italic text-center">"{match.message}"</Text>
            </View>
          )}
        </View>

        {/* Status */}
        <View className="bg-slate-800 rounded-2xl p-4 border border-slate-700 mb-6 items-center">
          <Text className="text-3xl mb-1">{status.emoji}</Text>
          <Text className={`font-semibold ${status.color}`}>{status.label}</Text>
          <Text className="text-slate-500 text-xs mt-1">
            Sent {new Date(match.created_at).toLocaleDateString()}
          </Text>
        </View>

        {/* Venue */}
        {venue ? (
          <View className="bg-slate-800 rounded-2xl p-4 border border-slate-700 mb-6">
            <Text className="text-blue-300 text-sm font-semibold mb-1">🏟 Shared venue</Text>
            <Text className="text-white font-semibold text-base">{venue.name}</Text>
            <Text className="text-slate-400 text-sm mt-1">
              {venue.address ?? venue.city ?? 'Address unavailable'}
            </Text>
            <Text className="text-slate-500 text-xs mt-2">
              Both players should meet at this venue for the match.
            </Text>
            <Pressable
              onPress={() => {
                setSelectedVenueId(venue.id);
                setVenuePickerOpen(true);
              }}
              className="mt-3 self-start rounded-lg bg-blue-600 px-3 py-2"
            >
              <Text className="text-white text-sm font-semibold">Change venue</Text>
            </Pressable>
          </View>
        ) : (
          <View className="bg-slate-800 rounded-2xl p-4 border border-slate-700 mb-6">
            <Text className="text-slate-300 text-sm">
              No venue selected yet. Agree on a nearby court before playing.
            </Text>
            <Pressable
              onPress={() => setVenuePickerOpen(true)}
              className="mt-3 self-start rounded-lg bg-blue-600 px-3 py-2"
            >
              <Text className="text-white text-sm font-semibold">Choose venue</Text>
            </Pressable>
          </View>
        )}

        {/* Actions */}

        {/* Incoming pending — accept or decline */}
        {!isChallenger && match.status === 'pending' && (
          <View className="gap-3">
            <Pressable
              onPress={() => handleRespond('accepted')}
              disabled={respond.isPending}
              className="bg-green-600 rounded-xl py-4 items-center"
            >
              <Text className="text-white font-semibold text-base">✓ Accept Challenge</Text>
            </Pressable>
            <Pressable
              onPress={() => handleRespond('declined')}
              disabled={respond.isPending}
              className="bg-slate-700 rounded-xl py-4 items-center border border-slate-600"
            >
              <Text className="text-slate-300 font-semibold text-base">✕ Decline</Text>
            </Pressable>
          </View>
        )}

        {/* Accepted — submit result */}
        {match.status === 'accepted' && (
          <View>
            <Text className="text-white font-semibold text-base mb-3 text-center">
              Who won?
            </Text>
            <View className="gap-3">
              <Pressable
                onPress={() => handleSubmitResult(profile!.id)}
                disabled={submitResult.isPending}
                className="bg-blue-600 rounded-xl py-4 items-center"
              >
                <Text className="text-white font-semibold text-base">🏆 I Won</Text>
              </Pressable>
              <Pressable
                onPress={() => handleSubmitResult(other?.id)}
                disabled={submitResult.isPending}
                className="bg-slate-700 rounded-xl py-4 items-center border border-slate-600"
              >
                <Text className="text-slate-300 font-semibold text-base">
                  {other?.display_name} Won
                </Text>
              </Pressable>
            </View>
          </View>
        )}

        {/* Completed — show winner */}
        {match.status === 'completed' && (
          <View className="bg-blue-900/30 border border-blue-700 rounded-2xl p-4 items-center">
            <Text className="text-3xl mb-1">🏆</Text>
            <Text className="text-white font-semibold">
              {match.winner_id === profile?.id ? 'You won!' : `${other?.display_name} won`}
            </Text>
            {match.played_at && (
              <Text className="text-slate-400 text-sm mt-1">
                Played {new Date(match.played_at).toLocaleDateString()}
              </Text>
            )}
          </View>
        )}

        {/* Venue picker */}
        {venuePickerOpen && (
          <View className="mt-6 bg-slate-800 rounded-2xl p-4 border border-slate-700">
            <Text className="text-white text-lg font-bold mb-2">Choose a shared venue</Text>
            <Text className="text-slate-400 text-sm mb-4">
              Pick a court that works for both players before submitting the result.
            </Text>

            <View className="flex-row gap-2 mb-4">
              {[10, 20, 30].map((km) => (
                <Pressable
                  key={km}
                  onPress={() => setRadiusKm(km)}
                  className={`px-3 py-2 rounded-full border ${
                    radiusKm === km ? 'bg-blue-600 border-blue-500' : 'bg-slate-900 border-slate-700'
                  }`}
                >
                  <Text className="text-white text-xs">{km} km</Text>
                </Pressable>
              ))}
              <Pressable onPress={() => refetchVenues()} className="ml-auto px-3 py-2 rounded-full bg-slate-900 border border-slate-700">
                <Text className="text-slate-300 text-xs">Refresh</Text>
              </Pressable>
            </View>

            {isLoadingVenues ? (
              <View className="py-6 items-center">
                <ActivityIndicator color="#3b82f6" />
                <Text className="text-slate-400 text-xs mt-2">Searching nearby courts...</Text>
              </View>
            ) : (
              <View className="gap-2">
                {(suggestedVenues ?? []).map((venueItem) => {
                  const isSelected = selectedVenueId === venueItem.id;
                  return (
                    <Pressable
                      key={venueItem.id}
                      onPress={() => setSelectedVenueId(venueItem.id)}
                      className={`rounded-xl p-3 border ${
                        isSelected ? 'bg-blue-900/50 border-blue-500' : 'bg-slate-900 border-slate-700'
                      }`}
                    >
                      <Text className="text-white font-semibold">{venueItem.name}</Text>
                      <Text className="text-slate-400 text-xs mt-0.5">
                        {venueItem.address ?? venueItem.city ?? 'No address available'}
                      </Text>
                    </Pressable>
                  );
                })}

                {(suggestedVenues ?? []).length === 0 && (
                  <Text className="text-slate-400 text-sm">
                    No venue found in this radius.
                  </Text>
                )}
              </View>
            )}

            <View className="flex-row gap-3 mt-4">
              <Pressable
                onPress={() => setVenuePickerOpen(false)}
                className="flex-1 rounded-xl border border-slate-700 py-3 items-center"
              >
                <Text className="text-slate-300 font-semibold">Cancel</Text>
              </Pressable>
              <Pressable
                onPress={handleSaveVenue}
                disabled={updateVenue.isPending}
                className="flex-1 rounded-xl bg-blue-600 py-3 items-center"
              >
                <Text className="text-white font-semibold">
                  {updateVenue.isPending ? 'Saving...' : 'Save venue'}
                </Text>
              </Pressable>
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
