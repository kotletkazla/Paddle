import { useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { NearbyPlayer, PlayerStats } from '../types/database';
import { Avatar } from './Avatar';

interface Props {
  player: PlayerStats | NearbyPlayer;
  onChallenge?: () => void;
  compact?: boolean;
}

const SKILL_BADGE: Record<string, string> = {
  beginner: '🌱',
  intermediate: '⚡',
  advanced: '🔥',
};

export function PlayerCard({ player, onChallenge, compact = false }: Props) {
  const router = useRouter();
  const distanceKm = 'distance_km' in player ? player.distance_km : null;
  const winRate =
    player.total_matches > 0
      ? Math.round((player.wins / player.total_matches) * 100)
      : 0;

  return (
    <Pressable
      onPress={() => router.push(`/player/${player.id}`)}
      className="bg-slate-800 rounded-2xl p-4 border border-slate-700 active:opacity-80"
    >
      <View className="flex-row items-center gap-3">
        <Avatar uri={player.avatar_url} name={player.display_name} size={compact ? 44 : 52} />

        <View className="flex-1">
          <View className="flex-row items-center gap-1.5">
            <Text className="text-white font-semibold text-base" numberOfLines={1}>
              {player.display_name}
            </Text>
            <Text>{SKILL_BADGE[player.skill_level]}</Text>
          </View>
          <Text className="text-slate-400 text-sm">@{player.username}</Text>
          {player.location_name && (
            <Text className="text-slate-500 text-xs mt-0.5">📍 {player.location_name}</Text>
          )}
        </View>

        {/* Stats pill */}
        <View className="items-end gap-1">
          <View className="flex-row gap-2">
            <Text className="text-green-400 text-sm font-semibold">{player.wins}W</Text>
            <Text className="text-red-400 text-sm font-semibold">{player.losses}L</Text>
          </View>
          {distanceKm !== null && (
            <Text className="text-slate-500 text-xs">{distanceKm} km</Text>
          )}
          {!compact && (
            <Text className="text-blue-400 text-xs">{winRate}% victoire</Text>
          )}
        </View>
      </View>

      {!compact && onChallenge && (
        <Pressable
          onPress={(e) => { e.stopPropagation(); onChallenge(); }}
          className="mt-3 bg-blue-600 rounded-xl py-2.5 items-center active:opacity-80"
        >
          <Text className="text-white font-semibold text-sm">⚔️ Defier</Text>
        </Pressable>
      )}
    </Pressable>
  );
}
