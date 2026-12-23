-- =====================================================================
-- STAGE 28a — Slack → To-do: an inbox for cards made outside the site
--
-- Only for My To-do and the Thoughts warehouse: cards for the team's boards go straight
-- into team_data, whose saves already combine several people's changes.
--
-- WHAT THIS DOES, in plain words:
--   * todo_inbox: one row per card made by tagging the bot in Slack
--     (Edge Function "slack-todo"). The site moves it onto the person's
--     board the next time their To-do is open, then stamps taken_at.
--     It is not written straight into my_todos, because an open browser tab
--     saves the whole plan and would wipe a card added behind its back.
--   * You can read your own waiting cards, and those of people you share
--     Our To-do with (same rule as my_todos, stage20b). Only the server adds.
--
-- SAFETY: one new table and its rules. Changes and deletes nothing else.
-- Run after stage20b_our_todos.sql.
-- =====================================================================
begin;
create table if not exists public.todo_inbox (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  team_slug  text not null references public.teams(slug) on update cascade on delete cascade,
  source_id  text not null unique,            -- channel:message:n, so a Slack retry can't make the card twice
  task       jsonb not null,                  -- { title, day, tag, note } or { thought: kind, title }
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  taken_at   timestamptz                      -- when it reached the board
);
create index if not exists todo_inbox_waiting_idx on public.todo_inbox(user_id, team_slug) where taken_at is null;
alter table public.todo_inbox enable row level security;
revoke all on public.todo_inbox from anon, authenticated;
grant select on public.todo_inbox to authenticated;
grant update (taken_at) on public.todo_inbox to authenticated;
grant select, insert, update, delete on public.todo_inbox to service_role;

drop policy if exists "inbox read" on public.todo_inbox;
create policy "inbox read" on public.todo_inbox for select to authenticated
  using (user_id = auth.uid() or public.todo_shares_with(user_id, team_slug));
drop policy if exists "inbox take" on public.todo_inbox;
create policy "inbox take" on public.todo_inbox for update to authenticated
  using (user_id = auth.uid() or public.todo_shares_with(user_id, team_slug))
  with check (user_id = auth.uid() or public.todo_shares_with(user_id, team_slug));
commit;
