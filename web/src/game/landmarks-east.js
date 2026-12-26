/** Landmarks of the Baltic states, Sweden, Poland, Czechia, Slovakia, Hungary, Slovenia, Croatia, Romania, Bulgaria and Cyprus. */
import {
  GILT,
  HOLE,
  arch,
  around,
  column,
  crag,
  cross,
  crown,
  dome,
  drum,
  fir,
  lancet,
  merlons,
  mound,
  rect,
  slits,
  spire,
  windows,
} from './landmark-kit.js';
import { ASHLAR, BRICK, CLOTH, COPPERED, GLASS, METAL, PLASTER, TILES, WOOD } from './surfaces.js';

const GREEN = '#6fa38f';
/* A flag of three bands on a pole. */
const flag = (b, x, y, z, h, bands) => {
  const was = b.as;
  b.as = METAL;
  b.cyl(0.007, 0.01, h, 6, x, y, z, '#4a4640');
  b.as = CLOTH;
  bands.forEach((c, i) => {
    for (let k = 0; k < 5; k++)
      b.box(
        0.072,
        0.066,
        0.01,
        x + 0.04 + k * 0.068,
        y + h - 0.075 - i * 0.066,
        z + Math.sin(k * 1.3) * 0.014,
        c,
        -Math.cos(k * 1.3) * 0.25,
      );
  });
  b.as = was;
};
/* A four-sided roof with a small overhang. */
const cap = (b, x, z, y, w, h, c) => {
  const was = b.as;
  b.as = TILES;
  b.cone(w * 0.79, h, 4, x, y, z, c, Math.PI / 4);
  b.as = METAL;
  b.ball(0.016, x, y + h, z, GILT, 1.4);
  b.as = was;
};

/* ---------- Sweden: Stockholm City Hall ---------- */
function cityHall(b) {
  const c = '#9c4a35',
    d = '#87402e',
    X = -0.66,
    Z = 0.4;
  b.as = BRICK;
  /* four wings around a courtyard; the one on the water stands on an arcade */
  b.box(1.6, 0.66, 0.36, 0.26, 0, -0.42, c);
  b.box(0.34, 0.66, 0.9, 0.9, 0, 0, c);
  b.box(0.34, 0.66, 0.9, -0.42, 0, -0.1, c);
  b.plate(
    rect(0, 0, 1.36, 0.66),
    Array.from({ length: 9 }, (_, i) => arch(-0.6 + i * 0.15, 0, 0.098, 0.24)),
    0.06,
    0.38,
    0,
    0.53,
    c,
  );
  b.box(1.36, 0.66, 0.24, 0.38, 0, 0.33, d);
  b.as = null;
  for (let i = 0; i < 9; i++) b.hole(0.055, 0.24, -0.22 + i * 0.15, 0.33, 0.594, '#2d3a42');
  for (let i = 0; i < 5; i++) b.hole(0.07, 0.3, -0.36 + i * 0.16, 0.2, -0.603, '#2d3a42', Math.PI);
  for (let i = 0; i < 6; i++)
    b.hole(0.06, 0.26, 1.074, 0.28, -0.38 + i * 0.16, '#2d3a42', Math.PI / 2);
  b.as = COPPERED;
  b.roof(1.42, 0.17, 0.42, 0.38, 0.66, 0.44, GREEN);
  b.roof(1.66, 0.17, 0.42, 0.26, 0.66, -0.42, GREEN);
  b.roof(0.96, 0.17, 0.42, 0.9, 0.66, 0, GREEN, Math.PI / 2);
  b.roof(0.7, 0.17, 0.42, -0.42, 0.66, -0.1, GREEN, Math.PI / 2);
  b.as = PLASTER;
  for (let i = 0; i < 12; i++) b.box(0.05, 0.06, 0.03, -0.24 + i * 0.112, 0.66, 0.585, d);
  /* the moon tower with its little onion */
  b.as = BRICK;
  b.box(0.2, 0.42, 0.2, 0.98, 0.66, 0.44, c);
  b.as = COPPERED;
  b.lathe(
    [
      [0.14, 0],
      [0.12, 0.05],
      [0.05, 0.1],
      [0.08, 0.17],
      [0.05, 0.24],
      [0.008, 0.34],
    ],
    14,
    0.98,
    1.08,
    0.44,
    GREEN,
  );
  b.as = METAL;
  b.ring(0.035, 0.009, [0.98, 1.47, 0.44], GILT);
  /* the great tower: brick that narrows as it climbs, and an open copper belfry */
  b.as = BRICK;
  b.cyl(0.285, 0.36, 2.0, 4, X, 0, Z, c, Math.PI / 4);
  b.as = null;
  for (const i of [0, 1, 2, 3])
    b.turn((i * Math.PI) / 2, X, Z, () => {
      for (const y of [0.42, 0.82, 1.22])
        for (const x of [-0.055, 0.055])
          b.hole(0.04, 0.17, x, y, 0.2545 - y * 0.0265 + 0.002, '#2d3a42');
      b.hole(0.1, 0.22, 0, 1.62, 0.214, '#2d3a42');
    });
  b.as = PLASTER;
  b.box(0.44, 0.035, 0.44, X, 1.99, Z, '#c9b48c');
  b.as = COPPERED;
  for (const x of [-0.16, 0.16])
    for (const z of [-0.16, 0.16]) b.cyl(0.028, 0.032, 0.32, 8, X + x, 2.02, Z + z, GREEN);
  for (const x of [-0.055, 0.055])
    for (const z of [-0.16, 0.16]) b.cyl(0.015, 0.015, 0.3, 7, X + x, 2.02, Z + z, GREEN);
  for (const z of [-0.055, 0.055])
    for (const x of [-0.16, 0.16]) b.cyl(0.015, 0.015, 0.3, 7, X + x, 2.02, Z + z, GREEN);
  b.box(0.42, 0.045, 0.42, X, 2.33, Z, GREEN);
  b.cone(0.29, 0.17, 4, X, 2.37, Z, GREEN, Math.PI / 4);
  for (const x of [-0.055, 0.055])
    for (const z of [-0.055, 0.055]) b.cyl(0.013, 0.013, 0.17, 7, X + x, 2.46, Z + z, GREEN);
  b.lathe(
    [
      [0.11, 0],
      [0.1, 0.04],
      [0.04, 0.09],
      [0.012, 0.16],
      [0.006, 0.26],
    ],
    12,
    X,
    2.62,
    Z,
    GREEN,
  );
  /* the three crowns */
  b.as = METAL;
  for (const [x, z] of [
    [-0.09, 0.05],
    [0.09, 0.05],
    [0, -0.09],
  ]) {
    b.bar([X, 2.76, Z], [X + x, 2.84, Z + z], 0.006, '#8d6a2a');
    b.cyl(0.044, 0.034, 0.03, 14, X + x, 2.84, Z + z, GILT);
    around(5, 0.042, (a, u, w) => b.cone(0.011, 0.045, 4, X + x + u, 2.866, Z + z + w, GILT));
  }
  /* the terrace to the lake */
  b.as = PLASTER;
  b.box(1.3, 0.05, 0.4, 0.38, 0.02, 0.86, '#c8c2b4');
  for (let i = 0; i < 14; i++) b.box(0.02, 0.07, 0.02, -0.24 + i * 0.095, 0.07, 1.04, '#ded8ca');
  b.box(1.3, 0.018, 0.03, 0.38, 0.14, 1.04, '#ded8ca');
  for (const x of [0, 0.75]) {
    b.box(0.08, 0.1, 0.08, x, 0.07, 0.96, '#ded8ca');
    b.as = COPPERED;
    b.rod([x, 0.17, 0.96], [x, 0.3, 0.96], 0.02, GREEN);
    b.ball(0.022, x, 0.32, 0.96, GREEN, 1.1);
    b.as = PLASTER;
  }
  b.as = null;
}

