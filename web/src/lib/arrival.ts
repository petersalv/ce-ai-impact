import { largestRing } from './ch04';

/**
 * Geometry of the last scene: the country's outline grows until it fills the
 * screen. `box` frames the outline and `x y r` is the largest circle that fits
 * inside the main land mass, so a window drawn within it shows no sea.
 * Atlas units, viewBox 0 0 560 524.
 */
export interface Arrival {
  box: [number, number, number, number];
  x: number;
  y: number;
  r: number;
}
type Point = [number, number];

/** Islands farther than this from the main land mass stay out of the frame. */
const NEAR = 45;
const GRID = 40;

function rings(path: string): Point[][] {
  return (path.match(/M[^MZ]+/g) ?? []).map((ring) =>
    ring
      .slice(1)
      .trim()
      .split(/\s+/)
      .map((pair) => pair.split(',').map(Number) as Point)
      .filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y)),
  );
}

function distance([x, y]: Point, [ax, ay]: Point, [bx, by]: Point): number {
  const dx = bx - ax;
  const dy = by - ay;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - ax - t * dx, y - ay - t * dy);
}

/** Signed clearance of a point: positive inside the ring, zero outside. */
function clearance(point: Point, ring: Point[]): number {
  let inside = false;
  let least = Infinity;
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length]!;
    if (
      a[1] > point[1] !== b[1] > point[1] &&
      point[0] < ((b[0] - a[0]) * (point[1] - a[1])) / (b[1] - a[1]) + a[0]
    )
      inside = !inside;
    least = Math.min(least, distance(point, a, b));
  });
  return inside ? least : 0;
}

function bounds(points: Point[]): [number, number, number, number] {
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return [x, y, Math.max(...xs) - x, Math.max(...ys) - y];
}

/** `paths` are framed together; the growth is centred on `anchor`. */
export function arrival(paths: string[], anchor: string): Arrival {
  const main = largestRing(anchor);
  const all = paths.flatMap(rings);
  const framed =
    paths.length > 1
      ? all
      : all.filter((ring) =>
          ring.some(([x, y]) => main.some(([u, v]) => Math.hypot(x - u, y - v) < NEAR)),
        );
  const [left, top, width, height] = bounds(main);
  let best = { x: 0, y: 0, r: 0 };
  for (let i = 1; i < GRID; i += 1)
    for (let j = 1; j < GRID; j += 1) {
      const x = left + (width * i) / GRID;
      const y = top + (height * j) / GRID;
      const r = clearance([x, y], main);
      if (r > best.r) best = { x, y, r };
    }
  if (!best.r) throw new Error('No land to arrive at');
  const round = (n: number) => Number(n.toFixed(2));
  return {
    box: bounds(framed.flat()).map(round) as Arrival['box'],
    x: round(best.x),
    y: round(best.y),
    // Rounded down, so the last window never reaches the coast.
    r: Math.floor(best.r * 100) / 100,
  };
}

/** The part of the atlas a stage of `width` × `height` px shows at `progress` 0–1. */
export function arrivalWindow(
  shape: Arrival,
  width: number,
  height: number,
  progress: number,
): [number, number, number, number] {
  const [x, y, w, h] = shape.box;
  const eased = progress * progress * (3 - 2 * progress);
  // Atlas units per pixel. The outline starts in the upper half of the stage.
  const first = Math.max(w / (width * (width < 700 ? 0.86 : 0.5)), h / (height * 0.5));
  const last = Math.min(first, (shape.r * 1.9) / Math.hypot(width, height));
  const unit = first * Math.pow(last / first, eased);
  const moved = first === last ? eased : (first - unit) / (first - last);
  const startX = x + w / 2;
  const startY = y + h / 2 + height * first * 0.13;
  const cx = startX + (shape.x - startX) * moved;
  const cy = startY + (shape.y - startY) * moved;
  return [cx - (width * unit) / 2, cy - (height * unit) / 2, width * unit, height * unit];
}
