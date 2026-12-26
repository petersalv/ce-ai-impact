/** Landmarks of Germany, France, Belgium, Luxembourg, Ireland, Denmark, Portugal, Italy and Malta. See landmarks.js. */
import {
  HOLE,
  TAU,
  arch,
  around,
  column,
  cross,
  crown,
  dome,
  merlons,
  rect,
  slits,
  spire,
  windows,
} from './landmark-kit.js';
import { ASHLAR, CLOTH, COPPERED, GLASS, METAL, PLASTER, TILES, WOOD } from './surfaces.js';

/* ---------- Germany: the Brandenburg Gate ---------- */
function gate(b) {
  const c = '#d6c29b',
    d = '#c3ad84',
    pale = '#e4d4b0',
    X = [-0.93, -0.57, -0.23, 0.23, 0.57, 0.93];
  b.as = PLASTER;
  for (let i = 0; i < 3; i++) b.box(2.28 - i * 0.06, 0.03, 0.98 - i * 0.06, 0, i * 0.03, 0, d);
  /* twelve fluted columns with walls between them: five ways through, the middle one wider */
  for (const x of X) {
    b.as = ASHLAR;
    b.box(0.085, 1.16, 0.56, x, 0.09, 0, d);
    b.as = PLASTER;
    b.box(0.11, 0.2, 0.58, x, 0.09, 0, c);
    for (const z of [-0.34, 0.34]) {
      column(b, x, z, 0.078, 1.16, 0.09, c, 16);
      around(16, 0.0725, (a, u, w) =>
        b.bar([x + u * 1.08, 0.16, z + w * 1.08], [x + u * 0.93, 1.12, z + w * 0.93], 0.006, d),
      );
    }
  }
  /* entablature: architrave, triglyphs and carved panels, cornice */
  b.box(2.12, 0.1, 0.9, 0, 1.25, 0, c);
  b.box(2.08, 0.12, 0.86, 0, 1.35, 0, d);
  for (const z of [-1, 1])
    for (let i = 0; i < 21; i++) {
      const x = -1 + i * 0.1;
      b.box(0.035, 0.12, 0.012, x, 1.35, z * 0.433, pale);
      if (i < 20 && i % 2) b.box(0.05, 0.075, 0.008, x + 0.05, 1.372, z * 0.432, c);
    }
  for (const x of [-1, 1])
    for (let i = 0; i < 9; i++) b.box(0.012, 0.12, 0.035, x * 1.043, 1.35, -0.4 + i * 0.1, pale);
  b.box(2.24, 0.045, 1.02, 0, 1.47, 0, pale);
  b.box(2.16, 0.03, 0.94, 0, 1.515, 0, d);
  /* stepped attic with its relief */
  b.as = ASHLAR;
  b.box(1.56, 0.2, 0.72, 0, 1.545, 0, c);
  b.as = PLASTER;
  b.box(1.3, 0.12, 0.02, 0, 1.585, 0.362, pale);
  for (let i = 0; i < 17; i++)
    b.ball(0.022, -0.6 + i * 0.075, 1.63 + (i % 3) * 0.012, 0.372, d, 1.9);
  b.box(1.64, 0.035, 0.8, 0, 1.745, 0, pale);
  b.box(0.94, 0.09, 0.6, 0, 1.78, 0, c);
  b.box(0.8, 0.05, 0.5, 0, 1.87, 0, pale);
  /* the quadriga: four horses abreast, the chariot and Victory with her staff */
  const g = '#6f9f8b';
  b.as = COPPERED;
  for (let i = 0; i < 4; i++) {
    const x = -0.195 + i * 0.13,
      lift = i % 2 ? 0.02 : 0;
    b.rod([x, 2.09, 0.02], [x, 2.1, 0.2], 0.032, g);
    b.rod([x, 2.1, 0.19], [x + (i - 1.5) * 0.012, 2.22 + lift, 0.25], 0.021, g);
    b.rod(
      [x + (i - 1.5) * 0.012, 2.225 + lift, 0.24],
      [x + (i - 1.5) * 0.02, 2.19 + lift, 0.31],
      0.015,
      g,
    );
    b.bar([x, 2.24, 0.245], [x, 2.12, 0.15], 0.013, g);
    for (const [z, k] of [
      [0.03, 0],
      [0.18, 1],
    ])
      for (const s of [-1, 1]) {
        const step = k && s * (i % 2 ? 1 : -1) > 0;
        b.bar(
          [x + s * 0.018, 2.08, z],
          [x + s * 0.02, step ? 2.03 : 1.99, z + (step ? 0.06 : 0.01)],
          0.009,
          g,
        );
        b.bar(
          [x + s * 0.02, step ? 2.03 : 1.99, z + (step ? 0.06 : 0.01)],
          [x + s * 0.02, step ? 1.97 : 1.92, z + (step ? 0.03 : 0)],
          0.007,
          g,
        );
      }
    b.bar([x, 2.1, 0.01], [x, 2, -0.04], 0.01, g);
  }
  for (const x of [-0.12, 0.12]) {
    b.turn(Math.PI / 2, x, -0.14, () => b.ring(0.075, 0.012, [0, 2, 0], g));
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI;
      b.bar(
        [x, 2 - Math.sin(a) * 0.075, -0.14 - Math.cos(a) * 0.075],
        [x, 2 + Math.sin(a) * 0.075, -0.14 + Math.cos(a) * 0.075],
        0.006,
        g,
      );
    }
  }
  b.box(0.18, 0.1, 0.13, 0, 1.99, -0.13, g);
  b.lathe(
    [
      [0.058, 0],
      [0.035, 0.15],
      [0.045, 0.22],
      [0.02, 0.27],
      [0.001, 0.28],
    ],
    12,
    0,
    2.05,
    -0.14,
    g,
  );
  b.ball(0.03, 0, 2.36, -0.14, g, 1.1);
  for (const s of [-1, 1])
    b.tri([s * 0.02, 2.28, -0.16], [s * 0.17, 2.38, -0.24], [s * 0.05, 2.08, -0.19], g);
  b.bar([0.03, 2.25, -0.12], [0.1, 2.24, -0.05], 0.011, g);
  b.bar([0.1, 2.02, -0.05], [0.1, 2.52, -0.05], 0.007, g);
  b.ring(0.05, 0.009, [0.1, 2.57, -0.05], g);
  b.bar([0.055, 2.64, -0.05], [0.145, 2.64, -0.05], 0.01, g);
  b.ball(0.018, 0.1, 2.66, -0.05, g, 1.4);
  /* the two guard houses, each like a small temple */
  for (const s of [-1, 1]) {
    b.as = ASHLAR;
    b.box(0.3, 0.52, 0.5, s * 1.27, 0, -0.16, c);
    b.as = PLASTER;
    for (const z of [0.16, 0.3])
      for (const x of [-0.11, 0, 0.11])
        if (z > 0.2 || x) column(b, s * 1.27 + x, z, 0.024, 0.5, 0.02, c, 8);
    b.box(0.36, 0.07, 0.78, s * 1.27, 0.52, -0.02, pale);
    b.roof(0.8, 0.13, 0.38, s * 1.27, 0.59, -0.02, d, Math.PI / 2);
  }
  b.as = null;
}