/* ---------- Estonia: the towers of Tallinn ---------- */
function tallinn(b) {
  const c = '#cbbfa6',
    r = '#bd4a34',
    T = [
      [-0.8, 0.35, 0.3, 1.12, 0.78],
      [0.76, 0.4, 0.27, 0.98, 0.7],
      [0.02, -0.55, 0.36, 1.62, 0.95],
      [0.92, -0.5, 0.2, 0.85, 0.55],
      [-0.92, -0.5, 0.2, 0.85, 0.55],
    ];
  /* the town wall: arches on the inside, a covered walk on top */
  const wall = (p, q, h) => {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]),
      a = -Math.atan2(q[1] - p[1], q[0] - p[0]);
    b.turn(a, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, () => {
      const n = Math.max(1, Math.round(l / 0.3));
      b.as = ASHLAR;
      b.box(l, h, 0.08, 0, 0, 0.02, c);
      b.plate(
        rect(0, 0, l, h),
        Array.from({ length: n }, (_, i) =>
          arch(((i + 0.5) / n - 0.5) * l, 0, (l / n) * 0.62, h * 0.72),
        ),
        0.05,
        0,
        0,
        -0.07,
        c,
      );
      b.as = WOOD;
      b.box(l, 0.02, 0.2, 0, h, -0.01, '#7d5e42');
      for (let i = 0; i <= n * 2; i++)
        b.box(0.016, 0.13, 0.016, (i / (n * 2) - 0.5) * l, h + 0.02, 0.07, '#7d5e42');
      b.box(l, 0.05, 0.014, 0, h + 0.02, 0.075, '#8a6a4c');
      b.as = TILES;
      b.roof(l, 0.1, 0.27, 0, h + 0.14, -0.005, r);
    });
  };
  wall([-0.8, 0.35], [-0.2, 0.42], 0.56);
  wall([0.2, 0.42], [0.76, 0.4], 0.56);
  wall([0.76, 0.4], [0.92, -0.5], 0.56);
  wall([0.92, -0.5], [0.02, -0.55], 0.56);
  wall([0.02, -0.55], [-0.92, -0.5], 0.56);
  wall([-0.92, -0.5], [-0.8, 0.35], 0.56);
  b.as = null;
  for (const [x, z, q, h, e] of T) drum(b, x, z, q, h, e, c, r, [-0.45, 0.45]);
  /* the gate between two slim towers */
  b.as = ASHLAR;
  b.plate(rect(0, 0, 0.34, 0.66), [lancet(0, 0, 0.2, 0.42)], 0.2, 0, 0, 0.34, c);
  b.as = WOOD;
  b.box(0.2, 0.4, 0.02, 0, 0, 0.36, '#5b4030');
  merlons(b, [-0.16, 0.44], [0.16, 0.44], 0.66, 3, 0.07, c);
  b.as = null;
  for (const x of [-0.24, 0.24]) drum(b, x, 0.46, 0.105, 0.72, 0.36, c, r, [-0.2, 0.3]);
  /* roofs of the old town and the thin spire of Saint Olaf's */
  for (const [x, z, w, h, k] of [
    [-0.45, -0.05, 0.3, 0.5, '#e6c98f'],
    [-0.1, 0.05, 0.26, 0.42, '#cfd8cc'],
    [0.32, -0.02, 0.3, 0.52, '#e9d6cf'],
    [0.6, -0.12, 0.24, 0.44, '#efe6d2'],
  ]) {
    b.as = PLASTER;
    b.box(w, h, 0.3, x, 0, z, k);
    windows(b, [x - w / 4, x + w / 4], [h * 0.6], z + 0.152, 0.045, 0.09);
    b.as = TILES;
    b.roof(0.34, 0.26, w + 0.05, x, h, z, r, Math.PI / 2);
  }
  b.as = PLASTER;
  b.box(0.24, 1.15, 0.24, 0.42, 0, -0.34, '#ece5d6');
  b.as = null;
  slits(b, 0.42, -0.34, 0.122, [0], 0.85, 0.07, 0.2);
  spire(b, 0.42, -0.34, 1.15, 0.24, 1.3, GREEN, { corner: 0.12 });
  flag(b, 0.02, 2.55, -0.55, 0.5, ['#2a78bd', '#2b2b2b', '#f3f1ea']);
  b.as = null;
}

/* ---------- Latvia: the House of the Blackheads ---------- */
function blackheads(b) {
  const r = '#a8442f',
    pale = '#efe5cf',
    gable = (X, w, h, H, o) => {
      /* a stepped gable with scrolls, bands, statues and rows of windows */
      const S = [];
      const n = 5;
      for (let i = 0; i < n; i++) {
        const x = (w / 2) * (1 - i / n),
          y = h + ((H - h) * i) / n,
          e = h + ((H - h) * (i + 1)) / n;
        S.push([x, y], [x, y + (e - y) * 0.55], [x - w * 0.03, e]);
      }
      const O = [[-w / 2, 0], [w / 2, 0], ...S, ...S.map(([x, y]) => [-x, y]).reverse()];
      b.as = BRICK;
      b.plate(O, [], 0.1, X, 0, 0.42, r);
      b.box(w - 0.02, h, 0.95, X, 0, -0.05, r);
      b.as = TILES;
      b.roof(0.98, H - h - 0.08, w - 0.02, X, h, -0.06, '#7a4032', Math.PI / 2);
      b.as = PLASTER;
      for (let i = 0; i < n; i++) {
        const y = h + ((H - h) * i) / n;
        b.box(w * (1 - i / n) + 0.05, 0.022, 0.14, X, y - 0.01, 0.46, pale);
        if (i)
          for (const s of [-1, 1]) {
            const x = X + s * (w / 2) * (1 - (i - 0.62) / n);
            b.cone(0.022, 0.1, 6, x, y + 0.0, 0.47, pale);
            b.ball(0.016, x, y + 0.11, 0.47, GILT, 1);
          }
      }
      for (const y of [0.4, 0.72]) b.box(w + 0.02, 0.02, 0.02, X, y - 0.05, 0.52, pale);
      for (const x of [-w / 2, w / 2])
        for (let k = 0; k < 9; k++)
          b.box(0.05, 0.045, 0.012, X + x * 0.95, 0.03 + (k * h) / 9, 0.522, pale);
      windows(
        b,
        o.xs.map((x) => X + x),
        [0.1, 0.42, 0.74],
        0.523,
        0.085,
        0.2,
        pale,
      );
      windows(b, [X - w * 0.17, X + w * 0.17], [h + 0.05], 0.523, 0.07, 0.15, pale);
      b.as = METAL;
      b.cyl(0.005, 0.005, 0.2, 5, X, H, 0.47, '#4a4640');
      b.ball(0.022, X, H + 0.03, 0.47, GILT, 1);
      b.box(0.1, 0.045, 0.008, X + 0.035, H + 0.13, 0.47, GILT);
      b.as = PLASTER;
    };
  gable(-0.52, 0.94, 1.06, 2.02, { xs: [-0.33, -0.12, 0.12, 0.33] });
  gable(0.33, 0.66, 0.92, 1.62, { xs: [-0.2, 0, 0.2] });
  /* the great clock, statues in their niches and the doorway */
  b.as = METAL;
  b.turn(0, -0.52, 0, () => {
    b.as = PLASTER;
    b.box(0.3, 0.3, 0.014, 0, 1.3, 0.523, '#2b5f8c');
    b.as = METAL;
    b.ring(0.125, 0.012, [0, 1.45, 0.535], GILT);
    b.ring(0.075, 0.007, [0, 1.45, 0.535], GILT);
    around(12, 0.1, (a, u, w) => b.ball(0.008, u, 1.45 + w, 0.537, GILT, 1));
    b.bar([0, 1.45, 0.54], [0.05, 1.52, 0.54], 0.006, GILT);
    b.bar([0, 1.45, 0.54], [-0.045, 1.42, 0.54], 0.006, GILT);
  });
  for (const x of [-0.85, -0.52, -0.19]) {
    b.as = PLASTER;
    b.box(0.07, 0.02, 0.05, x, 1.0, 0.54, pale);
    b.cone(0.024, 0.13, 8, x, 1.02, 0.545, '#d9d2c2');
    b.ball(0.016, x, 1.155, 0.545, '#d9d2c2', 1.1);
  }
  b.as = PLASTER;
  b.box(0.25, 0.4, 0.05, -0.52, 0, 0.53, pale);
  b.hole(0.13, 0.28, -0.52, 0.03, 0.558, '#3f3227');
  for (let i = 0; i < 3; i++)
    b.box(0.34 - i * 0.04, 0.022, 0.16 - i * 0.04, -0.52, i * 0.022, 0.6, '#b9b0a0');
  /* Saint Peter's: a brick tower and three open galleries under the spire */
  const X = 0.93,
    Z = -0.42;
  b.as = BRICK;
  b.box(0.36, 1.35, 0.36, X, 0, Z, '#b27a5c');
  b.box(0.7, 0.66, 0.5, 0.62, 0, -0.74, '#b27a5c');
  b.as = TILES;
  b.roof(0.72, 0.34, 0.54, 0.62, 0.66, -0.74, '#8c4a38');
  b.as = null;
  for (const y of [0.35, 0.85]) slits(b, X, Z, 0.182, [0, Math.PI / 2], y, 0.1, 0.34);
  let y = 1.35,
    q = 0.19;
  for (let i = 0; i < 3; i++) {
    b.as = COPPERED;
    b.lathe(
      [
        [q * 1.12, 0],
        [q * 1.05, 0.05],
        [q * 0.74, 0.13],
        [q * 0.7, 0.17],
      ],
      16,
      X,
      y,
      Z,
      GREEN,
    );
    around(8, q * 0.62, (a, u, w) => b.cyl(0.013, 0.013, 0.2, 6, X + u, y + 0.16, Z + w, GREEN));
    b.cyl(q * 0.42, q * 0.42, 0.2, 8, X, y + 0.16, Z, '#3b4a45');
    b.cyl(q * 0.8, q * 0.8, 0.02, 16, X, y + 0.35, Z, GREEN);
    y += 0.36;
    q *= 0.74;
  }
  b.cyl(0.003, q * 0.95, 0.62, 10, X, y, Z, GREEN);
  b.as = METAL;
  b.ball(0.025, X, y + 0.62, Z, GILT, 1);
  b.box(0.09, 0.05, 0.008, X, y + 0.68, Z, GILT);
  b.as = null;
}

