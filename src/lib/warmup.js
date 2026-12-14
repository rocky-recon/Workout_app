// Picks the warm-up for a date. Pure functions like wod.js: no clock and no Math.random, so
// the same date gives the same warm-up for every user, and it changes from day to day.

import { ACTIVATE, ATHLETE_PRIME, BALL, MOBILIZE, PRIME, RAISE, RECOVERY_NOTE } from "../data/warmups.js";
import { workoutTypes } from "./tags.js";
import { REST_DAY, dayNumber, planForDate, shuffledOrder } from "./wod.js";

export const COUNTS = Object.freeze({ mobilize: 5, activate: 3, ball: 3 });

const mod = (n, m) => ((n % m) + m) % m;

/** `count` different moves from `list`, in a shuffled order seeded by the name and day. */
export function pickMoves(list, count, name, day) {
  return shuffledOrder(list.length, `warmup:${name}:${day}`)
    .slice(0, Math.min(count, list.length))
    .map((i) => list[i]);
}

/** Which step-4 primer fits: a run day, a lifting day or a conditioning day. */
export function primeKind(workout, planKind) {
  if (workoutTypes(workout).includes("Run")) return "Run";
  if (planKind === "Lift") return "Lift";
  return "Cardio";
}

/**
 * The warm-up for a date and its workout, or null on rest days.
 * Returns { recovery, steps: [{ label, lines }], ball: [...] }.
 * The ball moves are an optional swap for step 3.
 */
export function warmupForDate(date, workout, level) {
  if (!workout || workout.id === REST_DAY.id) return null;
  const plan = planForDate(date);
  if (!plan.pool) return null;

  const day = dayNumber(date);
  // Step 1 walks through the list, so it is never the same two days running.
  const raise = RAISE[mod(day, RAISE.length)];
  const steps = [
    { label: "Raise", lines: [raise] },
    { label: "Mobilize", lines: pickMoves(MOBILIZE, COUNTS.mobilize, "mobilize", day) },
  ];

  const recovery = plan.kind === "Recovery";
  if (!recovery) {
    steps.push({ label: "Activate", lines: pickMoves(ACTIVATE, COUNTS.activate, "activate", day) });
    const kind = primeKind(workout, plan.kind);
    const prime = [...PRIME[kind]];
    if (level === "athlete") prime.push(ATHLETE_PRIME[kind]);
    steps.push({ label: "Prime", lines: prime });
  }

  return {
    recovery,
    note: recovery ? RECOVERY_NOTE : null,
    steps,
    ball: recovery ? [] : pickMoves(BALL, COUNTS.ball, "ball", day),
  };
}
