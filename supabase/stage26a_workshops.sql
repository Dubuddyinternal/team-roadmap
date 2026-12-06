-- =====================================================================
-- STAGE 26a — Workshops: timed sticky-note brainstorms (workshop.js)
--
-- WHAT THIS DOES, in plain words:
--   * workshop_templates  the round plans a workshop starts from. The
--                         Brand & Marketing template is added below for
--                         every team (team_slug null). A team can add its
--                         own later (team admins only).
--   * workshops           one row per session: its team, the space it is
--                         linked to (the space's id in the app), title,
--                         date, facilitator, status draft / live / closed,
--                         and a copy of the rounds (title + minutes).
--   * workshop_sections   the boxes on the board, copied from the template
--                         when the workshop is made, so editing a template
--                         never changes a past session.
--   * workshop_notes      the sticky notes. Anyone in the team can add one;
--                         you edit or delete your own, the facilitator any.
--   * workshop_votes      dot votes (used from phase 2). At most 3 per
--                         person per workshop and 2 on one note, checked
--                         here in the database, not in the browser.
--   * workshop_timer      one row per workshop: the shared timer. It keeps
--                         the END TIME while running (ends_at) and the
--                         seconds left while paused (remaining_seconds), so
--                         every browser shows the same countdown and a
--                         refresh loses nothing.
--   * workshop_now()      the database's clock, so browsers can correct for
--                         their own clock being a little off.
--
-- WHO CAN DO WHAT:
--   read everything ........ anyone in the workshop's team
--   start a workshop ....... editors and above in the team
--   add notes .............. anyone in the team, while the workshop is not closed
--   edit / delete a note ... its author, or the facilitator
--   timer, rounds, sections, rename, close, delete
--                            the facilitator (who made it) or a team admin
--
-- LIVE: the tables are added to Supabase Realtime, so notes and the timer
-- reach everyone within about a second. Realtime keeps the rules above.
--
-- SAFETY: creates new tables, functions and rules only. Changes nothing
-- that exists. Safe to run twice.
-- =====================================================================

begin;

-- ---------------------------------------------------------- tables
create table if not exists public.workshop_templates (
  id          uuid primary key default gen_random_uuid(),
  team_slug   text references public.teams(slug) on update cascade on delete cascade,   -- null = every team
  name        text not null,
  description text not null default '',
  rounds      jsonb not null default '[]'::jsonb,   -- [{title, minutes, note, sections:[{title, prompt, highlight, tags:[..]}]}]
  created_by  uuid default auth.uid() references auth.users(id) on delete set null,
  created_at  timestamptz not null default now()
);

create table if not exists public.workshops (
  id             uuid primary key default gen_random_uuid(),
  team_slug      text not null references public.teams(slug) on update cascade on delete cascade,
  space_id       text not null,                 -- the linked space (its id in the app's spaces list)
  template_id    uuid references public.workshop_templates(id) on delete set null,
  title          text not null check (length(title) between 1 and 200),
  run_on         date not null default current_date,
  facilitator_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  status         text not null default 'live' check (status in ('draft','live','closed')),
  rounds         jsonb not null default '[]'::jsonb,   -- copy of the template's rounds: [{title, minutes, note}]
  created_at     timestamptz not null default now(),
  closed_at      timestamptz
);
create index if not exists workshops_team_idx on public.workshops(team_slug, created_at desc);

create table if not exists public.workshop_sections (
  id          uuid primary key default gen_random_uuid(),
  workshop_id uuid not null references public.workshops(id) on delete cascade,
  round_index int  not null,
  "order"     int  not null default 0,
  title       text not null,
  prompt      text not null default '',
  highlight   boolean not null default false,
  tag_options text[] not null default '{}'
);
create index if not exists workshop_sections_ws_idx on public.workshop_sections(workshop_id, round_index, "order");

create table if not exists public.workshop_notes (
  id          uuid primary key default gen_random_uuid(),
  workshop_id uuid not null references public.workshops(id) on delete cascade,
  section_id  uuid not null references public.workshop_sections(id) on delete cascade,
  author_id   uuid not null default auth.uid() references auth.users(id) on delete cascade,
  text        text not null default '' check (length(text) <= 2000),
  tags        text[] not null default '{}',
  position    double precision not null default 0,   -- order inside the section (fractional, so a move is one update)
  group_id    uuid,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists workshop_notes_ws_idx on public.workshop_notes(workshop_id);
create index if not exists workshop_notes_section_idx on public.workshop_notes(section_id, position);

create table if not exists public.workshop_votes (
  id          uuid primary key default gen_random_uuid(),
  workshop_id uuid not null references public.workshops(id) on delete cascade,
  note_id     uuid not null references public.workshop_notes(id) on delete cascade,
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  slot        int  not null default 1 check (slot in (1,2)),
  created_at  timestamptz not null default now(),
  unique (note_id, user_id, slot)
);
create index if not exists workshop_votes_ws_idx on public.workshop_votes(workshop_id, user_id);

create table if not exists public.workshop_timer (
  workshop_id       uuid primary key references public.workshops(id) on delete cascade,
  round_index       int  not null default 0,
  ends_at           timestamptz,                -- set while running
  remaining_seconds int  not null default 0,    -- used while paused
  running           boolean not null default false,
  updated_at        timestamptz not null default now()
);

-- ---------------------------------------------------------- helpers
create or replace function public.workshop_now() returns timestamptz
language sql stable set search_path = '' as $$ select now() $$;

create or replace function public.workshop_team(w uuid) returns text
language sql stable security definer set search_path = '' as $$
  select x.team_slug from public.workshops x where x.id = w
$$;

-- am I in this workshop's team?
create or replace function public.workshop_member(w uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(public.my_role(public.workshop_team(w)) <> '', false)
$$;

-- am I its facilitator (the person who made it) or a team admin?
create or replace function public.workshop_facilitator(w uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.workshops x where x.id = w and x.facilitator_id = auth.uid())
      or coalesce(public.has_role(public.workshop_team(w), 'admin'), false)
$$;

create or replace function public.workshop_open(w uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.workshops x where x.id = w and x.status <> 'closed')
$$;

-- votes: at most 3 per person per workshop and 2 on one note
create or replace function public.workshop_vote_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.workshop_votes v where v.workshop_id = new.workshop_id and v.user_id = new.user_id) >= 3 then
    raise exception 'You have used all 3 of your votes';
  end if;
  if (select count(*) from public.workshop_votes v where v.note_id = new.note_id and v.user_id = new.user_id) >= 2 then
    raise exception 'At most 2 votes on one note';
  end if;
  if not exists (select 1 from public.workshop_notes n where n.id = new.note_id and n.workshop_id = new.workshop_id) then
    raise exception 'That note is not in this workshop';
  end if;
  return new;
end $$;
drop trigger if exists workshop_votes_limit on public.workshop_votes;
create trigger workshop_votes_limit before insert on public.workshop_votes
  for each row execute function public.workshop_vote_limit();

-- notes: keep updated_at fresh and the note's workshop in step with its section
create or replace function public.workshop_note_touch() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.updated_at := now();
  if new.workshop_id is distinct from (select s.workshop_id from public.workshop_sections s where s.id = new.section_id) then
    raise exception 'That section is not in this workshop';
  end if;
  if tg_op = 'UPDATE' then new.author_id := old.author_id; new.created_at := old.created_at; end if;
  return new;
end $$;
drop trigger if exists workshop_notes_touch on public.workshop_notes;
create trigger workshop_notes_touch before insert or update on public.workshop_notes
  for each row execute function public.workshop_note_touch();

create or replace function public.workshop_timer_touch() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;
drop trigger if exists workshop_timer_touch on public.workshop_timer;
create trigger workshop_timer_touch before insert or update on public.workshop_timer
  for each row execute function public.workshop_timer_touch();

-- ---------------------------------------------------------- rules
alter table public.workshop_templates enable row level security;
alter table public.workshops          enable row level security;
alter table public.workshop_sections  enable row level security;
alter table public.workshop_notes     enable row level security;
alter table public.workshop_votes     enable row level security;
alter table public.workshop_timer     enable row level security;

drop policy if exists wt_read  on public.workshop_templates;
drop policy if exists wt_write on public.workshop_templates;
create policy wt_read  on public.workshop_templates for select to authenticated
  using (team_slug is null or public.my_role(team_slug) <> '');
create policy wt_write on public.workshop_templates for all to authenticated
  using (team_slug is not null and public.has_role(team_slug, 'admin'))
  with check (team_slug is not null and public.has_role(team_slug, 'admin'));

drop policy if exists ws_read   on public.workshops;
drop policy if exists ws_insert on public.workshops;
drop policy if exists ws_update on public.workshops;
drop policy if exists ws_delete on public.workshops;
create policy ws_read   on public.workshops for select to authenticated using (public.my_role(team_slug) <> '');
create policy ws_insert on public.workshops for insert to authenticated
  with check (public.has_role(team_slug, 'editor') and facilitator_id = auth.uid());
create policy ws_update on public.workshops for update to authenticated
  using (public.workshop_facilitator(id)) with check (public.my_role(team_slug) <> '');
create policy ws_delete on public.workshops for delete to authenticated using (public.workshop_facilitator(id));

drop policy if exists wsec_read  on public.workshop_sections;
drop policy if exists wsec_write on public.workshop_sections;
create policy wsec_read  on public.workshop_sections for select to authenticated using (public.workshop_member(workshop_id));
create policy wsec_write on public.workshop_sections for all to authenticated
  using (public.workshop_facilitator(workshop_id)) with check (public.workshop_facilitator(workshop_id));

drop policy if exists wn_read   on public.workshop_notes;
drop policy if exists wn_insert on public.workshop_notes;
drop policy if exists wn_update on public.workshop_notes;
drop policy if exists wn_delete on public.workshop_notes;
create policy wn_read   on public.workshop_notes for select to authenticated using (public.workshop_member(workshop_id));
create policy wn_insert on public.workshop_notes for insert to authenticated
  with check (author_id = auth.uid() and public.workshop_member(workshop_id) and public.workshop_open(workshop_id));
create policy wn_update on public.workshop_notes for update to authenticated
  using ((author_id = auth.uid() or public.workshop_facilitator(workshop_id)) and public.workshop_open(workshop_id))
  with check (public.workshop_member(workshop_id));
create policy wn_delete on public.workshop_notes for delete to authenticated
  using ((author_id = auth.uid() or public.workshop_facilitator(workshop_id)) and public.workshop_open(workshop_id));

-- votes: you see and change only your own (counts are shown once voting closes, phase 2)
drop policy if exists wv_read   on public.workshop_votes;
drop policy if exists wv_insert on public.workshop_votes;
drop policy if exists wv_delete on public.workshop_votes;
create policy wv_read   on public.workshop_votes for select to authenticated using (user_id = auth.uid());
create policy wv_insert on public.workshop_votes for insert to authenticated
  with check (user_id = auth.uid() and public.workshop_member(workshop_id) and public.workshop_open(workshop_id));
create policy wv_delete on public.workshop_votes for delete to authenticated
  using (user_id = auth.uid() and public.workshop_open(workshop_id));

drop policy if exists wtm_read  on public.workshop_timer;
drop policy if exists wtm_write on public.workshop_timer;
create policy wtm_read  on public.workshop_timer for select to authenticated using (public.workshop_member(workshop_id));
create policy wtm_write on public.workshop_timer for all to authenticated
  using (public.workshop_facilitator(workshop_id)) with check (public.workshop_facilitator(workshop_id));

-- ---------------------------------------------------------- live updates
do $$
declare t text;
begin
  foreach t in array array['workshops','workshop_sections','workshop_notes','workshop_timer'] loop
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

-- ---------------------------------------------------------- the Brand & Marketing template (every team)
insert into public.workshop_templates (id, team_slug, name, description, rounds) values (
  '7b1c2a4e-0d5f-4c1a-9a51-b4a7e0c0b001', null, 'Brand & Marketing Workshop',
  '6 rounds plus a welcome and a dot vote, 80 minutes: who we are, how we talk, last year''s marketing, us vs competitors, stories and data to share, and what to do next.',
  $json$[
    {"title":"Welcome","minutes":5,"note":"Facilitator explains how to play","sections":[]},
    {"title":"1 · Who we are","minutes":10,"sections":[
      {"title":"Who we are & our story","prompt":"Why did we start? Who do we serve, and what change do we want to make for them?"},
      {"title":"Our product & key features","prompt":"What does the product do, in plain words? Which features do customers love — and use most?"}]},
    {"title":"2 · How we talk","minutes":10,"sections":[
      {"title":"Our tone of voice","prompt":"3 words for how we sound. Plus: words or tones we never use."},
      {"title":"What we share with users","prompt":"Stories, messages and info we put out openly. What do users hear from us most?"},
      {"title":"What we don't share (and why)","prompt":"What do we keep internal or avoid saying — on purpose or by accident? Should any of it change?"}]},
    {"title":"3 · Marketing look-back","minutes":10,"sections":[
      {"title":"What we're doing in marketing now","prompt":"Channels, campaigns, content, partnerships — everything running today."},
      {"title":"Techniques from last year","prompt":"What did we try? Tag each note: worked, didn't, not sure.","tags":["worked","didn't","not sure"]}]},
    {"title":"4 · Us vs competitors","minutes":15,"sections":[
      {"title":"Our strengths","prompt":"Where we clearly win. Why do customers pick us?"},
      {"title":"Our weaknesses","prompt":"Where we lose users or deals. Be honest."},
      {"title":"Competitor strengths","prompt":"Name the competitor. What do they do better than us?"},
      {"title":"Competitor weaknesses","prompt":"Where do they fall short — gaps we could own?"}]},
    {"title":"5 · Stories & data to share","minutes":10,"sections":[
      {"title":"Product stories we should share","prompt":"Customer wins, before/after journeys, behind-the-build moments, why we built a feature."},
      {"title":"Our team stories","prompt":"Why someone joined, a hard problem we cracked, a fail we learned from, how we work."},
      {"title":"Product data & analytics we could share","prompt":"Usage stats, growth milestones, results users got, benchmarks. Which are safe to make public?"}]},
    {"title":"6 · What we can do next","minutes":15,"sections":[
      {"title":"Start doing","prompt":"New ideas, channels or stories we should try."},
      {"title":"Stop doing","prompt":"What wastes time or blurs our message?"},
      {"title":"Top 3 to act on","prompt":"The 3 most-voted ideas, each with an owner and a date.","highlight":true}]},
    {"title":"Dot vote","minutes":5,"note":"Each person gets 3 votes across all notes","sections":[]}
  ]$json$::jsonb
) on conflict (id) do nothing;

commit;