/* ---------- Lithuania: Gediminas Tower ---------- */
function gediminas(b) {
  const c = '#a9523c',
    d = '#8f4433',
    H = 0.62;
  mound(b, 1.26, 0.62, H, '#6f8a48', '#c9b68f');
  for (const [a, r, y, h] of [
    [0.9, 0.98, 0.2, 0.34],
    [1.5, 0.88, 0.32, 0.42],
    [2.1, 1.02, 0.16, 0.38],
    [-0.9, 0.95, 0.24, 0.4],
    [-1.5, 1.05, 0.12, 0.34],
    [-2.2, 0.9, 0.3, 0.42],
    [3, 0.98, 0.2, 0.4],
  ])
    fir(b, Math.sin(a) * r, y, Math.cos(a) * r, h, '#55783a');
  /* a stone foot, three storeys of brick, eight sides */
  b.as = ASHLAR;
  b.cyl(0.445, 0.5, 0.3, 8, 0, H - 0.05, 0, '#a59a88', Math.PI / 8);
  b.as = BRICK;
  b.cyl(0.4, 0.43, 0.88, 8, 0, H + 0.24, 0, c, Math.PI / 8);
  b.cyl(0.335, 0.345, 0.42, 8, 0, H + 1.1, 0, c, Math.PI / 8);
  b.as = PLASTER;
  b.cyl(0.42, 0.41, 0.035, 8, 0, H + 1.09, 0, '#c9a184', Math.PI / 8);
  b.cyl(0.37, 0.35, 0.05, 8, 0, H + 1.5, 0, '#c9a184', Math.PI / 8);
  b.as = BRICK;
  around(8, 0.33, (a, u, w) => {
    const px = Math.cos(a),
      pz = -Math.sin(a);
    for (const s of [-0.075, 0.075])
      b.box(0.075, 0.12, 0.06, u + px * s, H + 1.55, w + pz * s, c, a);
    b.box(0.26, 0.045, 0.05, u, H + 1.53, w, d, a);
  });
  b.as = null;
  around(8, 1, (a) => {
    const at = (r, y, w, h) => b.hole(w, h, Math.sin(a) * r, y, Math.cos(a) * r, '#33302c', a);
    at(0.394, H + 0.36, 0.1, 0.24);
    at(0.385, H + 0.74, 0.11, 0.26);
    at(0.32, H + 1.18, 0.09, 0.22);
  });
  b.as = WOOD;
  b.box(0.13, 0.22, 0.02, 0, H, 0.462, '#4d3527');
  /* what is left of the upper castle */
  b.as = BRICK;
  b.box(0.36, 0.2, 0.08, -0.42, H - 0.04, -0.36, d, 0.8);
  b.box(0.2, 0.13, 0.08, 0.5, H - 0.04, -0.2, d, -0.7);
  flag(b, 0, H + 1.5, 0, 0.85, ['#edbb35', '#2f7d4c', '#b9342f']);
  b.as = null;
}

/* ---------- Poland: Saint Mary's, Kraków ---------- */
function mariacki(b) {
  const c = '#a8513b',
    d = '#8f4332',
    pale = '#e3d3b4',
    slate = '#3f4a50';
  /* nave and choir with buttresses and tall lancets */
  b.as = BRICK;
  b.box(0.7, 1.02, 1.5, 0, 0, -0.34, c);
  b.box(1.12, 0.5, 1.05, 0, 0, -0.18, c);
  b.as = TILES;
  b.roof(1.54, 0.66, 0.78, 0, 1.02, -0.34, '#5d7f74', Math.PI / 2);
  for (const s of [-1, 1]) {
    b.as = TILES;
    b.plate(
      [
        [0, 0],
        [0.24, 0],
        [0, 0.24],
      ],
      [],
      1.06,
      s * 0.34,
      0.5,
      s > 0 ? -0.71 : 0.35,
      '#5d7f74',
      s > 0 ? 0 : Math.PI,
    );
    for (let i = 0; i < 6; i++) {
      const z = 0.24 - i * 0.24;
      b.as = BRICK;
      b.box(0.1, 0.92, 0.05, s * 0.38, 0, z - 0.12, d);
      b.as = PLASTER;
      b.cone(0.035, 0.14, 4, s * 0.4, 0.92, z - 0.12, pale, Math.PI / 4);
      b.as = null;
      b.hole(0.08, 0.34, s * 0.352, 0.62, z, HOLE, (s * Math.PI) / 2);
      if (i < 4) b.hole(0.08, 0.22, s * 0.562, 0.14, z, HOLE, (s * Math.PI) / 2);
    }
  }
  /* the west front, its great window and porch */
  b.as = BRICK;
  b.plate(
    [
      [-0.36, 0],
      [0.36, 0],
      [0.36, 1.05],
      [0, 1.72],
      [-0.36, 1.05],
    ],
    [lancet(0, 0.52, 0.24, 0.72)],
    0.08,
    0,
    0,
    0.42,
    c,
  );
  b.as = GLASS;
  b.box(0.26, 0.74, 0.02, 0, 0.5, 0.43, '#33454f');
  b.as = PLASTER;
  for (const x of [-0.045, 0.045]) b.box(0.012, 0.62, 0.02, x, 0.52, 0.47, pale);
  b.as = PLASTER;
  b.cyl(0.15, 0.15, 0.3, 6, 0, 0, 0.62, pale, Math.PI / 6);
  b.as = COPPERED;
  b.lathe(
    [
      [0.18, 0],
      [0.13, 0.08],
      [0.05, 0.13],
      [0.012, 0.22],
    ],
    12,
    0,
    0.3,
    0.62,
    GREEN,
  );
  b.as = null;
  b.hole(0.1, 0.22, 0, 0.02, 0.755, '#3f3227');
  /* the two unequal towers */
  const tower = (x, w, h, n) => {
    b.as = BRICK;
    b.box(w, h, w, x, 0, 0.55, c);
    b.as = PLASTER;
    for (let i = 1; i <= n; i++)
      b.box(w + 0.03, 0.022, w + 0.03, x, (h * i) / n - 0.02, 0.55, pale);
    for (const u of [-1, 1])
      for (const v of [-1, 1])
        for (let k = 0; k < 14; k++)
          if (k % 2)
            b.box(
              0.05,
              (h / 14) * 0.6,
              0.05,
              x + (u * (w - 0.04)) / 2,
              (h * k) / 14,
              0.55 + (v * (w - 0.04)) / 2,
              pale,
            );
    b.as = null;
    for (const i of [0, 1, 3])
      b.turn((i * Math.PI) / 2, x, 0.55, () => {
        for (let k = 0; k < n; k++)
          for (const u of [-0.07, 0.07])
            b.hole(0.06, (h / n) * 0.62, u, (h * (k + 0.16)) / n, w / 2 + 0.002, HOLE);
      });
  };
  tower(-0.42, 0.36, 1.72, 5);
  tower(0.42, 0.34, 1.34, 4);
  /* the taller one: eight sides, sixteen turrets, and the gilded crown of 1666 */
  b.as = BRICK;
  b.cyl(0.165, 0.17, 0.36, 8, -0.42, 1.72, 0.55, c, Math.PI / 8);
  b.as = null;
  around(8, 0.156, (a, u, w) => b.hole(0.055, 0.24, -0.42 + u, 1.78, 0.55 + w, HOLE, a));
  spire(b, -0.42, 0.55, 2.08, 0.32, 1.0, slate, { turrets: 8, corner: 0.3 });
  b.as = METAL;
  b.cyl(0.082, 0.07, 0.035, 16, -0.42, 2.62, 0.55, GILT);
  around(8, 0.08, (a, u, w) => b.cone(0.014, 0.06, 4, -0.42 + u, 2.65, 0.55 + w, GILT));
  /* the lower one: a Renaissance dome with small lanterns */
  dome(b, 0.42, 0.55, 1.36, 0.155, {
    wall: pale,
    skin: slate,
    n: 8,
    drum: 0.25,
    tall: 1.1,
    top: 0.6,
  });
  for (const u of [-0.14, 0.14])
    for (const v of [-0.14, 0.14]) {
      b.as = PLASTER;
      b.cyl(0.026, 0.026, 0.09, 8, 0.42 + u, 1.36, 0.55 + v, pale);
      b.as = COPPERED;
      b.cone(0.034, 0.09, 8, 0.42 + u, 1.45, 0.55 + v, slate);
    }
  b.as = null;
}

