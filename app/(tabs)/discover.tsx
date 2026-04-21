import { useState } from 'react';
import { Image, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Avatar } from '../../src/components/Avatar';
import { useNearbyPlayers } from '../../src/hooks/useNearbyPlayers';
import { useVenues } from '../../src/hooks/useVenues';
import { useAuthStore } from '../../src/store/useAuthStore';
import { SkillLevel, Venue } from '../../src/types/database';

const SKILL_FILTERS: { label: string; value: SkillLevel | 'all' }[] = [
  { label: 'suivis', value: 'all' },
  { label: 'localiser', value: 'beginner' },
  { label: 'historique', value: 'intermediate' },
  { label: 'courts', value: 'advanced' },
];

export default function DiscoverScreen() {
  const { data: players } = useNearbyPlayers();
  const { data: venues } = useVenues();
  const { profile } = useAuthStore();
  const [search, setSearch] = useState('');
  const [skillFilter, setSkillFilter] = useState<SkillLevel | 'all'>('all');

  const filtered = (players ?? []).filter((player) => {
    const matchesSearch =
      !search ||
      player.display_name.toLowerCase().includes(search.toLowerCase()) ||
      player.username.toLowerCase().includes(search.toLowerCase()) ||
      (player.location_name ?? '').toLowerCase().includes(search.toLowerCase());
    const matchesSkill = skillFilter === 'all' || player.skill_level === skillFilter;
    return matchesSearch && matchesSkill;
  });

  const recentPlayers = filtered.slice(0, 8);
  const nearbyVenues = (venues ?? []).slice(0, 6);
  const fallbackVenues: Venue[] = [
    { id: '1', name: 'Padel plaza', address: 'Orsay', city: 'Orsay', provider_source: null, provider_place_id: null, created_at: '', updated_at: '' },
    { id: '2', name: 'Gymnase Therefor', address: 'Gif-sur-Yvette', city: 'Gif-sur-Yvette', provider_source: null, provider_place_id: null, created_at: '', updated_at: '' },
    { id: '3', name: 'Zone Padel', address: 'Antony', city: 'Antony', provider_source: null, provider_place_id: null, created_at: '', updated_at: '' },
  ];
  const courts = nearbyVenues.length > 0 ? nearbyVenues : fallbackVenues;

  return (
    <SafeAreaView className="flex-1 bg-[#f4f4f4]" edges={['top']}>
      <ScrollView contentContainerStyle={{ paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
      <View className="px-4 pt-3 pb-1">
        <TextInput
          className="bg-[#e8e8e8] text-[#111111] rounded-xl px-4 py-3 mb-3 border border-[#e0e0e0]"
          placeholder="Search"
          placeholderTextColor="#8e8e8e"
          value={search}
          onChangeText={setSearch}
        />

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 4 }}>
          {SKILL_FILTERS.map(({ label, value }) => (
            <Pressable
              key={value}
              onPress={() => setSkillFilter(value)}
              className={`px-4 py-2 rounded-xl border flex-row items-center gap-1 ${
                skillFilter === value ? 'bg-[#111111] border-[#111111]' : 'bg-[#f4f4f4] border-[#d3d3d3]'
              }`}
            >
              <Text className={`${skillFilter === value ? 'text-white' : 'text-[#111111]'} text-[18px]`} style={{ fontSize: 18 }}>{label}</Text>
            </Pressable>
          ))}
        </ScrollView>

        <View className="mt-3 rounded-2xl overflow-hidden">
          <Image
            source={{ uri: 'https://images.unsplash.com/photo-1682109367534-df181f8fa34a?auto=format&fit=crop&w=1200&q=80' }}
            style={{ width: '100%', height: 160 }}
            resizeMode="cover"
          />
          <View className="absolute right-4 top-6 items-end">
            <Text className="text-white font-black" style={{ fontSize: 44 }}>CR7</Text>
            <View className="bg-[#2b8df0] px-3 py-0.5 rounded-lg">
              <Text className="text-white text-[24px]" style={{ fontSize: 24 }}>Suivre</Text>
            </View>
          </View>
        </View>

        <View className="mt-4 flex-row items-center justify-between">
          <Text className="text-[#111111] font-bold text-[40px]" style={{ fontSize: 40 }}>Recents</Text>
          <Text className="text-[#5f5f5f] text-[28px]" style={{ fontSize: 28 }}>›</Text>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 16, paddingTop: 10 }}>
          {recentPlayers.map((player) => (
            <View key={player.id} className="items-center" style={{ width: 86 }}>
              <Avatar uri={player.avatar_url} name={player.display_name} size={74} />
              <Text className="text-[#111111] mt-2 text-center" style={{ fontSize: 21 }} numberOfLines={1}>
                {player.username}
              </Text>
            </View>
          ))}
          {recentPlayers.length === 0 && (
            <Text className="text-[#8a8a8a]" style={{ fontSize: 22 }}>Aucun profil recent.</Text>
          )}
        </ScrollView>

        <View className="mt-5 flex-row items-center justify-between">
          <Text className="text-[#111111] font-bold text-[36px]" style={{ fontSize: 36 }}>terrains pres de chez moi</Text>
          <Text className="text-[#5f5f5f] text-[28px]" style={{ fontSize: 28 }}>›</Text>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 14, paddingTop: 10 }}>
          {courts.map((court, index) => (
            <View key={court.id} style={{ width: 172 }}>
              <Image
                source={{
                  uri:
                    index % 2 === 0
                      ? 'https://images.unsplash.com/photo-1612538498456-e861df91d4d0?auto=format&fit=crop&w=900&q=80'
                      : 'https://images.unsplash.com/photo-1593341646782-e0b495cff86d?auto=format&fit=crop&w=900&q=80',
                }}
                style={{ width: 172, height: 122, borderRadius: 12 }}
              />
              <Text className="text-[#888888] mt-2" style={{ fontSize: 18 }}>{court.city ?? court.address ?? profile?.location_name ?? 'Paris'}</Text>
              <Text className="text-[#111111]" style={{ fontSize: 30 }} numberOfLines={1}>{court.name}</Text>
            </View>
          ))}
        </ScrollView>
      </View>
      </ScrollView>
    </SafeAreaView>
  );
}
