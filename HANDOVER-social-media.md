# Social Media space: handover notes

Give this file to Claude at the start of a new chat. Say: "Read HANDOVER-social-media.md, then help me with …".

## What it is

The **Social Media** space on tools.dubuddy.in, for the DU Buddy team. Its numbers fill in by themselves from YouTube and Instagram every morning at 8:00 AM IST. Anyone in the team can also press **Sync now**, at most once every 10 minutes.

It has five tabs:

- **🎯 Targets:** weekly and monthly targets for each platform, plus posting times. Only people whose role has **Edit social targets** can change them. An owner ticks that permission under Administration → Roles & permissions.
- **📊 Summary:** everything below is on this tab.
  - The **Both / YouTube only / Instagram only** switch, and **Compare Instagram vs YouTube**.
  - Target cards showing value / target.
  - **Which posts brought followers/subscribers.**
  - **Process health** boxes. Click one to see its details.
  - Keyword performance.
  - Follower and subscriber growth.
  - **Where your audience is:** states, then cities, plus metros vs other cities vs towns & rural.
  - **Published posts:** filters like Zoho, saved views, CSV export, and bulk tagging (for example Creator = Sivam).
- **💡 Ideation, 🎬 Content Process, 🗓 Schedule:** the team's own template, uploaded as Dubuddy_Social_Media_Space.html.

Wording: YouTube says **subscribers** and Instagram says **followers**.

## Where things live

| Part | Where |
|---|---|
| Website code | GitHub repo `sumitkumarimages777-stack/team-roadmap`, branch `main`. `index.html` is the app; `social-space.js` is the Social Media space. |
| Database | Supabase project `bzhnzrmnbphkcasvrsnc`. Tables `social_posts`, `social_snapshots`, `social_geo`, `social_post_daily`, `social_sync_config`. Set-up files are in `supabase/` (stage7a, stage8a, stage9a, all already applied). |
| Sync program | Supabase Edge Function `sync-social`, with "Verify JWT" OFF because it checks callers itself. Its code is in `supabase/functions/sync-social/index.ts`. Always deploy the **whole file**. |
| Daily timer | Supabase cron job `sync-social-daily` (02:30 UTC). |
| Keys | Supabase → Edge Functions → Secrets: `YT_CLIENT_ID`, `YT_CLIENT_SECRET`, `YT_REFRESH_TOKEN` (Google), `IG_ACCESS_TOKEN` (a Meta system-user token that never expires, from the "Dubuddy Socials Sync" app in the DU Buddy business portfolio). **Never paste keys into a chat.** |

## What the platforms do NOT give, so don't chase it

- **Followers per Instagram Reel:** Meta's API refuses "follows" for Reels. The posts table has a box where you can type the number from the Instagram app. The team chose not to use an automatic estimate. Some backend code for one, `attributeFollows`, still runs but nothing shows it.
- **YouTube thumbnail CTR / impressions:** not available through the API. They're only in YouTube Studio.
- **Districts:** neither platform gives them. Cities are the closest.
- **Urban / rural:** neither platform gives it. The chart shows metros vs other top cities vs "towns & rural", where towns & rural means everything outside the top cities.
- **YouTube subscribers by state or city:** YouTube gives them by country only. Viewers come by city, and the sync maps each city to its state with a built-in list.
- **Instagram locations:** top 45 cities only.
- **Webinars, community posts, stories and Instagram lives:** not tracked by any API. Type them in by hand on the Summary target cards.

## How changes get made

1. Claude works on a branch, tests it in a browser, then opens a pull request and merges it to `main`. The website updates from `main`.
2. Database changes go in a new `supabase/stageNx_….sql` file, and Claude applies them through the Supabase connection.
3. After changing `sync-social`, deploy the whole file and then press **Sync now** to check it works.

## If numbers look wrong

1. Press **Sync now** on the Summary, wait a minute and refresh.
2. If a platform's numbers are missing, ask Claude to read `social_sync_config.last_result`. It holds the last sync's messages for YouTube, Instagram and places.
3. If the result says "Google sign-in failed", the Google refresh token was revoked. Make a new one in the OAuth Playground and replace `YT_REFRESH_TOKEN` in Supabase Secrets.
4. If it's an Instagram token error, generate a new system-user token in Meta Business settings → System users, and replace `IG_ACCESS_TOKEN`.

## Clean-up you can do any time

- In Supabase → Edge Functions, delete the old `ig-debug` function. It's already switched off.

## Keep an Eye on 2nd Love

This is the last tab in the Social Media space. It starts with the line "1st love is our users. 2nd love is our competitors."

- **Us vs them:** a table of each competitor's Instagram followers, YouTube subscribers, posts per week and top post views, next to ours. **Log numbers** saves a reading each week, and the small green or red number is the change since the reading before.
- **Their study:** the same boxes for every competitor: what they post, when, their best post this week, hooks, look and feel, what they ask viewers to do, what students say in their comments, and what we'll try. Four of them are must fill.
- **→ Send to Ideation:** turns "What we'll try" into an idea on the Ideation tab.

