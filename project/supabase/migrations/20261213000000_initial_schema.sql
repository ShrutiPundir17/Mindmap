-- MindMate: accounts, moods, habits and chat history.
-- Every table uses row-level security: people can only reach their own rows.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 100),
  avatar text not null default '👤' check (char_length(avatar) <= 16),
  created_at timestamptz not null default now()
);

create table public.moods (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  mood text not null check (
    mood in ('ecstatic', 'happy', 'good', 'okay', 'meh', 'down', 'sad', 'anxious', 'stressed', 'terrible')
  ),
  intensity smallint not null check (intensity between 1 and 10),
  notes text not null default '' check (char_length(notes) <= 5000),
  created_at timestamptz not null default now()
);
create index moods_user_created_idx on public.moods (user_id, created_at desc);

create table public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 100),
  description text not null default '' check (char_length(description) <= 1000),
  category text not null check (
    category in ('mindfulness', 'exercise', 'journaling', 'selfcare', 'learning', 'creative')
  ),
  created_at timestamptz not null default now(),
  unique (id, user_id)
);
create index habits_user_created_idx on public.habits (user_id, created_at);

-- One row per habit per day. `day` is the user's local date.
create table public.habit_completions (
  habit_id uuid not null,
  user_id uuid not null default auth.uid(),
  day date not null,
  primary key (habit_id, day),
  -- Includes user_id so nobody can attach a completion to someone else's habit.
  foreign key (habit_id, user_id) references public.habits (id, user_id) on delete cascade
);
create index habit_completions_user_idx on public.habit_completions (user_id);

create table public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  role text not null check (role in ('user', 'ai')),
  content text not null check (char_length(content) between 1 and 10000),
  is_crisis boolean not null default false,
  created_at timestamptz not null default now()
);
create index chat_messages_user_created_idx on public.chat_messages (user_id, created_at);

-- Privacy rules -------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.moods enable row level security;
alter table public.habits enable row level security;
alter table public.habit_completions enable row level security;
alter table public.chat_messages enable row level security;

create policy "Read own profile" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "Update own profile" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "Own moods only" on public.moods
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Own habits only" on public.habits
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Own completions only" on public.habit_completions
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Own messages only" on public.chat_messages
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Start from no access, then allow only what the app needs.
revoke all on public.profiles, public.moods, public.habits, public.habit_completions, public.chat_messages
  from public, anon, authenticated;
grant select on public.profiles to authenticated;
grant update (name, avatar) on public.profiles to authenticated;
grant select, insert, delete on public.moods, public.habits, public.habit_completions, public.chat_messages
  to authenticated;

-- Accounts ------------------------------------------------------------------

-- Creates the profile when someone signs up.
create function public.handle_new_user() returns trigger
  language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, name)
  values (
    new.id,
    coalesce(nullif(left(trim(new.raw_user_meta_data ->> 'name'), 100), ''), 'Friend')
  );
  return new;
end;
$$;
revoke all on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Deletes the caller's account. Every table above cascades from auth.users.
create function public.delete_my_account() returns void
  language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Not signed in';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;
revoke all on function public.delete_my_account() from public, anon, authenticated;
grant execute on function public.delete_my_account() to authenticated;
