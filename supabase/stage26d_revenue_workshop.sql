-- =====================================================================
-- STAGE 26d — Workshops: the "How to increase revenue" template (workshop.js)
-- Run after stage26a_workshops.sql. Optional: the app already offers this
-- template without it; this keeps the database copy in step with workshop.js.
--
-- Rounds: Welcome · Marketing · Product · Top ideas to act on (45 min).
-- Marketing and Product each have three boxes: what can be done,
-- what is already done, what is in process.
--
-- SAFETY: adds one template row. Deletes nothing. Safe to run twice.
-- =====================================================================

begin;

insert into public.workshop_templates (id, team_slug, name, description, rounds) values (
  '7b1c2a4e-0d5f-4c1a-9a51-b4a7e0c0b002', null, 'How to increase revenue',
  'Marketing and Product, each in three boxes: what can be done, what''s already done, what''s in process. Then the top ideas to act on.',
  $json$[
  {
    "title": "Welcome",
    "minutes": 5,
    "note": "Facilitator explains how to play",
    "sections": []
  },
  {
    "title": "1 · Marketing",
    "minutes": 15,
    "note": "What can we do in marketing to increase revenue?",
    "sections": [
      {
        "title": "What can be done",
        "prompt": "New ideas in marketing that could bring in more revenue. One idea per note."
      },
      {
        "title": "What's already done",
        "prompt": "What we've already done in marketing for revenue. Did it work?"
      },
      {
        "title": "What's in process",
        "prompt": "What's being worked on in marketing right now. Who owns it?"
      }
    ]
  },
  {
    "title": "2 · Product",
    "minutes": 15,
    "note": "What can we do in the product to increase revenue?",
    "sections": [
      {
        "title": "What can be done",
        "prompt": "New ideas in the product that could bring in more revenue. One idea per note."
      },
      {
        "title": "What's already done",
        "prompt": "What we've already done in the product for revenue. Did it work?"
      },
      {
        "title": "What's in process",
        "prompt": "What's being worked on in the product right now. Who owns it?"
      }
    ]
  },
  {
    "title": "3 · Top ideas to act on",
    "minutes": 10,
    "sections": [
      {
        "title": "Top 3 in marketing",
        "prompt": "The best marketing ideas, each with an owner and a date.",
        "highlight": true
      },
      {
        "title": "Top 3 in product",
        "prompt": "The best product ideas, each with an owner and a date.",
        "highlight": true
      }
    ]
  }
]$json$::jsonb
) on conflict (id) do nothing;

commit;