/* ---------- France: the Eiffel Tower ---------- */
function eiffel(b) {
  const c = '#b89470',
    d = '#a5815f',
    /* outer half width and leg width, by height */
    P = [
      [0, 0.86, 0.3],
      [0.3, 0.68, 0.25],
      [0.66, 0.5, 0.2],
      [0.95, 0.385, 0.17],
      [1.32, 0.28, 0.14],
      [1.75, 0.185, 0.11],
      [2.2, 0.125, 0.08],
      [2.75, 0.075, 0.05],
      [3.1, 0.055, 0.04],
    ],
    at = (y) => {
      const i = Math.max(0, P.findIndex((p) => p[0] >= y) - 1),
        [a, e] = [P[i], P[i + 1]],
        k = (y - a[0]) / (e[0] - a[0]);
      return [a[1] + (e[1] - a[1]) * k, a[2] + (e[2] - a[2]) * k];
    };
  b.as = METAL;
  /* four legs, each a square cage of girders with crossed bracing */
  const leg = (sx, sz, y0, y1, n, r) => {
    const node = (y, i, j) => {
      const [w, t] = at(y);
      return [sx * (w - i * t), y, sz * (w - j * t)];
    };
    const Q = [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ];
    for (let k = 0; k < n; k++) {
      const a = y0 + ((y1 - y0) * k) / n,
        e = y0 + ((y1 - y0) * (k + 1)) / n;
      Q.forEach((q, i) => {
        const s = Q[(i + 1) % 4];
        b.bar(node(a, ...q), node(e, ...q), r, c);
        b.bar(node(a, ...q), node(e, ...s), r * 0.5, d);
        b.bar(node(a, ...s), node(e, ...q), r * 0.5, d);
        b.bar(node(e, ...q), node(e, ...s), r * 0.55, d);
      });
    }
  };
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      b.as = ASHLAR;
      b.box(0.42, 0.09, 0.42, x * 0.73, 0, z * 0.73, '#b7a98f');
      b.as = METAL;
      leg(x, z, 0.06, 0.6, 5, 0.017);
      leg(x, z, 0.7, 1.25, 6, 0.013);
    }
  /* the shaft above the second floor */
  for (let k = 0; k < 17; k++) {
    const y = 1.36 + 1.7 * (1 - (1 - k / 17) ** 1.12),
      e = 1.36 + 1.7 * (1 - (1 - (k + 1) / 17) ** 1.12),
      [w] = at(y),
      [v] = at(e);
    for (let i = 0; i < 4; i++) {
      const r = (h, y1, s) => {
        const [x, z] = [
          [s, 1],
          [1, -s],
          [-s, -1],
          [-1, s],
        ][i];
        return [x * h, y1, z * h];
      };
      b.bar(r(w, y, -1), r(v, e, -1), 0.012, c);
      b.bar(r(w, y, -1), r(v, e, 1), 0.0055, d);
      b.bar(r(w, y, 1), r(v, e, -1), 0.0055, d);
      b.bar(r(v, e, -1), r(v, e, 1), 0.006, d);
      if (k < 9) for (const s of [-0.35, 0.35]) b.bar(r(w, y, s), r(v, e, s), 0.007, c);
    }
  }
  /* the great arches under the first floor */
  for (let i = 0; i < 4; i++)
    b.turn((i * Math.PI) / 2, 0, 0, () => {
      const R = 0.53,
        q = (a, r) => [
          Math.cos(a) * r,
          0.06 + Math.sin(a) * r * 0.98,
          0.86 - (0.06 + Math.sin(a) * r) * 0.56,
        ];
      for (let k = 0; k < 18; k++) {
        const a = (k / 18) * Math.PI,
          e = ((k + 1) / 18) * Math.PI;
        b.bar(q(a, R), q(e, R), 0.012, c);
        b.bar(q(a, R - 0.055), q(e, R - 0.055), 0.009, c);
        b.bar(q(a, R), q(e, R - 0.055), 0.005, d);
        b.bar(q(a, R - 0.055), q(e, R), 0.005, d);
      }
    });
  /* the floors, with their arcades and railings */
  const floor = (y, w, h, n) => {
    b.as = PLASTER;
    b.box(w * 2, h * 0.5, w * 2, 0, y, 0, c);
    b.box(w * 2 + 0.05, h * 0.18, w * 2 + 0.05, 0, y + h * 0.5, 0, d);
    b.as = METAL;
    for (let i = 0; i < 4; i++)
      b.turn((i * Math.PI) / 2, 0, 0, () => {
        const z = w + 0.022;
        b.bar([-z, y + h * 1.12, z], [z, y + h * 1.12, z], 0.006, d);
        for (let k = 0; k <= n; k++) {
          const x = -z + (2 * z * k) / n;
          b.bar([x, y + h * 0.6, z], [x, y + h * 1.12, z], 0.004, d);
          b.box(0.012, h * 0.5, 0.008, x, y, z - 0.018, d);
        }
      });
  };
  floor(0.6, 0.545, 0.12, 18);
  b.as = PLASTER;
  for (const s of [-1, 1]) {
    b.box(0.5, 0.09, 0.14, 0, 0.67, s * 0.37, '#a08a70');
    b.box(0.14, 0.09, 0.5, s * 0.37, 0.67, 0, '#a08a70');
  }
  floor(1.25, 0.305, 0.1, 12);
  b.as = PLASTER;
  b.box(0.3, 0.07, 0.3, 0, 1.31, 0, '#a08a70');
  /* the top, with its lantern and mast */
  b.box(0.17, 0.06, 0.17, 0, 3.06, 0, c);
  b.box(0.13, 0.07, 0.13, 0, 3.12, 0, d);
  b.as = METAL;
  b.lathe(
    [
      [0.06, 0],
      [0.055, 0.03],
      [0.03, 0.06],
      [0.012, 0.075],
    ],
    12,
    0,
    3.19,
    0,
    c,
  );
  b.cyl(0.004, 0.013, 0.32, 6, 0, 3.25, 0, d);
  b.as = null;
}

