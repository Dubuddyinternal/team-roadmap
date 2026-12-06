-- =====================================================================
-- STAGE 26b — Workshops: participants (workshop.js)
-- Run after stage26a_workshops.sql.
--
-- WHAT THIS DOES, in plain words:
--   * workshops.audience   who can open a workshop:
--                            'team'    = everyone in the team (as before; existing workshops keep this)
--                            'invited' = only its participants, the facilitator and team admins
--   * workshop_participants  the people the facilitator invited. Their
--                            avatars show in the workshop's header, and the
--                            facilitator can add or remove people any time.
--   * workshop_invite(w, people)  sends each newly invited person a 🔔
--                            and a pop-up in the app ("You're invited to …").
--                            Only the facilitator (or a team admin) can call
--                            it, and only for people who are participants.
--   * The read rules for workshops, sections, notes and the timer now
--     follow the audience: an 'invited' workshop is hidden from everyone
--     else in the team, in the database itself, not only on the page.
--
-- SAFETY: adds one column (default 'team', so nothing changes for
-- workshops that exist), one table, functions and rules. Deletes nothing.
-- Safe to run twice.
-- =====================================================================

begin;

alter table public.workshops add column if not exists audience text not null default 'team';
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'workshops_audience_check') then
    alter table public.workshops add constraint workshops_audience_check check (audience in ('team','invited'));
  end if;
end $$;

create table if not exists public.workshop_participants (
  workshop_id uuid not null references public.workshops(id) on delete cascade,
  user_id     uuid not null references auth.users(id) on delete cascade,
  added_by    uuid default auth.uid() references auth.users(id) on delete set null,
  created_at  timestamptz not null default now(),
  primary key (workshop_id, user_id)
);
create index if not exists workshop_participants_user_idx on public.workshop_participants(user_id);

-- ---------------------------------------------------------- who can see a workshop
-- in its team, and: open to the team, or I run it, or I'm invited, or I'm a team admin
create or replace function public.workshop_can_see(w uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.workshops x
    where x.id = w
      and public.my_role(x.team_slug) <> ''
      and (x.audience = 'team'
           or x.facilitator_id = auth.uid()
           or public.has_role(x.team_slug, 'admin')
           or exists (select 1 from public.workshop_participants p where p.workshop_id = x.id and p.user_id = auth.uid()))
  )
$$;

-- every rule that used "am I in this workshop's team?" now asks "may I see this workshop?"
create or replace function public.workshop_member(w uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.workshop_can_see(w)
$$;

drop policy if exists ws_read on public.workshops;
create policy ws_read on public.workshops for select to authenticated using (public.workshop_can_see(id));

-- ---------------------------------------------------------- participants rules
alter table public.workshop_participants enable row level security;
drop policy if exists wp_read  on public.workshop_participants;
drop policy if exists wp_write on public.workshop_participants;
create policy wp_read  on public.workshop_participants for select to authenticated
  using (public.workshop_can_see(workshop_id));
-- the facilitator adds and removes people, and only people in the workshop's team
create policy wp_write on public.workshop_participants for all to authenticated
  using (public.workshop_facilitator(workshop_id))
  with check (public.workshop_facilitator(workshop_id)
              and exists (select 1 from public.memberships m
                          where m.team_slug = public.workshop_team(workshop_id) and m.user_id = workshop_participants.user_id));

-- ---------------------------------------------------------- 🔔 the invite
create or replace function public.workshop_invite(w uuid, people uuid[]) returns int
language plpgsql security definer set search_path = '' as $$
declare
  ws public.workshops%rowtype;
  who uuid[];
  me_name text;
begin
  if not public.workshop_facilitator(w) then raise exception 'Only the facilitator can invite people'; end if;
  select * into ws from public.workshops where id = w;
  select coalesce(array_agg(p.user_id), '{}') into who
    from public.workshop_participants p
    where p.workshop_id = w and p.user_id = any(people) and p.user_id <> auth.uid();
  if cardinality(who) = 0 then return 0; end if;
  select coalesce(nullif(pr.profile->>'displayName', ''), pr.name, 'Your facilitator') into me_name
    from public.profiles pr where pr.id = auth.uid();
  -- ref 'wk:<id>': clicking the 🔔 opens the workshop (notifications.js)
  insert into public.team_notifications (team_slug, title, body, audience, recipients, popup, bell, created_by, ref)
  values (ws.team_slug,
          left('🧠 You''re invited: ' || ws.title, 140),
          coalesce(me_name, 'Your facilitator') || ' invited you to a workshop on ' || to_char(ws.run_on, 'FMDD Mon YYYY')
            || '. Click here, or open it from Workshops in the sidebar.',
          'people', who, true, true, auth.uid(), 'wk:' || w::text);
  return cardinality(who);
end $$;
revoke all on function public.workshop_invite(uuid, uuid[]) from public;
grant execute on function public.workshop_invite(uuid, uuid[]) to authenticated;

-- ---------------------------------------------------------- live updates
do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'workshop_participants') then
    alter publication supabase_realtime add table public.workshop_participants;
  end if;
end $$;

commit;
