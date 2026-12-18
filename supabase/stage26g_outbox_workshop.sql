-- =====================================================================
-- STAGE 26g — Workshops: the "Out-of-the-box thinking" template (workshop.js)
-- Run after stage26a_workshops.sql. Optional: the app already offers this
-- template without it; this keeps the database copy in step with workshop.js.
--
-- Rounds: Welcome · The challenge · Warm-up: break the box · Question the assumptions · Flip it · Borrow from other worlds · SCAMPER · Go wild · Dot vote · What we'll try (75 min).
--
-- SAFETY: adds one template row. Deletes nothing. Safe to run twice.
-- =====================================================================

begin;

insert into public.workshop_templates (id, team_slug, name, description, rounds) values (
  '7b1c2a4e-0d5f-4c1a-9a51-b4a7e0c0b004', null, 'Out-of-the-box thinking',
  'Take one real problem and attack it from new angles: question the assumptions, flip it, borrow from other worlds, SCAMPER it, go wild, then vote and pick experiments. 75 minutes.',
  $json$[
  {
    "title": "Welcome",
    "minutes": 5,
    "note": "Facilitator explains the rules: no idea is too wild, more ideas beat better ideas, build on others (“yes, and…”), and nobody judges until the vote.",
    "sections": []
  },
  {
    "title": "1 · The challenge",
    "minutes": 5,
    "note": "One real problem for the whole workshop",
    "sections": [
      {
        "title": "Our problem, in one line",
        "prompt": "Start with “How might we…?” e.g. “How might we get 10,000 more CUET students to try DU Buddy?” The facilitator writes it first.",
        "highlight": true
      },
      {
        "title": "What we usually do",
        "prompt": "The obvious answers we always reach for. Get them out of your head so we can go past them."
      }
    ]
  },
  {
    "title": "2 · Warm-up: break the box",
    "minutes": 5,
    "note": "Quick, silly and fast. Quantity wins.",
    "sections": [
      {
        "title": "Unusual uses for a pen",
        "prompt": "As many uses as you can in 5 minutes: one per note. The weirder the better."
      }
    ]
  },
  {
    "title": "3 · Question the assumptions",
    "minutes": 10,
    "note": "Every box is made of rules nobody checks",
    "sections": [
      {
        "title": "Rules we take for granted",
        "prompt": "What does everyone “know” about this problem, our students or our market? e.g. “Students only prepare in the last 3 months.”"
      },
      {
        "title": "What if it weren't true?",
        "prompt": "Pick a rule and break it. What could we do if the opposite were true?"
      }
    ]
  },
  {
    "title": "4 · Flip it",
    "minutes": 10,
    "note": "Reverse brainstorming: solve the opposite problem, then turn it around",
    "sections": [
      {
        "title": "How could we make it worse?",
        "prompt": "The worst ideas you can think of: how would we make sure this problem never gets solved?"
      },
      {
        "title": "Flip each one into an idea",
        "prompt": "Take a bad idea and reverse it. “Hide the free mock” → “Put the free mock on every screen.”"
      }
    ]
  },
  {
    "title": "5 · Borrow from other worlds",
    "minutes": 10,
    "note": "Change who's looking at the problem",
    "sections": [
      {
        "title": "How would they solve it?",
        "prompt": "Pick one: Netflix, Zomato, a mobile game, a kirana shop, a favourite teacher, a 10-year-old, our toughest competitor. Name them on the note."
      },
      {
        "title": "Ideas we can steal",
        "prompt": "What could we copy, adapt or mix into our own product or marketing?"
      }
    ]
  },
  {
    "title": "6 · SCAMPER",
    "minutes": 10,
    "note": "Push an existing thing (a feature, a post, a campaign) through each question",
    "sections": [
      {
        "title": "Substitute or Combine",
        "prompt": "What could we swap out? What two things could we join that nobody has joined?"
      },
      {
        "title": "Adapt or Modify",
        "prompt": "What works somewhere else that we could adapt? What could we make bigger, smaller, faster?"
      },
      {
        "title": "Put to another use",
        "prompt": "Who else could use what we already have? What else could it do?"
      },
      {
        "title": "Eliminate or Reverse",
        "prompt": "What could we drop completely? What if we did the steps in the opposite order?"
      }
    ]
  },
  {
    "title": "7 · Go wild",
    "minutes": 5,
    "note": "No limits for five minutes",
    "sections": [
      {
        "title": "If we had ₹0",
        "prompt": "How would we solve it with no money at all?"
      },
      {
        "title": "If we had ₹1 crore",
        "prompt": "And with all the money in the world?"
      },
      {
        "title": "The craziest idea",
        "prompt": "The idea that would get us laughed at. Write it anyway."
      }
    ]
  },
  {
    "title": "Dot vote",
    "minutes": 5,
    "note": "Each person gets 3 votes across all the notes. Vote for the ideas that are new, not just safe.",
    "sections": []
  },
  {
    "title": "8 · What we'll try",
    "minutes": 10,
    "note": "Turn the best ideas into small experiments",
    "sections": [
      {
        "title": "Small experiments",
        "prompt": "A test we can run in a week or two: what we'll try, how we'll know it worked."
      },
      {
        "title": "Wild but worth keeping",
        "prompt": "Too big for now, too good to lose. Park them here."
      },
      {
        "title": "✅ Yes, we're doing this",
        "prompt": "After the vote, move the winning cards here — then give each an owner and a date.",
        "highlight": true
      }
    ]
  }
]$json$::jsonb
) on conflict (id) do nothing;

commit;
