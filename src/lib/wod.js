// Picks the workout of the day. Pure functions, with no React and no current-time lookups,
// so every result depends only on the arguments and is easy to unit test.

const MS_PER_DAY = 86_400_000;

// Whole days since 1970-01-01 for the *calendar date* the user sees.
// Uses Date.UTC on the local year/month/day so daylight saving can't shift the count.
export function dayNumber(date) {
  return Math.floor(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / MS_PER_DAY
  );
}

// "YYYY-MM-DD" in the user's local calendar (toISOString() would use UTC and can be a day off).
export function toDateKey(date) {
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${mm}-${dd}`;
}

export function addDays(date, days) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function isSameDay(a, b) {
  return dayNumber(a) === dayNumber(b);
}

// Safe modulo: works for negative day numbers too (dates before 1970).
const mod = (n, m) => ((n % m) + m) % m;

/**
 * Combines several workout programs by alternating between them day by day,
 * then rotating through each program's own list. Every program gets equal
 * days even if one has far more workouts than another.
 *
 * Example with sources [A, B]: day 0 -> A[0], day 1 -> B[0], day 2 -> A[1], ...
 *
 * The same date always returns the same workout, for every user.
 */
export function workoutForDate(workouts, date) {
  if (!workouts.length) return null;

  const bySource = new Map();
  for (const workout of workouts) {
    if (!bySource.has(workout.source)) bySource.set(workout.source, []);
    bySource.get(workout.source).push(workout);
  }

  const sources = [...bySource.keys()];
  const day = dayNumber(date);
  const list = bySource.get(sources[mod(day, sources.length)]);
  return list[mod(Math.floor(day / sources.length), list.length)];
}
