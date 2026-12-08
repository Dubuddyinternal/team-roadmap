-- =====================================================================
-- STAGE 27b — 📇 User conversations as a spreadsheet: the team's own
-- columns (user-talks.js). Run after stage27_user_talks.sql.
--
-- WHAT THIS DOES, in plain words:
--   * user_talks.answers   the answers in the columns the team adds itself
--                          (its own questions: "Which app do they use now?",
--                          "Would they pay?"…), one value per column.
--                          Which columns there are is saved with the
--                          Marketing space, like Our messaging.
--   * A new row can start with an empty name, so you can add a row and
--     type straight into its cells.
--
-- SAFETY: adds one column (empty for rows that exist) and loosens one
-- check. Deletes nothing. Safe to run twice.
-- =====================================================================

begin;

alter table public.user_talks add column if not exists answers jsonb not null default '{}'::jsonb;

alter table public.user_talks drop constraint if exists user_talks_user_name_check;
alter table public.user_talks add constraint user_talks_user_name_check check (char_length(user_name) <= 120);

commit;