/* ---------- Belgium: the Atomium ---------- */
function atomium(b) {
  const L = 2.34,
    Y0 = 0.36,
    R = 0.262,
    r = (L * Math.SQRT2) / 3,
    steel = '#f4f8fa',
    seam = '#8d9aa3',
    P = [
      [0, Y0, 0],
      ...[0, 1, 2].map((i) => [
        Math.sin(0.35 + (i * TAU) / 3) * r,
        Y0 + L / 3,
        Math.cos(0.35 + (i * TAU) / 3) * r,
      ]),
      ...[0, 1, 2].map((i) => [
        Math.sin(0.35 + ((i + 0.5) * TAU) / 3) * r,
        Y0 + (L * 2) / 3,
        Math.cos(0.35 + ((i + 0.5) * TAU) / 3) * r,
      ]),
      [0, Y0 + L, 0],
      [0, Y0 + L / 2, 0],
    ];
  /* the round entrance hall, and three pairs of props */
  b.as = PLASTER;
  b.cyl(0.42, 0.44, 0.13, 40, 0, 0, 0, '#e4e4de');
  b.cyl(0.47, 0.47, 0.025, 40, 0, 0.13, 0, '#f3f2ec');
  around(20, 0.434, (a, u, w) => b.hole(0.085, 0.085, u, 0.02, w, '#2f4048', a));
  b.as = METAL;
  for (const p of P.slice(1, 4))
    for (const s of [-0.2, 0.2]) {
      const a = Math.atan2(p[0], p[2]) + s;
      b.rod([p[0], p[1] - 0.1, p[2]], [Math.sin(a) * 1.12, 0.03, Math.cos(a) * 1.12], 0.021, seam);
      b.cyl(0.05, 0.06, 0.03, 12, Math.sin(a) * 1.12, 0, Math.cos(a) * 1.12, '#8f9296');
    }
  /* tubes along the edges of the cube, and from each corner to its heart */
  const tube = (i, j, t) => {
    b.rod(P[i], P[j], t, '#e3eaee');
    const d = [0, 1, 2].map((k) => P[j][k] - P[i][k]),
      l = Math.hypot(...d);
    for (const q of [R * 1.02, l - R * 1.02]) {
      const at = (o) => P[i].map((v, k) => v + (d[k] * (q + o)) / l);
      b.rod(at(-0.02), at(0.02), t * 1.35, seam);
    }
  };
  for (let i = 0; i < 8; i++) tube(8, i, 0.05);
  for (let i = 0; i < 3; i++) {
    tube(0, i + 1, 0.047);
    tube(7, i + 4, 0.047);
    tube(i + 1, i + 4, 0.047);
    tube(i + 1, ((i + 2) % 3) + 4, 0.047);
  }
  /* spheres of polished panels with a belt of windows */
  for (const p of P) {
    b.as = METAL;
    b.ball(R, ...p, steel, 1);
    for (let i = 0; i < 3; i++)
      b.turn((i * Math.PI) / 3, p[0], p[2], () => b.ring(R * 1.001, 0.0035, [0, p[1], 0], seam));
    for (const e of [-0.75, -0.3, 0.3, 0.75]) {
      const q = R * Math.cos(e) * 1.001,
        y = p[1] + R * Math.sin(e);
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * TAU,
          f = ((i + 1) / 24) * TAU;
        b.bar(
          [p[0] + Math.sin(a) * q, y, p[2] + Math.cos(a) * q],
          [p[0] + Math.sin(f) * q, y, p[2] + Math.cos(f) * q],
          0.003,
          seam,
        );
      }
    }
    b.as = GLASS;
    around(18, R * 0.995, (a, u, w) =>
      b.box(0.05, 0.028, 0.012, p[0] + u, p[1] - 0.014, p[2] + w, '#22343f', a),
    );
  }
  b.as = METAL;
  b.cyl(0.004, 0.012, 0.3, 6, 0, P[7][1] + R - 0.01, 0, seam);
  b.as = null;
}

