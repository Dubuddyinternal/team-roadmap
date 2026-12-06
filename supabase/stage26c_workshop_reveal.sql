-- =====================================================================
-- STAGE 26c — Workshops: reveal cards, change the facilitator (workshop.js)
-- Run after stage26a_workshops.sql (and 26b).
--
-- WHAT THIS DOES, in plain words:
--   * workshops.show_all   false = each person sees only their OWN cards;
--                          the facilitator sees everyone's and can reveal
--                          them to all with one click (show_all = true).
--                          Existing workshops keep true (everyone sees all).
--     This is checked in the database: until the reveal, other people's
--     cards are not sent to your browser at all, live updates included.
--   * Changing the facilitator: the facilitator (or a team admin) can hand
--     the workshop to someone else in the team. The database refuses a
--     facilitator who isn't in the workshop's team.
--
-- SAFETY: adds one column (default true, so nothing changes for workshops
-- that exist), one function, one trigger and replaces the notes read rule.
-- Deletes nothing. Safe to run twice.
-- =====================================================================

begin;

alter table public.workshops add column if not exists show_all boolean not null default true;

create or replace function public.workshop_shows_all(w uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select x.show_all from public.workshops x where x.id = w), false)
$$;

-- notes: your own always; everyone's once revealed; the facilitator always sees all
drop policy if exists wn_read on public.workshop_notes;
create policy wn_read on public.workshop_notes for select to authenticated
  using (public.workshop_member(workshop_id)
         and (author_id = auth.uid() or public.workshop_facilitator(workshop_id) or public.workshop_shows_all(workshop_id)));

-- a new facilitator must be in the workshop's team
create or replace function public.workshop_check_facilitator() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.facilitator_id is distinct from old.facilitator_id
     and not exists (select 1 from public.memberships m where m.team_slug = new.team_slug and m.user_id = new.facilitator_id) then
    raise exception 'The new facilitator must be in this team';
  end if;
  return new;
end $$;
drop trigger if exists workshops_check_facilitator on public.workshops;
create trigger workshops_check_facilitator before update on public.workshops
  for each row execute function public.workshop_check_facilitator();

commit;
