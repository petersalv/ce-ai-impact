/** Pieces that many landmarks share: columns, arches, battlements, domes and spires. `b` is the builder of walk-europe.js. */
import { COPPERED, GLASS, METAL, PLASTER, TILES } from './surfaces.js';

export const TAU = Math.PI * 2,
  HOLE = '#4d4741',
  GILT = '#e2ab3a';

/** Calls f with the angle and the place of n points on a circle. */
export const around = (n, r, f, from = 0) => {
  for (let i = 0; i < n; i++) {
    const a = from + (i / n) * TAU;
    f(a, Math.sin(a) * r, Math.cos(a) * r, i);
  }
};
/** A column with base, tapered shaft and capital. */
export const column = (b, x, z, r, h, y, c, n = 12) => {
  b.cyl(r * 1.35, r * 1.4, h * 0.035, n, x, y, z, c);
  b.cyl(r * 0.84, r, h * 0.9, n, x, y + h * 0.03, z, c);
  b.cyl(r * 1.3, r * 0.86, h * 0.045, n, x, y + h * 0.925, z, c);
  b.box(r * 2.7, h * 0.035, r * 2.7, x, y + h * 0.965, z, c);
};
export const slits = (b, x, z, r, turns, y, w, h) =>
  turns.forEach((a) => b.hole(w, h, x + Math.sin(a) * r, y, z + Math.cos(a) * r, HOLE, a));

/* Outlines for b.plate: a rectangle, a round arch and a pointed one, standing on y. */
export const rect = (x, y, w, h) => [
  [x - w / 2, y],
  [x + w / 2, y],
  [x + w / 2, y + h],
  [x - w / 2, y + h],
];
export const arch = (x, y, w, h, n = 10) => {
  const o = [
      [x - w / 2, y],
      [x + w / 2, y],
    ],
    c = y + h - w / 2;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI;
    o.push([x + (Math.cos(a) * w) / 2, c + (Math.sin(a) * w) / 2]);
  }
  return o;
};
export const lancet = (x, y, w, h, n = 5) => {
  const o = [
      [x - w / 2, y],
      [x + w / 2, y],
    ],
    c = y + h - w * 0.87;
  for (const s of [1, -1])
    for (let i = 0; i <= n; i++) {
      const a = ((s > 0 ? i : n - i) / n) * 1.047;
      o.push([x + s * (Math.cos(a) * w - w / 2), c + Math.sin(a) * w]);
    }
  return o;
};
/** Battlements along a straight wall. */
export const merlons = (b, [x0, z0], [x1, z1], y, n, h, c, t = 0.07) => {
  const l = Math.hypot(x1 - x0, z1 - z0),
    a = -Math.atan2(z1 - z0, x1 - x0);
  for (let i = 0; i < n; i++) {
    const k = (i + 0.5) / n;
    b.box((l / n) * 0.58, h, t, x0 + (x1 - x0) * k, y, z0 + (z1 - z0) * k, c, a);
  }
};
export const crown = (b, x, z, r, y, n, h, c, t = 0.05) =>
  around(n, r, (a, u, w) => b.box(((TAU * r) / n) * 0.56, h, t, x + u, y, z + w, c, a));
/** Square windows with a pale frame; `side` is the turn of the wall they belong to. */
export const windows = (b, xs, ys, z, w, h, frame = '#f4efe3', side = 0) =>
  b.turn(side, 0, 0, () => {
    const was = b.as;
    for (const y of ys)
      for (const x of xs) {
        b.as = PLASTER;
        b.box(w + 0.03, h + 0.03, 0.012, x, y - 0.015, z, frame);
        b.as = GLASS;
        b.box(w, h, 0.012, x, y, z + 0.004, '#2b3a42');
        b.as = PLASTER;
        b.box(0.008, h, 0.012, x, y, z + 0.007, frame);
        b.box(w, 0.008, 0.012, x, y + h * 0.6, z + 0.007, frame);
      }
    b.as = was;
  });
