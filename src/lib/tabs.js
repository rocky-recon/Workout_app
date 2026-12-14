// Tabs on the workout card: Warm-up first, then one tab per workout section
// (Strength, Conditioning, Part 1, ...). Pure functions so they are easy to test.

export const WARMUP_TAB = "Warm-up";

/** Tab labels for a workout. Section headings are unique within a workout. */
export function cardTabs(workout, hasWarmup) {
  const sections = (workout?.blocks ?? []).map((block) => block.heading);
  return hasWarmup ? [WARMUP_TAB, ...sections] : sections;
}

/** The tab to show: the one picked if this workout has it, otherwise the first. */
export function activeTab(tabs, picked) {
  return tabs.includes(picked) ? picked : tabs[0];
}

/**
 * Keyboard moves for a tab list (WAI-ARIA tabs pattern): arrows wrap around,
 * Home and End jump to the ends. Returns the new index, or null for other keys.
 */
export function tabKeyMove(key, index, count) {
  if (count < 1) return null;
  switch (key) {
    case "ArrowRight":
      return (index + 1) % count;
    case "ArrowLeft":
      return (index - 1 + count) % count;
    case "Home":
      return 0;
    case "End":
      return count - 1;
    default:
      return null;
  }
}

/** A safe id fragment for a tab label ("Part 1" -> "part-1"). */
export function tabSlug(label) {
  return String(label).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
