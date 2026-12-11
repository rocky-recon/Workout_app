// Swipe on the workout card to change day: a shortcut for the ‹ › buttons, which stay.
// Pure function, so the rules are easy to unit test.
//
// A swipe counts only when it is:
//   - mostly sideways (at least twice as far across as up or down), so scrolling the
//     workout never turns into a day change;
//   - long enough (60px) and quick enough (under 0.8 s);
//   - started away from the screen edges (24px), which phones use for "back".

export const SWIPE = Object.freeze({ minDistance: 60, maxDuration: 800, edge: 24, ratio: 2 });

/**
 * start/end: { x, y, t } (pixels, milliseconds). Returns "next" (swiped left),
 * "previous" (swiped right) or null.
 */
export function swipeDirection(start, end, viewportWidth) {
  if (!start || !end) return null;
  if (start.x < SWIPE.edge || start.x > viewportWidth - SWIPE.edge) return null;
  if (end.t - start.t > SWIPE.maxDuration) return null;
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  if (Math.abs(dx) < SWIPE.minDistance) return null;
  if (Math.abs(dx) < SWIPE.ratio * Math.abs(dy)) return null;
  return dx < 0 ? "next" : "previous";
}
