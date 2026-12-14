# SLO Drip

A workout-of-the-day app built with React and Vite. The goal is a daily workout that
blends historic CrossFit Football and Horseman programming.

> Workouts are adapted from historic CrossFit Football programming and the Horseman military
> fitness program (which itself draws on Gym Jones, Mountain Athlete, CrossFit and Dan John).
> Stability-ball warm-up moves are inspired by the Dynamic Workout System (ProBodX) by
> Marinovich & Heus.
> This is a portfolio project, not affiliated with or endorsed by any of them.

## Status

- [x] Main page: workout of the day
- [x] Week strip (Mon–Sun) with an icon and label for each day's focus
- [x] Training level toggle: Amateur, Bro, Athlete (saved on this device)
- [x] Display settings: device / dark / light / high-contrast colors, text size,
      easier-to-read text, reduce motion
- [x] Workout library: 263 CrossFit Football days (scaled by level), 130 Horseman sessions
      and SLO Drip's own stability-ball recovery routine
- [x] Workout-type tags on each card (e.g. Conditioning · Strength), main focus first
- [x] Weekly plan: 3 lifting days, 2 conditioning days, a rest day and a recovery day,
      with workouts drawn in a seeded random order
- [x] Level scaling for both programs: sections written once for everyone are scaled
      (Amateur about 60% of the reps and rounds, Bro about 80%, Athlete as written).
      CrossFit Football's per-level strength work is shown as written. Time, distance,
      weight, percentage work and rounds set by the clock never change
      (rules and examples in `src/lib/scale.js`)
- [x] Max-effort days: when the Amateur version asks for a one-rep max, the card suggests a
      heavy single with clean form instead of an all-time max
- [x] One main card: the day picker and training level at the top, then the workout as
      tabs: Warm-up, then each section of the day (Strength, Conditioning, Part 1, ...).
      Arrow keys move between tabs; rest days show one section
- [x] Daily warm-up (about 10 minutes) in the Warm-up tab: raise, mobilize,
      activate, then a primer that fits the day (ramp-up sets, an easy round, or run drills),
      with an optional stability-ball swap. It changes every day like the workout
- [x] Training journal: sign-in with two-step verification, one entry per day, delete
      your account and every entry from the app (invite-only while in testing)
- [ ] Map runs (MapLibre + OpenFreeMap, free and keyless)
- [x] Unit tests in the repo (`npm test`, Node's built-in runner); deploys only if they pass
- [x] GitHub Pages deployment

## Colors

The "Pismo" palette takes its colors from Pismo Beach, California: a deep Pacific navy
at dusk for the dark theme and a misty morning sky for the light theme. It uses two
accents with fixed jobs:

- **Pacific blue:** anything you can press or have selected.
- **Sunset coral:** today and brand moments only (the Today badge, the workout card's
  top stripe, the run callout).

Mostly calm blue with a little warm sunset keeps the screen relaxing. Blue and coral
also stay easy to tell apart with color blindness, unlike red and green.

## Accessibility

- Every text color pair meets WCAG AA contrast (4.5:1 or better), and control borders
  and focus outlines meet 3:1, in all three themes.
- Color is never the only signal: today has an underline and a "Today" badge, the
  selected day is filled, and each day's focus has an icon (with the full date and focus
  read out to screen readers).
- Keyboard: skip link, visible focus rings, real radio groups (arrow keys), Escape closes
  the display panel. Touch targets are at least 44px. On phones, the panel also has a
  Done button and closes on a tap outside.
- Respects the device's dark/light, high-contrast and reduced-motion settings.

## Security and privacy

- No accounts, no tracking, no third-party scripts or fonts, no network requests.
- Settings are stored in this browser's localStorage only. Saved values are treated as
  untrusted: they are size-capped, parsed safely, and checked against an allow-list.
- All text is rendered by React (escaped); there is no `dangerouslySetInnerHTML`.
- The production build adds a strict Content-Security-Policy (`script-src 'self'`, no
  inline scripts or styles) and `referrer: no-referrer`. See [`vite.config.js`](vite.config.js).

## How the workout of the day is chosen

[`src/lib/wod.js`](src/lib/wod.js) follows a weekly plan:

