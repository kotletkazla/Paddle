import { useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { useAuthStore } from '../store/useAuthStore';
import { Avatar } from './Avatar';

interface ChallengeCardProps {
  match: any; // MatchWithProfiles
  onAccept?: () => void;
  onDecline?: () => void;
}

const STATUS_LABEL: Record<string, { label: string; color: string }> = {
  pending: { label: 'En attente', color: 'text-yellow-400' },
  accepted: { label: 'Accepte', color: 'text-green-400' },
  declined: { label: 'Refuse', color: 'text-red-400' },
  cancelled: { label: 'Annule', color: 'text-slate-500' },
  completed: { label: 'Termine', color: 'text-blue-400' },
};

export function ChallengeCard({ match, onAccept, onDecline }: ChallengeCardProps) {
  const router = useRouter();
  const { profile } = useAuthStore();
  const isChallenger = match.challenger_id === profile?.id;
  const other = isChallenger ? match.opponent : match.challenger;
  const { label, color } = STATUS_LABEL[match.status] ?? { label: match.status, color: 'text-white' };

  return (
    <Pressable
      onPress={() => router.push(`/challenge/${match.id}`)}
      className="bg-slate-800 rounded-2xl p-4 border border-slate-700 active:opacity-80"
    >
      <View className="flex-row items-center gap-3">
        <Avatar uri={other?.avatar_url} name={other?.display_name ?? '?'} size={44} />

        <View className="flex-1">
          <Text className="text-white font-semibold">{other?.display_name}</Text>
          <Text className="text-slate-400 text-sm">
            {isChallenger ? 'Vous avez envoye un defi' : 'Vous a defie'}
          </Text>
        </View>

        <Text className={`text-sm font-semibold ${color}`}>{label}</Text>
      </View>

      {match.message ? (
        <Text className="text-slate-400 text-sm mt-2 italic">"{match.message}"</Text>
      ) : null}

      {match.venue && (
        <View className="mt-3 bg-slate-900/60 rounded-xl py-2 px-3 border border-slate-700">
          <Text className="text-blue-300 text-sm font-semibold">🏟 {match.venue.name}</Text>
          <Text className="text-slate-400 text-xs mt-0.5">
            {match.venue.address ?? match.venue.city ?? 'Adresse indisponible'}
          </Text>
        </View>
      )}

      {/* Action buttons for incoming pending challenges */}
      {!isChallenger && match.status === 'pending' && (onAccept || onDecline) && (
        <View className="flex-row gap-2 mt-3">
          {onAccept && (
            <Pressable
              onPress={(e) => { e.stopPropagation(); onAccept(); }}
              className="flex-1 bg-green-600 rounded-xl py-2.5 items-center"
            >
              <Text className="text-white font-semibold text-sm">✓ Accepter</Text>
            </Pressable>
          )}
          {onDecline && (
            <Pressable
              onPress={(e) => { e.stopPropagation(); onDecline(); }}
              className="flex-1 bg-slate-700 rounded-xl py-2.5 items-center"
            >
              <Text className="text-slate-300 font-semibold text-sm">✕ Refuser</Text>
            </Pressable>
          )}
        </View>
      )}

      {/* Accepted challenge — tap to submit result */}
      {match.status === 'accepted' && (
        <View className="mt-3 bg-blue-900/40 rounded-xl py-2 px-3">
          <Text className="text-blue-300 text-sm text-center">Touchez pour envoyer le resultat</Text>
        </View>
      )}
    </Pressable>
  );
}