/* ---------- Czechia: the church of Our Lady before Týn ---------- */
function tyn(b) {
  const c = '#c6b48f',
    d = '#a99872',
    pale = '#ddcfae',
    slate = '#3d434e';
  b.box(0.92, 1.12, 1.3, 0, 0, -0.32, c);
  b.box(1.3, 0.6, 1.2, 0, 0, -0.32, c);
  b.as = TILES;
  b.roof(1.34, 0.72, 0.98, 0, 1.12, -0.32, '#8d4a38', Math.PI / 2);
  b.as = null;
  for (const s of [-1, 1])
    for (let i = 0; i < 5; i++) {
      b.box(0.1, 0.78, 0.05, s * 0.66, 0, 0.12 - i * 0.24, d);
      b.cone(0.036, 0.16, 4, s * 0.67, 0.78, 0.12 - i * 0.24, pale, Math.PI / 4);
      b.hole(0.1, 0.32, s * 0.652, 0.16, 0 - i * 0.24, HOLE, (s * Math.PI) / 2);
      b.hole(0.08, 0.3, s * 0.462, 0.72, 0 - i * 0.24, HOLE, (s * Math.PI) / 2);
    }
  /* the gable between the towers, with the golden Virgin */
  b.plate(
    [
      [-0.32, 0],
      [0.32, 0],
      [0.32, 1.3],
      [0.18, 1.44],
      [0.16, 1.66],
      [0, 1.98],
      [-0.16, 1.66],
      [-0.18, 1.44],
      [-0.32, 1.3],
    ],
    [lancet(0, 0.68, 0.26, 0.6)],
    0.09,
    0,
    0,
    0.36,
    c,
  );
  b.as = GLASS;
  b.box(0.28, 0.62, 0.02, 0, 0.66, 0.37, '#33454f');
  b.as = PLASTER;
  for (const x of [-0.045, 0.045]) b.box(0.012, 0.5, 0.02, x, 0.68, 0.42, pale);
  b.box(0.68, 0.03, 0.12, 0, 1.3, 0.39, pale);
  b.as = METAL;
  b.ball(0.072, 0, 1.55, 0.455, GILT, 1.25);
  b.cone(0.034, 0.13, 8, 0, 1.49, 0.5, '#f4d27c');
  b.ball(0.018, 0, 1.63, 0.5, '#f4d27c', 1.1);
  /* two towers that are not quite twins */
  for (const [x, w, h] of [
    [-0.5, 0.36, 1.78],
    [0.5, 0.4, 1.78],
  ]) {
    b.as = ASHLAR;
    b.box(w, h, w, x, 0, 0.42, c);
    for (const u of [-1, 1])
      for (const v of [-1, 1])
        b.box(0.06, h * 0.93, 0.06, x + (u * w) / 2, 0, 0.42 + (v * w) / 2, d);
    b.as = PLASTER;
    for (const y of [0.62, 1.16, 1.74]) b.box(w + 0.09, 0.035, w + 0.09, x, y, 0.42, pale);
    b.as = null;
    for (const i of [0, 1, 2, 3])
      b.turn((i * Math.PI) / 2, x, 0.42, () => {
        b.hole(0.13, 0.3, 0, 0.74, w / 2 + 0.002, HOLE);
        for (const u of [-0.075, 0.075]) b.hole(0.085, 0.4, u, 1.26, w / 2 + 0.002, HOLE);
      });
    /* a steep roof, four turrets at its foot and four more half way up */
    b.as = TILES;
    b.cyl(0.03, w * 0.66, 0.98, 4, x, h, 0.42, slate, Math.PI / 4);
    for (const [k, y, r, e] of [
      [0.5, h - 0.03, 0.052, 0.36],
      [0.27, h + 0.42, 0.04, 0.3],
    ])
      for (const u of [-1, 1])
        for (const v of [-1, 1]) {
          b.as = PLASTER;
          b.cyl(r * 0.72, r * 0.72, 0.11, 8, x + u * w * k, y, 0.42 + v * w * k, slate);
          b.as = TILES;
          b.cone(r, e, 8, x + u * w * k, y + 0.1, 0.42 + v * w * k, slate);
          b.as = METAL;
          b.ball(0.014, x + u * w * k, y + 0.1 + e, 0.42 + v * w * k, GILT, 1);
        }
    b.as = METAL;
    b.cyl(0.006, 0.006, 0.18, 5, x, h + 0.94, 0.42, GILT);
    b.ball(0.036, x, h + 0.99, 0.42, GILT, 1);
  }
  /* the arcaded houses that stand before it on the square */
  for (const [x, w, k] of [
    [-0.36, 0.7, '#ead9b0'],
    [0.36, 0.72, '#e6c3a4'],
  ]) {
    b.as = PLASTER;
    b.plate(
      rect(0, 0, w, 0.52),
      [-0.24, 0, 0.24].map((u) => arch(u, 0, 0.17, 0.2)),
      0.05,
      x,
      0,
      0.92,
      k,
    );
    b.box(w, 0.5, 0.26, x, 0.02, 0.78, k);
    b.box(w - 0.06, 0.2, 0.02, x, 0, 0.915, '#4f453c');
    windows(
      b,
      [-0.24, -0.08, 0.08, 0.24].map((u) => x + u),
      [0.31],
      0.974,
      0.06,
      0.12,
    );
    b.box(w + 0.02, 0.025, 0.08, x, 0.51, 0.94, pale);
    for (const u of [-0.24, 0, 0.24]) {
      b.plate(arch(0, 0, 0.21, 0.17, 12), [], 0.05, x + u, 0.53, 0.92, k);
      b.ball(0.016, x + u, 0.72, 0.945, pale, 1.2);
    }
    b.as = TILES;
    b.roof(w, 0.18, 0.28, x, 0.52, 0.78, '#9c5140');
  }
  b.as = null;
}

/* ---------- Slovakia: Bratislava Castle ---------- */
function hrad(b) {
  const w = '#f5f1e6',
    d = '#ddd5c3',
    r = '#a94a34',
    H = 0.45;
  mound(b, 1.36, 0.98, H, '#71884a', '#c9b68f');
  for (const [a, q, y, h] of [
    [1.2, 1.2, 0.12, 0.36],
    [1.8, 1.24, 0.1, 0.42],
    [-1.3, 1.2, 0.12, 0.4],
    [-1.9, 1.22, 0.1, 0.36],
    [2.6, 1.18, 0.14, 0.4],
  ])
    fir(b, Math.sin(a) * q, y, Math.cos(a) * q, h, '#4e7038');
  /* the terrace wall */
  b.as = ASHLAR;
  b.box(1.66, 0.12, 1.42, 0, H - 0.03, 0, '#b7ab95');
  b.as = PLASTER;
  for (const z of [-1, 1]) {
    b.box(1.68, 0.03, 0.03, 0, H + 0.13, z * 0.71, d);
    for (let i = 0; i < 22; i++) b.box(0.02, 0.06, 0.02, -0.82 + i * 0.078, H + 0.08, z * 0.71, d);
  }
  const Y = H + 0.09;
  /* four wings around a court, a tower on each corner, the Crown Tower taller */
  for (const z of [-0.36, 0.36]) b.box(1.16, 0.74, 0.32, 0, Y, z, w);
  for (const x of [-0.46, 0.46]) b.box(0.3, 0.74, 0.6, x, Y, 0, w);
  for (const i of [0, 1, 2, 3]) {
    const s = i % 2 ? Math.PI / 2 : 0,
      z = i % 2 ? 0.612 : 0.522;
    const t = (i >> 1) * Math.PI + s;
    windows(
      b,
      (i % 2 ? [-0.2, -0.07, 0.07, 0.2] : [-0.36, -0.24, -0.12, 0, 0.12, 0.24, 0.36]).filter(
        (x) => i !== 0 || x,
      ),
      [Y + 0.1, Y + 0.33, Y + 0.54],
      z,
      0.055,
      0.12,
      '#e8dfcd',
      t,
    );
  }
  b.box(1.2, 0.03, 1.08, 0, Y + 0.72, 0, d);
  b.box(0.58, 0.035, 0.38, 0, Y + 0.722, 0, '#a79d8c');
  b.as = TILES;
  for (const z of [-0.36, 0.36]) b.roof(1.16, 0.24, 0.38, 0, Y + 0.75, z, r);
  for (const x of [-0.46, 0.46]) b.roof(0.72, 0.22, 0.36, x, Y + 0.75, 0, r, Math.PI / 2);
  for (const x of [-0.3, 0, 0.3]) {
    b.as = PLASTER;
    b.box(0.07, 0.07, 0.08, x, Y + 0.8, 0.49, w);
    b.hole(0.035, 0.045, x, Y + 0.81, 0.532, HOLE);
    b.as = TILES;
    b.roof(0.1, 0.04, 0.09, x, Y + 0.87, 0.49, r, Math.PI / 2);
  }
  for (const x of [-0.62, 0.62])
    for (const z of [-0.5, 0.5]) {
      const main = x < 0 && z < 0,
        q = main ? 0.36 : 0.27,
        h = main ? 1.32 : 0.98;
      b.as = PLASTER;
      b.box(q, h, q, x, Y, z, w);
      b.box(q + 0.04, 0.03, q + 0.04, x, Y + h - 0.01, z, d);
      for (const u of [-1, 1])
        for (const v of [-1, 1])
          for (let k = 0; k < 8; k += 1)
            if (k % 2)
              b.box(
                0.05,
                (h / 8) * 0.7,
                0.05,
                x + u * (q / 2 - 0.02),
                Y + (h * k) / 8,
                z + v * (q / 2 - 0.02),
                d,
              );
      for (const i of [0, 1, 2, 3])
        b.turn((i * Math.PI) / 2, x, z, () => {
          for (const y of [0.32, 0.56, 0.78, 1.04])
            if (y < h - 0.15) b.hole(0.06, 0.13, 0, Y + y, q / 2 + 0.002, HOLE);
        });
      cap(b, x, z, Y + h + 0.02, q + 0.03, main ? 0.34 : 0.27, r);
    }
  /* the gate and Svatopluk on his horse */
  b.as = PLASTER;
  b.box(0.24, 0.32, 0.04, 0, Y, 0.53, d);
  b.hole(0.13, 0.23, 0, Y + 0.01, 0.552, '#3f3227');
  b.box(0.14, 0.1, 0.08, 0, Y, 0.65, '#a79d8c');
  b.as = COPPERED;
  b.rod([-0.045, Y + 0.17, 0.65], [0.045, Y + 0.18, 0.65], 0.02, '#55806f');
  b.rod([0.045, Y + 0.18, 0.65], [0.075, Y + 0.24, 0.65], 0.013, '#55806f');
  for (const x of [-0.04, 0.04]) b.bar([x, Y + 0.16, 0.65], [x, Y + 0.1, 0.65], 0.008, '#55806f');
  b.rod([0, Y + 0.19, 0.65], [0, Y + 0.27, 0.65], 0.014, '#55806f');
  b.ball(0.014, 0, Y + 0.29, 0.65, '#55806f', 1);
  b.as = null;
}

