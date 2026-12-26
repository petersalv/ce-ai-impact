/**
 * Landmarks in full detail. Each one replaces the simple version of its country in themes.js, in the same space and with
 * the same tools: `b.as` names the material until it is set back to null. They are studies at a small scale, not surveys.
 */
import {
  ASHLAR,
  BRICK,
  CLOTH,
  COPPERED,
  GLASS,
  METAL,
  PLASTER,
  THATCH,
  TILES,
  WOOD,
} from './surfaces.js';

import { HOLE, TAU, column, slits } from './landmark-kit.js';
import { WEST } from './landmarks-west.js';
import { EAST } from './landmarks-east.js';

/* ---------- Spain ---------- */
function sagrada(b) {
  const c = '#c9a477',
    d = '#b48d60',
    pale = '#ddc7a0';
  /* nave, aisles and transept */
  b.box(0.98, 0.95, 1.5, 0, 0, -0.06, c);
  b.box(1.3, 0.56, 1.36, 0, 0, -0.06, c);
  b.box(1.42, 0.8, 0.5, 0, 0, -0.1, c);
  b.roof(1.5, 0.26, 0.98, 0, 0.95, -0.06, d, Math.PI / 2);
  b.roof(1.42, 0.22, 0.5, 0, 0.8, -0.1, d);
  for (const s of [-1, 1])
    for (let i = 0; i < 6; i++) {
      const z = 0.5 - i * 0.22;
      /* little fruit-topped gables and tall windows along the sides */
      b.box(0.05, 0.72, 0.05, s * 0.665, 0, z + 0.11, pale);
      b.cone(0.045, 0.2, 6, s * 0.665, 0.72, z + 0.11, d);
      b.as = PLASTER;
      b.ball(0.028, s * 0.665, 0.92, z + 0.11, ['#c2452f', '#d99a2b', '#6d8f3c'][i % 3], 1.2);
      b.as = null;
      b.hole(0.09, 0.32, s * 0.652, 0.14, z, HOLE, (s * Math.PI) / 2);
      b.hole(0.08, 0.2, s * 0.492, 0.66, z, HOLE, (s * Math.PI) / 2);
    }
  /* a bell tower: a slender curve, open in long slits, with a bright mosaic point */
  const tower = (x, z, r, h, turns = [-0.7, 0, 0.7]) => {
    b.lathe(
      [
        [r, 0],
        [r * 1.02, h * 0.2],
        [r * 0.95, h * 0.42],
        [r * 0.78, h * 0.62],
        [r * 0.52, h * 0.79],
        [r * 0.27, h * 0.9],
        [r * 0.2, h * 0.93],
      ],
      18,
      x,
      0,
      z,
      c,
    );
    for (let i = 0; i < 9; i++) {
      const y = h * (0.36 + i * 0.056),
        q = r * (0.985 - 0.62 * Math.max(0, (y / h - 0.4) / 0.5) ** 1.55);
      slits(b, x, z, q + 0.003, turns, y, 0.026, h * 0.04);
      if (i % 2) b.cyl(q * 1.05, q * 1.06, 0.012, 18, x, y - 0.012, z, pale);
    }
    b.as = PLASTER;
    b.cyl(r * 0.26, r * 0.2, h * 0.025, 8, x, h * 0.925, z, '#e8dcc0');
    b.cone(r * 0.2, h * 0.055, 6, x, h * 0.95, z, '#cf8b2e');
    b.as = null;
    b.ball(r * 0.17, x, h * 1.012, z, '#e8b23a', 1);
  };
  for (const [x, h] of [
    [-0.5, 1.98],
    [-0.18, 2.3],
    [0.18, 2.3],
    [0.5, 1.98],
  ]) {
    tower(x, 0.74, 0.135, h);
    tower(x, -0.8, 0.13, h * 0.88);
  }
  for (const x of [-0.3, 0.3]) for (const z of [0.2, -0.36]) tower(x, z, 0.125, 2.42);
  tower(0, -0.52, 0.16, 2.5);
  /* the central tower and its cross */
  tower(0, -0.08, 0.235, 2.98);
  b.as = PLASTER;
  b.box(0.035, 0.27, 0.035, 0, 2.98, -0.08, '#f8f5ea');
  b.box(0.17, 0.035, 0.035, 0, 3.12, -0.08, '#f8f5ea');
  b.box(0.035, 0.035, 0.17, 0, 3.12, -0.08, '#f8f5ea');
  b.as = null;
  /* the Nativity front: three deep doorways under stepped gables */
  for (const [x, w, h] of [
    [-0.36, 0.25, 0.62],
    [0, 0.33, 0.9],
    [0.36, 0.25, 0.62],
  ]) {
    b.as = ASHLAR;
    b.box(w, h * 0.62, 0.16, x, 0, 0.86, d);
    b.roof(0.16, h * 0.48, w + 0.02, x, h * 0.62, 0.86, d, Math.PI / 2);
    for (let i = 0; i < 3; i++)
      b.arc(w * (0.34 - i * 0.045), 0.017, [x, h * 0.3, 0.945 - i * 0.004], 0, pale);
    b.as = null;
    b.hole(w * 0.5, h * 0.5, x, 0, 0.944, HOLE);
    b.box(0.012, h * 0.4, 0.02, x, 0, 0.947, pale);
    for (const s of [-1, 1]) b.cone(0.024, h * 0.3, 5, x + (s * w) / 2, h * 0.6, 0.92, pale);
  }
  b.as = PLASTER;
  b.cone(0.05, 0.24, 8, 0, 0.98, 0.86, '#3f6b45');
  b.as = null;
  b.ring(0.11, 0.022, [0, 0.98, 0.7], pale);
}

