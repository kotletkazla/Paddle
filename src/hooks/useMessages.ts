import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/useAuthStore';
import { MessageWithSender } from '../types/database';

export function useMessages(conversationId?: string) {
  const { profile } = useAuthStore();
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ['messages', conversationId, profile?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('messages')
        .select(`
          *,
          sender:profiles!messages_sender_id_fkey(id, display_name, avatar_url)
        `)
        .eq('conversation_id', conversationId!)
        .order('created_at', { ascending: true });

      if (error) throw error;
      return (data ?? []) as MessageWithSender[];
    },
    enabled: !!conversationId && !!profile?.id,
  });

  useEffect(() => {
    if (!profile?.id || !conversationId) return;

    const channelName = `messages-${conversationId}-${Math.random().toString(36).slice(2)}`;
    const channel = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversationId}`,
        },
        () => {
          qc.invalidateQueries({ queryKey: ['messages', conversationId, profile.id] });
          qc.invalidateQueries({ queryKey: ['conversations', profile.id] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [profile?.id, conversationId]);

  return query;
}

export function useSendMessage() {
  const { profile } = useAuthStore();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ conversationId, content }: { conversationId: string; content: string }) => {
      const trimmed = content.trim();
      if (!trimmed) {
        throw new Error('Le message est vide.');
      }

      const { data: conversation, error: conversationError } = await supabase
        .from('conversations')
        .select('id, user_a, user_b')
        .eq('id', conversationId)
        .single();

      if (conversationError) throw conversationError;

      const { data, error } = await supabase
        .from('messages')
        .insert({
          conversation_id: conversationId,
          sender_id: profile!.id,
          content: trimmed,
        })
        .select('*')
        .single();

      if (error) throw error;

      const recipientId = conversation.user_a === profile!.id ? conversation.user_b : conversation.user_a;
      await supabase.from('notifications').insert({
        user_id: recipientId,
        type: 'message_received',
        payload: {
          conversation_id: conversationId,
          sender_id: profile!.id,
          sender_display_name: profile!.display_name,
        },
        is_read: false,
      });

      return data;
    },
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: ['messages', variables.conversationId, profile?.id] });
      qc.invalidateQueries({ queryKey: ['conversations', profile?.id] });
    },
  });
}

export function useMarkConversationRead() {
  const { profile } = useAuthStore();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ conversationId }: { conversationId: string }) => {
      const { error } = await supabase
        .from('messages')
        .update({ is_read: true })
        .eq('conversation_id', conversationId)
        .neq('sender_id', profile!.id)
        .eq('is_read', false);

      if (error) throw error;
    },
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: ['messages', variables.conversationId, profile?.id] });
      qc.invalidateQueries({ queryKey: ['conversations', profile?.id] });
    },
  });
}