export const cross = (b, x, y, z, s, c = GILT) => {
  const was = b.as;
  b.as = METAL;
  b.box(s * 0.12, s, s * 0.12, x, y, z, c);
  b.box(s * 0.55, s * 0.12, s * 0.12, x, y + s * 0.6, z, c);
  b.as = was;
};
/** Drum with windows, ribbed dome, lantern. */
export const dome = (b, x, z, y, r, o) => {
  const { wall, skin, rib, n = 12, drum = 0.7, tall = 1.05, finish = COPPERED, top = 0.3 } = o,
    d = r * drum,
    was = b.as;
  b.as = PLASTER;
  if (d) {
    b.cyl(r * 0.92, r * 0.92, d, 32, x, y, z, wall);
    b.cyl(r, r, r * 0.06, 32, x, y, z, wall);
    around(n, r * 0.924, (a, u, w) =>
      b.hole(((TAU * r) / n) * 0.42, d * 0.62, x + u, y + d * 0.18, z + w, HOLE, a),
    );
    around(
      n,
      r * 0.94,
      (a, u, w) => b.cyl(r * 0.035, r * 0.035, d * 0.9, 6, x + u, y + d * 0.05, z + w, wall),
      Math.PI / n,
    );
    b.cyl(r * 1.05, r * 0.98, r * 0.09, 32, x, y + d * 0.94, z, wall);
  }
  const Y = y + d + (d ? r * 0.05 : 0),
    at = (e) => [r * 0.97 * Math.cos(e) ** 0.92, r * tall * Math.sin(e)];
  b.as = finish;
  b.lathe(
    Array.from({ length: 12 }, (_, i) => at((i / 11) * 1.5)),
    36,
    x,
    Y,
    z,
    skin,
  );
  if (rib)
    around(n, 1, (a) => {
      for (let i = 0; i < 7; i++) {
        const p = at((i / 7) * 1.46),
          q = at(((i + 1) / 7) * 1.46),
          k = (m) => [x + Math.sin(a) * m[0] * 1.006, Y + m[1], z + Math.cos(a) * m[0] * 1.006];
        b.bar(k(p), k(q), r * 0.022, rib);
      }
    });
  const T = Y + r * tall;
  b.as = PLASTER;
  if (top) {
    b.cyl(r * 0.17, r * 0.2, r * top, 12, x, T - r * 0.04, z, wall);
    around(6, r * 0.182, (a, u, w) =>
      b.hole(r * 0.09, r * top * 0.6, x + u, T + r * 0.03, z + w, HOLE, a),
    );
    b.as = finish;
    b.lathe(
      [
        [r * 0.23, 0],
        [r * 0.2, r * 0.1],
        [r * 0.09, r * 0.2],
        [0.001, r * 0.27],
      ],
      14,
      x,
      T + r * (top - 0.05),
      z,
      skin,
    );
  }
  b.as = was;
  return T + r * (top ? top + 0.2 : -0.02);
};
/** A Gothic spire: eight sides, a turret at each corner and a gilded ball. */
export const spire = (b, x, z, y, w, h, c, o = {}) => {
  const { turrets = 4, ball = GILT, corner = 0.4 } = o,
    was = b.as;
  b.as = TILES;
  b.cyl(0.004, w * 0.52, h, 8, x, y, z, c);
  around(
    turrets,
    w * (turrets > 4 ? 0.52 : 0.64),
    (a, u, v) => {
      b.as = PLASTER;
      b.cyl(w * 0.085, w * 0.085, h * 0.14, 6, x + u, y - h * 0.02, z + v, c);
      b.as = TILES;
      b.cone(w * 0.12, h * corner, 6, x + u, y + h * 0.11, z + v, c);
      b.as = METAL;
      b.ball(w * 0.035, x + u, y + h * (0.11 + corner), z + v, ball, 1);
    },
    turrets > 4 ? 0 : Math.PI / 4,
  );
  b.as = METAL;
  b.cyl(0.005, 0.005, h * 0.12, 5, x, y + h * 0.96, z, ball);
  b.ball(w * 0.07, x, y + h * 0.99, z, ball, 1);
  b.as = was;
};
/** A round tower with a conical roof on a corbelled gallery. */
export const drum = (b, x, z, r, h, cap, c, roof, turns = [-0.5, 0.4]) => {
  b.cyl(r, r * 1.08, h, 28, x, 0, z, c);
  b.cyl(r * 1.16, r * 1.02, h * 0.05, 28, x, h * 0.84, z, c);
  b.cyl(r * 1.16, r * 1.16, h * 0.14, 28, x, h * 0.89, z, c);
  slits(
    b,
    x,
    z,
    r * 1.165,
    [...turns, turns[0] + 2.4, turns[1] - 2.6],
    h * 0.92,
    r * 0.16,
    h * 0.07,
  );
  slits(b, x, z, r * 1.03, turns, h * 0.52, r * 0.2, h * 0.13);
  slits(b, x, z, r * 1.05, [turns[0] + 0.5], h * 0.22, r * 0.16, h * 0.11);
  const was = b.as;
  b.as = TILES;
  b.lathe(
    [
      [r * 1.34, 0],
      [r * 1.08, cap * 0.16],
      [r * 0.62, cap * 0.5],
      [0.004, cap],
    ],
    28,
    x,
    h * 1.02,
    z,
    roof,
  );
  b.as = METAL;
  b.cyl(0.006, 0.006, 0.16, 5, x, h * 1.02 + cap - 0.02, z, '#3b3631');
  b.ball(0.018, x, h * 1.02 + cap + 0.05, z, GILT, 1);
  b.as = was;
};
/** Grass-covered castle hill with a path that winds up it. */
export const mound = (b, r0, r1, h, c, path) => {
  const was = b.as;
  b.as = PLASTER;
  b.lathe(
    [
      [r0 * 1.02, -0.05],
      [r0 * 0.96, h * 0.16],
      [r0 * 0.83, h * 0.42],
      [r1 * 1.16, h * 0.82],
      [r1 * 1.02, h * 0.97],
      [r1 * 0.9, h],
      [0.001, h],
    ],
    40,
    0,
    0,
    0,
    c,
  );
  if (path)
    for (let i = 0; i < 26; i++) {
      const k = i / 26,
        at = (q) => {
          const a = -0.5 + q * 3.6,
            y = 0.06 + (h - 0.08) * q,
            r = r0 * 0.99 + (r1 * 1.03 - r0 * 0.99) * q ** 0.86;
          return [Math.sin(a) * r, y, Math.cos(a) * r];
        };
      b.bar(at(k), at(k + 1 / 26), 0.04, path);
    }
  b.as = was;
};
/** Bare rock: turned blocks that shrink as they rise. */
export const crag = (b, r0, r1, h, c, n = 5) => {
  const was = b.as;
  b.as = PLASTER;
  for (let i = 0; i < n; i++) {
    const k = i / n,
      r = r0 + (r1 - r0) * k;
    b.cyl(
      r * 0.9,
      r * 1.08,
      h / n + 0.05,
      7 + (i % 3),
      Math.sin(i * 5) * 0.05,
      h * k - 0.04,
      Math.cos(i * 7) * 0.05,
      c[i % c.length],
      i * 1.7,
    );
  }
  b.as = was;
};
/** A small tree for places the woods do not reach. */
export const fir = (b, x, y, z, h, c = '#3f6b3c') => {
  const was = b.as;
  b.as = PLASTER;
  b.cyl(h * 0.03, h * 0.04, h * 0.2, 5, x, y, z, '#5b4532');
  for (let i = 0; i < 4; i++)
    b.cyl(0.002, h * (0.23 - i * 0.045), h * 0.34, 9, x, y + h * (0.14 + i * 0.18), z, c);
  b.as = was;
};