/* ---------- Netherlands ---------- */
function mill(b) {
  const brick = '#8f4a37',
    reed = '#7a6347',
    beam = '#3e2e24';
  b.as = PLASTER;
  /* the canal with its banks, and a small bridge */
  b.as = GLASS;
  b.box(2.5, 0.02, 0.42, 0, 0.035, 0.98, '#5b8d92');
  b.as = WOOD;
  for (const z of [0.75, 1.21]) b.box(2.5, 0.075, 0.035, 0, 0, z, '#6d5844');
  b.box(0.36, 0.03, 0.62, 0.62, 0.12, 0.98, '#8a6b4c');
  for (const x of [0.45, 0.79]) {
    b.box(0.018, 0.018, 0.62, x, 0.27, 0.98, '#eee8da');
    for (const z of [0.7, 0.98, 1.26]) b.box(0.02, 0.15, 0.02, x, 0.13, z, '#eee8da');
  }
  /* a rowing boat */
  b.as = WOOD;
  b.lathe(
    [
      [0.001, 0],
      [0.05, 0.01],
      [0.075, 0.05],
      [0.07, 0.052],
      [0.04, 0.02],
    ],
    14,
    -0.5,
    0.045,
    0.98,
    '#2f5f4c',
    2.6,
  );
  b.as = BRICK;
  b.cyl(0.55, 0.6, 0.46, 8, 0, 0, 0, brick);
  b.as = PLASTER;
  b.cyl(0.565, 0.565, 0.03, 8, 0, 0.45, 0, '#e9e2d0');
  /* thatched body: eight sloping sides with a soft edge */
  b.as = THATCH;
  b.lathe(
    [
      [0.545, 0.46],
      [0.5, 0.62],
      [0.42, 0.98],
      [0.355, 1.32],
      [0.33, 1.5],
    ],
    8,
    0,
    0,
    0,
    reed,
  );
  /* the walkway */
  b.as = WOOD;
  b.cyl(0.79, 0.79, 0.03, 24, 0, 0.55, 0, '#a58a68');
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU;
    b.box(0.015, 0.12, 0.015, Math.cos(a) * 0.77, 0.58, Math.sin(a) * 0.77, '#eee8da');
    if (i % 3 === 0)
      b.rod(
        [Math.cos(a) * 0.75, 0.55, Math.sin(a) * 0.75],
        [Math.cos(a) * 0.54, 0.24, Math.sin(a) * 0.54],
        0.013,
        beam,
      );
  }
  b.as = PLASTER;
  b.flat(0.77, 0.008, 0.69, '#eee8da');
  /* door, windows */
  b.as = WOOD;
  b.box(0.15, 0.3, 0.03, 0, 0, 0.55, '#2c6048');
  b.box(0.19, 0.33, 0.02, 0, 0, 0.545, '#f0eadb');
  b.as = null;
  for (const x of [-0.24, 0.24]) b.hole(0.09, 0.14, x, 0.16, 0.538, HOLE);
  for (const [y, z] of [
    [0.72, 0.455],
    [1.08, 0.375],
  ]) {
    b.as = WOOD;
    b.box(0.12, 0.13, 0.03, 0, y, z, '#f0eadb');
    b.as = GLASS;
    b.box(0.09, 0.1, 0.034, 0, y + 0.015, z, '#2b3a42');
  }
  /* the cap turns to the wind on its tail pole */
  b.as = THATCH;
  b.lathe(
    [
      [0.37, 0],
      [0.375, 0.08],
      [0.32, 0.24],
      [0.2, 0.35],
      [0.001, 0.4],
    ],
    16,
    0,
    1.49,
    -0.02,
    '#65523c',
  );
  b.as = WOOD;
  b.cyl(0.36, 0.36, 0.035, 16, 0, 1.475, 0, '#efe8d8');
  b.box(0.24, 0.24, 0.04, 0, 1.54, 0.3, '#2c6048');
  for (const s of [-1, 1]) b.rod([s * 0.3, 1.52, -0.2], [s * 0.05, 0.62, -0.95], 0.016, beam);
  b.rod([0, 1.6, -0.3], [0, 0.6, -0.98], 0.022, beam);
  b.as = null;
  return {
    spin: {
      at: [0, 1.64, 0.42],
      speed: 0.55,
      make(k) {
        k.as = WOOD;
        k.cyl(0.05, 0.05, 0.05, 12, 0, -0.025, 0, '#5a1f1a');
        k.box(0.09, 0.09, 0.26, 0, -0.045, -0.1, '#33261d');
        for (let i = 0; i < 4; i++) {
          const a = (i * Math.PI) / 2,
            c = Math.cos(a),
            s = Math.sin(a),
            at = (u, v, z = 0) => [c * u - s * v, s * u + c * v, z];
          k.as = WOOD;
          k.rod(at(0, 0), at(0, 1.2), 0.018, '#6b2a20');
          /* lattice: bars across, laths along */
          for (let j = 0; j < 15; j++)
            k.rod(
              at(-0.03, 0.22 + j * 0.068, 0.008),
              at(0.2, 0.22 + j * 0.068, 0.02),
              0.005,
              '#d9cdb6',
            );
          for (const u of [0.07, 0.135, 0.2])
            k.rod(at(u, 0.2, 0.012), at(u, 1.19, 0.012), 0.005, '#d9cdb6');
          /* half the cloth is set */
          k.as = CLOTH;
          const q = (u, v) => at(u, v, 0.004);
          k.tri(q(0.03, 0.24), q(0.195, 0.24), q(0.195, 1.1), '#efe6d0');
          k.tri(q(0.03, 0.24), q(0.195, 1.1), q(0.03, 1.1), '#efe6d0');
        }
        k.as = null;
      },
    },
  };
}

