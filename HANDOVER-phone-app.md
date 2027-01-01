# Phone app: handover notes

The team site can be installed on a phone as **DU Buddy**, and every 🔔 can also arrive as a phone alert, even when the app is closed. It's the same site, so there's nothing separate to release.

## Setting up a phone

- **Android:** open tools.dubuddy.in in Chrome, sign in, then your name → **📱 Phone app & alerts** → Install → Turn on alerts.
- **iPhone (iOS 16.4 or later):** in Safari, Share → **Add to Home Screen**. Open DU Buddy from the new icon, sign in, then the same menu → Turn on alerts. Apple only allows alerts from the Home Screen icon.
- **Send me a test** checks it. If nothing arrives, the phone is blocking it: allow notifications, and on Xiaomi / Oppo / Vivo / Realme / OnePlus also allow autostart and unrestricted battery.

## How it works

| Part | Where |
|---|---|
| Install, alerts on / off, tapped alerts, the side menu on phones | `app-phone.js` |
| Showing an alert, opening the app from it | `sw.js`. It saves no pages, so nobody gets stuck on an old version |
| Name, icons | `manifest.json`, `app/` |
| Who gets what | `supabase/stage29a_push.sql`. `push_claim()` picks the same people as the bell, never the sender, once per 🔔 |
| Sending | Edge Function `push-send`, "Verify JWT" OFF. It makes its own keys on the first run (table `push_keys`). Don't delete them, or everyone has to turn alerts on again |
| Phone layout | `index.html`, `@media(max-width:820px)` after `.tabpane`; the editing board shows a list (`.agenda` in `editing-space.js`) |

A new 🔔 goes out at once; scheduled ones within 5 minutes (cron `push-tick`). Signing out takes that phone off the list. A phone that removed the app is dropped after the next failed alert.