/* ---------- Luxembourg: the Adolphe Bridge ---------- */
function bridge(b) {
  const c = '#cdb88f',
    pale = '#e2d3b0',
    H = 1.02,
    span = (w, y, h, n = 26) => {
      const o = [];
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * Math.PI;
        o.push([Math.cos(a) * w, y + Math.sin(a) * h]);
      }
      return o;
    };
  b.as = GLASS;
  b.box(1.5, 0.025, 1.6, 0, 0.03, 0, '#4f8488');
  b.as = PLASTER;
  for (const s of [-1, 1]) b.box(0.5, 0.05, 1.6, s * 0.98, 0.02, 0, '#7f9a58');
  /* two twin walls, each with the great arch, the small ones over its shoulders and one on each bank */
  const holes = [
    span(0.72, 0.03, 0.76),
    ...[-1, 1].flatMap((s) => [
      arch(s * 1.02, 0.08, 0.25, 0.72),
      arch(s * 0.5, 0.75, 0.1, 0.2, 6),
      arch(s * 0.645, 0.6, 0.1, 0.35, 6),
      arch(s * 0.36, 0.84, 0.08, 0.12, 6),
    ]),
  ];
  b.as = ASHLAR;
  for (const z of [-0.23, 0.11]) b.plate(rect(0, 0, 2.62, H), holes, 0.12, 0, 0, z, c);
  /* stones of the arch, picked out */
  b.as = PLASTER;
  for (const z of [-0.236, 0.236]) {
    const o = span(0.745, 0.03, 0.785, 30);
    for (let i = 0; i < 30; i++)
      b.bar([...o[i], z], [...o[i + 1], z], 0.026, i % 2 ? pale : '#d8c59c');
  }
  for (const s of [-1, 1])
    for (const z of [-1, 1]) {
      b.as = ASHLAR;
      b.box(0.13, H, 0.05, s * 0.82, 0, z * 0.25, pale);
      b.box(0.13, H, 0.05, s * 1.24, 0, z * 0.25, pale);
    }
  /* deck, parapet, lamps, and the tram */
  b.as = PLASTER;
  b.box(2.64, 0.05, 0.6, 0, H, 0, pale);
  for (const z of [-0.28, 0.28]) {
    b.box(2.64, 0.018, 0.03, 0, H + 0.13, z, pale);
    for (let i = 0; i < 44; i++) b.box(0.018, 0.08, 0.018, -1.29 + i * 0.06, H + 0.05, z, pale);
  }
  b.as = METAL;
  for (const x of [-1.1, -0.55, 0, 0.55, 1.1])
    for (const z of [-0.28, 0.28]) {
      b.cyl(0.005, 0.008, 0.27, 6, x, H + 0.14, z, '#2f3a3f');
      b.ball(0.02, x, H + 0.42, z, '#ffe7b8', 1);
    }
  b.as = PLASTER;
  for (let i = 0; i < 3; i++) {
    b.box(0.24, 0.13, 0.12, 0.18 + i * 0.25, H + 0.075, 0.07, '#e9ecee');
    b.as = GLASS;
    b.box(0.21, 0.05, 0.124, 0.18 + i * 0.25, H + 0.125, 0.07, '#26343c');
    b.as = PLASTER;
  }
  b.box(0.76, 0.015, 0.1, 0.43, H + 0.205, 0.07, '#b43a3a');
  /* the cathedral spires on the hill behind */
  b.as = ASHLAR;
  b.box(0.95, 0.72, 0.42, -0.55, 0, -0.93, '#e3d4b4');
  b.as = TILES;
  b.roof(0.95, 0.34, 0.46, -0.55, 0.72, -0.93, '#4b5562');
  b.as = null;
  for (let i = 0; i < 5; i++) b.hole(0.08, 0.34, -0.93 + i * 0.19, 0.22, -0.716, HOLE);
  for (const [x, w, h] of [
    [-0.98, 0.24, 1.3],
    [-0.55, 0.2, 1.12],
    [-0.12, 0.24, 1.3],
  ]) {
    b.box(w, h, w, x, 0, -0.93, '#e8dabb');
    b.hole(w * 0.3, 0.22, x, h - 0.32, -0.93 + w / 2 + 0.002, HOLE);
    spire(b, x, -0.93, h, w, 0.98, '#434d5a', { corner: 0.2 });
  }
  b.as = null;
}

/* ---------- Ireland: Glendalough ---------- */
function glendalough(b) {
  const c = '#92958c',
    d = '#7d817a',
    pale = '#b3b6ab',
    X = -0.35,
    Z = -0.1;
  /* the round tower: a high doorway, a few small windows, four under the cap */
  b.lathe(
    [
      [0.33, 0],
      [0.3, 0.08],
      [0.275, 0.7],
      [0.245, 1.6],
      [0.215, 2.38],
    ],
    30,
    X,
    0,
    Z,
    c,
  );
  b.as = PLASTER;
  b.cyl(0.235, 0.225, 0.04, 30, X, 2.37, Z, pale);
  b.as = ASHLAR;
  b.lathe(
    [
      [0.232, 0],
      [0.15, 0.28],
      [0.06, 0.52],
      [0.001, 0.62],
    ],
    30,
    X,
    2.41,
    Z,
    d,
  );
  b.as = null;
  b.hole(0.1, 0.24, X, 0.5, Z + 0.288, '#33302c');
  slits(b, X, Z, 0.262, [0.3], 1.1, 0.055, 0.13);
  slits(b, X, Z, 0.243, [-0.35], 1.62, 0.055, 0.13);
  slits(b, X, Z, 0.224, [0, Math.PI / 2, Math.PI, -Math.PI / 2], 2.12, 0.06, 0.15);
  /* Saint Kevin's church, with a small belfry on its steep stone roof */
  b.box(0.92, 0.46, 0.5, 0.58, 0, -0.4, c);
  b.roof(0.98, 0.5, 0.58, 0.58, 0.46, -0.4, '#71756f');
  b.cyl(0.075, 0.085, 0.42, 16, 0.24, 0.72, -0.4, c);
  b.cone(0.09, 0.2, 16, 0.24, 1.14, -0.4, d);
  slits(b, 0.24, -0.4, 0.079, [0, Math.PI / 2, -Math.PI / 2], 0.98, 0.035, 0.09);
  b.hole(0.15, 0.3, 0.42, 0, -0.149, '#33302c');
  for (const x of [0.66, 0.86]) b.hole(0.06, 0.19, x, 0.15, -0.149, '#33302c');
  /* a roofless gable with its east window */
  b.as = ASHLAR;
  b.plate(
    [
      [-0.3, 0],
      [0.3, 0],
      [0.3, 0.42],
      [0.16, 0.6],
      [0.02, 0.86],
      [-0.1, 0.74],
      [-0.22, 0.5],
      [-0.3, 0.44],
    ],
    [arch(0, 0.18, 0.13, 0.36)],
    0.09,
    -1,
    0,
    -0.42,
    d,
    0.5,
  );
  b.box(0.42, 0.24, 0.08, -0.86, 0, -0.72, d, 1.9);
  /* high crosses and gravestones in the grass */
  b.as = PLASTER;
  const high = (x, z, h, t) =>
    b.turn(t, x, z, () => {
      b.box(h * 0.36, h * 0.1, h * 0.24, 0, 0, 0, d);
      b.box(h * 0.15, h * 0.9, h * 0.12, 0, h * 0.1, 0, pale);
      b.box(h * 0.52, h * 0.13, h * 0.115, 0, h * 0.66, 0, pale);
      b.ring(h * 0.175, h * 0.035, [0, h * 0.725, 0], pale);
      b.box(h * 0.19, h * 0.05, h * 0.16, 0, h * 1, 0, d);
      for (let i = 0; i < 4; i++)
        b.box(h * 0.1, h * 0.09, h * 0.13, 0, h * (0.17 + i * 0.12), 0, c);
    });
  high(0.24, 0.52, 0.52, 0.15);
  high(0.78, 0.42, 0.42, -0.2);
  high(-0.86, 0.5, 0.46, 0.25);
  [
    [-0.55, 0.72, 0.17],
    [-0.2, 0.86, 0.14],
    [0.05, 0.75, 0.15],
    [0.52, 0.72, 0.16],
    [0.95, 0.7, 0.13],
    [-1.05, 0.2, 0.16],
    [1.08, 0.2, 0.15],
    [0.5, 0.18, 0.13],
  ].forEach(([x, z, h], i) =>
    b.plate(
      arch(0, 0, h * 0.62, h, 6),
      [],
      0.028,
      x,
      0.02,
      z,
      i % 2 ? c : pale,
      (i % 5) * 0.12 - 0.25,
    ),
  );
  b.as = null;
}

