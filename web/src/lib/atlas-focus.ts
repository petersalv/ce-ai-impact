import { atlasAnchor, largestRing } from './ch04';

/**
 * One ring marks the country a reader picks on the opening map.
 * It sits inside the main land mass,
 * grows with it and never drops below a locator the smallest states can be
 * found by (Luxembourg, Malta). Atlas units, viewBox 0 0 560 524.
 */
export const RING_MIN = 14;
export const RING_MAX = 30;
export const RING_MARGIN = 7;

export interface AtlasRing {
  cx: number;
  cy: number;
  r: number;
}

export function atlasRing(path: string): AtlasRing {
  const ring = largestRing(path);
  const xs = ring.map(([x]) => x);
  const ys = ring.map(([, y]) => y);
  const extent = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  const [cx, cy] = atlasAnchor(path);
  const r = Math.min(RING_MAX, Math.max(RING_MIN, extent / 2 + RING_MARGIN));
  return { cx: Number(cx.toFixed(1)), cy: Number(cy.toFixed(1)), r: Number(r.toFixed(1)) };
}