/* ---------- Hungary: the Parliament ---------- */
function orszaghaz(b) {
  const w = '#efe5d0',
    d = '#d8cbb0',
    r = '#8a3a30',
    pin = (x, y, z, h) => {
      b.as = PLASTER;
      b.cyl(0.013, 0.015, h * 0.45, 5, x, y, z, w);
      b.cone(0.02, h * 0.6, 5, x, y + h * 0.42, z, w);
    };
  /* the river front: two long wings on an arcade */
  b.as = PLASTER;
  b.box(2.5, 0.06, 1.0, 0, 0, 0.02, d);
  for (const s of [-1, 1]) {
    b.as = PLASTER;
    b.box(0.86, 0.6, 0.5, s * 0.74, 0.04, -0.02, w);
    b.plate(
      rect(0, 0, 0.86, 0.24),
      Array.from({ length: 8 }, (_, i) => lancet(-0.375 + i * 0.107, 0, 0.074, 0.19, 4)),
      0.03,
      s * 0.74,
      0.05,
      0.3,
      w,
    );
    b.box(0.86, 0.02, 0.09, s * 0.74, 0.29, 0.29, d);
    b.box(0.86, 0.18, 0.01, s * 0.74, 0.05, 0.235, '#5a5148');
    for (let i = 0; i < 8; i++) {
      const x = s * 0.74 - 0.375 + i * 0.107;
      for (const z of [-1, 1])
        b.hole(0.05, 0.22, x, 0.36, z > 0 ? 0.232 : -0.272, HOLE, z > 0 ? 0 : Math.PI);
      pin(x + 0.053, 0.62, 0.23, 0.26);
      pin(x + 0.053, 0.62, -0.26, 0.26);
      b.as = PLASTER;
      b.box(0.018, 0.56, 0.03, x + 0.053, 0.06, 0.24, d);
    }
    b.box(0.88, 0.03, 0.54, s * 0.74, 0.63, -0.02, d);
    b.as = TILES;
    b.roof(0.88, 0.28, 0.5, s * 0.74, 0.66, -0.02, r);
    for (const x of [-0.27, 0, 0.27]) {
      b.as = PLASTER;
      b.box(0.06, 0.09, 0.06, s * 0.74 + x, 0.7, 0.17, w);
      b.hole(0.03, 0.055, s * 0.74 + x, 0.715, 0.202, HOLE);
      b.as = TILES;
      b.cone(0.05, 0.1, 4, s * 0.74 + x, 0.79, 0.17, r, Math.PI / 4);
    }
    /* pavilions at the ends and either side of the dome */
    for (const [x, h, q] of [
      [1.2, 0.92, 0.22],
      [0.36, 1.08, 0.2],
    ])
      for (const z of [-0.2, 0.2]) {
        b.as = PLASTER;
        b.box(q, h, q, s * x, 0.04, z, w);
        b.box(q + 0.03, 0.025, q + 0.03, s * x, h + 0.02, z, d);
        for (const i of [0, 1, 2, 3])
          b.turn((i * Math.PI) / 2, s * x, z, () =>
            [0.14, 0.42, 0.7].forEach((y) => b.hole(0.07, 0.19, 0, y, q / 2 + 0.002, HOLE)),
          );
        spire(b, s * x, z, h + 0.04, q, x > 1 ? 0.52 : 0.7, r, { corner: 0.3 });
      }
  }
  /* the middle: a gabled front, sixteen sides and the great ribbed dome */
  b.as = PLASTER;
  b.box(0.56, 0.86, 0.8, 0, 0.04, 0, w);
  b.plate(
    [
      [-0.2, 0],
      [0.2, 0],
      [0.2, 0.86],
      [0, 1.14],
      [-0.2, 0.86],
    ],
    [lancet(0, 0.4, 0.22, 0.46), ...[-0.12, 0, 0.12].map((x) => lancet(x, 0, 0.085, 0.24, 4))],
    0.06,
    0,
    0.04,
    0.42,
    w,
  );
  b.as = GLASS;
  b.box(0.24, 0.46, 0.01, 0, 0.44, 0.425, '#33454f');
  b.box(0.36, 0.24, 0.01, 0, 0.05, 0.425, '#3a3530');
  b.as = PLASTER;
  for (const x of [-0.035, 0.035]) b.box(0.01, 0.4, 0.015, x, 0.44, 0.455, w);
  for (const x of [-0.21, 0.21]) pin(x, 0.88, 0.45, 0.42);
  pin(0, 1.18, 0.45, 0.22);
  b.as = PLASTER;
  b.cyl(0.4, 0.42, 0.2, 16, 0, 0.88, 0, w);
  around(16, 0.4, (a, u, v) => {
    pin(u * 1.03, 1.05, v * 1.03, 0.3);
    b.bar([u, 1.12, v], [u * 0.83, 1.28, v * 0.83], 0.01, w);
  });
  b.as = PLASTER;
  b.cyl(0.32, 0.33, 0.36, 16, 0, 1.06, 0, w);
  around(16, 0.327, (a, u, v) => b.hole(0.06, 0.23, u, 1.12, v, HOLE, a), Math.PI / 16);
  around(16, 0.33, (a, u, v) => pin(u, 1.36, v, 0.24));
  dome(b, 0, 0, 1.42, 0.325, {
    wall: w,
    skin: r,
    rib: '#d9b169',
    n: 16,
    drum: 0,
    tall: 1.35,
    finish: TILES,
    top: 0,
  });
  spire(b, 0, 0, 1.84, 0.15, 0.66, w, { turrets: 8, corner: 0.2 });
  b.as = METAL;
  b.ball(0.022, 0, 2.52, 0, '#c23a34', 1);
  /* steps down to the Danube */
  b.as = ASHLAR;
  b.box(2.5, 0.07, 0.07, 0, 0, 0.66, '#b7ab95');
  b.as = GLASS;
  b.box(2.3, 0.025, 0.5, 0, 0.03, 0.95, '#4c7f86');
  b.as = null;
}

