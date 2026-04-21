import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Avatar } from '../../src/components/Avatar';
import { useConversation } from '../../src/hooks/useConversations';
import { useMarkConversationRead, useMessages, useSendMessage } from '../../src/hooks/useMessages';
import { useAuthStore } from '../../src/store/useAuthStore';

function formatDate(value: string) {
  return new Date(value).toLocaleString('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function MessageThreadScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { profile } = useAuthStore();
  const { data: conversation } = useConversation(id);
  const { data: messages } = useMessages(id);
  const markRead = useMarkConversationRead();
  const sendMessage = useSendMessage();
  const [draft, setDraft] = useState('');

  const opponent = conversation?.opponent;

  useEffect(() => {
    if (id) {
      markRead.mutate({ conversationId: id });
    }
  }, [id]);

  const grouped = useMemo(() => messages ?? [], [messages]);

  async function handleSend() {
    const content = draft.trim();
    if (!content || !id) {
      return;
    }

    try {
      await sendMessage.mutateAsync({
        conversationId: id,
        content,
      });
      setDraft('');
    } catch {
      // Keep screen responsive without interrupting typing flow.
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-[#f4f4f4]" edges={['top']}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <View className="flex-row items-center border-b border-[#d8d8d8] px-4 py-2">
          <Pressable onPress={() => router.back()} className="pr-2">
            <Text className="text-[#111111]" style={{ fontSize: 30 }}>‹</Text>
          </Pressable>
          <Avatar uri={opponent?.avatar_url} name={opponent?.display_name ?? 'Joueur'} size={40} />
          <View className="ml-2">
            <Text className="text-[#111111] font-semibold" style={{ fontSize: 30 }}>{opponent?.display_name ?? 'Conversation'}</Text>
            <Text className="text-[#7b7b7b]" style={{ fontSize: 20 }}>en ligne il y a 10 min</Text>
          </View>
        </View>

        <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 12 }}>
          {grouped.map((message, index) => {
            const mine = message.sender_id === profile?.id;
            const showDate = index === 0;
            return (
              <View key={message.id}>
                {showDate && (
                  <Text className="text-center text-[#8a8a8a] my-3" style={{ fontSize: 20 }}>
                    {formatDate(message.created_at)}
                  </Text>
                )}
                <View className={`mb-2 ${mine ? 'items-end' : 'items-start'}`}>
                  <View className={`${mine ? 'bg-[#2b8df0]' : 'bg-[#e8e8ea]'} rounded-3xl px-4 py-3 max-w-[82%]`}>
                    <Text className={`${mine ? 'text-white' : 'text-[#111111]'}`} style={{ fontSize: 30 }}>
                      {message.content}
                    </Text>
                  </View>
                </View>
              </View>
            );
          })}

          {grouped.length === 0 && (
            <View className="items-center mt-10">
              <Text className="text-[#8a8a8a] text-center" style={{ fontSize: 24 }}>
                Commencez la discussion pour organiser votre prochain 1v1.
              </Text>
            </View>
          )}
        </ScrollView>

        <View className="border-t border-[#d8d8d8] px-3 py-2 flex-row items-center gap-2">
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="Message..."
            placeholderTextColor="#8a8a8a"
            className="flex-1 bg-[#f4f4f4] border border-[#d0d0d0] rounded-xl px-3 py-2 text-[#111111]"
            style={{ fontSize: 28 }}
          />
          <Pressable
            onPress={handleSend}
            disabled={sendMessage.isPending}
            className="bg-[#2b8df0] rounded-xl px-4 py-2"
          >
            <Text className="text-white" style={{ fontSize: 24 }}>Envoyer</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