/* ---------- Austria ---------- */
function wheel(b) {
  const red = '#8d2f27',
    R = 1.3,
    Y = 1.68;
  b.as = PLASTER;
  b.box(1.75, 0.1, 0.95, 0, 0, 0, '#bfb29a');
  b.box(1.6, 0.07, 0.8, 0, 0.1, 0, '#d2c6ae');
  for (const z of [-0.33, 0.33]) {
    for (const s of [-1, 1]) {
      /* each leg is a pair of girders with a zigzag between them */
      const foot = s * 0.66,
        at = (k, o) => [
          foot * (1 - k) + o * (1 - k * 0.75),
          0.15 + (Y - 0.15) * k,
          z * (1 - k * 0.32),
        ];
      for (const o of [-0.075, 0.075]) b.rod(at(0, o), at(1, o), 0.022, red);
      for (let i = 0; i < 9; i++)
        b.rod(
          at(i / 9, i % 2 ? 0.075 : -0.075),
          at((i + 1) / 9, i % 2 ? -0.075 : 0.075),
          0.01,
          red,
        );
      b.box(0.26, 0.1, 0.16, foot, 0.13, z, '#8c8374');
    }
    b.rod([-0.36, 0.88, z * 0.85], [0.36, 0.88, z * 0.85], 0.016, red);
  }
  b.rod([0, Y, -0.36], [0, Y, 0.36], 0.05, '#4a4038');
  /* the boarding house */
  b.box(0.62, 0.24, 0.34, 0, 0.16, 0, '#efe3c6');
  b.as = TILES;
  b.roof(0.7, 0.13, 0.44, 0, 0.4, 0, '#7a4a38');
  b.as = null;
  for (const x of [-0.2, 0.2]) b.hole(0.09, 0.14, x, 0.18, 0.174, HOLE);
  b.as = WOOD;
  b.box(0.1, 0.17, 0.01, 0, 0.16, 0.174, '#6b4630');
  b.as = null;
  return {
    spin: {
      at: [0, Y, 0],
      speed: 0.12,
      make(k) {
        k.finish = PLASTER;
        for (const z of [-0.13, 0.13]) {
          k.ring(R, 0.018, [0, 0, z], red);
          k.ring(R * 0.93, 0.012, [0, 0, z], red);
          for (let i = 0; i < 60; i++) {
            const a = (i / 60) * TAU,
              e = ((i + 0.5) / 60) * TAU,
              p = (r, t) => [Math.cos(t) * r, Math.sin(t) * r, z];
            k.rod(p(R, a), p(R * 0.93, e), 0.006, red);
            k.rod(p(R * 0.93, e), p(R, a + TAU / 60), 0.006, red);
          }
          for (let i = 0; i < 30; i++) {
            const a = (i / 30) * TAU;
            k.as = METAL;
            k.rod(
              [Math.cos(a + 1.2) * 0.07, Math.sin(a + 1.2) * 0.07, z * 0.9],
              [Math.cos(a) * R * 0.93, Math.sin(a) * R * 0.93, z],
              0.0035,
              '#c9c4b8',
            );
            k.as = null;
          }
        }
        for (let i = 0; i < 30; i++) {
          const a = (i / 30) * TAU;
          k.rod(
            [Math.cos(a) * R, Math.sin(a) * R, -0.13],
            [Math.cos(a) * R, Math.sin(a) * R, 0.13],
            0.008,
            red,
          );
        }
        k.as = METAL;
        k.rod([0, 0, -0.2], [0, 0, 0.2], 0.085, '#6a6259');
        k.as = null;
      },
      /* fifteen wagons that stay upright as the wheel turns */
      hang: {
        n: 15,
        r: R,
        make(k) {
          k.finish = PLASTER;
          k.rod([0, 0, 0], [0, -0.05, 0], 0.01, '#3b332d');
          k.box(0.17, 0.05, 0.22, 0, -0.205, 0, '#b32a20');
          k.box(0.17, 0.02, 0.22, 0, -0.085, 0, '#b32a20');
          k.as = GLASS;
          k.box(0.155, 0.075, 0.205, 0, -0.158, 0, '#39505c');
          k.as = null;
          for (const x of [-0.08, -0.027, 0.027, 0.08])
            for (const z of [-0.106, 0.106]) k.box(0.012, 0.085, 0.012, x, -0.162, z, '#b32a20');
          k.as = PLASTER;
          k.roof(0.19, 0.04, 0.25, 0, -0.068, 0, '#e9dfca');
          k.as = null;
        },
      },
    },
  };
}