/* ---------- Denmark: Nyhavn ---------- */
function nyhavn(b) {
  const H = [
      ['#c9473a', 1.02, 0.36, 3],
      ['#e5ab3c', 1.3, 0.4, 3],
      ['#3f7797', 0.98, 0.34, 3],
      ['#efe2c6', 1.22, 0.38, 3],
      ['#d4713a', 1.06, 0.34, 3],
      ['#8aa07a', 1.2, 0.36, 3],
      ['#b5564a', 0.96, 0.34, 3],
    ],
    F = '#f6f2e8';
  let x = -1.27;
  H.forEach(([c, h, w, n], i) => {
    const X = x + w / 2,
      Z = -0.42,
      f = Z + 0.27;
    x += w;
    b.as = PLASTER;
    b.box(w - 0.008, h, 0.54, X, 0.05, Z, c);
    b.box(w, 0.035, 0.57, X, h + 0.03, Z, F);
    b.box(w - 0.006, 0.09, 0.55, X, 0.03, Z, '#7a6f66');
    b.as = TILES;
    b.roof(w, 0.32, 0.6, X, h + 0.065, Z, ['#8c4a38', '#5a4038', '#94513a'][i % 3]);
    /* rows of sash windows, a dormer, a chimney, a coloured door */
    const xs = Array.from({ length: n }, (_, k) => X + (k - (n - 1) / 2) * (w / n) * 0.9);
    windows(
      b,
      xs,
      [0.42, 0.66, 0.9, 1.12].filter((y) => y < h - 0.1),
      f + 0.004,
      0.055,
      0.12,
      F,
    );
    windows(b, [xs[0], xs[2]], [0.16], f + 0.004, 0.06, 0.13, F);
    b.as = WOOD;
    b.box(0.07, 0.22, 0.014, X, 0.05, f + 0.004, ['#2f5f4c', '#7c2f2b', '#22343f'][i % 3]);
    b.as = PLASTER;
    if (i % 2) {
      /* a gable that rises to the street */
      b.plate(
        [
          [-0.13, 0],
          [0.13, 0],
          [0.13, 0.1],
          [0.07, 0.15],
          [0.06, 0.24],
          [0, 0.29],
          [-0.06, 0.24],
          [-0.07, 0.15],
          [-0.13, 0.1],
        ],
        [],
        0.05,
        X,
        h + 0.06,
        f - 0.05,
        c,
      );
      windows(b, [X], [h + 0.09], f + 0.004, 0.06, 0.1, F);
    } else
      for (const s of [-0.07, 0.07]) {
        b.box(0.075, 0.12, 0.12, X + s, h + 0.09, f - 0.1, c);
        windows(b, [X + s], [h + 0.115], f - 0.036, 0.04, 0.06, F);
        b.as = TILES;
        b.roof(0.14, 0.05, 0.095, X + s, h + 0.21, f - 0.1, '#5a4038', Math.PI / 2);
        b.as = PLASTER;
      }
    b.box(0.07, 0.2, 0.09, X + w * 0.36, h + 0.2, Z - 0.02, '#a5604a');
  });
  /* awnings along the quay, and the water with its stone edge */
  b.as = CLOTH;
  for (let i = 0; i < 6; i++) {
    const X = -1.05 + i * 0.42,
      c = ['#e9e1d0', '#2f5f7c', '#e9e1d0', '#b5402f'][i % 4];
    b.tri([X - 0.15, 0.36, -0.14], [X + 0.15, 0.36, -0.14], [X + 0.15, 0.27, 0.03], c);
    b.tri([X - 0.15, 0.36, -0.14], [X + 0.15, 0.27, 0.03], [X - 0.15, 0.27, 0.03], c);
  }
  b.as = WOOD;
  for (let i = 0; i < 12; i++) b.box(0.05, 0.05, 0.05, -1.12 + i * 0.2, 0.05, -0.02, '#8a6b4c');
  b.as = ASHLAR;
  b.box(2.5, 0.1, 0.09, 0, 0, 0.13, '#a79f90');
  b.box(2.3, 0.1, 0.09, 0, 0, 0.88, '#a79f90');
  b.as = GLASS;
  b.box(2.4, 0.03, 0.7, 0, 0.035, 0.5, '#3f6f78');
  /* two old sailing ships and a small boat */
  const ship = (X, Z, l, c, mast, t = 0) =>
    b.turn(t, X, Z, () => {
      b.as = WOOD;
      b.lathe(
        [
          [0.02, 0],
          [0.07, 0.03],
          [0.095, 0.1],
          [0.09, 0.105],
          [0.075, 0.085],
          [0.001, 0.08],
        ],
        20,
        0,
        0.045,
        0,
        c,
        l,
      );
      b.box(0.13 * l * 0.4, 0.055, 0.09, -0.04 * l, 0.125, 0, '#e8dfcb');
      b.bar([0.09 * l, 0.14, 0], [0.135 * l, 0.2, 0], 0.007, '#8a6b4c');
      for (const [mx, h] of mast) {
        b.cyl(0.006, 0.012, h, 7, mx, 0.12, 0, '#9a774f');
        b.bar([mx, 0.25, 0], [mx - 0.2, 0.28, 0], 0.007, '#9a774f');
        b.as = CLOTH;
        b.rod([mx - 0.02, 0.275, 0], [mx - 0.19, 0.3, 0], 0.017, '#e9dfc9');
        b.as = METAL;
        for (const s of [-1, 1])
          for (const o of [-0.09, 0, 0.09])
            b.bar([mx, 0.1 + h * 0.9, 0], [mx + o, 0.13, s * 0.08], 0.0025, '#3b3631');
        b.bar([mx, 0.1 + h * 0.96, 0], [0.135 * l, 0.2, 0], 0.0025, '#3b3631');
        b.bar([mx, 0.1 + h * 0.96, 0], [-0.09 * l, 0.15, 0], 0.0025, '#3b3631');
        b.as = WOOD;
      }
    });
  ship(-0.45, 0.42, 4.2, '#6d3f2a', [
    [0.12, 1.02],
    [-0.16, 0.86],
  ]);
  ship(0.62, 0.46, 3.4, '#28506b', [[0.04, 0.92]], 0.06);
  ship(0.2, 0.74, 1.9, '#a5402f', [], -0.1);
  b.as = null;
}

