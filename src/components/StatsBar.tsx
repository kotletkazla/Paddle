import { Text, View } from 'react-native';

interface Props {
  wins: number;
  losses: number;
  totalMatches: number;
}

export function StatsBar({ wins, losses, totalMatches }: Props) {
  const winRate = totalMatches > 0 ? Math.round((wins / totalMatches) * 100) : 0;

  return (
    <View className="flex-row justify-around">
      <StatItem label="Wins" value={wins} color="text-green-400" />
      <View className="w-px bg-slate-700" />
      <StatItem label="Losses" value={losses} color="text-red-400" />
      <View className="w-px bg-slate-700" />
      <StatItem label="Win rate" value={`${winRate}%`} color="text-blue-400" />
    </View>
  );
}

function StatItem({ label, value, color }: { label: string; value: number | string; color: string }) {
  return (
    <View className="items-center flex-1 py-2">
      <Text className={`text-xl font-bold ${color}`}>{value}</Text>
      <Text className="text-slate-500 text-xs mt-0.5">{label}</Text>
    </View>
  );
}