/* ---------- Finland ---------- */
function cathedral(b) {
  const w = '#f4f2ea',
    s = '#cfcbc0',
    g = '#5d9c86';
  /* the great steps */
  for (let i = 0; i < 10; i++) {
    b.as = PLASTER;
    b.box(
      2.16 - i * 0.03,
      0.036,
      1.86 - i * 0.075,
      0,
      i * 0.036,
      0.06 - i * 0.018,
      i % 2 ? s : '#d9d5ca',
    );
  }
  const Y = 0.36;
  b.as = PLASTER;
  b.box(1.08, 0.66, 1.08, 0, Y, -0.05, w);
  for (const q of [0, 1, 2, 3]) {
    /* four equal fronts: six columns and a pediment */
    b.turn(q * (Math.PI / 2), 0, -0.05, () => {
      b.box(0.62, 0.6, 0.2, 0, Y, 0.6, w);
      b.box(0.8, 0.05, 0.38, 0, Y - 0.01, 0.68, s);
      for (let i = 0; i < 6; i++) column(b, -0.32 + i * 0.128, 0.82, 0.027, 0.5, Y + 0.04, w);
      b.box(0.8, 0.075, 0.36, 0, Y + 0.54, 0.69, w);
      b.box(0.84, 0.02, 0.4, 0, Y + 0.61, 0.69, s);
      b.roof(0.4, 0.17, 0.84, 0, Y + 0.63, 0.69, '#8fb0a3', Math.PI / 2);
      b.tri([-0.36, Y + 0.645, 0.893], [0.36, Y + 0.645, 0.893], [0, Y + 0.775, 0.893], w);
      for (const x of [-0.16, 0, 0.16]) b.hole(0.075, 0.33, x, Y + 0.05, 0.702, '#56636b');
      for (const x of [-0.44, 0.44]) {
        b.hole(0.085, 0.25, x, Y + 0.2, 0.543, '#56636b');
        b.box(0.03, 0.62, 0.02, x - 0.075, Y, 0.545, w);
        b.box(0.03, 0.62, 0.02, x + 0.075, Y, 0.545, w);
      }
    });
  }
  b.box(1.14, 0.04, 1.14, 0, Y + 0.64, -0.05, s);
  /* drum, dome and lantern */
  const D = Y + 0.68,
    dome = (x, z, r, y, stars) => {
      b.as = PLASTER;
      b.cyl(r * 0.98, r * 1.02, r * 0.16, 32, x, y, z, w);
      b.cyl(r * 0.84, r * 0.84, r * 0.86, 32, x, y + r * 0.12, z, w);
      const n = stars ? 16 : 8;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU;
        b.cyl(
          r * 0.05,
          r * 0.06,
          r * 0.74,
          8,
          x + Math.sin(a) * r * 0.93,
          y + r * 0.16,
          z + Math.cos(a) * r * 0.93,
          w,
        );
        b.hole(
          r * 0.15,
          r * 0.52,
          x + Math.sin(a + TAU / n / 2) * r * 0.846,
          y + r * 0.24,
          z + Math.cos(a + TAU / n / 2) * r * 0.846,
          '#56636b',
          a + TAU / n / 2,
        );
      }
      b.cyl(r * 1.04, r * 1.0, r * 0.12, 32, x, y + r * 0.9, z, w);
      b.as = COPPERED;
      b.lathe(
        [
          [r * 0.98, 0],
          [r * 0.97, r * 0.2],
          [r * 0.86, r * 0.52],
          [r * 0.64, r * 0.8],
          [r * 0.34, r * 0.97],
          [0.001, r * 1.03],
        ],
        32,
        x,
        y + r,
        z,
        g,
      );
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU;
        for (let j = 0; j < 5; j++) {
          const p = (k) => {
            const e = (k / 5) * 1.45,
              q = r * 0.99 * Math.cos(e);
            return [x + Math.sin(a) * q, y + r + r * 1.02 * Math.sin(e), z + Math.cos(a) * q];
          };
          b.rod(p(j), p(j + 1), r * 0.014, '#7db5a0');
        }
      }
      b.as = null;
      if (stars)
        for (let i = 0; i < 32; i++) {
          const a = ((i + 0.5) / 16) * TAU,
            e = i < 16 ? 0.35 : 0.8,
            q = r * 1.0 * Math.cos(e);
          b.ball(
            0.011,
            x + Math.sin(a) * q,
            y + r + r * 1.01 * Math.sin(e),
            z + Math.cos(a) * q,
            '#e8b23a',
            1,
          );
        }
      b.as = PLASTER;
      b.cyl(r * 0.13, r * 0.15, r * 0.22, 12, x, y + r * 1.98, z, w);
      b.as = null;
      b.ball(r * 0.1, x, y + r * 2.28, z, '#e8b23a', 1);
      b.as = METAL;
      b.box(0.012, r * 0.36, 0.012, x, y + r * 2.34, z, '#e8b23a');
      b.box(r * 0.2, 0.012, 0.012, x, y + r * 2.54, z, '#e8b23a');
      b.as = null;
    };
  dome(0, -0.05, 0.37, D, true);
  for (const x of [-0.46, 0.46])
    for (const z of [-0.46, 0.46]) {
      b.as = PLASTER;
      b.box(0.25, 0.2, 0.25, x, D, z - 0.05, w);
      dome(x, z - 0.05, 0.105, D + 0.2, false);
    }
}