/* ---------- Portugal: Belém Tower ---------- */
function belem(b) {
  const c = '#e8dec8',
    d = '#d3c6aa',
    X = -0.42,
    Z = 0;
  b.as = GLASS;
  b.box(2.3, 0.025, 2, 0.1, 0.03, 0.05, '#4c8794');
  /* the bastion, pointed towards the river */
  const B = [
    [-0.1, -0.5],
    [0.72, -0.5],
    [1.02, -0.24],
    [1.02, 0.24],
    [0.72, 0.5],
    [-0.1, 0.5],
  ];
  b.as = ASHLAR;
  B.forEach((p, i) => {
    const q = B[(i + 1) % 6],
      l = Math.hypot(q[0] - p[0], q[1] - p[1]),
      a = -Math.atan2(q[1] - p[1], q[0] - p[0]);
    b.box(l + 0.05, 0.46, 0.09, (p[0] + q[0]) / 2, 0.03, (p[1] + q[1]) / 2, c, a);
    if (i === 5) return;
    b.as = PLASTER;
    b.rod([p[0], 0.32, p[1]], [q[0], 0.32, q[1]], 0.016, d);
    b.rod([p[0], 0.5, p[1]], [q[0], 0.5, q[1]], 0.018, d);
    const n = Math.round(l / 0.13);
    for (let k = 0; k < n; k++) {
      const u = (k + 0.5) / n,
        x = p[0] + (q[0] - p[0]) * u,
        z = p[1] + (q[1] - p[1]) * u;
      /* battlements like shields, each with the cross of the Order of Christ */
      b.box(0.088, 0.13, 0.05, x, 0.49, z, c, a);
      b.box(0.05, 0.012, 0.056, x, 0.555, z, '#b5583f', a);
      b.box(0.012, 0.055, 0.056, x, 0.533, z, '#b5583f', a);
    }
    b.as = ASHLAR;
  });
  b.box(0.95, 0.44, 0.98, 0.42, 0.03, 0, c);
  b.as = null;
  for (const z of [-0.547, 0.547])
    for (const x of [0.08, 0.28, 0.48, 0.66])
      b.hole(0.09, 0.12, x, 0.1, z, HOLE, z < 0 ? Math.PI : 0);
  /* a turret with a melon dome */
  const turret = (x, z, y, r, h) => {
    b.as = PLASTER;
    b.lathe(
      [
        [0.01, -r * 1.5],
        [r * 0.7, -r * 0.7],
        [r * 1.05, 0],
      ],
      14,
      x,
      y,
      z,
      d,
    );
    b.cyl(r, r, h, 14, x, y, z, c);
    slits(b, x, z, r * 1.004, [0, 1.57, 3.14, -1.57], y + h * 0.3, r * 0.42, h * 0.45);
    b.cyl(r * 1.14, r * 1.14, r * 0.16, 14, x, y + h, z, d);
    around(10, r * 0.4, (a, u, w) => b.ball(r * 0.6, x + u, y + h + r * 0.42, z + w, c, 1.15));
    b.cone(r * 0.3, r * 0.8, 8, x, y + h + r * 1.2, z, d);
    b.ball(r * 0.18, x, y + h + r * 2.05, z, d, 1);
    b.as = ASHLAR;
  };
  b.as = ASHLAR;
  for (const [x, z] of [B[1], B[2], B[3], B[4]]) turret(x, z, 0.36, 0.075, 0.2);
  /* the tower, four storeys, with the loggia looking south */
  b.box(0.74, 1.42, 0.74, X, 0.03, Z, c);
  b.box(0.54, 0.44, 0.54, X, 1.52, Z, c);
  b.as = PLASTER;
  for (const [y, w] of [
    [0.52, 0.78],
    [0.98, 0.78],
    [1.42, 0.86],
  ])
    b.box(w, 0.035, w, X, y, Z, d);
  b.box(0.62, 0.04, 0.62, X, 1.95, Z, d);
  for (const i of [0, 1, 2, 3])
    b.turn((i * Math.PI) / 2, X, Z, () => {
      merlons(b, [-0.41, 0.4], [0.41, 0.4], 1.455, 7, 0.1, c, 0.045);
      merlons(b, [-0.29, 0.29], [0.29, 0.29], 1.99, 5, 0.09, c, 0.04);
      for (let k = 0; k < 9; k++) b.box(0.035, 0.06, 0.05, -0.36 + k * 0.09, 1.365, 0.385, d);
      for (const x of [-0.12, 0.12]) b.hole(0.085, 0.2, x, 1.62, 0.272, HOLE);
      if (i % 2) {
        for (const x of [-0.18, 0.18]) b.hole(0.1, 0.2, x, 1.1, 0.372, HOLE);
        b.hole(0.11, 0.2, 0, 0.64, 0.372, HOLE);
      } else {
        for (const x of [-0.15, 0.15]) b.hole(0.1, 0.19, x, 1.1, 0.372, HOLE);
      }
    });
  b.box(0.6, 0.05, 0.16, X, 0.58, Z + 0.44, d);
  b.plate(
    rect(0, 0, 0.6, 0.3),
    [-0.225, -0.112, 0, 0.112, 0.225].map((x) => arch(x, 0.07, 0.078, 0.18, 8)),
    0.03,
    X,
    0.63,
    Z + 0.485,
    c,
  );
  b.box(0.6, 0.03, 0.18, X, 0.93, Z + 0.44, d);
  for (let k = 0; k < 7; k++) b.box(0.03, 0.07, 0.1, X - 0.27 + k * 0.09, 0.52, Z + 0.42, d);
  b.as = GLASS;
  b.box(0.56, 0.24, 0.02, X, 0.64, Z + 0.38, '#3a3733');
  for (const x of [-0.37, 0.37])
    for (const z of [-0.37, 0.37]) turret(X + x, Z + z, 1.38, 0.075, 0.2);
  b.as = PLASTER;
  b.hole(0.12, 0.26, X, 0.05, Z + 0.374, HOLE);
  /* the shield of the kingdom and the footbridge */
  b.box(0.14, 0.17, 0.02, X, 1.16, Z + 0.374, d);
  b.as = WOOD;
  b.box(0.62, 0.025, 0.16, -1.08, 0.1, 0, '#9a7a57');
  for (const z of [-0.075, 0.075]) b.box(0.62, 0.012, 0.012, -1.08, 0.2, z, '#7c5f42');
  b.as = null;
}

