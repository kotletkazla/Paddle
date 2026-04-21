import { useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { Notification } from '../types/database';

const NOTIF_CONFIG: Record<string, { icon: string; label: (p: any) => string }> = {
  challenge_received: {
    icon: '⚔️',
    label: (p) => p.venue_name
      ? `${p.challenger_display_name} vous a defie a ${p.venue_name}`
      : `${p.challenger_display_name} vous a defie`,
  },
  challenge_accepted: {
    icon: '✅',
    label: (p) => `${p.opponent_display_name} a accepte votre 1v1`,
  },
  challenge_declined: {
    icon: '❌',
    label: (p) => `${p.opponent_display_name} a refuse votre 1v1`,
  },
  match_result: {
    icon: '🏆',
    label: (p) => `Resultat du match envoye par ${p.submitted_by}`,
  },
  new_follower: {
    icon: '👤',
    label: (p) => `${p.follower_display_name} a commence a vous suivre`,
  },
  endorsement: {
    icon: '⭐',
    label: (p) => `${p.endorser_username} vous a recommande`,
  },
  message_received: {
    icon: '💬',
    label: (p) => `${p.sender_display_name} vous a envoye un message`,
  },
};

interface Props {
  notification: Notification;
}

export function NotificationItem({ notification }: Props) {
  const router = useRouter();
  const config = NOTIF_CONFIG[notification.type];
  const payload = notification.payload as any;

  function handlePress() {
    if (notification.type === 'challenge_received' || notification.type === 'challenge_accepted' || notification.type === 'match_result') {
      router.push(`/challenge/${payload.match_id}`);
    } else if (notification.type === 'new_follower') {
      router.push(`/player/${payload.follower_id}`);
    } else if (notification.type === 'endorsement') {
      router.push(`/player/${payload.endorser_id}`);
    } else if (notification.type === 'message_received' && payload.conversation_id) {
      router.push({ pathname: '/messages/[id]', params: { id: String(payload.conversation_id) } });
    }
  }

  return (
    <Pressable
      onPress={handlePress}
      className={`flex-row items-start gap-3 px-2 py-3 ${!notification.is_read ? 'bg-[#eceff7]' : ''}`}
    >
      <View className="pt-1">
        {!notification.is_read && <View className="w-2 h-2 rounded-full bg-[#ef3758]" />}
      </View>
      <Text className="text-2xl">{config?.icon ?? '🔔'}</Text>
      <View className="flex-1">
        <Text className="text-[#111111]" style={{ fontSize: 31 }}>{config?.label(payload) ?? 'Nouvelle notification'}</Text>
        <Text className="text-[#8a8a8a] mt-0.5" style={{ fontSize: 24 }}>
          {new Date(notification.created_at).toLocaleDateString('fr-FR')}
        </Text>
      </View>

      {notification.type === 'new_follower' && (
        <View className="bg-[#2b8df0] rounded-xl px-3 py-1">
          <Text className="text-white" style={{ fontSize: 16 }}>follow</Text>
        </View>
      )}
    </Pressable>
  );
}