/* ---------- Greece ---------- */
function parthenon(b) {
  const c = '#e6d6b8',
    old = '#cdb890';
  b.turn(0.42, 0, 0, () => {
    b.as = ASHLAR;
    /* the rock, then three steps */
    b.lathe(
      [
        [1.2, -0.04],
        [1.17, 0.07],
        [1.08, 0.14],
        [0.001, 0.145],
      ],
      18,
      0,
      0,
      0,
      '#a89a82',
    );
    for (let i = 0; i < 3; i++)
      b.box(1.36 - i * 0.07, 0.055, 2.02 - i * 0.07, 0, 0.12 + i * 0.055, 0, i % 2 ? old : c);
    b.as = PLASTER;
    const Y = 0.285,
      h = 0.78,
      r = 0.052,
      X = 0.54,
      Z = 0.87;
    for (let i = 0; i < 8; i++)
      for (const s of [-1, 1]) column(b, -X + (i * 2 * X) / 7, s * Z, r, h, Y, c, 14);
    for (let i = 1; i < 14; i++)
      for (const s of [-1, 1]) {
        const z = Z - (i * 2 * Z) / 14;
        /* the south side still has its gap */
        const f = s === 1 && i > 5 && i < 9 ? [0.62, 0.3, 0.45][i - 6] : 1;
        if (f === 1) column(b, s * X, z, r, h, Y, c, 14);
        else b.cyl(r * 0.93, r, h * f, 14, s * X, Y, z, old);
      }
    /* beams, with the blocks of the frieze */
    const T = Y + h;
    for (const s of [-1, 1]) {
      b.box(1.22, 0.085, 0.13, 0, T, s * Z, c);
      b.box(1.22, 0.08, 0.115, 0, T + 0.085, s * Z, old);
      b.box(1.3, 0.03, 0.19, 0, T + 0.165, s * Z, c);
      for (let i = 0; i < 15; i++)
        b.box(0.036, 0.075, 0.012, -X + (i * 2 * X) / 14, T + 0.087, s * (Z + 0.06), c);
    }
    for (const [x, z0, z1] of [
      [-X, -Z, Z],
      [X, 0.14, Z],
      [X, -Z, -0.37],
    ]) {
      const n = z1 - z0,
        m = (z0 + z1) / 2;
      b.box(0.13, 0.085, n, x, T, m, c);
      b.box(0.115, 0.08, n, x, T + 0.085, m, old);
      b.box(0.17, 0.03, n, x, T + 0.165, m, c);
      for (let z = z0 + 0.06; z < z1; z += 0.0775)
        b.box(0.012, 0.075, 0.036, x + Math.sign(x) * 0.06, T + 0.087, z, c);
    }
    /* what is left of both pediments */
    const P = T + 0.195;
    for (const s of [1, -1]) {
      const z = s * Z;
      b.as = ASHLAR;
      const peak = s > 0 ? 0.2 : 0.17;
      for (const f of [0.045, -0.045]) {
        b.tri([-0.6, P, z + f], [0.12, P, z + f], [-0.02, P + peak, z + f], old);
        b.tri([0.2, P, z + f], [0.6, P, z + f], [0.24, P + 0.12, z + f], old);
      }
      b.as = PLASTER;
      b.rod([-0.62, P, z], [0, P + peak + 0.015, z], 0.03, c);
      b.rod([0.62, P, z], [0.25, P + 0.13, z], 0.028, c);
    }
    /* walls of the inner room, broken off at different heights */
    b.as = ASHLAR;
    for (const [x, z, w, d, k] of [
      [-0.3, 0.1, 0.06, 0.9, 0.62],
      [-0.3, -0.5, 0.06, 0.3, 0.36],
      [0.3, 0.35, 0.06, 0.4, 0.5],
      [0.3, -0.45, 0.06, 0.4, 0.42],
      [-0.17, 0.55, 0.2, 0.06, 0.62],
      [0.2, 0.55, 0.16, 0.06, 0.5],
      [0, -0.62, 0.6, 0.06, 0.38],
    ])
      b.box(w, k, d, x, Y, z, old);
    /* fallen drums */
    b.as = PLASTER;
    for (const [x, z, q] of [
      [0.9, 0.35, 0.05],
      [0.86, -0.1, 0.046],
      [-0.88, 0.7, 0.05],
    ])
      b.cyl(q, q, 0.07, 14, x, 0.13, z, c);
  });
  b.as = null;
}

