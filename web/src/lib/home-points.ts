/**
 * Europe in 10,000 points, for Home. Each point is an equal share of the EU's
 * covered employees. Each country holds its share of the points, placed at
 * random inside its outline, and lights its share of employees in highly
 * exposed occupations. Largest remainder keeps both totals exact. Inside a
 * country no position means anything.
 *
 * The points are placed once, at build time, so the browser only draws them.
 */
import { getAtlasGeometry, getEuSummary } from './territories';

const FIELD = 10_000;

type Pair = [x: number, y: number];

function largestRemainder(values: number[], target: number): number[] {
  const floors = values.map(Math.floor);
  let left = target - floors.reduce((a, b) => a + b, 0);
  const order = values.map((v, i) => [v - Math.floor(v), i] as const).sort((a, b) => b[0] - a[0]);
  for (const [, i] of order) {
    if (left <= 0) break;
    floors[i]! += 1;
    left -= 1;
  }
  return floors;
}

/** The same seed gives the same map on every build. */
function random(seed: number): () => number {
  let s = seed;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

/** The rings of an outline made only of `M x,y x,y … Z`. */
function ringsOf(path: string): Pair[][] {
  return path
    .split('M')
    .slice(1)
    .map((ring) => {
      const values = ring.match(/-?[\d.]+/g)!.map(Number);
      return Array.from({ length: values.length / 2 }, (_, i): Pair => [
        values[2 * i]!,
        values[2 * i + 1]!,
      ]);
    });
}

/** Whether a point is inside, by the non-zero rule the browser fills with. */
export function isInside(rings: Pair[][], x: number, y: number): boolean {
  let winding = 0;
  for (const ring of rings) {
    for (let i = 0; i < ring.length; i += 1) {
      const [ax, ay] = ring[i]!;
      const [bx, by] = ring[(i + 1) % ring.length]!;
      if (ay <= y === by <= y) continue;
      const side = (bx - ax) * (y - ay) - (x - ax) * (by - ay);
      if (by > ay && side > 0) winding += 1;
      if (by < ay && side < 0) winding -= 1;
    }
  }
  return winding !== 0;
}

export interface HomePoint {
  geo: string;
  x: number;
  y: number;
}

/** The lit points and the others, each in the random order in which they appear. */
export function buildHomePoints(): { warm: HomePoint[]; ice: HomePoint[] } {
  const states = getEuSummary().memberStateRankings;
  const outlines = getAtlasGeometry().memberStates;
  const included = states.reduce((sum, s) => sum + s.includedEmployees, 0);
  const exposed = states.reduce((sum, s) => sum + s.exposedEmployees, 0);
  const share = (employees: number) => (FIELD * employees) / included;
  const points = largestRemainder(
    states.map((s) => share(s.includedEmployees)),
    FIELD,
  );
  const lit = largestRemainder(
    states.map((s) => share(s.exposedEmployees)),
    Math.round(share(exposed)),
  );

  const next = random(2027);
  function shuffle<T>(list: T[]): T[] {
    for (let i = list.length - 1; i > 0; i -= 1) {
      const j = Math.floor(next() * (i + 1));
      [list[i], list[j]] = [list[j]!, list[i]!];
    }
    return list;
  }

  const warm: HomePoint[] = [];
  const ice: HomePoint[] = [];
  states.forEach(({ geo }, n) => {
    const rings = ringsOf(outlines[geo]!);
    const xs = rings.flat().map(([x]) => x);
    const ys = rings.flat().map(([, y]) => y);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    for (let placed = 0; placed < points[n]!;) {
      const x = x0 + next() * (x1 - x0);
      const y = y0 + next() * (y1 - y0);
      if (!isInside(rings, x, y)) continue;
      (placed < lit[n]! ? warm : ice).push({ geo, x, y });
      placed += 1;
    }
  });
  return { warm: shuffle(warm), ice: shuffle(ice) };
}