/* ---------- Italy: the Colosseum ---------- */
function colosseum(b) {
  const c = '#d2b384',
    d = '#bb9a6b',
    pale = '#e4cda2',
    A = 1.16,
    B = 0.96,
    N = 44,
    at = (a, k) => [Math.cos(a) * A * k, Math.sin(a) * B * k],
    /* one bay of a ring: a wall with its arch, half columns and cornice */
    bay = (i, y, h, k, open, depth, col) => {
      const p = at((i / N) * TAU, k),
        q = at(((i + 1) / N) * TAU, k),
        l = Math.hypot(q[0] - p[0], q[1] - p[1]),
        t = -Math.atan2(q[1] - p[1], q[0] - p[0]);
      b.turn(t + Math.PI, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, () => {
        b.as = ASHLAR;
        b.plate(
          rect(0, 0, l + 0.012, h),
          open
            ? [
                open === 1
                  ? arch(0, 0.02, l * 0.56, h * 0.72, 8)
                  : rect(0, h * 0.35, l * 0.24, h * 0.22),
              ]
            : [],
          depth,
          0,
          y,
          -depth / 2,
          col,
        );
        b.as = PLASTER;
        b.box(l + 0.02, h * 0.075, depth * 1.35, 0, y + h * 0.925, 0, pale);
        b.cyl(0.013, 0.015, h * 0.9, 7, l / 2, y + 0.01, depth * 0.52, pale);
      });
    },
    /* where the outer ring has fallen: open towards the visitor's right */
    gone = (i) => i > 4 && i < 17;
  b.as = PLASTER;
  b.lathe(
    [
      [1.23, 0],
      [1.23, 0.03],
      [1.2, 0.03],
      [1.2, 0.055],
      [0.001, 0.055],
    ],
    56,
    0,
    0,
    0,
    '#c9b38a',
    1,
  );
  for (let i = 0; i < N; i++) {
    if (!gone(i)) {
      for (let s = 0; s < 3; s++) bay(i, 0.05 + s * 0.35, 0.35, 0.99, 1, 0.075, c);
      bay(i, 1.1, 0.36, 0.99, i % 2 ? 2 : 3, 0.06, c);
    }
    /* the inner ring, two storeys, a little darker */
    for (let s = 0; s < 2; s++) bay(i, 0.05 + s * 0.35, 0.34, 0.86, 1, 0.06, d);
  }
  /* the raking buttresses that hold the broken ends */
  b.as = ASHLAR;
  for (const i of [5, 17]) {
    const a = (i / N) * TAU,
      [x, z] = at(a, 0.96),
      s = i === 5 ? 1 : -1;
    b.plate(
      [
        [0, 0],
        [0.34, 0],
        [0.03, 1.36],
        [0, 1.36],
      ],
      [],
      0.08,
      x,
      0.05,
      z,
      '#c8966a',
      -a - (s * Math.PI) / 2,
    );
  }
  /* seating in steps down to the arena, and the walls under its floor */
  b.as = PLASTER;
  for (let i = 0; i < 9; i++) {
    const k = 0.83 - i * 0.047,
      y = 0.62 - i * 0.062;
    for (let j = 0; j < N; j++) {
      if ((j * 7 + i * 3) % 11 === 0) continue;
      const p = at((j / N) * TAU, k),
        q = at(((j + 1) / N) * TAU, k);
      b.box(
        Math.hypot(q[0] - p[0], q[1] - p[1]) + 0.012,
        y,
        0.062,
        (p[0] + q[0]) / 2,
        0.05,
        (p[1] + q[1]) / 2,
        i % 2 ? '#c5a677' : '#b6966a',
        -Math.atan2(q[1] - p[1], q[0] - p[0]),
      );
    }
  }
  b.lathe(
    [
      [0.38, 0],
      [0.001, 0],
    ],
    36,
    0,
    0.06,
    0,
    '#8d7350',
    1.2,
  );
  b.as = ASHLAR;
  for (let i = -3; i < 4; i++)
    b.box(0.62 * Math.sqrt(1 - (i / 4.4) ** 2) + 0.12, 0.09, 0.022, 0, 0.06, i * 0.085, '#a98a5e');
  b.as = null;
}

