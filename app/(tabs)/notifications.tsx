import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Avatar } from '../../src/components/Avatar';
import { NotificationItem } from '../../src/components/NotificationItem';
import { useChallenges, useRespondToChallenge } from '../../src/hooks/useChallenges';
import { useConversations, useEnsureConversation } from '../../src/hooks/useConversations';
import { useMarkAllRead, useNotifications } from '../../src/hooks/useNotifications';
import { useAuthStore } from '../../src/store/useAuthStore';

type ActivityTab = 'messages' | 'notifications' | 'demandes';

export default function NotificationsScreen() {
  const router = useRouter();
  const { profile } = useAuthStore();
  const { data: notifications, isLoading } = useNotifications();
  const { data: conversations } = useConversations();
  const { data: challenges } = useChallenges();
  const ensureConversation = useEnsureConversation();
  const respond = useRespondToChallenge();
  const markAllRead = useMarkAllRead();
  const [tab, setTab] = useState<ActivityTab>('messages');

  const hasUnread = (notifications ?? []).some((n) => !n.is_read);
  const pendingRequests = useMemo(
    () =>
      (challenges ?? []).filter(
        (m) => m.status === 'pending' && m.opponent_id === profile?.id
      ),
    [challenges, profile?.id]
  );

  async function openChat(opponentId: string) {
    try {
      const conversation = await ensureConversation.mutateAsync({ opponentId });
      router.push({ pathname: '/messages/[id]', params: { id: conversation.id } });
    } catch {
      // Blocked conversations are intentionally ignored in UI flow.
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-[#f4f4f4]" edges={['top']}>
      <View className="px-4 pt-3">
        <View className="flex-row items-center justify-between">
          <Text className="text-[#111111] font-bold" style={{ fontSize: 48 }}>Activity</Text>
          <View>
            <Text style={{ fontSize: 24 }}>🔔</Text>
            {hasUnread && (
              <View className="absolute -right-1 -top-1 bg-[#ef3758] rounded-full w-5 h-5 items-center justify-center">
                <Text className="text-white font-bold text-[11px]">5</Text>
              </View>
            )}
          </View>
        </View>

        <View className="flex-row gap-2 mt-3 mb-3">
          {(['messages', 'notifications', 'demandes'] as ActivityTab[]).map((item) => {
            const active = tab === item;
            return (
              <Pressable
                key={item}
                onPress={() => setTab(item)}
                className={`px-4 py-2 rounded-full border ${active ? 'bg-[#151619] border-[#151619]' : 'bg-[#f4f4f4] border-[#d1d1d1]'}`}
              >
                <Text className={`${active ? 'text-white' : 'text-[#111111]'}`} style={{ fontSize: 17 }}>{item}</Text>
              </Pressable>
            );
          })}
        </View>

        {tab === 'notifications' && hasUnread && (
          <Pressable onPress={() => markAllRead.mutate()} className="self-start mb-2">
            <Text className="text-[#2b8df0] font-semibold" style={{ fontSize: 16 }}>Tout marquer lu</Text>
          </Pressable>
        )}
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 24 }}>
        {tab === 'messages' && (
          <>
            {(conversations ?? []).map((item) => (
              <Pressable
                key={item.id}
                onPress={() => openChat(item.opponent.id)}
                className="flex-row items-start py-3"
              >
                <View className="pt-1 mr-2">
                  {item.unread_count > 0 && <View className="w-2 h-2 rounded-full bg-[#ef3758]" />}
                </View>
                <Avatar uri={item.opponent.avatar_url} name={item.opponent.display_name} size={58} />
                <View className="ml-3 flex-1">
                  <View className="flex-row items-center">
                    <Text className="text-[#111111]" style={{ fontSize: 33 }}>{item.opponent.username}</Text>
                    <Text className="text-[#8b8b8b] ml-2" style={{ fontSize: 28 }}>
                      {item.last_message_at ? new Date(item.last_message_at).toLocaleDateString('fr-FR', { day: 'numeric' }) + 'j' : '1j'}
                    </Text>
                  </View>
                  <Text className="text-[#8b8b8b]" style={{ fontSize: 20 }}>vous a envoye un message</Text>
                  <Text className="text-[#8b8b8b] mt-1" style={{ fontSize: 18 }} numberOfLines={1}>
                    {item.last_message?.content ?? 'on joue ce week end ?'}
                  </Text>
                </View>
              </Pressable>
            ))}

            {!isLoading && (!conversations || conversations.length === 0) && (
              <View className="items-center mt-10">
                <Text className="text-[#8a8a8a] text-center" style={{ fontSize: 20 }}>
                  Aucune conversation. Acceptez un 1v1 pour debloquer le chat.
                </Text>
              </View>
            )}
          </>
        )}

        {tab === 'notifications' && (
          <>
            {(notifications ?? []).map((item) => (
              <NotificationItem key={item.id} notification={item} />
            ))}
            {!isLoading && (!notifications || notifications.length === 0) && (
              <View className="items-center mt-10">
                <Text className="text-[#8a8a8a] text-center" style={{ fontSize: 20 }}>
                  Aucune notification pour le moment.
                </Text>
              </View>
            )}
          </>
        )}

        {tab === 'demandes' && (
          <>
            {pendingRequests.map((match) => {
              const challenger = (match as any).challenger;
              return (
                <View key={match.id} className="flex-row items-center py-3">
                  <View className="w-2 h-2 rounded-full bg-[#ef3758] mr-2" />
                  <Avatar uri={challenger?.avatar_url} name={challenger?.display_name ?? '?'} size={58} />
                  <View className="ml-3 flex-1">
                    <View className="flex-row items-center">
                      <Text className="text-[#111111]" style={{ fontSize: 33 }}>{challenger?.username}</Text>
                      <Text className="text-[#8b8b8b] ml-2" style={{ fontSize: 28 }}>1j</Text>
                    </View>
                    <Text className="text-[#8b8b8b]" style={{ fontSize: 20 }}>vous a envoye une demande 1v1</Text>
                  </View>
                  <View className="gap-2">
                    <Pressable
                      onPress={() => respond.mutate({ matchId: match.id, status: 'accepted' })}
                      className="bg-[#2b8df0] rounded-xl px-3 py-2"
                    >
                      <Text className="text-white" style={{ fontSize: 17 }}>accepter</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => respond.mutate({ matchId: match.id, status: 'declined' })}
                      className="bg-[#e5e5e5] rounded-xl px-3 py-2"
                    >
                      <Text className="text-[#111111]" style={{ fontSize: 17 }}>refuser</Text>
                    </Pressable>
                  </View>
                </View>
              );
            })}

            {pendingRequests.length === 0 && (
              <View className="items-center mt-10">
                <Text className="text-[#8a8a8a] text-center" style={{ fontSize: 20 }}>
                  Aucune demande en attente.
                </Text>
              </View>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