| Day | Kind | Drawn from |
|---|---|---|
| Mon | Lift | CrossFit Football strength days (a lift, then short conditioning) |
| Tue | Cardio | Conditioning from both programs |
| Wed | Rest | A rest-day card |
| Thu | Lift | CrossFit Football strength days |
| Fri | Cardio | Horseman job-specific and endurance work |
| Sat | Lift | Horseman strength and power |
| Sun | Recovery | Horseman recovery sessions (recovery-pace rowing, or easy movement) and the stability-ball routine |

No two lifting days fall back to back. Each group is drawn in a shuffled order seeded
from the group name and cycle number, so days feel random, yet the same date always
shows the same workout for everyone. Nothing in a group repeats until all of it has
been used, and the same workout never comes up twice in a row. The functions are pure
(they take the date as an argument, with no clock and no `Math.random`), so they're
straightforward to unit test.

A workout block's `lines` can be one list for every level, or scaled per level:
`{ amateur: [...], bro: [...], athlete: [...] }`.

## Route proxy (Cloudflare Worker)

Running loops come from [OpenRouteService](https://openrouteservice.org) (ORS). The ORS key
must never be in the site, because anything shipped to the browser is public. So a small
Cloudflare Worker in [`worker/`](worker/) sits between them. The site asks the Worker, the
Worker adds the key, calls ORS, and returns only the route line, its distance and its time.

- `POST /route` with `{ "lat", "lon", "km", "seed" }` returns a loop that starts and ends at
  that point (0.4 to 42.2 km).
- `GET /places?q=…` returns up to 5 address matches, biased toward San Luis Obispo County.

Security and privacy:

- The key is a Cloudflare **secret** named `ORS_KEY`. It is never in this repo.
- Only origins in `ALLOWED_ORIGINS` ([`worker/wrangler.jsonc`](worker/wrangler.jsonc)) get
  CORS access. Each visitor is rate limited to 10 requests a minute.
- Inputs are checked and bounded. The start point is rounded to about 11 m. ORS error
  text is never passed through.
- Nothing is logged or cached: no locations, no searches, no IP addresses.
- Worst case on the free plans is that routes stop working for the day. Neither plan bills.

One-time setup (by the repo owner):

```bash
cd worker
npx wrangler@4 login            # opens Cloudflare in the browser
npx wrangler@4 deploy           # publishes the workout-app Worker
npx wrangler@4 secret put ORS_KEY   # paste the key when asked; it is not shown
```

For local testing with `npx wrangler@4 dev`, create `worker/.dev.vars` (gitignored) with
`ORS_KEY=...` and `ALLOWED_ORIGINS=http://localhost:5173`. Production allows only the live
site. The Worker's tests use a fake ORS and need no key: `npm test`.

## Training journal (Supabase)

Sign in with email and password, then two-step verification with an authenticator app, then
log each day: done or not, effort (1–10) and short notes. The journal code and the Supabase
client load only when someone opens the journal, so the workout page stays light.

The rules live in the database itself
([`supabase/migrations/`](supabase/migrations/)), so a bug in the app can't bypass them:

- **Owner only.** Row Level Security lets a person see and change only their own entries.
- **Two-step verification required.** Every journal read or write needs a session that
  finished MFA (an authenticator-app code). A stolen password alone reaches nothing.
- **Account deletion.** `delete_my_account()` removes the sign-in and every journal entry,
  needs MFA, and can only ever delete the caller. The app asks you to type DELETE first.
- **Data minimization.** A date, workout id, level, done or not, effort (1–10) and notes
  (up to 2,000 characters). No location or body measurements. Every field is bounded.
- **No anonymous access.**

In the app ([`src/components/JournalPanel.jsx`](src/components/JournalPanel.jsx),
[`src/lib/journal.js`](src/lib/journal.js)):

- Only the project URL and the **publishable** key ship in the browser. Both are public by
  design; the secret key is never in this repo or the app (a test checks this).
- PKCE sign-in: an email link only works in the browser that asked for it.
- The security policy (CSP) allows network calls to this one Supabase project and nothing else.
- Errors are shown as short fixed messages; nothing from the address bar or the server is
  echoed back.
- Invite-only while in testing: public sign-up is off in Supabase (the real control) and the
  app hides "Create an account" (`SIGNUPS_OPEN` in `src/lib/journal.js`).
- The journal won't open inside another website's frame (clickjacking), since GitHub Pages
  can't send the header that blocks framing.

[`tests/journal-db.test.js`](tests/journal-db.test.js) runs the migration in a real Postgres
(PGlite, in memory) with a stand-in for Supabase's auth, then tries to break each rule:
no MFA, someone else's entries, writing under another id, anonymous access, oversized or
malformed fields, and deleting another account.
[`tests/journal.test.js`](tests/journal.test.js) covers the app-side checks.

Supabase project settings (dashboard, one time):

1. SQL Editor: run the migration file above. (Done.)
2. Authentication → URL Configuration: **Site URL** `https://rocky-recon.github.io/Workout_app/`,
   and add the same address (plus `http://localhost:5173/` for local work) to **Redirect URLs**.
3. Authentication → Multi-Factor: **TOTP (authenticator app)** enabled.
4. Authentication → Providers → Email: minimum password length **10**, so the server enforces
   what the app asks for.
5. Authentication → Sign In / Providers: turn **off** "Allow new users to sign up". Add each
   tester in Authentication → Users → Add user (auto-confirm), so no sign-up email is needed.
   Before opening sign-up to the public: custom SMTP (the built-in email only sends to the
   project's team), a CAPTCHA, then set `SIGNUPS_OPEN` to true.
6. Check deletion with a throwaway account: sign in, finish MFA, delete the account in the app,
   and confirm the user and their entries are gone (Authentication → Users, Table Editor).

Known gaps, planned next: password reset, and recovery codes for a lost authenticator (until
then, the owner can remove a person's factor in Authentication → Users after checking who
they are).

## Project structure

```
src/
  App.jsx                      page layout, selected day, settings
  components/WeekStrip.jsx     Mon–Sun day picker with focus icons
  components/LevelToggle.jsx   Amateur / Bro / Athlete
  components/SettingsPanel.jsx display settings
  components/WorkoutCard.jsx   the main card: day and level pickers, then the workout
  components/WorkoutTabs.jsx   the card's sections as accessible tabs
  components/Warmup.jsx        the day's warm-up (the Warm-up tab)
  components/Journal.jsx       journal card; loads the journal only when opened
  components/JournalPanel.jsx  sign-in, two-step verification, daily entry, account
  components/Icons.jsx         small inline SVG icons
  hooks/useSettings.js         settings state, saved and applied
  lib/settings.js              settings allow-list, load/save, validation
  lib/wod.js                   workout-of-the-day and week logic
  lib/warmup.js                picks the day's warm-up (seeded by date)
  lib/tabs.js                  tab order, picked tab and keyboard moves
  lib/journal.js               journal settings and checks (public Supabase values)
  lib/supabaseClient.js        the one Supabase client
  data/workouts.js             workout library and credit line
  data/warmups.js              warm-up moves and the ball-moves credit
  data/ballRoutine.js          SLO Drip's own workouts (the stability-ball routine)
  data/workouts.generated.json  converted workouts (see "Workout data" below)
worker/
  src/index.js                 route proxy (Cloudflare Worker), holds no secrets
  wrangler.jsonc               Worker settings: allowed sites, rate limit
tests/                         unit tests (node --test), run before every deploy
```

## Workout data

`src/data/workouts.generated.json` is produced by a private converter that is not part of this
repo (it lives in the gitignored `data-src/` folder with the raw source files). The converter:

- reads each CrossFit Football day and maps its levels: Amateur → Amateur, Collegiate → Bro,
  Professional → Athlete;
- reads the Horseman workout library and gives every session a neutral `<Category> <n>` title,
  because many original titles are offensive;
- validates every workout (unique ids, no empty blocks, length limits) and **refuses to write**
  output that contains blocked words;
- records where each workout came from in a private provenance file.

The weekly plan is in place. Horseman's monthly phases (shifting the week's focus each
month) are a possible next step.

## Run locally

Requires Node 20 or newer.

```bash
npm install
npm run dev
```
