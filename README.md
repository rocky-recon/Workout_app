# SLO Drip

A workout-of-the-day app built with React and Vite. Each day shows one workout,
drawn from historic CrossFit Football and Horseman programming.

## Status

- [x] Main page: workout of the day, previous/next day, back to today
- [ ] Load the real CrossFit Football and Horseman workouts (2 samples for now)
- [ ] Map runs with the Google Maps API
- [ ] Unit tests and GitHub Pages deployment

## How the workout of the day is chosen

[`src/lib/wod.js`](src/lib/wod.js) alternates between programs day by day, then rotates
through each program's own list. Every program gets equal days even if one has more
workouts, and the same date always shows the same workout for everyone. The functions
are pure (they take the date as an argument), so they're straightforward to unit test.

## Run locally

Requires Node 20 or newer.

```bash
npm install
npm run dev
```

## Project structure

```
src/
  App.jsx                  page layout and selected-day state
  components/DayPicker.jsx previous / next / today controls
  components/WorkoutCard.jsx renders one workout
  data/workouts.js         workout library (edit this to add workouts)
  lib/wod.js               workout-of-the-day logic
```
