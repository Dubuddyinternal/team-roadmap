# Workshops: handover notes

A **WORKSHOPS** section in the sidebar, under Spaces. A team runs a timed sticky-note brainstorm together on one board. Four templates:

- **Brand & Marketing Workshop**: a welcome, 6 rounds and a dot vote, 80 minutes in all.
- **How to increase revenue**: a welcome, then **Marketing** and **Product**, each with three boxes (What can be done · What's already done · What's in process), then **Top ideas to act on** (top 3 in marketing, top 3 in product). 45 minutes.
- **Setting our OKRs**: look back, objectives, dot vote, key results, initiatives, final OKRs and owners. 75 minutes.
- **15 days OKR workshop**: starts with only a welcome. The facilitator adds departments one by one from the workshop page (see below).

## Departments (15 days OKR workshop)

| Where | What |
|---|---|
| Workshop page → **＋ Add department** (the big dashed box under the last round, and the **＋ Department** chip next to the round chips) | Facilitator only. Type a name or click a suggestion (Marketing, Product, Engineering… plus your spaces' names), set the minutes (15 by default). It goes at the end of the board and reaches everyone live. |
| Each department | Four boxes: **What worked** · **What didn't work** · **What we'll do next quarter** · **✅ Yes, we're doing this**. Everyone adds cards and 👍 votes; the ✅ button on a card moves it into the last box. Departments are numbered on screen (1 · Marketing, 2 · Product…). |
| **⋯** on a department's title | Rename (the box prompts follow the new name), change minutes, or remove it with its cards. Removing one renumbers the rest and keeps the timer on the right round. |

How it's stored: a department is a round with `kind:"dept"` in `workshops.rounds` plus its four `workshop_sections`. The welcome round carries `adds:"dept"`, which is what shows the ＋ button (so it stays even if every department is removed). No new SQL is needed; `supabase/stage26g_department_okr_workshop.sql` only puts the template in the database too (optional). In `workshop.js`: `DEPT_WS`, `openAddDept`, `addDept`, `deptMenu`, `removeDept`, `roundTitle`.

This is **phase 1** of the spec (*Brand Workshop tab for DU Buddy spaces*, 6 Dec 2026): run a workshop.

## Before it works: run the SQL once

Run `supabase/stage26a_workshops.sql` in the Supabase SQL editor. It only adds things and is safe to run twice. Until it has run, the sidebar shows **＋ New workshop**, and starting one says "Workshops aren't set up in the database yet".

Then run `supabase/stage26b_workshop_participants.sql` for **participants** (who's invited, invited-only workshops, the 🔔 invite). Until it has run, new workshops are open to the whole team and inviting people says so.

`supabase/stage26d_revenue_workshop.sql` is optional: it only puts the revenue template in the database too. The app offers it either way.

Then run `supabase/stage26c_workshop_reveal.sql` for **own cards / all cards** and **Change facilitator**. Until it has run, everyone sees all cards.

## Own cards or all cards, and changing the facilitator

| Where | What |
|---|---|
| ＋ New workshop → **Cards** | **Each person sees only their own** (the default) or **Everyone sees all cards**. |
| Workshop header → **🙋 My cards / 👀 All cards** tabs | Everyone can switch to My cards. **All cards** shows 🔒 and is greyed out for participants until the facilitator shows them; then it opens for everyone (they get a message and switch to it). The facilitator always sees all. |
| Facilitator → **👀 Show all cards to everyone** / **🙈 Hide others' cards** | Next to the tabs. Hiding again takes everyone back to their own cards. |
| Facilitator → **Change** next to their name (also ⋯ → 🎤 Change facilitator) | Hand the workshop to someone else in the team. The old facilitator stays in as a participant. Only the new facilitator controls the timer, rounds, participants and cards after that. |

Own cards is enforced by the database: until the facilitator shows all cards, other people's cards are never sent to a participant's browser, live updates included. While hidden, participants see "–" instead of other people's note counts.

## Participants and seeing each person's responses

| Where | What |
|---|---|
| ＋ New workshop → **Participants** | Tick people from the team (search, Select all, Clear). Choose **Only people I invite** (hidden from everyone else, enforced by the database) or **Whole team can join**. Everyone ticked gets a 🔔 and a pop-up; clicking it opens the workshop. |
| Workshop header → **👥 Participants** (also in ⋯) | The facilitator adds or removes people, or switches between invited-only and whole team. Only newly added people get a 🔔. |
| Workshop header → people row | Everyone in the workshop (host, invited, and anyone else who wrote a note), how many notes each has written, and a green dot on whoever has the workshop open right now. **Click a person** to fade everyone else's notes and outline theirs; **Show everyone** goes back. |
| Workshop header → **📋 Responses** | Each person's notes, one card per person, grouped by round and box, with tags. People with no notes yet are listed at the bottom. **Show on board** jumps to that person's notes. **⬇ Download CSV** gives every note with person, round, box, text, tags and time (opens in Excel or Google Sheets). |

## What's in phase 1

| Where | What |
|---|---|
| Sidebar → **Workshops** | The 5 most relevant workshops. A pulsing dot means its timer is running now. **＋ New workshop** (team editors and above) and **View all workshops**. |
| ＋ New workshop | Pick the template, title, **linked space** (defaults to the first space with "Marketing" in its name) and date, then **Start workshop**. It opens straight away. |
| Workshop page | Title, date, facilitator, linked space (click to open it), note count. **🔗 Copy link** gives a link (`?wk=<id>`) that opens the workshop for anyone in the team. **🖥 Present** hides the side menu and top bar for screen-sharing. **⋯** (facilitator) renames or deletes it. |
| Board | One row per round, its sections side by side, the prompt under each title. "Top 3 to act on" is highlighted. |
| Sticky notes | **＋ Add note** or double-click an empty spot. Enter saves, Shift+Enter adds a line, Esc cancels. Each note shows its author's avatar. Drag a note within a section or into another one. You edit, move or delete your own; the facilitator can change any. "Techniques from last year" notes take one tag: worked, didn't, not sure. |
| Timer | Pinned top right while you scroll. Round chips show each round's minutes. The facilitator picks a round, then **Start / Pause**, **+1 min**, **Reset**. The active round is outlined, and starting a round scrolls everyone to it. At zero: a soft chime, red time, "Time's up! Share out." |
| Live | Notes, moves, tags, the timer and renames reach everyone in about a second (Supabase Realtime). While someone types in a note, others see their avatar and "typing…" on it and can't edit it until they finish. |

## Who can do what (checked by the database, not just the page)

| Action | Who |
|---|---|
| See workshops and notes | Anyone in the team, or for an invited-only workshop: its participants, the facilitator and team admins |
| Invite or remove people | The facilitator or a team admin |
| Start a workshop | Editors and above |
| Add notes | Anyone in the team, until the workshop is closed |
| Edit, move, tag or delete a note | Its author, or the facilitator |
| Timer, rename, delete the workshop | The facilitator (who started it) or a **team** admin |

The spec says "the creator, or a **space** admin". Space roles live in the app's saved JSON (team_data), which the database can't read, so for now the database lets **team** admins act as facilitator. Changing that means moving space roles into a table.

## How the timer stays in step

`workshop_timer` keeps the **end time** while running (`ends_at`) and the **seconds left** while paused (`remaining_seconds`). Every browser shows `max(0, ends_at − server now)`, redrawn every 250 ms, so a refresh or a late joiner sees the same countdown. On connect each browser reads the database clock (`workshop_now()`) and corrects for its own clock being off.

## Where things live

| Part | Where |
|---|---|
| Board, notes, timer, live sync, New workshop dialog | `workshop.js` (`window.WK`), drawn in a shadow root |
| Sidebar section, routing, View all, boot | `index.html`: search for `workshopSidebar`, `workshopOpts`, `renderContentWorkshop`, `view==="workshop"` |
| Database | `supabase/stage26c_workshop_reveal.sql`: `workshops.show_all`, the notes read rule, the new-facilitator check. `supabase/stage26b_workshop_participants.sql`: `workshops.audience`, `workshop_participants`, `workshop_invite()` (the 🔔, `ref` = `wk:<id>`, opened by `notifications.js`). `supabase/stage26a_workshops.sql`: `workshop_templates`, `workshops`, `workshop_sections`, `workshop_notes`, `workshop_votes`, `workshop_timer`, their rules, Realtime, and the Brand & Marketing template |
| The templates | In the SQL (Brand: row id `7b1c2a4e-…b001` in stage26a; Revenue: `…b002` in stage26d; OKRs: `…b003` in stage26e; 15 days OKR: `…b004` in stage26g; shared by every team) and as copies at the top of `workshop.js` (`BRAND`, `REVENUE`, `OKRS_WS`, `DEPT_WS`), used when the table can't be read or the row isn't there. Keep them in step. |

Templates are copied into a workshop when it starts (`workshops.rounds` and `workshop_sections`), so editing a template never changes a past session.

## Not built yet

- **Phase 2, decide:** dot voting (`workshop_votes` and its 3-per-person, 2-per-note limit are already in the database), quiet writing (blur others' notes while the timer runs), grouping notes, lock a round, reveal.
- **Phase 3, act:** Close workshop with its preview, tasks to Timeline and Our To-do, agreement items to Our agreement, content backlog to Social Media → Schedule, read-only past sessions, PDF / image export, custom templates.

## Open questions from the spec

- **Real-time service:** answered. The app already uses Supabase Realtime (Maverick Admin does), so workshops use it too. No new service.
- **Guests from other spaces or outside the team:** partly answered. The facilitator picks participants from the team and can make a workshop invited-only. People outside the team still can't join.
- **85 or 80 minutes:** the spec's summary says about 85 minutes, but its rounds add up to 80 (5 + 10 + 10 + 10 + 15 + 10 + 15 + 5). The app shows 80. Change a round's minutes in the template if 85 was meant.
