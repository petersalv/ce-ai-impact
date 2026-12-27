/** Share of each step spent moving to the next one; the rest holds still, to be read. */
const MOVE = 0.4;

/**
 * Scroll progress 0–1 as a position 0 to count - 1 along equal steps: each
 * holds, then eases to the next. Reversible, and exact while it holds.
 */
export function stepPosition(progress: number, count: number): number {
  if (count < 2) return 0;
  const at = Math.max(0, Math.min(1, progress)) * count;
  // The move between two steps is centred on the line that divides them.
  const line = Math.max(1, Math.min(count - 1, Math.round(at)));
  const t = Math.max(0, Math.min(1, (at - line) / MOVE + 0.5));
  return line - 1 + t * t * (3 - 2 * t);
}

/** The value at a position between the stops of a list. */
export function between(stops: number[], position: number): number {
  const i = Math.max(0, Math.min(stops.length - 1, Math.floor(position)));
  const next = Math.min(stops.length - 1, i + 1);
  return stops[i]! + (stops[next]! - stops[i]!) * (position - i);
}
