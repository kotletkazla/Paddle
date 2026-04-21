import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSendChallenge } from '../hooks/useChallenges';
import { useNearbyVenues } from '../hooks/useNearbyVenues';
import { useVenues } from '../hooks/useVenues';
import { SuggestedVenue, Venue } from '../types/database';

type VenueOption = Pick<Venue, 'id' | 'name' | 'address' | 'city'> &
  Partial<Pick<SuggestedVenue, 'distance_from_challenger_km' | 'distance_from_opponent_km' | 'total_distance_km'>>;

interface Props {
  visible: boolean;
  opponentId: string | null;
  opponentName?: string | null;
  onClose: () => void;
}

function normalize(value: string | null | undefined) {
  return (value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function venueLabel(venue: VenueOption) {
  return [venue.address, venue.city].filter(Boolean).join(' · ');
}

function venueSearchText(venue: VenueOption) {
  return [venue.name, venue.address, venue.city].filter(Boolean).join(' ');
}

function tokenize(value: string) {
  return normalize(value)
    .split(' ')
    .filter((token) => token.length > 1);
}

function levenshtein(a: string, b: string, maxDistance = 3) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  if (Math.abs(a.length - b.length) > maxDistance) return maxDistance + 1;

  const prev = new Array(b.length + 1);
  const curr = new Array(b.length + 1);

  for (let j = 0; j <= b.length; j += 1) {
    prev[j] = j;
  }

  for (let i = 1; i <= a.length; i += 1) {
    curr[0] = i;
    let rowMin = curr[0];

    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(
        prev[j] + 1,
        curr[j - 1] + 1,
        prev[j - 1] + cost,
      );
      rowMin = Math.min(rowMin, curr[j]);
    }

    if (rowMin > maxDistance) {
      return maxDistance + 1;
    }

    for (let j = 0; j <= b.length; j += 1) {
      prev[j] = curr[j];
    }
  }

  return prev[b.length];
}

function fuzzyScore(query: string, venue: VenueOption) {
  const haystack = normalize(venueSearchText(venue));
  if (!query || !haystack) return 0;
  if (haystack.includes(query)) return 100;

  const queryTokens = tokenize(query);
  const venueTokens = tokenize(haystack);
  if (queryTokens.length === 0 || venueTokens.length === 0) return 0;

  let matchedTokens = 0;

  for (const queryToken of queryTokens) {
    let matched = false;

    for (const venueToken of venueTokens) {
      if (
        venueToken.includes(queryToken) ||
        queryToken.includes(venueToken) ||
        levenshtein(queryToken, venueToken, 2) <= 1
      ) {
        matched = true;
        break;
      }
    }

    if (matched) {
      matchedTokens += 1;
    }
  }

  const coverage = matchedTokens / queryTokens.length;
  const nameDistance = levenshtein(query, normalize(venue.name), 6);
  const distancePenalty = Math.min(nameDistance, 6) * 4;

  return Math.round(coverage * 100 - distancePenalty);
}

