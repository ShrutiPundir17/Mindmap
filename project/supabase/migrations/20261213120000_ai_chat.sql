-- AI chat: limits on how often it can be used, and consent to share moods with it.

-- Off until the person turns it on.
alter table public.profiles add column share_moods_with_ai boolean not null default false;
grant update (share_moods_with_ai) on public.profiles to authenticated;

-- One row per AI reply in the last day, holding no message text. Kept without the
-- person's id if they delete their account, so that does not reset the total.
create table public.ai_requests (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index ai_requests_user_idx on public.ai_requests (user_id);

-- Nobody reads or writes this directly: only the function below.
alter table public.ai_requests enable row level security;
revoke all on public.ai_requests from public, anon, authenticated;

-- Asks to use one AI reply. Returns 'ok', or which limit was reached.
create function public.claim_ai_reply() returns text
  language plpgsql security definer set search_path = ''
as $$
declare
  per_minute constant int := 8;
  per_day constant int := 60;
  everyone_per_day constant int := 400; -- Caps the total cost, however many accounts there are.
begin
  if auth.uid() is null then
    raise exception 'Not signed in';
  end if;

  -- One at a time, so requests sent together cannot slip past a limit.
  perform pg_advisory_xact_lock(hashtext('claim_ai_reply'));
  delete from public.ai_requests where created_at < now() - interval '1 day';

  if (select count(*) from public.ai_requests where user_id = auth.uid()) >= per_day then
    return 'daily_limit';
  end if;
  if (
    select count(*) from public.ai_requests
    where user_id = auth.uid() and created_at > now() - interval '1 minute'
  ) >= per_minute then
    return 'slow_down';
  end if;
  if (select count(*) from public.ai_requests) >= everyone_per_day then
    return 'busy';
  end if;

  insert into public.ai_requests (user_id) values (auth.uid());
  return 'ok';
end;
$$;
revoke all on function public.claim_ai_reply() from public, anon, authenticated;
grant execute on function public.claim_ai_reply() to authenticated;
