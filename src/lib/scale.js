// Scales workouts that are written once for every level (the Horseman program) to the
// chosen training level. Pure functions with no React, so they are easy to unit test.
//
// The rule, chosen by the product owner:
//   - Only counts of work change: rounds ("10 rounds", "3r"), reps ("15x DL",
//     "3-6x pull ups", "20 reps") and rep schemes ("50-40-30-20-10").
//   - Time, distance and weight never change ("12 min", "50m", "@ 35#", "2x 24# KB").
//   - Lines with a percentage or a 1RM are left alone: they are already sized to the
//     person's own max.
//   - Lines that mention a total are left alone, because the total would no longer add up.
//   - Lines that explain how a ladder works are left alone ("1-10 repeats ... up to 10").
//   - Decimals are never counts ("DL @ 1.5x BW" is a load: 1.5 times bodyweight).
//   - Numbered-list markers ("13. ") are kept as they are.
//   - Amateur does about 60% of the work and Bro about 80%; Athlete does it as written.
//     Counts are rounded and never go below 1. If scaling would make two steps of a rep
//     scheme equal (a 10-down-to-1 ladder), the line is kept as written.

export const SCALE = Object.freeze({ amateur: 0.6, bro: 0.8, athlete: 1 });

const LIST_MARKER = /^(\s*\d+\.\s+)/;
const ALREADY_PERSONAL = /%|\b1?RM\b/i;
const HAS_TOTAL = /\btotal\b/i;
const LADDER_TEXT = /\bladders?\b|\brungs?\b/i;
// A unit right after a number means it is time, distance or weight, not reps.
const UNIT = /^\s*(sec|second|min|minute|hour|hr|m\b|km|mile|yd|yard|ft|foot|feet|meter|metre|lap|cal|#|lb|kg)/i;

// "50-40-30-20-10" or "21-15-9 Thrusters": three or more counts at the start of a line.
const REP_SCHEME = /^(\d+(?:\s*[-–]\s*\d+){2,})(?=\s|$)/;
// "15-20 Goblet Squats": a rep range at the start of a line, followed by a word.
// ("45-60 Minutes" also matches here; the unit check below leaves it alone.)
const REP_RANGE = /^(\d+)(\s*[-–]\s*)(\d+)(?=\s+[A-Za-z])/;
// "15x DL", "3-6x Clapping pull up". Not "2x 24# KB" (a number of implements, then a
// weight) and not "@ 2x KB" (how many kettlebells), so an exercise word must follow
// and an "@" must not come just before.
// "5x 1 arm sit up" is also reps: a "1 arm/leg/hand" exercise may follow.
const REPS_X = /(?<!@\s?)(?<![\d.])\b(\d+)(?:(\s*[-–]\s*)(\d+))?x(?=\s+(?:[A-Za-z]|1\s+(?:arm|leg|hand)))/g;
const ROUNDS = /(?<![\d.])\b(\d+)(\s*)(rounds?\b|r\b)/gi;
// "20 reps", and "(5 each hand)" so it stays in step with the "5x" before it.
const REPS_WORD = /(?<![\d.])\b(\d+)(\s+)(reps?\b|each\b)/gi;

const count = (n, factor) => Math.max(1, Math.round(Number(n) * factor));

function scaleScheme(scheme, factor) {
  const numbers = scheme.split(/\s*[-–]\s*/).map(Number);
  const scaled = numbers.map((n) => count(n, factor));
  // Keep the shape of the scheme: no two neighbouring steps may become equal.
  if (scaled.some((n, i) => i > 0 && n === scaled[i - 1])) return null;
  const separator = scheme.includes("–") ? "–" : "-";
  return scaled.join(separator);
}

/** Scales one line for a factor between 0 and 1. Returns the line unchanged when unsafe. */
export function scaleLine(line, factor) {
  if (typeof line !== "string" || factor >= 1) return line;
  if (ALREADY_PERSONAL.test(line) || HAS_TOTAL.test(line) || LADDER_TEXT.test(line)) return line;

  const marker = line.match(LIST_MARKER)?.[1] ?? "";
  let body = line.slice(marker.length);

  const scheme = body.match(REP_SCHEME);
  if (scheme) {
    const scaled = scaleScheme(scheme[1], factor);
    if (scaled === null) return line;
    return marker + scaled + body.slice(scheme[1].length);
  }

  body = body.replace(REP_RANGE, (all, low, separator, high, offset, whole) => {
    if (UNIT.test(whole.slice(offset + all.length))) return all;
    const a = count(low, factor);
    const b = count(high, factor);
    return a === b ? String(a) : `${a}${separator}${b}`;
  });

  body = body.replace(REPS_X, (all, low, separator, high, offset, whole) => {
    if (UNIT.test(whole.slice(offset + all.length))) return all;
    if (high === undefined) return `${count(low, factor)}x`;
    const a = count(low, factor);
    const b = count(high, factor);
    return a === b ? `${a}x` : `${a}${separator}${b}x`;
  });

  body = body.replace(ROUNDS, (all, n, space, word) => `${count(n, factor)}${space}${word}`);
  body = body.replace(REPS_WORD, (all, n, space, word) => `${count(n, factor)}${space}${word}`);

  return marker + body;
}

/** The scaling factor for a level; unknown levels get the gentlest (Amateur) factor. */
export function factorFor(level) {
  return Object.hasOwn(SCALE, level) ? SCALE[level] : SCALE.amateur;
}

/** Scales a list of lines to a level. */
export function scaleLines(lines, level) {
  const factor = factorFor(level);
  return Array.isArray(lines) ? lines.map((line) => scaleLine(line, factor)) : [];
}

/** True when scaling to Amateur would change at least one line of the workout. */
export function canAutoScale(workout) {
  return Boolean(
    workout?.blocks?.some(
      (block) =>
        Array.isArray(block.lines) &&
        block.lines.some((line) => scaleLine(line, SCALE.amateur) !== line)
    )
  );
}