/* ---------- Slovenia: Lake Bled ---------- */
function bled(b) {
  const w = '#f5f0e4',
    d = '#d9cfbb',
    r = '#8a4a38';
  b.as = PLASTER;
  b.cyl(1.47, 1.52, 0.05, 56, 0, 0, 0, '#cbbd98');
  b.as = GLASS;
  b.cyl(1.4, 1.4, 0.045, 56, 0, 0.012, 0, '#2f7f8c');
  /* the island, wooded, with ninety-nine steps up to the church */
  b.as = PLASTER;
  b.lathe(
    [
      [0.7, 0],
      [0.66, 0.05],
      [0.56, 0.13],
      [0.42, 0.2],
      [0.001, 0.22],
    ],
    30,
    0,
    0.045,
    0,
    '#66893f',
    1.12,
  );
  b.lathe(
    [
      [0.73, 0],
      [0.72, 0.045],
      [0.6, 0.05],
    ],
    30,
    0,
    0.03,
    0,
    '#a99c84',
    1.12,
  );
  for (let i = 0; i < 9; i++)
    b.box(
      0.17,
      0.028,
      0.05,
      0.04,
      0.05 + i * 0.024,
      0.68 - i * 0.045,
      i % 2 ? '#d5cbb8' : '#c2b7a2',
    );
  b.box(0.56, 0.38, 0.3, 0.1, 0.24, 0, w);
  b.cyl(0.15, 0.15, 0.36, 16, 0.38, 0.24, 0, w);
  b.as = TILES;
  b.roof(0.58, 0.2, 0.36, 0.1, 0.62, 0, r);
  b.cone(0.18, 0.2, 16, 0.4, 0.6, 0, r);
  b.as = null;
  for (const x of [-0.06, 0.1, 0.26]) b.hole(0.06, 0.17, x, 0.36, 0.152, HOLE);
  b.hole(0.08, 0.16, -0.05, 0.24, 0.152, '#4d3527');
  /* the bell tower stands apart */
  b.as = PLASTER;
  b.box(0.19, 0.92, 0.19, -0.33, 0.24, 0.04, w);
  for (const y of [0.55, 0.86, 1.14]) b.box(0.21, 0.018, 0.21, -0.33, y, 0.04, d);
  b.as = null;
  for (const i of [0, 1, 2, 3])
    b.turn((i * Math.PI) / 2, -0.33, 0.04, () => {
      b.hole(0.08, 0.17, 0, 0.93, 0.097, HOLE);
      b.hole(0.035, 0.1, 0, 0.64, 0.097, HOLE);
    });
  spire(b, -0.33, 0.04, 1.16, 0.19, 0.56, '#4a4038', { turrets: 0 });
  b.as = PLASTER;
  b.box(0.24, 0.22, 0.2, -0.16, 0.22, -0.3, '#eadcc0');
  b.as = TILES;
  b.roof(0.28, 0.13, 0.25, -0.16, 0.44, -0.3, r);
  for (const [x, z, h] of [
    [0.62, 0.1, 0.36],
    [0.56, -0.2, 0.44],
    [0.36, -0.36, 0.42],
    [0.1, -0.46, 0.38],
    [-0.42, -0.3, 0.42],
    [-0.6, -0.08, 0.38],
    [-0.56, 0.22, 0.32],
    [0.44, 0.3, 0.32],
    [-0.3, 0.4, 0.28],
    [0.27, 0.42, 0.26],
  ])
    fir(b, x, 0.09, z, h, ['#3f6b3c', '#4e7a3e', '#35603a'][Math.round(h * 100) % 3]);
  /* the castle on its cliff at the shore */
  b.turn(0, 0.85, -1.02, () => {
    crag(b, 0.36, 0.25, 0.62, ['#a59c8c', '#b3aa99', '#968e80'], 5);
    b.as = PLASTER;
    b.box(0.4, 0.16, 0.24, 0, 0.6, 0, w);
    b.as = TILES;
    b.roof(0.42, 0.12, 0.28, 0, 0.76, 0, r);
    b.as = PLASTER;
    b.cyl(0.075, 0.08, 0.3, 14, -0.2, 0.58, 0.07, w);
    b.as = TILES;
    b.cone(0.1, 0.16, 14, -0.2, 0.88, 0.07, r);
    b.as = null;
    for (const x of [-0.06, 0.06, 0.16]) b.hole(0.03, 0.06, x, 0.66, 0.122, HOLE);
  });
  /* pletna boats under their striped awnings */
  for (const [x, z, t] of [
    [0.62, 0.82, 0.3],
    [-0.62, 0.86, -0.4],
    [-1.0, 0.2, 1.2],
  ])
    b.turn(t, x, z, () => {
      b.as = WOOD;
      b.lathe(
        [
          [0.02, 0],
          [0.05, 0.015],
          [0.062, 0.05],
          [0.052, 0.045],
          [0.001, 0.03],
        ],
        16,
        0,
        0.05,
        0,
        '#7a5238',
        2.7,
      );
      for (const u of [-0.08, 0.08])
        for (const v of [-0.04, 0.04]) b.box(0.007, 0.1, 0.007, u, 0.09, v, '#5b4030');
      b.as = CLOTH;
      for (let i = 0; i < 6; i++)
        b.box(0.034, 0.012, 0.11, -0.085 + i * 0.034, 0.19, 0, i % 2 ? '#f0e8d8' : '#c2452f');
    });
  b.as = null;
}

/* ---------- Croatia: the walls of Dubrovnik ---------- */
function dubrovnik(b) {
  const c = '#ddd0b2',
    d = '#c6b693',
    w = '#efe6d2',
    r = '#c4623c',
    K = [
      [-1.05, 0.62],
      [-0.42, 0.78],
      [0.42, 0.78],
      [1.02, 0.62],
      [1.1, -0.5],
      [0.2, -0.82],
      [-1.0, -0.72],
    ];
  /* the wall: a sloping foot, a walk and its battlements */
  K.forEach((p, i) => {
    const q = K[(i + 1) % K.length],
      l = Math.hypot(q[0] - p[0], q[1] - p[1]),
      a = -Math.atan2(q[1] - p[1], q[0] - p[0]);
    b.turn(a, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, () => {
      b.as = ASHLAR;
      b.box(l + 0.08, 0.5, 0.15, 0, 0, 0, c);
      b.box(l + 0.1, 0.13, 0.21, 0, 0, 0, d);
      b.as = PLASTER;
      b.box(l + 0.1, 0.02, 0.19, 0, 0.42, 0, d);
      merlons(
        b,
        [-l / 2, i === 2 || i < 2 ? 0.06 : -0.06],
        [l / 2, i === 2 || i < 2 ? 0.06 : -0.06],
        0.5,
        Math.round(l / 0.1),
        0.075,
        c,
        0.035,
      );
    });
  });
  const bastion = (x, z, q, h, o = 0) => {
    b.as = ASHLAR;
    b.cyl(q, q * 1.16, h, 28, x, 0, z, c);
    b.as = PLASTER;
    b.cyl(q * 1.1, q, 0.05, 28, x, h - 0.02, z, d);
    b.cyl(q * 1.1, q * 1.1, 0.05, 28, x, h + 0.03, z, c);
    crown(b, x, z, q * 1.06, h + 0.08, Math.round(q * 62), 0.075, c, 0.035);
    b.as = null;
    slits(b, x, z, q * 1.03, [-0.5, 0.3, 1.2, -1.4], h * 0.62, 0.045, 0.11);
    if (!o) return;
    b.as = ASHLAR;
    b.cyl(q * 0.6, q * 0.62, 0.26, 24, x, h + 0.05, z, c);
    crown(b, x, z, q * 0.58, h + 0.31, 12, 0.07, c, 0.03);
  };
  bastion(-1.02, 0.62, 0.2, 0.74);
  bastion(1.0, 0.62, 0.19, 0.7);
  bastion(1.1, -0.5, 0.21, 0.78);
  bastion(0.2, -0.82, 0.16, 0.7);
  bastion(-0.98, -0.7, 0.31, 1.12, 1);
  /* the gate with its bridge and Saint Blaise above */
  b.as = ASHLAR;
  b.box(0.42, 0.62, 0.16, 0, 0, 0.8, c);
  merlons(b, [-0.2, 0.86], [0.2, 0.86], 0.62, 5, 0.07, c, 0.035);
  b.as = null;
  b.hole(0.17, 0.3, 0, 0, 0.882, '#3f3227');
  b.hole(0.08, 0.13, 0, 0.42, 0.882, '#8d7f68');
  b.as = PLASTER;
  b.cone(0.018, 0.09, 7, 0, 0.42, 0.89, w);
  b.box(0.2, 0.04, 0.3, 0, 0, 1.02, d);
  /* the old town: stone houses under tiled roofs, a street through the middle */
  const T = [
    [-0.72, 0.32, 0.3, 0.46],
    [-0.38, 0.42, 0.26, 0.4],
    [0.38, 0.42, 0.28, 0.42],
    [0.72, 0.3, 0.28, 0.48],
    [-0.62, -0.06, 0.28, 0.54],
    [-0.28, 0.06, 0.26, 0.48],
    [0.26, 0.08, 0.24, 0.46],
    [0.82, -0.08, 0.28, 0.5],
    [-0.5, -0.42, 0.26, 0.56],
    [-0.14, -0.3, 0.26, 0.5],
    [0.8, -0.36, 0.24, 0.5],
    [-0.1, -0.6, 0.26, 0.52],
  ];
  T.forEach(([x, z, q, h], i) => {
    b.as = PLASTER;
    b.box(q, h, 0.24, x, 0, z, i % 3 ? w : '#e6d8ba');
    windows(b, [x - q * 0.24, x + q * 0.24], [h * 0.66], z + 0.122, 0.04, 0.08, '#d2c5a8');
    b.as = TILES;
    if (i % 2) b.roof(q + 0.05, 0.14, 0.3, x, h, z, ['#c4623c', '#cf7348', '#b95736'][i % 3]);
    else
      b.roof(0.3, 0.14, q + 0.05, x, h, z, ['#c4623c', '#cf7348', '#b95736'][i % 3], Math.PI / 2);
  });
  /* the cathedral dome and the bell tower on the Stradun */
  b.as = PLASTER;
  b.box(0.4, 0.62, 0.42, 0.42, 0, -0.4, w);
  b.as = TILES;
  b.roof(0.46, 0.13, 0.44, 0.42, 0.62, -0.4, r, Math.PI / 2);
  dome(b, 0.42, -0.4, 0.66, 0.15, {
    wall: w,
    skin: '#7f9c94',
    rib: '#9fb8b0',
    n: 8,
    drum: 0.75,
    tall: 1.05,
    top: 0.4,
  });
  b.as = PLASTER;
  b.box(0.15, 1.18, 0.15, 0.1, 0, -0.08, w);
  for (const y of [0.62, 0.9, 1.16]) b.box(0.18, 0.02, 0.18, 0.1, y, -0.08, d);
  b.as = null;
  slits(b, 0.1, -0.08, 0.077, [0, Math.PI / 2, Math.PI, -Math.PI / 2], 0.95, 0.06, 0.16);
  dome(b, 0.1, -0.08, 1.18, 0.068, {
    wall: w,
    skin: '#7f9c94',
    n: 8,
    drum: 0.4,
    tall: 1.1,
    top: 0.5,
  });
  b.as = null;
}

