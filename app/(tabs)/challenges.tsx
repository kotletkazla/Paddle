import { Ionicons } from '@expo/vector-icons';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useVenues } from '../../src/hooks/useVenues';

export default function ChallengesScreen() {
  const { data: venues } = useVenues();
  const cards = (venues ?? []).slice(0, 8);
  const mockPrices = [22, 19, 17, 18, 12, 25, 10];

  return (
    <SafeAreaView className="flex-1 bg-[#f4f4f4]" edges={['top']}>
      <ScrollView contentContainerStyle={{ paddingBottom: 26 }}>
        <View className="px-4 pt-3">
          <View className="bg-[#e8e8e8] rounded-2xl px-3 py-3 flex-row items-center">
            <Ionicons name="search-outline" size={26} color="#111111" />
            <View className="ml-2 flex-1">
              <Text className="text-[#111111] font-semibold" style={{ fontSize: 30 }}>Padel terrain</Text>
              <Text className="text-[#8a8a8a]" style={{ fontSize: 24 }}>12 - 15 Sep • 2 places • 1v1</Text>
            </View>
            <Ionicons name="create-outline" size={24} color="#111111" />
          </View>

          <View className="flex-row items-center mt-3">
            <View className="flex-row gap-2">
              <Pressable className="bg-[#f4f4f4] border border-[#d1d1d1] rounded-xl px-4 py-2">
                <Text className="text-[#111111]" style={{ fontSize: 18 }}>Filtre ⌄</Text>
              </Pressable>
              <Pressable className="bg-[#f4f4f4] border border-[#d1d1d1] rounded-xl px-4 py-2">
                <Text className="text-[#111111]" style={{ fontSize: 18 }}>Trier ⌄</Text>
              </Pressable>
            </View>
            <Text className="ml-auto text-[#111111]" style={{ fontSize: 18 }}>{cards.length || 17} trouves</Text>
          </View>

          <View className="mt-4 rounded-2xl overflow-hidden bg-[#e2e5e9] h-[270px] border border-[#d7dbe0]">
            <View className="absolute inset-0">
              {[0, 1, 2, 3, 4].map((row) => (
                <View key={`h-${row}`} className="h-[1px] bg-[#c9ced6] mt-11" />
              ))}
              {[0, 1, 2, 3, 4, 5].map((col) => (
                <View key={`v-${col}`} className="absolute top-0 bottom-0 w-[1px] bg-[#c9ced6]" style={{ left: `${(col + 1) * 14}%` }} />
              ))}
            </View>

            {mockPrices.map((price, idx) => {
              const positions = [
                { top: 36, left: 20 },
                { top: 30, left: 160 },
                { top: 64, left: 296 },
                { top: 132, left: 28 },
                { top: 114, left: 168 },
                { top: 122, left: 296 },
                { top: 180, left: 104 },
              ];
              const active = price === 12;
              return (
                <View
                  key={`${price}-${idx}`}
                  className={`absolute rounded-full px-4 py-2 ${active ? 'bg-[#17191d]' : 'bg-[#f2f2f2]'}`}
                  style={positions[idx]}
                >
                  <Text className={`${active ? 'text-white' : 'text-[#111111]'} font-semibold`} style={{ fontSize: 16 }}>{price}€</Text>
                </View>
              );
            })}

            <View className="absolute bottom-2 left-1/2 -ml-7 w-14 h-1.5 bg-[#bababa] rounded-full" />
          </View>

          {(cards.length > 0 ? cards : [
            { id: 'a', name: 'Padel plaza', address: 'Orsay', city: 'Orsay' },
            { id: 'b', name: 'gymnase therefor', address: 'Gif-sur-Yvette', city: 'Gif-sur-Yvette' },
          ]).map((venue, index) => (
            <View key={venue.id} className="mt-4">
              <Image
                source={{
                  uri:
                    index % 2 === 0
                      ? 'https://images.unsplash.com/photo-1612538498456-e861df91d4d0?auto=format&fit=crop&w=1200&q=80'
                      : 'https://images.unsplash.com/photo-1593341646782-e0b495cff86d?auto=format&fit=crop&w=1200&q=80',
                }}
                style={{ width: '100%', height: 165, borderRadius: 12 }}
              />
              <Text className="text-[#111111] mt-2" style={{ fontSize: 36 }}>{venue.name}</Text>
              <View className="flex-row items-center mt-1">
                <Text className="text-[#7f7f7f]" style={{ fontSize: 24 }}>☆ 4.8 (500 avis)</Text>
                <Text className="text-[#7f7f7f] ml-4" style={{ fontSize: 24 }}>⌖ 1.2 km</Text>
              </View>
              <View className="flex-row items-center mt-2">
                <Text className="text-[#2b8df0]" style={{ fontSize: 44 }}>{mockPrices[index % mockPrices.length]}€</Text>
                <Text className="text-[#7f7f7f] ml-2" style={{ fontSize: 24 }}>/ heure</Text>
                <Pressable className="ml-auto bg-[#2b8df0] rounded-xl px-5 py-2">
                  <Text className="text-white" style={{ fontSize: 30 }}>Select</Text>
                </Pressable>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
