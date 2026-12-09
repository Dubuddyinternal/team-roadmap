-- =====================================================================
-- STAGE 26e — Workshops: the "Setting our OKRs" template (workshop.js)
-- Run after stage26a_workshops.sql. Optional: the app already offers this
-- template without it; this keeps the database copy in step with workshop.js.
--
-- Rounds: Welcome · Look back · Objectives · Dot vote · Key results ·
-- How we'll get there · Final OKRs & owners (75 min).
--
-- SAFETY: adds one template row. Deletes nothing. Safe to run twice.
-- =====================================================================

begin;

insert into public.workshop_templates (id, team_slug, name, description, rounds) values (
  '7b1c2a4e-0d5f-4c1a-9a51-b4a7e0c0b003', null, 'Setting our OKRs',
  'Look back at last quarter, pick the objectives that matter most, write measurable key results, then give each one an owner. 75 minutes.',
  $json$[
  {
    "title": "Welcome",
    "minutes": 5,
    "note": "Facilitator explains OKRs: an Objective is where we want to be (inspiring, no numbers); Key Results are 2–4 numbers that prove we got there.",
    "sections": []
  },
  {
    "title": "1 · Look back",
    "minutes": 10,
    "note": "How did last quarter's OKRs go?",
    "sections": [
      {
        "title": "What we hit",
        "prompt": "Key results we reached or beat. What made them work?"
      },
      {
        "title": "What we missed",
        "prompt": "Key results we fell short on. By how much?"
      },
      {
        "title": "Why — what we learned",
        "prompt": "What got in the way, and what would we do differently?"
      }
    ]
  },
  {
    "title": "2 · Objectives",
    "minutes": 10,
    "note": "Where do we want to be by the end of this quarter?",
    "sections": [
      {
        "title": "Objective ideas",
        "prompt": "One objective per note. Short, inspiring, no numbers — e.g. “Become the go-to app for CUET prep”."
      },
      {
        "title": "What matters most right now",
        "prompt": "Our biggest problems or chances this quarter. An objective should move one of these."
      }
    ]
  },
  {
    "title": "Dot vote",
    "minutes": 5,
    "note": "Each person gets 3 votes on the objective ideas. The top 3 go forward.",
    "sections": []
  },
  {
    "title": "3 · Key results",
    "minutes": 15,
    "note": "For each of the top 3 objectives: how will we know we got there? Numbers only.",
    "sections": [
      {
        "title": "Key results for Objective 1",
        "prompt": "2–4 measurable results, from X to Y — e.g. “Paid users from 2,000 to 5,000”."
      },
      {
        "title": "Key results for Objective 2",
        "prompt": "2–4 measurable results, from X to Y."
      },
      {
        "title": "Key results for Objective 3",
        "prompt": "2–4 measurable results, from X to Y."
      }
    ]
  },
  {
    "title": "4 · How we'll get there",
    "minutes": 15,
    "sections": [
      {
        "title": "Initiatives",
        "prompt": "The projects and tasks that will move the key results. Tag which department.",
        "tags": [
          "Marketing",
          "Product",
          "ECC",
          "Team",
          "Processes"
        ]
      },
      {
        "title": "Risks & dependencies",
        "prompt": "What could stop us? Who do we need help from?"
      }
    ]
  },
  {
    "title": "5 · Final OKRs & owners",
    "minutes": 15,
    "sections": [
      {
        "title": "Our final OKRs",
        "prompt": "Each objective with its key results, written cleanly — ready to put in the OKRs tab.",
        "highlight": true
      },
      {
        "title": "Owners & check-in dates",
        "prompt": "One owner per key result, and when we check progress (e.g. every Monday).",
        "highlight": true
      }
    ]
  }
]$json$::jsonb
) on conflict (id) do nothing;

commit;
