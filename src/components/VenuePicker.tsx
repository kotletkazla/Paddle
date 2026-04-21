import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useVenues } from '../hooks/useVenues';
import { Venue } from '../types/database';

interface Props {
  value: string | null;
  onChange: (venueId: string | null) => void;
  label?: string;
  placeholder?: string;
}

function formatVenueLabel(venue: Venue) {
  if (venue.city && venue.address) {
    return `${venue.city} · ${venue.address}`;
  }

  return venue.city ?? venue.address ?? 'Venue';
}

export function VenuePicker({
  value,
  onChange,
  label = 'Preferred play venue',
  placeholder = 'No preference selected',
}: Props) {
  const { data: venues, isLoading } = useVenues();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');

  const selectedVenue = venues?.find((venue) => venue.id === value) ?? null;

  const filteredVenues = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return venues ?? [];

    return (venues ?? []).filter((venue) => {
      const haystack = [venue.name, venue.city, venue.address].filter(Boolean).join(' ').toLowerCase();
      return haystack.includes(query);
    });
  }, [venues, search]);

  function chooseVenue(venueId: string | null) {
    onChange(venueId);
    setOpen(false);
    setSearch('');
  }

  return (
    <View>
      <Text className="text-white font-semibold mb-3">{label}</Text>
      <Pressable
        onPress={() => setOpen(true)}
        className="bg-slate-800 rounded-xl px-4 py-4 border border-slate-700"
      >
        <Text className={selectedVenue ? 'text-white' : 'text-slate-400'}>
          {selectedVenue ? selectedVenue.name : placeholder}
        </Text>
        {selectedVenue ? (
          <Text className="text-slate-500 text-xs mt-1">{formatVenueLabel(selectedVenue)}</Text>
        ) : null}
      </Pressable>

      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <View className="flex-1 bg-black/60 justify-end">
          <View className="bg-slate-900 rounded-t-3xl border-t border-slate-700 p-5 max-h-[85%]">
            <View className="flex-row items-start justify-between mb-2">
              <View className="flex-1 pr-3">
                <Text className="text-white text-xl font-bold mb-1">Choose a venue</Text>
                <Text className="text-slate-400 text-sm">
                  Pick a preferred paddle room or leave it unset.
                </Text>
              </View>
              <Pressable onPress={() => setOpen(false)} className="px-2 py-1">
                <Text className="text-slate-400 font-semibold">Close</Text>
              </Pressable>
            </View>

            <View className="gap-3 mb-4">
              <TextInput
                className="bg-slate-800 text-white rounded-xl px-4 py-3 border border-slate-700"
                placeholder="Search venues"
                placeholderTextColor="#64748b"
                value={search}
                onChangeText={setSearch}
              />

              <Pressable
                onPress={() => chooseVenue(null)}
                className={`rounded-xl px-4 py-3 border ${value === null ? 'bg-blue-600 border-blue-500' : 'bg-slate-800 border-slate-700'}`}
              >
                <Text className="text-white font-semibold">No preference</Text>
              </Pressable>
            </View>

            {isLoading ? (
              <View className="py-8 items-center justify-center">
                <ActivityIndicator color="#3b82f6" />
              </View>
            ) : (
              <FlatList
                data={filteredVenues}
                keyExtractor={(item) => item.id}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{ paddingBottom: 16 }}
                ListEmptyComponent={
                  <View className="py-8 items-center">
                    <Text className="text-slate-400 text-center">
                      No venues match your search.
                    </Text>
                  </View>
                }
                renderItem={({ item }) => {
                  const selected = item.id === value;

                  return (
                    <Pressable
                      onPress={() => chooseVenue(item.id)}
                      className={`mb-3 rounded-2xl border p-4 ${selected ? 'bg-blue-900/40 border-blue-600' : 'bg-slate-800 border-slate-700'}`}
                    >
                      <Text className="text-white font-semibold text-base">{item.name}</Text>
                      <Text className="text-slate-400 text-sm mt-1">
                        {formatVenueLabel(item)}
                      </Text>
                    </Pressable>
                  );
                }}
              />
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}