export const DETAIL = {
  ...WEST,
  ...EAST,
  ES: {
    land: sagrada,
    w: ['#f1ece0', '#ead7b4', '#e2bf95'],
    shutter: '#5f7a5a',
    tree2: 'olive',
    hills: [2, 0.95, 1.4],
  },
  NL: {
    land: mill,
    brick: 1,
    w: ['#9c4d38', '#874030', '#b0664a', '#6e3a2e'],
    door: '#2c6048',
    cliff: 0.05,
    roll: 0.06,
    tree2: 'round',
    fields: 6,
  },
  AT: {
    land: wheel,
    shutter: '#4a6b45',
    open: -0.1,
    hills: [6, 2.0, 1.7],
    cliff: 0.75,
    tree2: 'round',
    fields: 2,
  },
  FI: {
    land: cathedral,
    trim: 1,
    w: ['#a8402f', '#d9b75f', '#9c3b2c'],
    r: '#6b5b52',
    hills: [1, 0.5, 0.9],
    cliff: 0.55,
    tree2: 'birch',
  },
  EL: {
    land: parthenon,
    shutter: '#2f6aa8',
    door: '#2f6aa8',
    tree2: 'cypress',
    hills: [3, 1.2, 1.4],
    cliff: 0.8,
    fields: 3,
  },
};