/* ---------- Malta: the Rotunda of Mosta ---------- */
function mosta(b) {
  const c = '#e3c48a',
    d = '#cfab6d',
    pale = '#f0dcb0';
  b.cyl(0.92, 0.94, 0.86, 44, 0, 0, -0.16, c);
  b.as = PLASTER;
  for (const [y, r] of [
    [0.03, 0.955],
    [0.44, 0.95],
    [0.84, 0.97],
  ])
    b.cyl(r, r, 0.035, 44, 0, y, -0.16, pale);
  around(22, 0.928, (a, u, w, i) => {
    b.cyl(0.024, 0.026, 0.8, 7, u, 0.05, w - 0.16, pale);
    const h = a + TAU / 44,
      x = Math.sin(h) * 0.922,
      z = Math.cos(h) * 0.922 - 0.16;
    b.hole(0.085, 0.2, x, 0.56, z, HOLE, h);
    if (i % 2) b.hole(0.085, 0.2, x, 0.14, z, HOLE, h);
  });
  crown(b, 0, -0.16, 0.95, 0.875, 60, 0.07, pale, 0.02);
  b.cyl(0.965, 0.965, 0.018, 44, 0, 0.945, -0.16, pale);
  /* the dome, one of the widest in Europe, and its lantern */
  dome(b, 0, -0.16, 0.86, 0.83, {
    wall: pale,
    skin: d,
    rib: pale,
    n: 16,
    drum: 0.13,
    tall: 0.92,
    finish: PLASTER,
    top: 0.32,
  });
  cross(b, 0, 2.06, -0.16, 0.17);
  /* the portico: two rows of Ionic columns under a pediment */
  for (let i = 0; i < 4; i++) b.box(1.3 - i * 0.03, 0.022, 0.5 - i * 0.04, 0, i * 0.022, 0.92, d);
  for (let i = 0; i < 6; i++)
    for (const z of [0.86, 1.04]) {
      const x = -0.5 + i * 0.2;
      column(b, x, z, 0.036, 0.62, 0.088, pale, 12);
      for (const s of [-1, 1]) b.ball(0.018, x + s * 0.04, 0.688, z + 0.02, pale, 1);
    }
  b.as = ASHLAR;
  b.box(1.22, 0.72, 0.1, 0, 0.06, 0.73, c);
  b.as = PLASTER;
  for (const x of [-0.4, 0, 0.4]) b.hole(x ? 0.12 : 0.17, x ? 0.34 : 0.46, x, 0.09, 0.784, HOLE);
  b.box(1.24, 0.1, 0.42, 0, 0.7, 0.92, pale);
  b.box(1.3, 0.025, 0.48, 0, 0.8, 0.92, d);
  b.roof(0.46, 0.25, 1.28, 0, 0.822, 0.92, d, Math.PI / 2);
  b.tri([-0.56, 0.835, 1.154], [0.56, 0.835, 1.154], [0, 1.045, 1.154], pale);
  for (let i = -2; i < 3; i++)
    b.ball(0.03, i * 0.11, 0.875 + (2 - Math.abs(i)) * 0.03, 1.158, d, 1.2);
  for (const x of [-0.6, 0, 0.6]) {
    const y = x ? 0.83 : 1.07;
    b.box(0.05, 0.04, 0.05, x, y, 1.1, d);
    b.lathe(
      [
        [0.026, 0],
        [0.02, 0.08],
        [0.024, 0.11],
        [0.001, 0.13],
      ],
      9,
      x,
      y + 0.04,
      1.1,
      pale,
    );
    b.ball(0.015, x, y + 0.18, 1.1, pale, 1.1);
  }
  /* two bell towers, with a clock on one */
  for (const s of [-1, 1]) {
    const x = s * 0.79;
    b.as = ASHLAR;
    b.box(0.3, 0.84, 0.32, x, 0, 0.8, c);
    b.as = PLASTER;
    b.box(0.35, 0.035, 0.37, x, 0.82, 0.8, pale);
    b.box(0.25, 0.4, 0.26, x, 0.855, 0.8, c);
    for (const i of [0, 1, 2, 3])
      b.turn((i * Math.PI) / 2, x, 0.8, () => b.hole(0.1, 0.26, 0, 0.9, 0.132, HOLE));
    for (const u of [-0.115, 0.115])
      for (const w of [-0.12, 0.12]) b.cyl(0.018, 0.018, 0.38, 7, x + u, 0.86, 0.8 + w, pale);
    b.box(0.31, 0.03, 0.32, x, 1.255, 0.8, pale);
    dome(b, x, 0.8, 1.28, 0.12, {
      wall: pale,
      skin: d,
      rib: pale,
      n: 8,
      drum: 0.4,
      tall: 1.15,
      finish: PLASTER,
      top: 0.3,
    });
    b.cyl(0.075, 0.075, 0.012, 20, x, 0, 0.8, pale);
    b.hole(0.09, 0.2, x, 0.12, 0.964, HOLE);
    b.turn(0, x, 0.963, () => {
      b.ring(0.058, 0.009, [0, 0.62, 0], pale);
      b.box(0.075, 0.075, 0.004, 0, 0.583, 0, '#f6efdd');
      b.bar([0, 0.62, 0.006], [0, 0.66, 0.006], 0.004, '#33302c');
      b.bar([0, 0.62, 0.006], [0.025, 0.612, 0.006], 0.004, '#33302c');
    });
  }
  b.as = null;
}

export const WEST = {
  DE: { land: gate, shutter: '#5f7a5a', tree2: 'round', hills: [2, 0.8, 1.3], fields: 6 },
  FR: {
    land: eiffel,
    shutter: '#7f98ab',
    tree2: 'round',
    hills: [2, 0.8, 1.4],
    fields: 6,
  },
  BE: { land: atomium, brick: 1, cliff: 0.1, roll: 0.1, tree2: 'poplar', fields: 5 },
  LU: { land: bridge, tree2: 'pine', hills: [2, 0.7, 1], cliff: 0.7 },
  IE: { land: glendalough, tree2: 'bush', hills: [4, 1.1, 1.6], cliff: 0.85 },
  DK: { land: nyhavn, cliff: 0.05, roll: 0.08, tree2: 'poplar', fields: 5 },
  PT: { land: belem, shutter: '#4f7a96', tree2: 'pine', hills: [2, 0.9, 1.3], cliff: 0.7 },
  IT: { land: colosseum, shutter: '#5f7a5a', tree2: 'olive', hills: [3, 1.3, 1.5], cliff: 0.5 },
  MT: { land: mosta, shutter: '#3f7f6a', cliff: 0.85, tree2: 'olive' },
};
