// Workout-type tags for the workout card ("Conditioning · Strength"). The card shows what
// kind of training a workout is rather than which program it came from; the programs
// are credited in the footer.

export const TYPES = Object.freeze(["Strength", "Conditioning", "Run", "Recovery"]);

// Horseman category (from the workout id, e.g. "hm-job-specific-3") -> the types of
// training it contains. Categories built around loaded movements count as both.
export const HORSEMAN_TYPES = Object.freeze({
  "job-specific": ["Conditioning", "Strength"],
  circuit: ["Conditioning", "Strength"],
  "power-endurance": ["Conditioning", "Strength"],
  progression: ["Conditioning", "Strength"],
  accumulation: ["Conditioning", "Strength"],
  density: ["Conditioning", "Strength"],
  "volume-challenge": ["Conditioning"],
  "breathing-ladder": ["Conditioning"],
  strength: ["Strength"],
  power: ["Strength"],
  endurance: ["Run", "Conditioning"],
  recovery: ["Recovery"],
});

/** "hm-job-specific-3" -> "job-specific"; anything else -> null. */
export function horsemanCategory(id) {
  const match = /^hm-([a-z-]+?)-\d+$/.exec(String(id ?? ""));
  return match ? match[1] : null;
}

/**
 * The workout's types, main focus first, no duplicates, only known types.
 * CrossFit Football days take their types from their sections (Strength, Conditioning).
 */
export function workoutTypes(workout) {
  if (!workout) return [];
  const category = horsemanCategory(workout.id);
  const extra =
    category && Object.hasOwn(HORSEMAN_TYPES, category)
      ? HORSEMAN_TYPES[category]
      : (workout.blocks ?? []).map((block) => block.heading);
  return [...new Set([workout.focus, ...extra])].filter((type) => TYPES.includes(type));
}
