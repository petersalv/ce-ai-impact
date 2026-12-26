/**
 * 03C · The 10,000-mark field.
 *
 * Marks are kept in field units (0–100 on both axes) so the canvas can be
 * resized at any time. Column-major order matches the band below the field:
 * mark i sits in column ⌊i / 100⌋ and row i mod 100, and the first `count`
 * marks are the exposed ones.
 *
 * Before the grid forms, the same 10,000 marks are scattered inside the
 * territory's outline from the atlas, all in the neutral colour. They only
 * light up once they have taken their place in the grid, so no position in
 * the outline ever stands for a person, a place or an exposed job.
 */

export const FIELD_MARKS = 10_000;

export interface FieldPoint {
  x: number;
  y: number;
}

/** Grid position of mark i, in field units. */
export function gridPoint(i: number): FieldPoint {
  return { x: Math.floor(i / 100) + 0.5, y: (i % 100) + 0.5 };
}

/**
 * Outline around the first `count` marks, in field units: a vertical cut
 * with at most one step. Used for the dashed EU reference.
 */
export function boundary(count: number): FieldPoint[] {
  const n = Math.max(0, Math.min(FIELD_MARKS, Math.round(count)));
  const column = Math.floor(n / 100);
  const row = n % 100;
  if (row === 0)
    return [
      { x: column, y: 0 },
      { x: column, y: 100 },
    ];
  return [
    { x: column + 1, y: 0 },
    { x: column + 1, y: row },
    { x: column, y: row },
    { x: column, y: 100 },
  ];
}

/** Small deterministic generator so every reader sees the same outline. */
function random(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

function bounds(paths: string[]): { x: number; y: number; w: number; h: number } {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const d of paths) {
    for (const [, xs, ys] of d.matchAll(/(-?[\d.]+)[ ,](-?[\d.]+)/g)) {
      const x = Number(xs);
      const y = Number(ys);
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

/**
 * Scatter the 10,000 marks inside the outline, fitted to the field with a
 * margin, then hand them to the grid so neighbours stay neighbours: sorted by
 * x into 100 columns, and by y inside each column.
 */
export function outlineStarts(paths: string[], seed = 2027): FieldPoint[] | null {
  const size = 320;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx || !paths.length) return null;
  const box = bounds(paths);
  if (!(box.w > 0 && box.h > 0)) return null;
  const inner = size * 0.88;
  const scale = Math.min(inner / box.w, inner / box.h);
  const dx = (size - box.w * scale) / 2 - box.x * scale;
  const dy = (size - box.h * scale) / 2 - box.y * scale;
  ctx.setTransform(scale, 0, 0, scale, dx, dy);
  ctx.fillStyle = '#000';
  for (const d of paths) ctx.fill(new Path2D(d));
  const alpha = ctx.getImageData(0, 0, size, size).data;
  const inside: number[] = [];
  for (let p = 0; p < size * size; p++) if (alpha[p * 4 + 3]! > 127) inside.push(p);
  if (inside.length < 50) return null;

  const next = random(seed);
  const points: FieldPoint[] = [];
  for (let i = 0; i < FIELD_MARKS; i++) {
    const p = inside[Math.floor(next() * inside.length)]!;
    points.push({
      x: (((p % size) + next()) / size) * 100,
      y: ((Math.floor(p / size) + next()) / size) * 100,
    });
  }
  points.sort((a, b) => a.x - b.x);
  const ordered: FieldPoint[] = [];
  for (let c = 0; c < 100; c++) {
    ordered.push(...points.slice(c * 100, c * 100 + 100).sort((a, b) => a.y - b.y));
  }
  return ordered;
}

/** Outlines of one member state, or of all 27 for the EU, from the shared atlas file. */
export async function loadOutline(geo: string): Promise<string[]> {
  const response = await fetch('/assets/atlas-europe.svg');
  if (!response.ok) return [];
  const doc = new DOMParser().parseFromString(await response.text(), 'image/svg+xml');
  const selector = geo === 'EU' ? 'path[id^="geo-"]' : `path[id="geo-${geo}"]`;
  return Array.from(doc.querySelectorAll(selector), (p) => p.getAttribute('d') ?? '').filter(
    Boolean,
  );
}
