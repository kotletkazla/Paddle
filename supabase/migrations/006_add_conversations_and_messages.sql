-- 006_add_conversations_and_messages.sql
-- Real-time chat restricted to players who already had an accepted/completed match.

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_a uuid not null references public.profiles(id) on delete cascade,
  user_b uuid not null references public.profiles(id) on delete cascade,
  created_from_match_id uuid references public.matches(id) on delete set null,
  participants_key text generated always as (
    least(user_a::text, user_b::text) || ':' || greatest(user_a::text, user_b::text)
  ) stored,
  last_message_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint conversations_distinct_users check (user_a <> user_b)
);

create unique index if not exists conversations_participants_key_key
  on public.conversations (participants_key);

create index if not exists conversations_user_a_idx on public.conversations (user_a);
create index if not exists conversations_user_b_idx on public.conversations (user_b);
create index if not exists conversations_last_message_idx on public.conversations (last_message_at desc nulls last);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  content text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now(),
  constraint messages_content_not_empty check (char_length(trim(content)) > 0)
);

create index if not exists messages_conversation_created_idx
  on public.messages (conversation_id, created_at desc);
create index if not exists messages_sender_idx on public.messages (sender_id);
create index if not exists messages_unread_idx on public.messages (conversation_id, is_read);

create or replace function public.touch_conversation_after_message()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.conversations
    set last_message_at = new.created_at,
        updated_at = now()
    where id = new.conversation_id;
  return new;
end;
$$;

drop trigger if exists messages_touch_conversation on public.messages;
create trigger messages_touch_conversation
after insert on public.messages
for each row execute function public.touch_conversation_after_message();

alter table public.conversations enable row level security;
alter table public.messages enable row level security;

-- Conversation visibility for participants.
drop policy if exists conversations_select_participants on public.conversations;
create policy conversations_select_participants
on public.conversations
for select
using (auth.uid() = user_a or auth.uid() = user_b);

-- Creation allowed only for participants that already have accepted/completed match history.
drop policy if exists conversations_insert_match_only on public.conversations;
create policy conversations_insert_match_only
on public.conversations
for insert
with check (
  auth.uid() = user_a or auth.uid() = user_b
) and exists (
  select 1
  from public.matches m
  where (
    (m.challenger_id = user_a and m.opponent_id = user_b) or
    (m.challenger_id = user_b and m.opponent_id = user_a)
  )
    and m.status in ('accepted', 'completed')
);

drop policy if exists conversations_update_participants on public.conversations;
create policy conversations_update_participants
on public.conversations
for update
using (auth.uid() = user_a or auth.uid() = user_b)
with check (auth.uid() = user_a or auth.uid() = user_b);

-- Messages policies.
drop policy if exists messages_select_participants on public.messages;
create policy messages_select_participants
on public.messages
for select
using (
  exists (
    select 1
    from public.conversations c
    where c.id = messages.conversation_id
      and (c.user_a = auth.uid() or c.user_b = auth.uid())
  )
);

drop policy if exists messages_insert_sender_participant on public.messages;
create policy messages_insert_sender_participant
on public.messages
for insert
with check (
  sender_id = auth.uid()
  and exists (
    select 1
    from public.conversations c
    where c.id = messages.conversation_id
      and (c.user_a = auth.uid() or c.user_b = auth.uid())
  )
);

drop policy if exists messages_update_participants on public.messages;
create policy messages_update_participants
on public.messages
for update
using (
  exists (
    select 1
    from public.conversations c
    where c.id = messages.conversation_id
      and (c.user_a = auth.uid() or c.user_b = auth.uid())
  )
)
with check (
  exists (
    select 1
    from public.conversations c
    where c.id = messages.conversation_id
      and (c.user_a = auth.uid() or c.user_b = auth.uid())
  )
);
