import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/useAuthStore';
import { Conversation, ConversationWithOpponent, Profile } from '../types/database';

function normalizePair(a: string, b: string) {
  return a < b ? { userA: a, userB: b } : { userA: b, userB: a };
}

export function useConversations() {
  const { profile } = useAuthStore();
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ['conversations', profile?.id],
    queryFn: async () => {
      const me = profile!.id;

      const { data: matches, error: matchesError } = await supabase
        .from('matches')
        .select(`
          id,
          challenger_id,
          opponent_id,
          status,
          created_at,
          challenger:profiles!matches_challenger_id_fkey(id, username, display_name, avatar_url),
          opponent:profiles!matches_opponent_id_fkey(id, username, display_name, avatar_url)
        `)
        .or(`challenger_id.eq.${me},opponent_id.eq.${me}`)
        .in('status', ['accepted', 'completed'])
        .order('created_at', { ascending: false });

      if (matchesError) throw matchesError;

      const uniqueByOpponent = new Map<
        string,
        {
          opponent: Pick<Profile, 'id' | 'username' | 'display_name' | 'avatar_url'>;
          matchId: string;
        }
      >();

      for (const match of matches ?? []) {
        const isChallenger = match.challenger_id === me;
        const other = isChallenger ? (match as any).opponent : (match as any).challenger;
        if (!other?.id || uniqueByOpponent.has(other.id)) {
          continue;
        }
        uniqueByOpponent.set(other.id, { opponent: other, matchId: match.id });
      }

      for (const [opponentId, value] of uniqueByOpponent.entries()) {
        const pair = normalizePair(me, opponentId);
        const { error: upsertError } = await supabase
          .from('conversations')
          .upsert(
            {
              user_a: pair.userA,
              user_b: pair.userB,
              created_from_match_id: value.matchId,
            },
            { onConflict: 'participants_key' }
          );

        if (upsertError) {
          throw upsertError;
        }
      }

      const { data: conversationRows, error: conversationsError } = await supabase
        .from('conversations')
        .select('*')
        .or(`user_a.eq.${me},user_b.eq.${me}`)
        .order('last_message_at', { ascending: false, nullsFirst: false });

      if (conversationsError) throw conversationsError;

      const conversations = (conversationRows ?? []) as Conversation[];
      const conversationIds = conversations.map((c) => c.id);

      const lastMessageByConversation = new Map<string, any>();
      const unreadByConversation = new Map<string, number>();

      if (conversationIds.length > 0) {
        const { data: messages, error: messagesError } = await supabase
          .from('messages')
          .select('*')
          .in('conversation_id', conversationIds)
          .order('created_at', { ascending: false });

        if (messagesError) throw messagesError;

        for (const msg of messages ?? []) {
          if (!lastMessageByConversation.has(msg.conversation_id)) {
            lastMessageByConversation.set(msg.conversation_id, msg);
          }

          if (msg.sender_id !== me && !msg.is_read) {
            unreadByConversation.set(
              msg.conversation_id,
              (unreadByConversation.get(msg.conversation_id) ?? 0) + 1
            );
          }
        }
      }

      const byPair = new Map<string, Conversation>();
      for (const c of conversations) {
        byPair.set(c.participants_key, c);
      }

      const feed: ConversationWithOpponent[] = [];

      uniqueByOpponent.forEach(({ opponent, matchId }) => {
        const pair = normalizePair(me, opponent.id);
        const participantsKey = `${pair.userA}:${pair.userB}`;
        const row = byPair.get(participantsKey);

        if (!row) {
          return;
        }

        feed.push({
          ...row,
          opponent,
          match_id: row.created_from_match_id ?? matchId,
          last_message: lastMessageByConversation.get(row.id) ?? null,
          unread_count: unreadByConversation.get(row.id) ?? 0,
        });
      });

      feed.sort((a, b) => {
        const aDate = a.last_message_at ?? a.created_at;
        const bDate = b.last_message_at ?? b.created_at;
        return new Date(bDate).getTime() - new Date(aDate).getTime();
      });

      return feed;
    },
    enabled: !!profile?.id,
  });

  useEffect(() => {
    if (!profile?.id) return;

    const channelName = `conversations-${profile.id}-${Math.random().toString(36).slice(2)}`;
    const channel = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'conversations',
        },
        () => qc.invalidateQueries({ queryKey: ['conversations', profile.id] })
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'messages',
        },
        () => qc.invalidateQueries({ queryKey: ['conversations', profile.id] })
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [profile?.id]);

  return query;
}

export function useEnsureConversation() {
  const { profile } = useAuthStore();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ opponentId }: { opponentId: string }) => {
      const me = profile!.id;

      const { data: matches, error: matchError } = await supabase
        .from('matches')
        .select('id, challenger_id, opponent_id, created_at')
        .or(`challenger_id.eq.${me},opponent_id.eq.${me}`)
        .in('status', ['accepted', 'completed'])
        .order('created_at', { ascending: false });

      if (matchError) throw matchError;
      const match = (matches ?? []).find(
        (item) =>
          (item.challenger_id === me && item.opponent_id === opponentId) ||
          (item.challenger_id === opponentId && item.opponent_id === me)
      );
      if (!match?.id) {
        throw new Error('Chat disponible uniquement apres un match accepte.');
      }

      const pair = normalizePair(me, opponentId);
      const { data, error } = await supabase
        .from('conversations')
        .upsert(
          {
            user_a: pair.userA,
            user_b: pair.userB,
            created_from_match_id: match.id,
          },
          { onConflict: 'participants_key' }
        )
        .select('*')
        .single();

      if (error) throw error;
      return data as Conversation;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['conversations', profile?.id] });
    },
  });
}

export function useConversation(conversationId?: string) {
  const { profile } = useAuthStore();

  return useQuery({
    queryKey: ['conversation', conversationId, profile?.id],
    queryFn: async () => {
      const me = profile!.id;
      const { data, error } = await supabase
        .from('conversations')
        .select('*')
        .eq('id', conversationId!)
        .single();

      if (error) throw error;

      const row = data as Conversation;
      const opponentId = row.user_a === me ? row.user_b : row.user_a;

      const { data: opponent, error: opponentError } = await supabase
        .from('profiles')
        .select('id, username, display_name, avatar_url')
        .eq('id', opponentId)
        .single();

      if (opponentError) throw opponentError;

      return {
        ...row,
        opponent,
      } as ConversationWithOpponent;
    },
    enabled: !!conversationId && !!profile?.id,
  });
}
