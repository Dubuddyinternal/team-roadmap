-- =====================================================================
-- STAGE 29a — phone alerts: every 🔔 also reaches the phones of the people it's for
--
-- WHAT THIS DOES, in plain words:
--   * push_subscriptions: one row per phone / browser where someone turned alerts on.
--     People can only add or remove their own device, through push_save / push_drop.
--   * push_keys: the site's own key pair for sending alerts. The Edge Function
--     "push-send" makes it the first time it runs; only the server can read it.
--   * team_notifications.pushed_at: when a 🔔 went out to phones. Everything already
--     there is marked as sent, so nobody gets a flood of old ones.
--   * A new 🔔 wakes push-send at once. Scheduled ones (LMS drops) and anything missed
--     go out within 5 minutes.
--   * push_claim(): the server takes what's due, once, with the devices it goes to:
--     the same people who see it in the bell, never the sender.
--
-- SAFETY: a failed alert can never stop a 🔔 from being saved. Deletes nothing.
-- Needs pg_net and pg_cron (already on). Run after stage12a_lms.sql.
-- =====================================================================
begin;

create table if not exists public.push_subscriptions (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  -- only the phone makers' own alert services, so the server can't be pointed anywhere else
  endpoint   text not null unique check (length(endpoint) <= 1000 and endpoint ~
             '^https://(fcm\.googleapis\.com|web\.push\.apple\.com|[a-z0-9-]+\.push\.services\.mozilla\.com|[a-z0-9.-]+\.notify\.windows\.com)/'),
  p256dh     text not null check (length(p256dh) between 80 and 100),
  auth       text not null check (length(auth) between 16 and 40),
  device     text not null default '' check (length(device) <= 300),
  created_at timestamptz not null default now()
);
create index if not exists push_subscriptions_user_idx on public.push_subscriptions(user_id);
alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from anon, authenticated;
grant select, insert, update, delete on public.push_subscriptions to service_role;

create table if not exists public.push_keys (
  id int primary key default 1 check (id = 1), public_key text not null, private_key text not null
);
alter table public.push_keys enable row level security;
revoke all on public.push_keys from anon, authenticated;
grant select, insert on public.push_keys to service_role;

-- this device's alerts now belong to whoever is signed in on it
create or replace function public.push_save(p_endpoint text, p_p256dh text, p_auth text, p_device text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first.'; end if;
  insert into public.push_subscriptions as s (user_id, endpoint, p256dh, auth, device)
  values (auth.uid(), p_endpoint, p_p256dh, p_auth, left(coalesce(p_device, ''), 300))
  on conflict (endpoint) do update set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth, device = excluded.device;
  delete from public.push_subscriptions where id in (   -- the 10 newest devices per person
    select id from public.push_subscriptions where user_id = auth.uid() order by created_at desc offset 10);
end $$;
create or replace function public.push_drop(p_endpoint text) returns void
language sql security definer set search_path = '' as $$
  delete from public.push_subscriptions where endpoint = p_endpoint and user_id = auth.uid()
$$;
revoke execute on function public.push_save(text, text, text, text), public.push_drop(text) from public, anon;
grant execute on function public.push_save(text, text, text, text), public.push_drop(text) to authenticated;

do $$ begin   -- only the first time: everything so far counts as sent
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'team_notifications' and column_name = 'pushed_at') then
    alter table public.team_notifications add column pushed_at timestamptz;
    update public.team_notifications set pushed_at = now() where starts_at <= now();
  end if;
end $$;
create index if not exists team_notifications_to_push_idx on public.team_notifications(starts_at) where pushed_at is null;

create or replace function public.push_claim()
returns table (notification_id uuid, team_slug text, title text, body text, endpoint text, p256dh text, auth text)
language sql security definer set search_path = '' as $$
  with due as (
    update public.team_notifications n set pushed_at = now()
    where n.pushed_at is null and n.starts_at <= now() and n.starts_at > now() - interval '1 day'
      and not n.stopped and (n.bell or n.popup)
    returning n.*)
  select d.id, d.team_slug, d.title, d.body, s.endpoint, s.p256dh, s.auth
  from due d join public.push_subscriptions s on s.user_id is distinct from d.created_by
  join public.profiles p on p.id = s.user_id
  where case when d.audience = 'team' then exists (select 1 from public.memberships m where m.team_slug = d.team_slug and m.user_id = s.user_id)
             else s.user_id = any(d.recipients) and (p.is_super or exists (select 1 from public.memberships m where m.team_slug = d.team_slug and m.user_id = s.user_id)) end
$$;
revoke execute on function public.push_claim() from public, anon, authenticated;
grant execute on function public.push_claim() to service_role;

create or replace function public.push_wake() returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform net.http_post(
    url     := 'https://bzhnzrmnbphkcasvrsnc.supabase.co/functions/v1/push-send',
    headers := '{"Content-Type":"application/json"}'::jsonb, body := '{}'::jsonb, timeout_milliseconds := 30000);
exception when others then null;   -- an alert that can't go must never stop the 🔔
end $$;
create or replace function public.push_on_notification() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from fresh where starts_at <= now() and pushed_at is null and (bell or popup)) then perform public.push_wake(); end if;
  return null;
end $$;
create or replace function public.push_tick() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.team_notifications where pushed_at is null and starts_at <= now() and starts_at > now() - interval '1 day'
             and not stopped and (bell or popup)) then perform public.push_wake(); end if;
end $$;
revoke execute on function public.push_wake(), public.push_on_notification(), public.push_tick() from public, anon, authenticated;

drop trigger if exists push_on_notification on public.team_notifications;
create trigger push_on_notification after insert on public.team_notifications
  referencing new table as fresh for each statement execute function public.push_on_notification();

select cron.schedule('push-tick', '*/5 * * * *', 'select public.push_tick()');
commit;