/* ---------- Romania: Bran Castle ---------- */
function bran(b) {
  const w = '#efe6d2',
    s = '#b3a993',
    r = '#94432f',
    beam = '#5b4030',
    H = 0.62;
  crag(b, 1.12, 0.74, H, ['#8f8a7c', '#a19b8b', '#7f7b70'], 6);
  for (const [a, q, y, h] of [
    [0.9, 1.02, 0.1, 0.46],
    [1.5, 1.08, 0.06, 0.52],
    [2.2, 1.0, 0.1, 0.5],
    [-0.8, 1.06, 0.06, 0.44],
    [-1.4, 1.02, 0.1, 0.54],
    [-2.1, 1.08, 0.06, 0.5],
    [3.1, 1.04, 0.08, 0.52],
    [0.35, 1.12, 0.02, 0.34],
  ])
    fir(b, Math.sin(a) * q, y, Math.cos(a) * q, h, '#3c5f38');
  /* bare stone below, white walls above */
  b.as = ASHLAR;
  b.box(1.16, 0.34, 0.86, 0, H - 0.06, 0, s);
  b.as = PLASTER;
  b.box(0.7, 0.62, 0.62, 0.02, H + 0.26, 0.06, w);
  b.box(0.36, 0.78, 0.5, 0.4, H + 0.26, -0.16, w);
  b.box(0.42, 1.2, 0.42, -0.4, H + 0.2, -0.16, w);
  const T = (x, z, y, l, h, q, c = r, t = 0) => {
    b.as = TILES;
    b.roof(l, h, q, x, y, z, c, t);
    b.as = PLASTER;
  };
  T(0.02, 0.06, H + 0.88, 0.78, 0.36, 0.72);
  T(0.4, -0.16, H + 1.04, 0.58, 0.32, 0.44, '#a24a34', Math.PI / 2);
  cap(b, -0.4, -0.16, H + 1.4, 0.48, 0.56, r);
  /* a timber gallery under the eaves of the keep */
  b.as = WOOD;
  b.box(0.47, 0.03, 0.47, -0.4, H + 1.17, -0.16, beam);
  for (const i of [0, 1, 2, 3])
    b.turn((i * Math.PI) / 2, -0.4, -0.16, () => {
      for (let k = 0; k < 6; k++) b.box(0.016, 0.2, 0.016, -0.22 + k * 0.088, H + 1.2, 0.225, beam);
      b.box(0.46, 0.06, 0.012, 0, H + 1.2, 0.228, '#7a5a42');
    });
  /* round towers at two corners, one with a bay on brackets */
  for (const [x, z, q, y, h, e] of [
    [0.46, 0.3, 0.17, 0.02, 1.08, 0.52],
    [-0.42, 0.36, 0.14, 0.02, 0.82, 0.44],
  ]) {
    b.as = PLASTER;
    b.cyl(q, q * 1.05, h, 20, x, H + y, z, w);
    b.cyl(q * 1.12, q * 1.02, 0.05, 20, x, H + y + h * 0.72, z, s);
    b.cyl(q * 1.12, q * 1.12, h * 0.24, 20, x, H + y + h * 0.76, z, w);
    b.as = null;
    slits(b, x, z, q * 1.124, [-0.5, 0.35, 1.2], H + y + h * 0.82, 0.045, 0.1);
    slits(b, x, z, q * 1.03, [-0.1], H + y + h * 0.42, 0.045, 0.1);
    b.as = TILES;
    b.lathe(
      [
        [q * 1.34, 0],
        [q * 1.05, e * 0.18],
        [q * 0.5, e * 0.6],
        [0.004, e],
      ],
      20,
      x,
      H + y + h,
      z,
      r,
    );
    b.as = METAL;
    b.ball(0.014, x, H + y + h + e, z, GILT, 1.5);
  }
  /* windows, chimneys and the long stair */
  windows(b, [-0.2, -0.04, 0.12, 0.26], [H + 0.62], 0.373, 0.055, 0.1, '#b3a993');
  windows(b, [-0.12, 0.1], [H + 0.38], 0.373, 0.05, 0.08, '#b3a993');
  b.as = null;
  for (const [y, k] of [
    [H + 0.5, 0.05],
    [H + 0.84, 0.06],
  ])
    slits(b, -0.4, -0.16, 0.212, [0, -Math.PI / 2], y, k, 0.12);
  for (const z of [-0.3, -0.04]) b.hole(0.05, 0.11, 0.582, H + 0.72, z, HOLE, Math.PI / 2);
  b.as = WOOD;
  b.box(0.36, 0.02, 0.1, 0.02, H + 0.8, 0.41, beam);
  for (let k = 0; k < 7; k++) b.box(0.012, 0.09, 0.012, -0.15 + k * 0.057, H + 0.81, 0.45, beam);
  b.as = PLASTER;
  for (const [x, z, y] of [
    [0.16, -0.06, 1.12],
    [0.34, -0.34, 1.18],
  ]) {
    b.box(0.07, 0.24, 0.07, x, H + y - 0.06, z, w);
    b.box(0.09, 0.025, 0.09, x, H + y + 0.18, z, r);
  }
  b.as = ASHLAR;
  for (let i = 0; i < 12; i++)
    b.box(0.16, 0.055, 0.06, 0.02, 0.0 + i * 0.05, 1.12 - i * 0.055, i % 2 ? s : '#a39a86');
  b.hole(0.12, 0.22, 0.02, H - 0.04, 0.434, '#3f3227');
  b.as = null;
}

