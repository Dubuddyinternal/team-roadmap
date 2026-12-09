-- =====================================================================
-- STAGE 26f — Workshops: 👍 a vote on every card (workshop.js)
-- Run after stage26a_workshops.sql.
--
-- Before: votes were dot votes — 3 per person per workshop, and each
-- person could see only their own.
-- Now: everyone in the workshop can give one 👍 to any card (as many
-- cards as they like), take it back, and everyone sees the counts and
-- who voted, live.
--
-- SAFETY: changes one trigger function and one read rule, and turns on
-- live updates for workshop_votes. Deletes nothing. Safe to run twice.
-- =====================================================================

begin;

-- one vote per person per card; no limit across cards
create or replace function public.workshop_vote_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.workshop_votes v where v.note_id = new.note_id and v.user_id = new.user_id) then
    raise exception 'You already voted for this card';
  end if;
  if not exists (select 1 from public.workshop_notes n where n.id = new.note_id and n.workshop_id = new.workshop_id) then
    raise exception 'That note is not in this workshop';
  end if;
  return new;
end $$;

-- everyone in the workshop sees the votes (still: you add and remove only your own)
drop policy if exists wv_read on public.workshop_votes;
create policy wv_read on public.workshop_votes for select to authenticated
  using (public.workshop_member(workshop_id));

-- live updates
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'workshop_votes') then
    alter publication supabase_realtime add table public.workshop_votes;
  end if;
end $$;

commit;
