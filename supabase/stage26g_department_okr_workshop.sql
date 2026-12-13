-- =====================================================================
-- STAGE 26g — Workshops: the "15 days OKR workshop" template (workshop.js)
-- Run after stage26a_workshops.sql. Optional: the app already offers this
-- template without it; this keeps the database copy in step with workshop.js.
--
-- It starts with only the welcome. The facilitator adds each department
-- (Marketing, Product, …) from the workshop page with ＋ Add department;
-- every department gets: What worked · What didn't work · What we'll do
-- next quarter · ✅ Yes, we're doing this. Nothing new in the database is
-- needed for that: departments are rounds in workshops.rounds and boxes in
-- workshop_sections, which the facilitator can already change.
--
-- SAFETY: adds one template row. Deletes nothing. Safe to run twice.
-- =====================================================================

begin;

insert into public.workshop_templates (id, team_slug, name, description, rounds) values (
  '7b1c2a4e-0d5f-4c1a-9a51-b4a7e0c0b004', null, '15 days OKR workshop',
  'Department by department: what worked, what didn''t, and what we''ll do next quarter, with 👍 votes on every card. Add each department (Marketing, Product, …) from the workshop page with ＋ Add department.',
  $json$[
  {
    "title": "Welcome",
    "minutes": 5,
    "adds": "dept",
    "note": "One department at a time: what worked, what didn't work, and what we'll do next quarter. Then everyone 👍 votes, and the winning cards go into “✅ Yes, we're doing this”.",
    "sections": []
  }
]$json$::jsonb
) on conflict (id) do update set name = excluded.name, description = excluded.description, rounds = excluded.rounds;

commit;
