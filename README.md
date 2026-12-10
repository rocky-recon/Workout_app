# SLO Drip

A workout-of-the-day app built with React and Vite. The goal is a daily workout that
blends historic CrossFit Football and Horseman programming.

> **Preview build:** the app currently shows two sample workouts. The real program data is
> added in a separate, reviewed change (titles cleaned up, sources credited).

## Status

- [x] Main page: workout of the day
- [x] Week strip (Mon–Sun) with an icon and label for each day's focus
- [x] Training level toggle: Amateur, Bro, Athlete (saved on this device)
- [x] Display settings: device / dark / light / high-contrast colors, text size,
      easier-to-read text, reduce motion
- [ ] Load the real CrossFit Football and Horseman workouts
- [ ] Map runs (MapLibre + OpenFreeMap, free and keyless)
- [ ] Automated unit tests in the repo and GitHub Pages deployment

## Accessibility

- Every text color pair meets WCAG AA contrast (4.5:1 or better) in all three themes.
- Color is never the only signal: today has a dashed outline and a "Today" label, the
  selected day is filled, and each day's focus has both an icon and a text label.
- Keyboard: skip link, visible focus rings, real radio groups (arrow keys), Escape closes
  the display panel. Touch targets are at least 44px.
- Respects the device's dark/light, high-contrast and reduced-motion settings.

## Security and privacy

- No accounts, no tracking, no third-party scripts or fonts, no network requests.
- Settings are stored in this browser's localStorage only. Saved values are treated as
  untrusted: they are size-capped, parsed safely, and checked against an allow-list.
- All text is rendered by React (escaped); there is no `dangerouslySetInnerHTML`.
- The production build adds a strict Content-Security-Policy (`script-src 'self'`, no
  inline scripts or styles) and `referrer: no-referrer`. See [`vite.config.js`](vite.config.js).

## How the workout of the day is chosen

[`src/lib/wod.js`](src/lib/wod.js) alternates between programs day by day, then rotates
through each program's own list. Every program gets equal days even if one has more
workouts, and the same date always shows the same workout for everyone. The functions
are pure (they take the date as an argument), so they're straightforward to unit test.

A workout block's `lines` can be one list for every level, or scaled per level:
`{ amateur: [...], bro: [...], athlete: [...] }`.

## Run locally

Requires Node 20 or newer.

```bash
npm install
npm run dev
```

## Project structure

```
src/
  App.jsx                      page layout, selected day, settings
  components/WeekStrip.jsx     Mon–Sun day picker with focus icons
  components/LevelToggle.jsx   Amateur / Bro / Athlete
  components/SettingsPanel.jsx display settings
  components/WorkoutCard.jsx   renders one workout at the chosen level
  components/Icons.jsx         small inline SVG icons
  hooks/useSettings.js         settings state, saved and applied
  lib/settings.js              settings allow-list, load/save, validation
  lib/wod.js                   workout-of-the-day and week logic
  data/workouts.js             workout library (sample data for now)
```