export function ChallengeVenueModal({ visible, opponentId, opponentName, onClose }: Props) {
  const sendChallenge = useSendChallenge();
  const { data: venues, isLoading: isVenuesLoading, isError: isVenuesError } = useVenues();
  const { data: suggestedVenues, isLoading: isSuggestionsLoading } = useNearbyVenues(opponentId ?? undefined);
  const [search, setSearch] = useState('');
  const [selectedVenueId, setSelectedVenueId] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [verificationResults, setVerificationResults] = useState<VenueOption[]>([]);

  const venueList = venues ?? [];
  const suggestionList = suggestedVenues ?? [];

  const venuesById = useMemo(() => new Map(venueList.map((venue) => [venue.id, venue])), [venueList]);

  const recommendedVenues = useMemo(() => {
    if (!suggestionList.length) {
      return venueList.slice(0, 8);
    }

    const suggestionIds = new Set(suggestionList.map((venue) => venue.id));
    const remaining = venueList.filter((venue) => !suggestionIds.has(venue.id));

    return [...suggestionList, ...remaining].slice(0, 12);
  }, [suggestionList, venueList]);

  const searchableVenues = useMemo(() => {
    const byId = new Map<string, VenueOption>();
    for (const venue of recommendedVenues) {
      byId.set(venue.id, venue);
    }
    for (const venue of venueList) {
      byId.set(venue.id, venue);
    }
    return Array.from(byId.values());
  }, [recommendedVenues, venueList]);

  const searchMatches = useMemo(() => {
    const query = normalize(search);
    if (!query) {
      return [] as VenueOption[];
    }

    const directMatches = searchableVenues
      .filter((venue) => {
        const haystack = normalize(venueSearchText(venue));
        return haystack.includes(query);
      })
      .slice(0, 12);

    if (directMatches.length > 0) {
      return directMatches;
    }

    const fuzzyMatches = searchableVenues
      .map((venue) => ({ venue, score: fuzzyScore(query, venue) }))
      .filter((entry) => entry.score >= 24)
      .sort((a, b) => b.score - a.score)
      .slice(0, 12)
      .map((entry) => entry.venue);

    if (fuzzyMatches.length > 0) {
      return fuzzyMatches;
    }

    return recommendedVenues;
  }, [search, searchableVenues, recommendedVenues]);

  const verifiedVenueFromText = useMemo(() => {
    const query = normalize(search);
    if (!query) {
      return null;
    }

    const exactMatches = searchableVenues.filter((venue) => {
      const candidates = [
        venue.name,
        venue.address,
        venue.city,
        venueSearchText(venue),
      ]
        .filter(Boolean)
        .map((candidate) => normalize(candidate));

      return candidates.includes(query);
    });

    return exactMatches.length === 1 ? exactMatches[0] : null;
  }, [search, searchableVenues]);

  const visibleVenues = search.trim() 
    ? (verificationResults.length > 0 ? verificationResults : searchMatches)
    : recommendedVenues;
  const selectedVenue = selectedVenueId
    ? venuesById.get(selectedVenueId) ?? suggestionList.find((venue) => venue.id === selectedVenueId) ?? null
    : null;
  const typedLocation = search.trim();
  const canFallbackToTypedLocation =
    typedLocation.length >= 3 &&
    (isVenuesError || searchableVenues.length === 0);
  const canSendChallenge = Boolean(selectedVenue || verifiedVenueFromText || canFallbackToTypedLocation);

  useEffect(() => {
    if (!visible) {
      setSearch('');
      setSelectedVenueId(null);
      setMessage('');
      setVerificationResults([]);
      return;
    }

    setSearch('');
    setSelectedVenueId(null);
    setMessage('');
    setVerificationResults([]);
  }, [visible, opponentId]);

  useEffect(() => {
    if (!visible || selectedVenueId || suggestionList.length === 0) {
      return;
    }

    setSelectedVenueId(suggestionList[0].id);
  }, [selectedVenueId, suggestionList, visible]);

  function verifyLocation() {
    if (search.trim().length < 3) {
      Alert.alert('Location too short', 'Please type at least 3 characters to verify.');
      return;
    }

    const query = normalize(search);
    const matches = searchableVenues
      .map((venue) => ({ venue, score: fuzzyScore(query, venue) }))
      .filter((entry) => entry.score >= 24)
      .sort((a, b) => b.score - a.score)
      .slice(0, 5)
      .map((entry) => entry.venue);

    setVerificationResults(matches);

    if (matches.length === 0) {
      Alert.alert(
        'No verified venues found',
        `"${search}" doesn't match any verified venue in our database. You can still send with this location.`
      );
    } else if (matches.length === 1) {
      Alert.alert('Location verified!', `Found: ${matches[0].name}`);
      setSelectedVenueId(matches[0].id);
    } else {
      Alert.alert('Multiple matches found', 'Tap one below to select it.');
    }
  }

  useEffect(() => {
    setVerificationResults([]);
  }, [search]);

  async function handleSend() {
    if (!opponentId) {
      return;
    }

    const finalVenue = selectedVenue ?? verifiedVenueFromText;

    if (!finalVenue && !canFallbackToTypedLocation) {
      Alert.alert('Choose a real venue', 'Pick a verified venue or type the exact venue name/address.');
      return;
    }

    // Confirm location-request mode before sending
    if (!finalVenue && canFallbackToTypedLocation) {
      return new Promise<void>((resolve) => {
        Alert.alert(
          'Send location request?',
          `No verified venue found. Send challenge requesting to play at: "${typedLocation}"?`,
          [
            { text: 'Cancel', onPress: () => resolve(), style: 'cancel' },
            {
              text: 'Send',
              onPress: async () => {
                const finalVenueName = typedLocation;
                const finalMessage = `[Location requested: ${typedLocation}]${message.trim() ? ` ${message.trim()}` : ''}`;

                try {
                  await sendChallenge.mutateAsync({
                    opponentId,
                    venueId: null,
                    venueName: finalVenueName,
                    message: finalMessage,
                  });
                  onClose();
                } catch (error: any) {
                  Alert.alert('Error', error.message);
                }
                resolve();
              },
              style: 'default',
            },
          ]
        );
      });
    }

    const finalVenueName = finalVenue?.name ?? typedLocation;
    const finalMessage = finalVenue
      ? message.trim() || undefined
      : `[Location requested: ${typedLocation}]${message.trim() ? ` ${message.trim()}` : ''}`;

    try {
      await sendChallenge.mutateAsync({
        opponentId,
        venueId: finalVenue?.id ?? null,
        venueName: finalVenueName,
        message: finalMessage,
      });
      onClose();
    } catch (error: any) {
      Alert.alert('Error', error.message);
    }
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 bg-black/60 justify-end">
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View className="bg-slate-900 rounded-t-3xl border-t border-slate-700 p-5 max-h-[88%]">
            <Text className="text-white text-xl font-bold mb-1">Choose the location first</Text>
            <Text className="text-slate-400 text-sm mb-4">
              Pick a verified venue for this 1v1. The app suggests the best real courts near both players.
            </Text>

            <TextInput
              autoFocus
              className="bg-slate-800 text-white rounded-xl px-4 py-3 mb-3 border border-slate-700"
              placeholder="Type venue name or address"
              placeholderTextColor="#64748b"
              value={search}
              onChangeText={setSearch}
              returnKeyType="search"
            />

            {search.trim().length >= 3 && !selectedVenue && (
              <Pressable
                onPress={verifyLocation}
                className="mb-3 bg-indigo-600 rounded-xl py-2 px-4 items-center"
              >
                <Text className="text-white font-semibold text-sm">Verify Location</Text>
              </Pressable>
            )}

            {verifiedVenueFromText ? (
              <View className="mb-3 rounded-xl border border-green-700 bg-green-900/20 px-4 py-3">
                <Text className="text-green-300 font-semibold">Verified venue found</Text>
                <Text className="text-green-200/80 text-xs mt-1">{verifiedVenueFromText.name}</Text>
              </View>
            ) : null}

            <View className="mb-4">
              <Text className="text-white font-semibold mb-2">
                {search.trim() && verificationResults.length > 0
                  ? 'Verified matches'
                  : search.trim()
                    ? 'Search results'
                    : 'Best locations'}
              </Text>

              {!isVenuesLoading && isVenuesError ? (
                <View className="mb-2 bg-amber-900/20 rounded-xl p-3 border border-amber-700">
                  <Text className="text-amber-300 text-xs">
                    Could not load full venue list. Showing best available verified recommendations.
                  </Text>
                </View>
              ) : null}

              {isSuggestionsLoading && !search.trim() ? (
                <View className="py-8 items-center justify-center bg-slate-800 rounded-xl border border-slate-700">
                  <ActivityIndicator color="#3b82f6" />
                </View>
              ) : (
                <ScrollView className="max-h-56" showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                  {visibleVenues.map((venue) => {
                    const isSelected = venue.id === selectedVenueId;
                    const distanceLabel =
                      'total_distance_km' in venue && venue.total_distance_km != null
                        ? ` · ${venue.total_distance_km} km total travel`
                        : '';

                    return (
                      <Pressable
                        key={venue.id}
                        onPress={() => setSelectedVenueId(venue.id)}
                        className={`rounded-xl p-3 border mb-2 ${
                          isSelected ? 'bg-blue-900/50 border-blue-500' : 'bg-slate-800 border-slate-700'
                        }`}
                      >
                        <Text className="text-white font-semibold">{venue.name}</Text>
                        <Text className="text-slate-400 text-xs mt-0.5">
                          {venueLabel(venue) || 'Verified venue'}
                          {distanceLabel}
                        </Text>
                      </Pressable>
                    );
                  })}

                  {visibleVenues.length === 0 && (
                    <View className="bg-slate-800 rounded-xl p-4 border border-slate-700">
                      <Text className="text-white font-semibold mb-1">No verified venues found</Text>
                      <Text className="text-slate-400 text-sm">
                        Try a different venue name, address, or city.
                      </Text>
                    </View>
                  )}
                </ScrollView>
              )}

              {canFallbackToTypedLocation ? (
                <View className="mt-2 rounded-xl border border-sky-700 bg-sky-900/20 px-4 py-3">
                  <Text className="text-sky-300 font-semibold">Location request mode</Text>
                  <Text className="text-sky-200/80 text-xs mt-1">
                    Verified venues are not available right now. You can still send with typed location: {typedLocation}
                  </Text>
                </View>
              ) : null}
            </View>

            <TextInput
              className="bg-slate-800 text-white rounded-xl px-4 py-3 mb-4 border border-slate-700"
              placeholder="Optional message"
              placeholderTextColor="#64748b"
              value={message}
              onChangeText={setMessage}
            />

            <View className="flex-row gap-3 mt-2">
              <Pressable
                onPress={onClose}
                className="flex-1 bg-slate-800 rounded-xl py-3 items-center border border-slate-700"
              >
                <Text className="text-slate-300 font-semibold">Cancel</Text>
              </Pressable>
              <Pressable
                onPress={handleSend}
                disabled={sendChallenge.isPending || !canSendChallenge}
                className={`flex-1 rounded-xl py-3 items-center ${
                  sendChallenge.isPending || !canSendChallenge
                    ? 'bg-blue-600/50'
                    : 'bg-blue-600'
                }`}
              >
                <Text className="text-white font-semibold">
                  {sendChallenge.isPending ? 'Sending...' : 'Send challenge'}
                </Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}