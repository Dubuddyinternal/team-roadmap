-- =====================================================================
-- STAGE 27 — Marketing → 📇 User conversations (user-talks.js)
--
-- WHAT THIS DOES, in plain words:
--   * user_talks   one row per conversation someone in the team had with a
--                  user (student, parent, teacher…): when, who, their
--                  contact, exam, channel, what they said, tags, and a
--                  follow-up that can be ticked done.
--                  Each row belongs to a team and to the Marketing space it
--                  was logged in.
--   * Who can do what (checked here, in the database):
--       read and add          anyone in the team
--       change a row          whoever logged it, or anyone who can edit in the team
--       delete a row          whoever logged it, or a team admin
--   * Live updates: rows logged by others show up without a refresh.
--
-- SAFETY: adds one table, its rules and an index. Deletes nothing.
-- Safe to run twice.
-- =====================================================================

begin;

create table if not exists public.user_talks (
  id           uuid primary key default gen_random_uuid(),
  team_slug    text not null,
  space_id     text not null,
  talked_on    date not null default current_date,
  user_name    text not null check (char_length(user_name) between 1 and 120),
  contact      text not null default '' check (char_length(contact) <= 160),
  who          text not null default 'Student' check (char_length(who) <= 40),
  exam         text not null default '' check (char_length(exam) <= 80),
  channel      text not null default 'Call' check (char_length(channel) <= 40),
  said         text not null default '' check (char_length(said) <= 5000),
  tags         text[] not null default '{}',
  follow_up    text not null default '' check (char_length(follow_up) <= 1000),
  follow_done  boolean not null default false,
  talked_by    uuid default auth.uid() references auth.users(id) on delete set null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists user_talks_space_idx on public.user_talks(team_slug, space_id, talked_on desc);

create or replace function public.user_talks_touch() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;
drop trigger if exists user_talks_touch on public.user_talks;
create trigger user_talks_touch before update on public.user_talks
  for each row execute function public.user_talks_touch();

alter table public.user_talks enable row level security;
drop policy if exists ut_read   on public.user_talks;
drop policy if exists ut_insert on public.user_talks;
drop policy if exists ut_update on public.user_talks;
drop policy if exists ut_delete on public.user_talks;
create policy ut_read on public.user_talks for select to authenticated
  using (public.has_role(team_slug, 'viewer'));
create policy ut_insert on public.user_talks for insert to authenticated
  with check (public.has_role(team_slug, 'viewer') and talked_by = auth.uid());
create policy ut_update on public.user_talks for update to authenticated
  using (talked_by = auth.uid() or public.has_role(team_slug, 'editor'))
  with check (public.has_role(team_slug, 'viewer'));
create policy ut_delete on public.user_talks for delete to authenticated
  using (talked_by = auth.uid() or public.has_role(team_slug, 'admin'));

do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'user_talks') then
    alter publication supabase_realtime add table public.user_talks;
  end if;
end $$;

commit;
