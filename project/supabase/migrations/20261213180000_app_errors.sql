-- Counts of app errors, so problems are noticed without watching people.
-- Holds no names, accounts, addresses or anything that was typed.

create table public.app_errors (
  day date not null default current_date,
  kind text not null,    -- such as TypeError
  page text not null,    -- such as /mood
  place text not null,   -- position in the app's code
  version text not null, -- which release
  count bigint not null default 1,
  primary key (day, kind, page, place, version)
);

-- No rules and no grants: the API can neither read nor write this table.
alter table public.app_errors enable row level security;
revoke all on public.app_errors from public, anon, authenticated;

-- The only way in. Signed-out visitors may call it, so it checks everything,
-- refuses text with spaces, and stores at most 200 different errors a day.
create function public.report_error(error_kind text, error_page text, error_place text, app_version text)
  returns void
  language plpgsql security definer set search_path = ''
as $$
begin
  if (
    error_kind ~ '^[A-Za-z0-9_]{1,40}$'
    and error_page ~ '^/[a-z]{0,20}$'
    and error_place ~ '^([A-Za-z0-9_-]{1,40}\.js:[0-9]{1,7}:[0-9]{1,7})?$'
    and app_version ~ '^[a-z0-9]{1,40}$'
  ) is not true then
    return;
  end if;

  update public.app_errors set count = count + 1
    where day = current_date and kind = error_kind and page = error_page
      and place = error_place and version = app_version;
  if found then
    return;
  end if;

  delete from public.app_errors where day < current_date - 90;
  if (select count(*) from public.app_errors where day = current_date) >= 200 then
    return;
  end if;
  insert into public.app_errors (kind, page, place, version)
    values (error_kind, error_page, error_place, app_version)
    on conflict (day, kind, page, place, version) do update set count = public.app_errors.count + 1;
end;
$$;
revoke all on function public.report_error(text, text, text, text) from public, anon, authenticated;
grant execute on function public.report_error(text, text, text, text) to anon, authenticated;
