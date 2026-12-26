/**
 * The opening map of The Project: a satellite follows the orbit and each
 * country lights up as it passes. Everything is worked out at build time, so
 * the page only runs CSS. The order is decoration and shows no data.
 */
import { getAtlasGeometry } from '../lib/territories';

/** The orbit in EssayAtlas.astro, in the units of its 640 × 610 drawing. */
const CENTRE = { x: 320, y: 305 };
const RADIUS = { x: 318, y: 144 };
const TILT = (-39 * Math.PI) / 180;
/** Where the map sits inside the drawing. */
const MAP = { x: 40, y: 43 };
const FINE = 3600;

const orbitPoint = (t: number) => {
  const x = RADIUS.x * Math.cos(t);
  const y = RADIUS.y * Math.sin(t);
  return {
    x: CENTRE.x + x * Math.cos(TILT) - y * Math.sin(TILT),
    y: CENTRE.y + x * Math.sin(TILT) + y * Math.cos(TILT),
  };
};

/** Share of the lap covered at each fine step, by length along the orbit. */
const covered = [0];
for (let i = 1; i <= FINE; i += 1) {
  const a = orbitPoint(((i - 1) / FINE) * 2 * Math.PI);
  const b = orbitPoint((i / FINE) * 2 * Math.PI);
  covered.push(covered[i - 1]! + Math.hypot(b.x - a.x, b.y - a.y));
}
const lap = covered[FINE]!;

/** Points at equal distances along the orbit, so the satellite keeps one speed. */
export function orbitStops(count: number): { x: number; y: number }[] {
  return Array.from({ length: count + 1 }, (_, i) => {
    const step = covered.findIndex((length) => length >= (lap * i) / count - 1e-6);
    return orbitPoint((step / FINE) * 2 * Math.PI);
  });
}

/** The lap as CSS keyframes. Unlike `offset-path`, transforms draw the same in every browser. */
export function orbitKeyframes(count = 60): string {
  const stops = orbitStops(count);
  const start = stops[0]!;
  const frames = stops.map((stop, i) => {
    const at = Number(((100 * i) / count).toFixed(2));
    const [x, y] = [stop.x - start.x, stop.y - start.y].map((v) => Number(v.toFixed(1)));
    return `${at}%{transform:translate(${x}px,${y}px)}`;
  });
  return `@keyframes atlas-orbit{${frames.join('')}}`;
}

/** Middle of the largest piece of a country, so islands do not move it. */
function middle(path: string): { x: number; y: number } {
  const pieces = path
    .split('M')
    .slice(1)
    .map((piece) => {
      const points = [...piece.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map((m) => [+m[1]!, +m[2]!]);
      const xs = points.map((p) => p[0]!);
      const ys = points.map((p) => p[1]!);
      const [left, right, top, bottom] = [
        Math.min(...xs),
        Math.max(...xs),
        Math.min(...ys),
        Math.max(...ys),
      ];
      return {
        x: (left + right) / 2,
        y: (top + bottom) / 2,
        area: (right - left) * (bottom - top),
      };
    });
  return pieces.sort((a, b) => b.area - a.area)[0]!;
}

/** Each country and the share of the lap (0 to 1) at which the satellite passes it. */
export function countryPasses(): { geo: string; at: number }[] {
  return Object.entries(getAtlasGeometry().memberStates)
    .map(([geo, path]) => {
      const m = middle(path);
      const angle = Math.atan2(m.y + MAP.y - CENTRE.y, m.x + MAP.x - CENTRE.x) - TILT;
      const t = Math.atan2(Math.sin(angle) / RADIUS.y, Math.cos(angle) / RADIUS.x);
      const step = Math.round((((t / (2 * Math.PI)) % 1) + 1) * FINE) % FINE;
      return { geo, at: covered[step]! / lap };
    })
    .sort((a, b) => a.at - b.at);
}