/* ---------- Bulgaria: Alexander Nevsky Cathedral ---------- */
function nevsky(b) {
  const w = '#f1ebdd',
    d = '#d9cba8',
    g = '#7fa896',
    /* a front with nested arches */
    bays = (xs, y, z, k, h, t = 0) => {
      b.as = PLASTER;
      for (const x of xs)
        b.turn(t, 0, 0, () => {
          b.plate(arch(x, y, k + 0.06, h + 0.05), [arch(x, y, k, h)], 0.03, 0, 0, z, d);
          b.as = null;
          b.hole(k * 0.6, h * 0.76, x, y + 0.01, z + 0.004, HOLE);
          b.as = PLASTER;
        });
    };
  b.as = PLASTER;
  b.box(2.02, 0.05, 1.66, 0, 0, -0.08, '#c9bfaa');
  for (let i = 0; i < 4; i++)
    b.box(0.8 - i * 0.05, 0.02, 0.4 - i * 0.05, 0, 0.0 + i * 0.02, 0.86, '#c9bfaa');
  b.as = ASHLAR;
  b.box(1.82, 0.6, 1.1, 0, 0.04, -0.06, w);
  b.box(1.36, 0.92, 0.94, 0, 0.04, -0.12, w);
  b.box(0.8, 1.12, 0.8, 0, 0.04, -0.12, w);
  b.as = PLASTER;
  for (const [x, h, z, y] of [
    [1.88, 0.03, 1.16, 0.62],
    [1.42, 0.03, 1, 0.95],
    [0.86, 0.03, 0.86, 1.15],
  ])
    b.box(x, h, z, 0, y, y > 0.7 ? -0.12 : -0.06, d);
  for (const y of [0.2, 0.36, 0.5]) b.box(1.835, 0.012, 1.115, 0, y, -0.06, '#e3c9a4');
  bays([-0.72, -0.5, 0.5, 0.72], 0.1, 0.49, 0.14, 0.4);
  bays([-0.36, -0.12, 0.12, 0.36], 0.1, 0.912, 0.13, 0.4, Math.PI / 2);
  bays([-0.36, -0.12, 0.12, 0.36], 0.1, 0.912, 0.13, 0.4, -Math.PI / 2);
  bays([-0.5, 0.5], 0.7, 0.352, 0.11, 0.2);
  /* rounded gables over the arms of the cross */
  for (const i of [0, 1, 3])
    b.turn((i * Math.PI) / 2, 0, -0.12, () => {
      b.as = PLASTER;
      b.plate(arch(0, 0, 0.6, 0.5, 18), [arch(0, 0, 0.5, 0.42, 18)], 0.05, 0, 0.72, 0.4, d);
      b.as = null;
      for (const x of [-0.14, 0, 0.14]) b.hole(0.08, x ? 0.22 : 0.3, x, 0.76, 0.412, HOLE);
    });
  /* half domes of green copper on the shoulders */
  const half = (x, z, y, q, skin) =>
    dome(b, x, z, y, q, {
      wall: w,
      skin,
      rib: skin === g ? '#9cc0b0' : '#f0c965',
      n: 10,
      drum: 0.42,
      tall: 0.95,
      top: 0.12,
      finish: skin === g ? COPPERED : METAL,
    });
  half(-0.7, 0.24, 0.64, 0.19, g);
  half(0.7, 0.24, 0.64, 0.19, g);
  half(-0.7, -0.42, 0.64, 0.19, g);
  half(0.7, -0.42, 0.64, 0.19, g);
  half(-0.46, -0.12, 0.97, 0.2, g);
  half(0.46, -0.12, 0.97, 0.2, g);
  /* the main dome and the bell tower, both leafed in gold */
  const Y = dome(b, 0, -0.12, 1.17, 0.4, {
    wall: w,
    skin: GILT,
    rib: '#f0c965',
    n: 16,
    drum: 0.62,
    tall: 0.92,
    top: 0.12,
    finish: METAL,
  });
  cross(b, 0, Y - 0.05, -0.12, 0.2);
  b.as = ASHLAR;
  b.box(0.56, 1.0, 0.34, 0, 0.04, 0.6, w);
  b.box(0.44, 0.52, 0.32, 0, 1.02, 0.6, w);
  b.as = PLASTER;
  b.box(0.62, 0.03, 0.4, 0, 1.02, 0.6, d);
  b.box(0.5, 0.03, 0.38, 0, 1.53, 0.6, d);
  b.plate(arch(0, 0, 0.4, 0.56, 16), [arch(0, 0, 0.3, 0.48, 16)], 0.05, 0, 0.06, 0.76, d);
  b.hole(0.2, 0.38, 0, 0.07, 0.774, '#4d3527');
  for (const i of [0, 1, 3])
    b.turn((i * Math.PI) / 2, 0, 0.6, () => {
      const z = i ? 0.222 : 0.162;
      for (const x of i ? [0] : [-0.1, 0.1]) b.hole(0.1, 0.3, x, 1.12, z, HOLE);
    });
  bays([0], 0.68, 0.772, 0.2, 0.26);
  const y1 = dome(b, 0, 0.6, 1.55, 0.2, {
    wall: w,
    skin: GILT,
    rib: '#f0c965',
    n: 10,
    drum: 0.45,
    tall: 1,
    top: 0.15,
    finish: METAL,
  });
  cross(b, 0, y1 - 0.03, 0.6, 0.14);
  b.as = null;
}

/* ---------- Cyprus: the sanctuary and theatre of Kourion ---------- */
function kourion(b) {
  const c = '#eadfc8',
    d = '#d2c2a0',
    s = '#bfae8b';
  /* the theatre: a half circle of stone benches open to the sea */
  b.as = PLASTER;
  for (let i = 0; i < 9; i++) {
    const r = 0.5 + i * 0.082,
      n = 26;
    for (let k = 0; k < n; k++) {
      const a = Math.PI * 0.5 + 0.1 + ((Math.PI - 0.2) * (k + 0.5)) / n;
      if (i > 6 && (k * 5 + i) % 7 === 0) continue;
      b.box(
        (Math.PI * r) / n + 0.012,
        0.06 + i * 0.055,
        0.085,
        Math.sin(a) * r,
        0,
        Math.cos(a) * r - 0.05,
        i % 2 ? d : '#dccfae',
        a,
      );
    }
  }
  for (const a of [2.1, 2.62, 3.14, 3.66, 4.18])
    for (let i = 0; i < 9; i++)
      b.box(
        0.05,
        0.075 + i * 0.055,
        0.05,
        Math.sin(a) * (0.47 + i * 0.082),
        0,
        Math.cos(a) * (0.47 + i * 0.082) - 0.05,
        s,
        a,
      );
  b.cyl(0.46, 0.46, 0.02, 32, 0, 0.02, -0.05, '#dfd2b3');
  /* the temple of Apollo: its steps, the corner that was put back up, and fallen drums */
  for (let i = 0; i < 4; i++)
    b.box(1.42 - i * 0.06, 0.04, 0.9 - i * 0.06, 0, i * 0.04, 0.62, i % 2 ? c : d);
  const Y = 0.16,
    h = 1.12;
  for (const [x, z, k] of [
    [-0.52, 0.9, 1],
    [-0.18, 0.9, 1],
    [0.18, 0.9, 1],
    [0.52, 0.9, 1],
    [-0.52, 0.42, 1],
    [0.52, 0.42, 0.56],
    [-0.18, 0.42, 0.3],
  ]) {
    if (k === 1) {
      column(b, x, z, 0.062, h, Y, c, 14);
      around(12, 0.057, (a, u, w) =>
        b.bar(
          [x + u * 1.08, Y + 0.06, z + w * 1.08],
          [x + u * 0.94, Y + h * 0.9, z + w * 0.94],
          0.006,
          d,
        ),
      );
      b.box(0.17, 0.035, 0.17, x, Y + h - 0.05, z, c);
    } else {
      b.cyl(0.084, 0.087, 0.04, 14, x, Y, z, c);
      b.cyl(0.058, 0.063, h * k, 14, x, Y + 0.03, z, c);
    }
  }
  b.box(1.24, 0.1, 0.17, 0, Y + h, 0.9, c);
  b.box(1.3, 0.03, 0.21, 0, Y + h + 0.1, 0.9, d);
  b.box(0.16, 0.1, 0.62, -0.52, Y + h, 0.66, c);
  for (let i = 0; i < 12; i++) b.box(0.05, 0.05, 0.01, -0.55 + i * 0.1, Y + h + 0.03, 0.988, d);
  /* half of the pediment still stands */
  b.plate(
    [
      [-0.64, 0],
      [0.3, 0],
      [0.22, 0.09],
      [0.12, 0.17],
      [0, 0.24],
    ],
    [],
    0.12,
    0,
    Y + h + 0.13,
    0.84,
    c,
  );
  b.bar([-0.66, Y + h + 0.13, 0.97], [0.0, Y + h + 0.385, 0.97], 0.022, d);
  b.as = ASHLAR;
  b.box(0.5, 0.42, 0.08, -0.26, Y, 0.24, d);
  b.box(0.3, 0.2, 0.08, 0.3, Y, 0.24, d);
  b.as = PLASTER;
  for (const [x, z, t] of [
    [0.92, 0.72, 0.4],
    [1.05, 0.98, 1.1],
    [-0.98, 0.86, -0.5],
  ])
    b.turn(t, x, z, () => {
      b.rod([-0.09, 0.075, 0], [0.09, 0.075, 0], 0.062, c);
      b.bar([-0.092, 0.075, 0], [-0.085, 0.075, 0], 0.05, d);
    });
  b.box(0.18, 0.08, 0.16, 0.78, 0.02, 1.08, d, 0.5);
  b.box(0.15, 0.1, 0.15, -1.1, 0.02, 0.62, c, 0.3);
  b.as = null;
}

export const EAST = {
  SE: { land: cityHall, tree2: 'birch', hills: [2, 0.6, 1], cliff: 0.6 },
  EE: { land: tallinn, tree2: 'birch', cliff: 0.4, roll: 0.12 },
  LV: { land: blackheads, tree2: 'pine', cliff: 0.1, roll: 0.12, fields: 5 },
  LT: { land: gediminas, tree2: 'pine', cliff: 0.25, fields: 4 },
  PL: { land: mariacki, tree2: 'round', cliff: 0.2, fields: 6 },
  CZ: { land: tyn, tree2: 'pine', hills: [2, 0.8, 1.3], fields: 5 },
  SK: { land: hrad, tree2: 'round', hills: [4, 1.7, 1.5], cliff: 0.7 },
  HU: { land: orszaghaz, tree2: 'poplar', cliff: 0.1, roll: 0.12, fields: 6 },
  SI: { land: bled, tree2: 'round', hills: [3, 1.0, 1.2], cliff: 0.7 },
  HR: { land: dubrovnik, shutter: '#5f7a5a', tree2: 'pine', hills: [3, 1.2, 1.3], cliff: 0.85 },
  RO: { land: bran, tree2: 'round', hills: [4, 1.6, 1.5], cliff: 0.6 },
  BG: { land: nevsky, tree2: 'pine', hills: [3, 1.4, 1.5], fields: 4 },
  CY: { land: kourion, tree2: 'cypress', hills: [2, 1.1, 1.3], cliff: 0.8 },
};
