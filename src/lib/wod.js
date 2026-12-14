// Picks the workout of the day. Pure functions, with no React and no current-time lookups,
// so every result depends only on the arguments and is easy to unit test.

import { canAutoScale, scaleLines } from "./scale.js";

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

// The Monday that starts the week containing `date` (training weeks run Mon–Sun).
export function startOfWeek(date) {
  const daysSinceMonday = (date.getDay() + 6) % 7;
  return addDays(date, -daysSinceMonday);
}

// The 7 dates (Mon–Sun) of the week containing `date`.
export function weekDates(date) {
  const monday = startOfWeek(date);
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

/**
 * A block's lines for the chosen level. `lines` is either one list for everyone,
 * or { amateur: [...], bro: [...], athlete: [...] }. Missing levels fall back to amateur.
 */
export function linesForLevel(block, level) {
  const { lines } = block;
  if (Array.isArray(lines)) return lines;
  if (!lines || typeof lines !== "object") return [];
  const chosen = Object.hasOwn(lines, level) ? lines[level] : lines.amateur;
  return Array.isArray(chosen) ? chosen : [];
}

/**
 * The lines to show for a block at a level. Programs written once for everyone
 * (autoScale) have their rep and round counts scaled; see scale.js for the rule.
 */
export function blockLines(block, level, autoScale = false) {
  const lines = linesForLevel(block, level);
  return autoScale && Array.isArray(block?.lines) ? scaleLines(lines, level) : lines;
}

// A true max ("Squat 1 RM", "Work up to 1RM DL"), not a percentage of one ("@ 75% 1RM").
const MAX_EFFORT = /\b1\s?RM\b/i;

/** True when the lines shown at this level ask for a one-rep max. */
export function isMaxEffort(workout, level) {
  return Boolean(
    workout?.blocks?.some((block) =>
      linesForLevel(block, level).some((line) => MAX_EFFORT.test(line) && !line.includes("%"))
    )
  );
}

/** True when the workout changes with the level, either written per level or auto-scaled. */
export function isScaled(workout, autoScale = false) {
  const writtenPerLevel = Boolean(workout?.blocks?.some((block) => !Array.isArray(block.lines)));
  return writtenPerLevel || (autoScale && canAutoScale(workout));
}

// Safe modulo: works for negative day numbers too (dates before 1970).
const mod = (n, m) => ((n % m) + m) % m;

// ---------------------------------------------------------------- Weekly plan
//
// Every week has 3 lifting days, 2 conditioning ("cardio-ish") days, a rest day and an
// easy recovery day. No two lifting days fall back to back.
//
// Each group of workouts is drawn in a shuffled order, so days feel random, but:
//   - the same date always shows the same workout, for every user (no clock, no
//     Math.random: the order is seeded from the group name and the cycle number);
//   - nothing in a group repeats until every workout in it has been used once, and a
//     new cycle never starts with the workout the last cycle ended on.

const hmCategory = (w) => /^hm-([a-z-]+?)-\d+$/.exec(w.id)?.[1] ?? null;
const isCfb = (w) => w.source === "crossfit-football";

/** Which workouts each kind of day draws from. */
export const POOLS = Object.freeze({
  // CrossFit Football strength days: a barbell lift, then short conditioning.
  "cfb-lift": (w) => isCfb(w) && w.focus === "Strength",
  // Horseman strength and power: heavy lifts and lift complexes.
  "hm-lift": (w) => ["strength", "power"].includes(hmCategory(w)),
  // Conditioning from both programs.
  conditioning: (w) =>
    (isCfb(w) && w.focus === "Conditioning") ||
    ["circuit", "power-endurance", "density", "accumulation", "progression", "volume-challenge", "breathing-ladder"].includes(hmCategory(w)),
  // Horseman job-specific work and long endurance sessions.
  "job-specific": (w) => ["job-specific", "endurance"].includes(hmCategory(w)),
  // Recovery sessions: Horseman's recovery-pace rowing or easy low-heart-rate movement,
  // and SLO Drip's stability-ball routine.
  recovery: (w) => hmCategory(w) === "recovery" || (w.source === "slo-drip" && w.focus === "Recovery"),
});

/** Monday first. `pool: null` is a rest day. */
export const WEEK_PLAN = Object.freeze([
  { day: "Mon", kind: "Lift", pool: "cfb-lift" },
  { day: "Tue", kind: "Cardio", pool: "conditioning" },
  { day: "Wed", kind: "Rest", pool: null },
  { day: "Thu", kind: "Lift", pool: "cfb-lift" },
  { day: "Fri", kind: "Cardio", pool: "job-specific" },
  { day: "Sat", kind: "Lift", pool: "hm-lift" },
  { day: "Sun", kind: "Recovery", pool: "recovery" },
]);

/** Shown on rest days. */
export const REST_DAY = Object.freeze({
  id: "rest",
  source: "slo-drip",
  title: "Rest Day",
  focus: "Recovery",
  blocks: [
    {
      heading: "Recover",
      lines: [
        "No training today. Rest is when the work turns into strength.",
        "If you want to move: an easy 20–30 minute walk, light mobility or stretching.",
        "Eat well, drink water and get a full night's sleep.",
      ],
    },
  ],
});

// FNV-1a: a small, stable string hash for seeding.
function hash(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

// mulberry32: a small seeded random number generator (same seed, same numbers).
function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * The order a group is used in during one cycle. Groups of 3 or more are shuffled, and
 * a cycle never starts with the workout the previous cycle ended on (swapping the first
 * two never moves the last, so each cycle's last stays fixed for the next one to check).
 * Groups of 1 or 2 simply alternate.
 */
export function cycleOrder(name, n, cycle) {
  if (n <= 2) return Array.from({ length: n }, (_, i) => i);
  const order = shuffledOrder(n, `${name}:${cycle}`);
  const previousLast = shuffledOrder(n, `${name}:${cycle - 1}`)[n - 1];
  if (order[0] === previousLast) [order[0], order[1]] = [order[1], order[0]];
  return order;
}

/** Indexes 0..n-1 in a shuffled order that depends only on the seed text. */
export function shuffledOrder(n, seedText) {
  const order = Array.from({ length: n }, (_, i) => i);
  const random = seeded(hash(seedText));
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

// Weeks since Monday 1969-12-29 (day -3), so week numbers change on Mondays.
const weekNumber = (date) => Math.floor((dayNumber(startOfWeek(date)) + 3) / 7);

// Pools are built once per workout list. Each is sorted by id, so the schedule depends
// only on which workouts exist, not on the order the data file lists them in.
const byId = (x, y) => (x.id < y.id ? -1 : x.id > y.id ? 1 : 0);
const poolCache = new WeakMap();
function poolsFor(workouts) {
  if (!poolCache.has(workouts)) {
    const pools = {};
    for (const [name, test] of Object.entries(POOLS)) pools[name] = workouts.filter(test).sort(byId);
    poolCache.set(workouts, pools);
  }
  return poolCache.get(workouts);
}

/** The plan entry (Mon–Sun) for a date. */
export function planForDate(date) {
  return WEEK_PLAN[mod(date.getDay() - 1, 7)];
}

/**
 * The workout of the day, from the weekly plan.
 * The same date always returns the same workout, for every user.
 */
export function workoutForDate(workouts, date) {
  if (!workouts.length) return null;
  const plan = planForDate(date);
  if (!plan.pool) return REST_DAY;

  const pool = poolsFor(workouts)[plan.pool];
  if (!pool?.length) return REST_DAY;

  // This is the k-th time this pool is used, counting from week 0.
  const usesPerWeek = WEEK_PLAN.filter((p) => p.pool === plan.pool).length;
  const usesBefore = WEEK_PLAN.slice(0, WEEK_PLAN.indexOf(plan)).filter((p) => p.pool === plan.pool).length;
  const k = weekNumber(date) * usesPerWeek + usesBefore;

  const cycle = Math.floor(k / pool.length);
  const order = cycleOrder(plan.pool, pool.length, cycle);
  return pool[order[mod(k, pool.length)]];
}