Data is saved in `space.sx.rivals`. Code: `renderRivals` in `social-space.js`.

## Rich text and your own boxes

- **Rich text in every multi-line box in the app** (`richtext.js`, loaded first in `index.html`). It adds a toolbar with **B**, *I*, • List, 1. List, 🔗 Link and Clear. When the text is longer than the box, **▾ Show all** opens it up. Text is saved as light markdown (`**bold**`, `*italic*`, `- ` bullets, `[text](link)`), so every existing save keeps working. `RT.plain()` strips the marks before anything goes to Claude, YouTube or Instagram (`pipeline.js`), and `RT.html()` shows the formatting in comments, notes and a few lists. Paste, import and code boxes stay plain: add `data-plain` to any other box that has to.
- **Your own boxes** on Social Media ideas and cards: **+ Add a box** with any name, such as Thumbnail text or Pinned comment. They're saved in `idea.extra` and `card.extra`, and they're copied to the card when an idea is accepted.

## Weekly progress email (stage 22c)

- Every **Monday at 9:00 AM India time**, each Social Media space emails its accountable people the progress shown on the Summary. The accountable people are the ⭐ Main accountable per platform plus everyone 👥 ticked on a line in its 🤝 Our agreement. The email covers:
  - subscribers / followers from the "Counting from" day to the target,
  - the end-of-month and end-of-quarter checkpoints,
  - the last 6 weeks.
- **Our agreement → ✉️ Weekly → Send it now** sends it straight away. Owners and people with "Edit social targets" can use it.
- Setup:
  1. Run `supabase/stage22c_social_weekly.sql`.
  2. Create the Edge Function **`social-weekly`** from `supabase/functions/social-weekly/index.ts` with **Verify JWT OFF**. It uses the same Zoho secrets and the same key (`feedback_cron.cron_key`) as `feedback-remind`.
- The pg_cron job is `social-weekly` (`30 3 * * 1`), which calls `social_weekly_tick()`.

## Channels, editor and the Editing board (Dec 2026)

- **Analysis only on the main space.** 📊 Analysis reads DU Buddy's own YouTube and Instagram, so only the team's first Social Media space (the oldest one) has it. The other channels (Topper Bhai, PANCHAM SLAPS and so on) open on ✅ Tasks. This is `tabDropped` / `socIsMain` in `index.html`.
- **The sidebar folds.** Clicking a channel that's already open folds or unfolds its list of sections (`SOC_FOLD` in `index.html`).
- **A card's people.** "Assigned to" is gone from the card's Details. Instead there are two parts:
  - **✂️ Edited by**: a date and the editor (`editDate`, `editorId`, `editor`).
  - **📤 Goes live on**: a date, a time and **Posted by** (`posterId`, `poster`).

  `ownerIds` is kept as editor + poster, so emails, 🔔 and "Assigned to me" still work. A card from before opens with its first assignee as Posted by.
- **✂️ Editing board** (`editing-space.js`, type `editing`, Marketing → ＋ Add space → Editing board):
  - It's a calendar of every card in every Social Media space that has an editor and an edit date. It's filtered to the editor's own videos when they open it, and a strip shows anything past its edit date.
  - Opening a video shows the channel, the dates, the raw video, the brief and the description, plus **Open the full card**, where the editor can play uploaded raw files and upload the edit.
  - **✅ Video is edited** (with an optional link) sets `editedAt`, `editedBy` and `editedLink`, and the card leaves the calendar. Ticking "Show edited" brings those cards back. Changing the edit date or editor later puts the card back on the board.
  - On the dubuddy team, "Aditya Editing Board" is created once inside the Marketing space (`seedEditingBoard`).

## Slack messages for assigned work (Jan 2027)

**Not switched on yet:** the code is here, but the live `idea-mail` function is still the older one. Deploying it turns these on.

- Anyone given work that sends the "assign" email (social cards and tasks, campaign pieces, company studies, weekly topics) is also **tagged in Slack** by the DU Buddy Tasks bot, in their own channel **`#<first name>-work`** (Aditya → `#aditya-work`). To add someone: make the channel and type `/invite @DU Buddy Tasks` in it. Without that channel, the bot messages them privately (Slack shows that under Apps). It's sent by the `idea-mail` Edge Function, action `assign`, with the same `SLACK_BOT_TOKEN` as `slack-todo`.
- The person is found by **Slack email = site email**. If that fails, the email and the 🔔 still go, and the reason is in the function's logs ("assign: no Slack message").
- On a social card, the editor and the person posting are told separately (`item.role`): the editor gets the edit date, the poster gets the posting date. Someone already on the card in one role is told when they get the other.
- It's a link, not a Slack button: button presses go to `slack-todo`, which only knows its own.
- Deploying `idea-mail`: whole file, "Verify JWT" OFF.
