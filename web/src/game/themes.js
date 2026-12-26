/* One look per country: ground, houses, trees, air, own name and a landmark built from simple solids.
   b.box(w,h,d,x,y,z,colour,turn) · b.cyl(top,bottom,h,sides,x,y,z,colour) · b.cone(r,h,sides,x,y,z,colour,turn) · b.ball(r,x,y,z,colour,squash) · b.roof(w,h,d,x,y,z,colour,turn)
   y is always the underside of the piece. */
export const GOLD = '#e8b23a',
  STONE = '#d9cdb4',
  WHITE = '#f6f3ea',
  SLATE = '#4c5b6b',
  COPPER = '#5fa894',
  TILE = '#c1593a',
  DARK = '#33404c',
  WATER = '#4aa3c4';
const colonnade = (b, n, w, d, h, y, c, r = 0.055) => {
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + (w * i) / (n - 1);
    b.cyl(r, r * 1.15, h, 8, x, y, d / 2, c);
    b.cyl(r, r * 1.15, h, 8, x, y, -d / 2, c);
  }
};
const spire = (b, x, z, w, h, s, wall, roof, y = 0) => {
  b.box(w, h, w, x, y, z, wall);
  b.cone(w * 0.74, s, 4, x, y + h, z, roof, Math.PI / 4);
};
const tower = (b, x, z, r, h, s, wall, roof, y = 0) => {
  b.cyl(r, r * 1.04, h, 12, x, y, z, wall);
  b.cone(r * 1.28, s, 12, x, y + h, z, roof);
};
const dome = (b, x, z, r, y, c, drum, top = GOLD) => {
  b.cyl(r * 0.96, r * 0.96, r * 0.5, 16, x, y, z, drum);
  b.ball(r, x, y + r * 0.5, z, c, 1);
  b.cyl(0.02, 0.03, r * 0.6, 6, x, y + r * 1.45, z, top);
};
/* Openings on the faces that look at the camera. Always dark: ice blue windows are data and belong to the houses. */
const HOLE = '#4d4741',
  row = (b, xs, y, z, w, h, c = HOLE) => xs.forEach((x) => b.hole(w, h, x, y, z, c)),
  round = (b, x, z, r, turns, y, w, h, c = HOLE) =>
    turns.forEach((a) => b.hole(w, h, x + Math.sin(a) * r, y, z + Math.cos(a) * r, c, a));
export const T27 = {
  AT: {
    own: 'Österreich',
    g: '#7db069',
    w: ['#f3e3b8', '#f6f0e0', '#e7c9a0'],
    r: '#7a4a38',
    tree: 'pine',
    sky: 'alp',
    spot: 'The giant wheel, Vienna',
    land(b) {
      b.box(1.5, 0.16, 0.7, 0, 0, 0, '#b9a98c');
      for (const z of [-0.22, 0.22]) {
        b.rod([-0.62, 0.1, z], [0, 1.65, z], 0.045, '#7c2f2b');
        b.rod([0.62, 0.1, z], [0, 1.65, z], 0.045, '#7c2f2b');
      }
      return {
        spin: {
          at: [0, 1.65, 0],
          speed: 0.25,
          make(k) {
            k.ring(1.32, 0.035, [0, 0, 0.1], '#8f3a33');
            k.ring(1.32, 0.035, [0, 0, -0.1], '#8f3a33');
            for (let i = 0; i < 8; i++) {
              const a = (i * Math.PI) / 4,
                x = Math.cos(a),
                y = Math.sin(a);
              k.rod([0, 0, 0], [x * 1.32, y * 1.32, 0], 0.016, '#d8d2c4');
              k.box(0.26, 0.2, 0.2, x * 1.32, y * 1.32 - 0.1, 0, '#c8372d');
            }
          },
        },
      };
    },
  },
  BE: {
    own: 'België · Belgique',
    g: '#93ab63',
    w: ['#c98a5a', '#e2c58f', '#a8523a'],
    r: '#5b4a44',
    roof: 'step',
    tree: 'round',
    sky: 'west',
    spot: 'The Atomium, Brussels',
    land(b) {
      const P = [
          [0, 0.35, 0],
          [0, 2.75, 0],
          [0.95, 1.15, 0],
          [-0.95, 1.15, 0],
          [0, 1.15, 0.95],
          [0.8, 1.95, -0.3],
          [-0.8, 1.95, -0.3],
          [0, 1.95, 0.85],
          [0, 1.55, 0],
        ],
        c = '#c9d3da';
      for (const p of P) b.ball(0.29, p[0], p[1] - 0.05, p[2], c, 1);
      for (const p of P.slice(0, 8)) b.rod(P[8], p, 0.05, '#9aa7b1');
      for (const [i, j] of [
        [0, 2],
        [0, 3],
        [0, 4],
        [1, 5],
        [1, 6],
        [1, 7],
        [2, 5],
        [3, 6],
        [4, 7],
      ])
        b.rod(P[i], P[j], 0.045, '#9aa7b1');
    },
  },
  BG: {
    own: 'България',
    g: '#a9a65a',
    w: ['#f0e2c4', '#d9a07a', '#e9d2a0'],
    r: TILE,
    tree: 'round',
    extra: 'rose',
    sky: 'east',
    spot: 'Alexander Nevsky Cathedral, Sofia',
    land(b) {
      b.box(1.9, 0.75, 1.3, 0, 0, 0, WHITE);
      b.box(1.2, 0.35, 1, 0, 0.75, 0, '#e9e2d0');
      b.box(1.98, 0.07, 1.38, 0, 0.7, 0, '#d3bd84');
      b.box(0.62, 0.64, 0.12, 0, 0, 0.68, '#e9e2d0');
      b.hole(0.32, 0.46, 0, 0, 0.75, HOLE);
      row(b, [-0.75, -0.48, 0.48, 0.75], 0.16, 0.66, 0.14, 0.38);
      row(b, [-0.3, 0, 0.3], 0.82, 0.51, 0.11, 0.2);
      dome(b, 0, 0, 0.46, 1.1, GOLD, WHITE);
      for (const x of [-0.68, 0.68])
        for (const z of [-0.38, 0.38]) dome(b, x, z, 0.23, 0.75, z > 0 ? '#6fae97' : GOLD, WHITE);
      b.box(0.5, 1.55, 0.5, 0, 0, -0.75, WHITE);
      dome(b, 0, -0.75, 0.25, 1.55, GOLD, WHITE);
    },
  },
  HR: {
    own: 'Hrvatska',
    g: '#b3bb78',
    w: ['#eee3cc', '#e3d3b2'],
    r: '#d2683f',
    tree: 'cypress',
    sky: 'south',
    spot: 'The walls of Dubrovnik',
    land(b) {
      const c = '#e6dbc0';
      b.box(2.1, 0.5, 0.18, 0, 0, 0.7, c);
      b.box(2.1, 0.5, 0.18, 0, 0, -0.7, c);
      b.box(0.18, 0.5, 1.4, -1.02, 0, 0, c);
      b.box(0.18, 0.5, 1.4, 1.02, 0, 0, c);
      for (let i = -4; i < 5; i++) b.box(0.1, 0.1, 0.2, i * 0.23, 0.5, 0.7, c);
      for (const [x, z, r, h] of [
        [-1, 0.7, 0.26, 0.85],
        [1, 0.7, 0.24, 0.8],
        [1, -0.7, 0.24, 0.8],
        [-1, -0.7, 0.38, 1.25],
      ]) {
        b.cyl(r, r * 1.08, h, 14, x, 0, z, c);
        b.cyl(r * 1.12, r * 1.12, 0.12, 14, x, h, z, '#c9b88f');
      }
      for (const [x, z] of [
        [-0.4, 0.2],
        [0.1, -0.25],
        [0.5, 0.25],
        [-0.1, 0.35],
      ]) {
        b.box(0.34, 0.45, 0.3, x, 0, z, WHITE);
        b.roof(0.4, 0.2, 0.36, x, 0.45, z, '#d2683f');
      }
      b.box(0.2, 1.25, 0.2, 0.35, 0, -0.1, WHITE);
      b.ball(0.13, 0.35, 1.25, -0.1, COPPER, 1);
      b.box(0.44, 0.62, 0.1, 0, 0, 0.8, c);
      b.hole(0.24, 0.4, 0, 0, 0.86, HOLE);
      row(b, [-0.62, 0.62], 0.2, 0.8, 0.07, 0.18);
      round(b, -1, 0.7, 0.28, [-0.4, 0.4], 0.42, 0.07, 0.2);
      round(b, 1, 0.7, 0.26, [-0.4, 0.4], 0.4, 0.07, 0.2);
      round(b, -1, -0.7, 0.41, [0, 0.6], 0.8, 0.08, 0.22);
    },
  },
  CY: {
    own: 'Κύπρος',
    g: '#d3b272',
    w: [WHITE, '#efe3c8'],
    r: '#c98c5c',
    roof: 'flat',
    tree: 'olive',
    sky: 'south',
    spot: 'The columns of Kourion',
    land(b) {
      b.box(2, 0.14, 1.4, 0, 0, 0, STONE);
      b.box(1.7, 0.12, 1.15, 0, 0.14, 0, '#e6dbc3');
      for (const [x, z, h] of [
        [-0.7, 0.45, 1.35],
        [-0.25, 0.45, 1.35],
        [0.2, 0.45, 1.35],
        [0.68, 0.45, 0.7],
        [-0.7, -0.45, 1.35],
        [-0.25, -0.45, 0.9],
        [0.68, -0.45, 1.35],
      ]) {
        b.cyl(0.085, 0.1, h, 10, x, 0.26, z, WHITE);
        b.box(0.26, 0.09, 0.26, x, 0.26 + h, z, STONE);
      }
      b.box(1.2, 0.14, 0.28, -0.25, 1.7, 0.45, STONE);
      b.roof(1.25, 0.26, 0.3, -0.25, 1.84, 0.45, '#e6dbc3');
      b.cyl(0.09, 0.09, 0.55, 10, 0.35, 0.26, -0.1, WHITE);
    },
  },
  CZ: {
    own: 'Česko',
    g: '#93a95a',
    w: ['#f1d9a4', '#e8b9a0', '#d7dcc0'],
    r: '#c2583c',
    tree: 'round',
    sky: 'alp',
    spot: 'The Týn towers, Prague',
    land(b) {
      b.box(1.3, 0.95, 1.2, 0, 0, -0.2, '#cbbd9c');
      b.roof(1.36, 0.75, 1.26, 0, 0.95, -0.2, '#4b4a55', Math.PI / 2);
      b.hole(0.24, 0.36, 0, 0, 0.41, HOLE);
      b.hole(0.22, 0.42, 0, 0.48, 0.41, HOLE);
      for (const x of [-0.44, 0.44]) {
        b.box(0.42, 1.75, 0.42, x, 0, 0.42, '#bfae8a');
        b.box(0.47, 0.06, 0.47, x, 0.72, 0.42, '#d5c6a3');
        b.box(0.47, 0.06, 0.47, x, 1.69, 0.42, '#d5c6a3');
        row(b, [x - 0.09, x + 0.09], 0.24, 0.64, 0.1, 0.36);
        row(b, [x - 0.09, x + 0.09], 0.94, 0.64, 0.1, 0.5);
        b.cone(0.32, 1.05, 4, x, 1.75, 0.42, DARK, Math.PI / 4);
        for (const [i, j] of [
          [-1, -1],
          [1, -1],
          [-1, 1],
          [1, 1],
        ])
          b.cone(0.07, 0.42, 6, x + i * 0.2, 1.72, 0.42 + j * 0.2, DARK);
        b.ball(0.05, x, 2.78, 0.42, GOLD, 1);
      }
    },
  },
  DE: {
    own: 'Deutschland',
    g: '#7ea257',
    w: ['#f4ecd8', '#e6d2ac', '#d9b48c'],
    r: '#a94f38',
    beam: 1,
    tree: 'pine',
    sky: 'west',
    spot: 'The Brandenburg Gate, Berlin',
    land(b) {
      const c = '#d9c39a';
      b.box(2.3, 0.1, 0.95, 0, 0, 0, '#c4ae86');
      for (let i = 0; i < 6; i++)
        for (const z of [-0.3, 0.3]) b.cyl(0.085, 0.1, 1.15, 10, -0.95 + i * 0.38, 0.1, z, c);
      b.box(2.2, 0.3, 0.86, 0, 1.25, 0, c);
      for (let i = 0; i < 6; i++) b.box(0.07, 1.15, 0.5, -0.95 + i * 0.38, 0.1, 0, '#a78f66');
      b.box(2.28, 0.05, 0.94, 0, 1.52, 0, '#e4d2ac');
      b.box(1.5, 0.24, 0.7, 0, 1.55, 0, '#cbb489');
      b.box(0.62, 0.1, 0.4, 0, 1.79, 0, c);
      for (let i = 0; i < 4; i++) {
        b.box(0.07, 0.2, 0.26, -0.2 + i * 0.13, 1.89, 0.1, COPPER);
        b.box(0.06, 0.1, 0.12, -0.2 + i * 0.13, 2.05, 0.22, COPPER);
      }
      b.box(0.2, 0.18, 0.18, 0, 1.89, -0.12, COPPER);
      b.cyl(0.04, 0.06, 0.34, 8, 0, 2.05, -0.12, COPPER);
      b.cyl(0.012, 0.012, 0.6, 5, 0.08, 2.05, -0.12, COPPER);
    },
  },
  DK: {
    own: 'Danmark',
    g: '#9fb873',
    w: ['#e2b13c', '#c8503c', '#4a86a8', '#e8dcc0', '#d9803f'],
    r: '#6b3a30',
    tall: 1,
    tree: 'round',
    sky: 'north',
    spot: 'Nyhavn, Copenhagen',
    land(b) {
      const C = ['#d9493a', '#f0b83f', '#3f7fa6', '#f3e6c8', '#e07f3c'];
      C.forEach((c, i) => {
        const h = 0.95 + [0.1, 0.35, 0, 0.28, 0.12][i],
          x = -0.88 + i * 0.44;
        b.box(0.42, h, 0.5, x, 0, -0.35, c);
        b.roof(0.42, 0.3, 0.54, x, h, -0.35, '#5c3a33');
        for (let r = 0; r < 3; r++)
          for (const s of [-0.1, 0.1]) b.box(0.08, 0.13, 0.02, x + s, 0.2 + r * 0.28, -0.09, WHITE);
      });
      b.box(2.3, 0.05, 0.62, 0, 0, 0.42, WATER);
      b.box(0.75, 0.16, 0.22, -0.3, 0.05, 0.42, '#7b4a2e');
      b.cyl(0.02, 0.025, 1, 6, -0.3, 0.2, 0.42, '#5a3b28');
      b.tri([-0.28, 0.35, 0.42], [-0.28, 1.12, 0.42], [0.12, 0.38, 0.42], WHITE);
      b.box(0.5, 0.14, 0.2, 0.6, 0.05, 0.5, '#2f5d7c');
    },
  },
  EE: {
    own: 'Eesti',
    g: '#c4d2c4',
    w: ['#efe6d2', '#e3c78f', '#cfd8cc'],
    r: '#c4573a',
    tree: 'snowpine',
    air: 'snow',
    sky: 'north',
    spot: 'The towers of Tallinn',
    land(b) {
      const c = '#c9bfa8';
      for (const [x, z, r, h] of [
        [-0.75, 0.35, 0.33, 1.15],
        [0.7, 0.4, 0.3, 1],
        [0, -0.5, 0.42, 1.7],
      ])
        tower(b, x, z, r, h, r * 2.6, c, '#c4472f');
      b.wall([-0.75, 0.35], [0.7, 0.4], 0.62, 0.16, c);
      b.wall([0.7, 0.4], [0, -0.5], 0.62, 0.16, c);
      b.wall([0, -0.5], [-0.75, 0.35], 0.62, 0.16, c);
      b.cyl(0.012, 0.012, 0.42, 5, 0, 2.7, -0.5, DARK);
      for (const [x, z, r, h] of [
        [-0.75, 0.35, 0.33, 1.15],
        [0.7, 0.4, 0.3, 1],
        [0, -0.5, 0.42, 1.7],
      ]) {
        b.cyl(r * 1.12, r * 1.08, 0.1, 12, x, h - 0.1, z, '#ded6c3');
        round(b, x, z, r * 1.04, [-0.26, 0.26], h - 0.42, 0.08, 0.2);
      }
      round(b, -0.75, 0.35, 0.345, [0.26], 0.3, 0.08, 0.2);
      round(b, 0.7, 0.4, 0.315, [-0.26], 0.24, 0.08, 0.2);
      for (let i = -2; i < 3; i++)
        b.box(0.1, 0.09, 0.17, i * 0.2, 0.62, 0.376 + i * 0.007, '#ded6c3');
      b.hole(0.28, 0.42, 0, 0, 0.475, HOLE);
      b.box(0.26, 0.05, 0.015, 0.14, 3.05, -0.5, '#1f6fb5');
      b.box(0.26, 0.05, 0.015, 0.14, 3, -0.5, '#222');
      b.box(0.26, 0.05, 0.015, 0.14, 2.95, -0.5, WHITE);
    },
  },
  FI: {
    own: 'Suomi',
    g: '#edf2f3',
    w: ['#b04a38', '#e7d9b8', '#8b3a30'],
    r: '#e9f0f2',
    tree: 'snowpine',
    air: 'snow',
    extra: 'lake',
    sky: 'north',
    spot: 'Helsinki Cathedral',
    land(b) {
      for (let i = 0; i < 4; i++)
        b.box(2.1 - i * 0.12, 0.1, 1.7 - i * 0.12, 0, i * 0.1, 0.05, '#dcd9cf');
      b.box(1.15, 0.7, 1.15, 0, 0.4, 0, WHITE);
      for (const [x, z, r] of [
        [0, 0.66, 0],
        [0, -0.66, 0],
        [0.66, 0, 1],
        [-0.66, 0, 1],
      ]) {
        b.box(r ? 0.22 : 0.72, 0.62, r ? 0.72 : 0.22, x, 0.4, z, WHITE);
        b.roof(0.28, 0.2, 0.78, x, 1.02, z, '#dfe7e2', r ? 0 : Math.PI / 2);
      }
      dome(b, 0, 0, 0.36, 1.1, '#4f9d86', WHITE);
      b.box(0.78, 0.07, 0.2, 0, 0.95, 0.86, WHITE);
      b.roof(0.24, 0.22, 0.82, 0, 1.02, 0.85, '#dfe7e2', Math.PI / 2);
      for (let i = 0; i < 6; i++) b.cyl(0.032, 0.038, 0.55, 8, -0.34 + i * 0.136, 0.4, 0.92, WHITE);
      row(b, [-0.2, 0, 0.2], 0.4, 0.782, 0.12, 0.4, '#56636b');
      row(b, [-0.47, 0.47], 0.52, 0.587, 0.1, 0.32, '#56636b');
      round(b, 0, 0, 0.35, [-0.8, -0.27, 0.27, 0.8], 1.12, 0.07, 0.13, '#56636b');
      for (const x of [-0.44, 0.44])
        for (const z of [-0.44, 0.44]) {
          b.box(0.2, 0.32, 0.2, x, 1.1, z, WHITE);
          b.ball(0.12, x, 1.42, z, '#4f9d86', 1);
        }
    },
  },
  FR: {
    own: 'France',
    g: '#a3b765',
    w: ['#f2e8d2', '#e9dcc0', '#dccfb6'],
    r: '#5f6f80',
    tree: 'poplar',
    extra: 'lavender',
    sky: 'west',
    spot: 'The Eiffel Tower, Paris',
    land(b) {
      const c = '#8a6a50',
        d = '#75583f';
      const s = [
        [0.82, 0],
        [0.5, 0.8],
        [0.24, 1.6],
        [0.07, 3.1],
      ];
      for (const i of [-1, 1])
        for (const j of [-1, 1])
          for (let k = 0; k < 3; k++)
            b.rod(
              [i * s[k][0], s[k][1], j * s[k][0]],
              [i * s[k + 1][0], s[k + 1][1], j * s[k + 1][0]],
              [0.1, 0.065, 0.045][k],
              c,
            );
      b.box(1.22, 0.1, 1.22, 0, 0.78, 0, d);
      b.box(0.66, 0.08, 0.66, 0, 1.58, 0, d);
      b.box(0.2, 0.12, 0.2, 0, 3.02, 0, d);
      b.cyl(0.012, 0.02, 0.5, 5, 0, 3.1, 0, d);
      for (const q of [0, Math.PI / 2])
        for (const o of [-0.62, 0.62]) b.arc(0.5, 0.05, [q ? o : 0, 0.3, q ? 0 : o], q, d);
      for (let k = 0; k < 5; k++) {
        const y = 1.85 + k * 0.24,
          w = 0.2 - 0.03 * k;
        b.box(w * 2, 0.03, w * 2, 0, y, 0, d);
      }
    },
  },
  EL: {
    own: 'Ελλάδα',
    g: '#d9cda6',
    w: [WHITE],
    r: '#2f74b5',
    roof: 'dome',
    tree: 'olive',
    sky: 'south',
    spot: 'The Parthenon, Athens',
    land(b) {
      const c = '#eadfc6';
      for (let i = 0; i < 3; i++)
        b.box(2.4 - i * 0.14, 0.1, 1.45 - i * 0.14, 0, i * 0.1, 0, '#d8ccb0');
      colonnade(b, 8, 1.9, 0.98, 0.95, 0.3, c, 0.07);
      for (const z of [-0.25, 0, 0.25])
        for (const x of [-0.95, 0.95]) b.cyl(0.07, 0.08, 0.95, 8, x, 0.3, z, c);
      b.box(1.45, 0.9, 0.55, 0, 0.3, 0, '#9c8c6d');
      b.box(2.12, 0.2, 1.16, 0, 1.25, 0, c);
      b.roof(2.16, 0.36, 1.2, 0, 1.45, 0, '#d8ccb0');
    },
  },
  HU: {
    own: 'Magyarország',
    g: '#c2b660',
    w: ['#f0d79b', '#efe4cc', '#dba56f'],
    r: '#9c4a35',
    tree: 'round',
    extra: 'lake',
    sky: 'east',
    spot: 'The Parliament, Budapest',
    land(b) {
      const w = '#efe6d3',
        r = '#8c3b32';
      b.box(2.5, 0.62, 0.62, 0, 0, 0, w);
      b.roof(2.5, 0.3, 0.66, 0, 0.62, 0, r);
      b.box(0.72, 0.95, 0.9, 0, 0, 0, w);
      b.cyl(0.38, 0.38, 0.35, 12, 0, 0.95, 0, w);
      b.ball(0.38, 0, 1.3, 0, r, 1.25);
      b.cone(0.07, 0.65, 6, 0, 1.72, 0, r);
      row(b, [-0.98, -0.8, -0.62, -0.45, 0.45, 0.62, 0.8, 0.98], 0.07, 0.322, 0.09, 0.2);
      row(b, [-0.98, -0.8, -0.62, -0.45, 0.45, 0.62, 0.8, 0.98], 0.36, 0.322, 0.09, 0.17);
      row(b, [-0.22, 0, 0.22], 0, 0.462, 0.15, 0.36);
      row(b, [-0.22, 0, 0.22], 0.5, 0.462, 0.12, 0.3);
      row(b, [-1.2, 1.2], 0.5, 0.352, 0.1, 0.3);
      round(b, 0, 0, 0.375, [-0.78, -0.26, 0.26, 0.78], 1, 0.09, 0.22);
      for (let i = 0; i < 11; i++) {
        const x = -1.2 + i * 0.24;
        if (Math.abs(x) > 0.3) b.cone(0.045, 0.42, 5, x, 0.6, 0.33, w);
      }
      for (const x of [-1.2, 1.2]) {
        b.box(0.24, 0.95, 0.24, x, 0, 0.22, w);
        b.cone(0.17, 0.5, 4, x, 0.95, 0.22, r, Math.PI / 4);
      }
    },
  },
  IE: {
    own: 'Éire',
    g: '#4fa654',
    w: ['#f3f0e6', '#e3a13c', '#5f9fc4', '#d9605a'],
    r: '#5d5b57',
    tree: 'round',
    extra: 'sheep',
    sky: 'north',
    spot: 'The round tower, Glendalough',
    land(b) {
      const c = '#8f938c';
      b.cyl(0.21, 0.3, 2.35, 14, -0.35, 0, -0.1, c);
      b.cone(0.27, 0.55, 14, -0.35, 2.35, -0.1, '#777b76');
      b.box(0.1, 0.22, 0.03, -0.35, 0.7, 0.18, DARK);
      b.box(0.85, 0.5, 0.5, 0.55, 0, -0.35, c);
      b.roof(0.95, 0.5, 0.6, 0.55, 0.5, -0.35, '#6d706b');
      b.hole(0.17, 0.32, 0.36, 0, -0.088, DARK);
      row(b, [0.62, 0.82], 0.16, -0.088, 0.08, 0.2, DARK);
      round(b, -0.35, -0.1, 0.265, [0.22], 1.3, 0.08, 0.18, DARK);
      round(b, -0.35, -0.1, 0.235, [-0.22], 1.95, 0.08, 0.18, DARK);
      for (const [x, z, h] of [
        [0.25, 0.55, 0.5],
        [0.75, 0.5, 0.42],
        [-0.85, 0.55, 0.45],
        [-0.05, 0.8, 0.36],
      ]) {
        b.box(0.07, h, 0.06, x, 0, z, '#b3b6ae');
        b.box(0.24, 0.07, 0.06, x, h * 0.62, z, '#b3b6ae');
        b.ring(0.09, 0.02, [x, h * 0.66, z], '#b3b6ae');
      }
    },
  },
  IT: {
    own: 'Italia',
    g: '#b5b45c',
    w: ['#e6a765', '#d9824f', '#f0d199'],
    r: '#b9573a',
    tree: 'cypress',
    sky: 'south',
    spot: 'The Colosseum, Rome',
    land(b) {
      const c = '#d8b98a',
        N = 24;
      b.cyl(1.05, 1.1, 0.07, 24, 0, 0, 0, '#cdb78d');
      for (let l = 0; l < 4; l++)
        for (let i = 0; i < N; i++) {
          if (l > 1 && i > 1 && i < 11) continue;
          if (l > 2 && i < 13) continue;
          const a = (i / N) * Math.PI * 2,
            x = Math.cos(a) * 1.05,
            z = Math.sin(a) * 0.86;
          b.box(0.11, 0.36, 0.13, x, 0.05 + l * 0.4, z, c, -a);
          const m = ((i + 0.5) / N) * Math.PI * 2;
          b.box(
            0.13,
            0.07,
            0.3,
            Math.cos(m) * 1.05,
            0.38 + l * 0.4,
            Math.sin(m) * 0.86,
            '#e3c89c',
            -m,
          );
        }
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * Math.PI * 2;
        b.box(0.22, 0.3, 0.2, Math.cos(a) * 0.75, 0.05, Math.sin(a) * 0.58, '#bd9a6b', -a);
      }
    },
  },
  LV: {
    own: 'Latvija',
    g: '#a7bb8c',
    w: ['#e8d6a8', '#c9d3c0', '#c98a6a'],
    r: '#8a4636',
    tree: 'birch',
    sky: 'north',
    spot: 'House of the Blackheads, Riga',
    land(b) {
      const r = '#b2452f';
      b.box(1.1, 1.05, 0.9, -0.3, 0, 0, r);
      for (let i = 0; i < 5; i++) b.box(1.1 - i * 0.22, 0.2, 0.16, -0.3, 1.05 + i * 0.2, 0.38, r);
      b.roof(0.95, 0.95, 1.1, -0.3, 1.05, -0.08, '#6b3a34', Math.PI / 2);
      for (let y = 0; y < 3; y++)
        for (const x of [-0.62, -0.3, 0.02])
          b.box(0.14, 0.22, 0.03, x, 0.15 + y * 0.32, 0.47, WHITE);
      b.ball(0.1, -0.3, 1.35, 0.47, '#2f6da0', 1);
      b.box(1.16, 0.05, 0.96, -0.3, 1.03, 0, '#e6d9bd');
      row(b, [0.75], 0.12, 0.012, 0.13, 0.32);
      row(b, [0.75], 0.85, 0.012, 0.12, 0.34);
      b.box(0.4, 1.45, 0.4, 0.75, 0, -0.2, '#cfc3a9');
      b.cyl(0.13, 0.17, 0.42, 8, 0.75, 1.45, -0.2, COPPER);
      b.cyl(0.1, 0.13, 0.35, 8, 0.75, 1.87, -0.2, COPPER);
      b.cone(0.12, 0.95, 8, 0.75, 2.22, -0.2, COPPER);
    },
  },
  LT: {
    own: 'Lietuva',
    g: '#b0b866',
    w: ['#e9c46a', '#d98f5a', '#e6e0c8'],
    r: '#a94f38',
    tree: 'birch',
    sky: 'north',
    spot: 'Gediminas Tower, Vilnius',
    land(b) {
      b.cyl(0.8, 1.25, 0.62, 14, 0, 0, 0, '#7f9c55');
      b.cyl(0.42, 0.5, 1.05, 8, 0, 0.62, 0, '#b4583f');
      b.cyl(0.36, 0.4, 0.36, 8, 0, 1.67, 0, '#c06a4c');
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        b.box(0.12, 0.12, 0.08, Math.cos(a) * 0.35, 2.03, Math.sin(a) * 0.35, '#c06a4c', -a);
      }
      b.cyl(0.012, 0.012, 0.75, 5, 0, 2.03, 0, DARK);
      b.cyl(0.45, 0.45, 0.07, 8, 0, 1.62, 0, '#d08a68');
      round(b, 0, 0, 0.462, [-0.39, 0.39], 0.78, 0.12, 0.26);
      round(b, 0, 0, 0.436, [-0.39, 0.39], 1.24, 0.12, 0.26);
      round(b, 0, 0, 0.378, [-0.39, 0.39], 1.74, 0.09, 0.18);
      b.box(0.36, 0.075, 0.015, 0.19, 2.7, 0, '#f2c230');
      b.box(0.36, 0.075, 0.015, 0.19, 2.625, 0, '#2f8a4e');
      b.box(0.36, 0.075, 0.015, 0.19, 2.55, 0, '#c0322f');
    },
  },
  LU: {
    own: 'Lëtzebuerg',
    g: '#7fa35f',
    w: ['#f0e4c6', '#e5cfa6', '#d8d8cc'],
    r: '#4c5561',
    tree: 'round',
    sky: 'west',
    spot: 'The Adolphe Bridge',
    land(b) {
      const c = '#d3bd92';
      b.box(2.6, 0.06, 0.6, 0, 0, 0, WATER);
      b.box(2.6, 0.13, 0.42, 0, 1.05, 0, c);
      b.arc(0.72, 0.1, [0, 0.32, 0.14], 0, c);
      b.arc(0.72, 0.1, [0, 0.32, -0.14], 0, c);
      for (const x of [-0.86, 0.86]) {
        b.box(0.24, 1.05, 0.42, x, 0, 0, c);
        b.arc(0.18, 0.05, [x * 1.34, 0.75, 0.14], 0, c);
      }
      for (const x of [-0.55, -0.33, 0.33, 0.55]) b.box(0.05, 0.3, 0.36, x, 0.78, 0, c);
      for (const x of [-1.27, 1.27]) b.box(0.16, 1.05, 0.42, x, 0, 0, c);
      spire(b, -0.95, -0.65, 0.34, 1.35, 0.95, '#e8dcc0', SLATE);
      spire(b, -0.45, -0.65, 0.24, 1.15, 0.8, '#e8dcc0', SLATE);
    },
  },
  MT: {
    own: 'Malta',
    g: '#dbb878',
    w: ['#e8c98c', '#dfb977', '#f0d9a6'],
    r: '#d9b06c',
    roof: 'flat',
    balcony: 1,
    tree: 'palm',
    sky: 'south',
    spot: 'The dome of Mosta',
    land(b) {
      const c = '#e6c587';
      b.cyl(0.88, 0.9, 0.85, 24, 0, 0, -0.1, c);
      b.ball(0.8, 0, 0.85, -0.1, '#d9b06c', 0.95);
      b.cyl(0.13, 0.15, 0.3, 10, 0, 1.58, -0.1, c);
      b.ball(0.14, 0, 1.88, -0.1, '#d9b06c', 1);
      row(b, [-0.4, 0, 0.4], 0.05, 0.962, 0.18, 0.46);
      row(b, [-0.74, 0.74], 0.86, 0.902, 0.13, 0.28);
      row(b, [-0.74, 0.74], 0.3, 0.902, 0.11, 0.26);
      b.box(1.25, 0.75, 0.4, 0, 0, 0.75, c);
      b.roof(0.42, 0.28, 1.3, 0, 0.75, 0.75, c, Math.PI / 2);
      for (let i = 0; i < 6; i++) b.cyl(0.05, 0.055, 0.62, 8, -0.5 + i * 0.2, 0.05, 0.99, WHITE);
      for (const x of [-0.74, 0.74]) {
        b.box(0.3, 1.3, 0.34, x, 0, 0.72, c);
        b.ball(0.16, x, 1.3, 0.72, '#d9b06c', 1.1);
      }
    },
  },
  NL: {
    own: 'Nederland',
    g: '#8fc05f',
    w: ['#a8523a', '#7d3f33', '#c98a5a', '#3d4a55'],
    r: '#3f4148',
    tall: 1,
    roof: 'step',
    tree: 'poplar',
    extra: 'tulip',
    sky: 'west',
    spot: 'A mill at Kinderdijk',
    land(b) {
      b.cyl(0.36, 0.62, 1.45, 8, 0, 0, 0, '#7c5a3c');
      b.cyl(0.7, 0.7, 0.06, 12, 0, 0.55, 0, '#d9cdb4');
      b.cone(0.42, 0.42, 8, 0, 1.45, 0, '#4a3a30');
      b.box(0.16, 0.3, 0.05, 0, 0.08, 0.6, '#2f6b4c');
      return {
        spin: {
          at: [0, 1.62, 0.45],
          speed: 0.7,
          make(k) {
            k.box(0.12, 0.12, 0.2, 0, -0.06, -0.05, DARK);
            for (let i = 0; i < 4; i++) k.sail((i * Math.PI) / 2, 1.15, '#5b3b28', '#f3ead6');
          },
        },
      };
    },
  },
  PL: {
    own: 'Polska',
    g: '#a9b864',
    w: ['#e9b25f', '#d98a6a', '#cfd9b0', '#f0e0c0'],
    r: '#a94a34',
    tree: 'birch',
    sky: 'east',
    spot: "St Mary's, Kraków",
    land(b) {
      const c = '#b2583e';
      b.box(0.95, 0.95, 1.35, 0, 0, -0.25, c);
      b.roof(1.4, 0.7, 1.0, 0, 0.95, -0.25, '#4f7f72', Math.PI / 2);
      b.box(0.42, 1.75, 0.42, -0.34, 0, 0.55, c);
      b.cyl(0.16, 0.2, 0.28, 8, -0.34, 1.75, 0.55, '#8d4634');
      b.cone(0.17, 0.95, 8, -0.34, 2.03, 0.55, DARK);
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        b.cone(0.045, 0.42, 5, -0.34 + Math.cos(a) * 0.18, 1.75, 0.55 + Math.sin(a) * 0.18, DARK);
      }
      b.ring(0.13, 0.025, [-0.34, 2.35, 0.55], GOLD, 1);
      b.box(0.38, 1.4, 0.38, 0.36, 0, 0.55, c);
      row(b, [-0.43, -0.25], 0.3, 0.772, 0.09, 0.3);
      row(b, [-0.43, -0.25], 0.78, 0.772, 0.09, 0.3);
      row(b, [-0.43, -0.25], 1.28, 0.772, 0.09, 0.34);
      row(b, [0.28, 0.44], 0.3, 0.752, 0.08, 0.3);
      row(b, [0.28, 0.44], 0.95, 0.752, 0.08, 0.3);
      b.box(0.47, 0.05, 0.47, -0.34, 1.7, 0.55, '#d9b48c');
      b.box(0.43, 0.05, 0.43, 0.36, 1.37, 0.55, '#d9b48c');
      b.hole(0.22, 0.42, 0.01, 0, 0.437, HOLE);
      b.ball(0.21, 0.36, 1.4, 0.55, DARK, 1);
      b.cone(0.06, 0.35, 6, 0.36, 1.75, 0.55, DARK);
    },
  },
  PT: {
    own: 'Portugal',
    g: '#c6b465',
    w: [WHITE, '#f0cf6b', '#8fb7d1'],
    r: '#cf6a3e',
    tree: 'olive',
    sky: 'south',
    spot: 'Belém Tower, Lisbon',
    land(b) {
      const c = '#e6ddc8';
      b.box(2.1, 0.05, 1.7, 0.1, 0, 0.05, WATER);
      b.box(1.25, 0.42, 0.95, 0.3, 0.05, 0.1, c);
      for (let i = 0; i < 6; i++)
        for (const z of [-0.36, 0.56]) b.box(0.1, 0.12, 0.07, -0.22 + i * 0.21, 0.47, z, c);
      b.box(0.72, 1.5, 0.72, -0.45, 0.05, 0.1, c);
      b.box(0.84, 0.12, 0.84, -0.45, 1.12, 0.1, '#d6cab0');
      b.box(0.52, 0.5, 0.52, -0.45, 1.55, 0.1, c);
      row(b, [-0.62, -0.28], 0.2, 0.472, 0.11, 0.24);
      b.box(0.5, 0.14, 0.14, -0.45, 0.62, 0.52, '#d6cab0');
      row(b, [-0.6, -0.45, -0.3], 0.77, 0.472, 0.1, 0.27);
      row(b, [-0.55, -0.35], 1.68, 0.372, 0.09, 0.22);
      row(b, [0.05, 0.27, 0.49, 0.71], 0.16, 0.587, 0.1, 0.16);
      for (const i of [-1, 1])
        for (const j of [-1, 1]) {
          b.cyl(0.09, 0.09, 0.24, 8, -0.45 + i * 0.38, 1.5, 0.1 + j * 0.38, c);
          b.ball(0.1, -0.45 + i * 0.38, 1.74, 0.1 + j * 0.38, '#d6cab0', 1);
        }
      for (const z of [-0.36, 0.56]) {
        b.cyl(0.1, 0.1, 0.24, 8, 0.92, 0.4, z, c);
        b.ball(0.11, 0.92, 0.64, z, '#d6cab0', 1);
      }
    },
  },
  RO: {
    own: 'România',
    g: '#86984f',
    w: ['#efe4cc', '#c9a06a', '#d8c7a8'],
    r: '#7c3b2c',
    tree: 'pine',
    sky: 'east',
    spot: 'Bran Castle',
    land(b) {
      b.cyl(0.75, 1.2, 0.6, 9, 0, 0, 0, '#7d8274');
      const w = '#efe5cf',
        r = '#a5452f';
      b.box(0.95, 0.75, 0.7, 0, 0.55, 0, w);
      b.roof(1.02, 0.38, 0.78, 0, 1.3, 0, r);
      b.box(0.42, 1.35, 0.42, -0.48, 0.5, -0.12, w);
      b.cone(0.38, 0.62, 4, -0.48, 1.85, -0.12, r, Math.PI / 4);
      tower(b, 0.52, 0.22, 0.2, 1.05, 0.6, w, r, 0.5);
      b.box(0.34, 1, 0.34, 0.3, 0.5, -0.32, w);
      b.cone(0.3, 0.45, 4, 0.3, 1.5, -0.32, r, Math.PI / 4);
      for (const x of [-0.2, 0.05, 0.28]) b.box(0.07, 0.13, 0.03, x, 0.95, 0.36, DARK);
      b.hole(0.16, 0.26, 0.05, 0.56, 0.362, DARK);
      row(b, [-0.55, -0.41], 1.5, 0.102, 0.08, 0.18, DARK);
      round(b, 0.52, 0.22, 0.21, [-0.26, 0.26], 1.22, 0.06, 0.16, DARK);
    },
  },
  SK: {
    own: 'Slovensko',
    g: '#6f9c5e',
    w: ['#f1e3bd', '#d9b6a0', '#e7e2d2'],
    r: '#b0503a',
    tree: 'pine',
    sky: 'alp',
    spot: 'Bratislava Castle',
    land(b) {
      b.cyl(1.05, 1.35, 0.45, 10, 0, 0, 0, '#7f9560');
      const w = '#f7f4ec',
        r = '#b5472f';
      b.box(1.25, 0.85, 1.05, 0, 0.45, 0, w);
      b.box(0.65, 0.05, 0.45, 0, 1.3, 0, '#c9c2b2');
      b.hole(0.18, 0.2, 0, 0.45, 0.537, SLATE);
      row(b, [-0.6, 0.6], 1.12, 0.662, 0.1, 0.2, SLATE);
      row(b, [-0.6, 0.6], 0.72, 0.662, 0.1, 0.2, SLATE);
      b.roof(1.25, 0.26, 0.34, 0, 1.3, 0.36, r);
      b.roof(1.25, 0.26, 0.34, 0, 1.3, -0.36, r);
      for (const x of [-0.6, 0.6])
        for (const z of [-0.5, 0.5]) {
          const h = x < 0 && z < 0 ? 1.25 : 1.05;
          b.box(0.3, h, 0.3, x, 0.45, z, w);
          b.cone(0.27, 0.36, 4, x, 0.45 + h, z, r, Math.PI / 4);
        }
      for (let r2 = 0; r2 < 2; r2++)
        for (const x of [-0.3, -0.1, 0.1, 0.3])
          b.box(0.08, 0.14, 0.02, x, 0.62 + r2 * 0.32, 0.54, SLATE);
    },
  },
  SI: {
    own: 'Slovenija',
    g: '#5f9f63',
    w: ['#f4ecd8', '#e8d3a8'],
    r: '#8a4a36',
    tree: 'pine',
    sky: 'alp',
    spot: 'Lake Bled',
    land(b) {
      b.cyl(1.5, 1.5, 0.05, 28, 0, 0, 0, WATER);
      b.cyl(0.55, 0.72, 0.2, 14, 0, 0.04, 0, '#6fae5a');
      b.box(0.55, 0.36, 0.32, 0.08, 0.22, 0, WHITE);
      b.roof(0.6, 0.22, 0.38, 0.08, 0.58, 0, '#8a4a36');
      b.box(0.2, 0.95, 0.2, -0.28, 0.22, 0, WHITE);
      b.cone(0.16, 0.42, 4, -0.28, 1.17, 0, DARK, Math.PI / 4);
      b.hole(0.12, 0.22, 0.08, 0.22, 0.172, HOLE);
      row(b, [-0.09, 0.26], 0.32, 0.172, 0.07, 0.16);
      row(b, [-0.28], 0.86, 0.112, 0.09, 0.2);
      b.box(0.2, 0.05, 0.34, 0.08, 0.17, 0.36, STONE);
      b.cone(0.17, 0.5, 8, 0.38, 0.22, -0.25, '#3c7a4b');
      b.cone(0.15, 0.42, 8, -0.1, 0.22, -0.36, '#3c7a4b');
      b.box(0.42, 0.08, 0.16, 0.85, 0.05, 0.6, '#8a5a36');
      b.box(0.3, 0.03, 0.18, 0.85, 0.28, 0.6, '#d9503c');
    },
  },
  ES: {
    own: 'España',
    g: '#d8ab60',
    w: [WHITE, '#f0d3a0', '#e9b98a'],
    r: '#c8653c',
    tree: 'orange',
    sky: 'south',
    spot: 'The Sagrada Família, Barcelona',
    land(b) {
      const c = '#cfa873',
        d = '#b98f5c';
      b.box(1.35, 0.72, 1.55, 0, 0, 0, c);
      b.roof(1.55, 0.4, 1.1, 0, 0.72, 0, d, Math.PI / 2);
      const s = (x, z, r, h) => {
        b.cyl(r * 0.72, r, h * 0.6, 10, x, 0, z, c);
        b.cyl(r * 0.3, r * 0.72, h * 0.4, 10, x, h * 0.6, z, d);
        b.ball(r * 0.34, x, h, z, GOLD, 1);
      };
      for (const x of [-0.5, -0.18, 0.18, 0.5]) {
        const h = Math.abs(x) < 0.3 ? 2.35 : 1.95;
        s(x, 0.72, 0.15, h);
        s(x, -0.72, 0.14, h * 0.88);
      }
      s(0, 0, 0.27, 3.05);
      for (const [x, z] of [
        [-0.32, 0.2],
        [0.32, 0.2],
        [-0.32, -0.25],
        [0.32, -0.25],
      ])
        s(x, z, 0.13, 2.3);
      b.ring(0.13, 0.03, [0, 0.95, 0.74], '#7aa9c4');
      b.box(0.9, 0.5, 0.12, 0, 0, 0.8, d);
      row(b, [-0.34, 0, 0.34], 0, 0.872, 0.18, 0.36);
      for (const x of [-0.5, -0.18, 0.18, 0.5]) {
        round(b, x, 0.72, 0.136, [0], 0.78, 0.055, 0.24);
        round(b, x, 0.72, 0.122, [0], 1.1, 0.05, 0.24);
      }
    },
  },
  SE: {
    own: 'Sverige',
    g: '#dfe9e6',
    w: ['#b23a2e', '#a8382d', '#e8c65a'],
    r: '#4a4f57',
    trim: 1,
    tree: 'snowpine',
    air: 'snow',
    sky: 'north',
    spot: 'Stockholm City Hall',
    land(b) {
      const c = '#a34a33';
      b.box(1.5, 0.62, 1.15, 0.2, 0, 0, c);
      b.box(0.9, 0.02, 0.6, 0.2, 0.62, 0, '#8f8a7d');
      b.roof(1.55, 0.24, 0.3, 0.2, 0.62, 0.43, COPPER);
      b.roof(1.55, 0.24, 0.3, 0.2, 0.62, -0.43, COPPER);
      b.cyl(0.27, 0.36, 2, 4, -0.62, 0, 0.4, c, Math.PI / 4);
      b.box(0.34, 0.3, 0.34, -0.62, 2, 0.4, COPPER);
      row(b, [-0.7, -0.54], 0.7, 0.648, 0.07, 0.26);
      row(b, [-0.62], 1.5, 0.622, 0.12, 0.3);
      row(b, [-0.62], 2.03, 0.582, 0.16, 0.22);
      b.cone(0.27, 0.34, 4, -0.62, 2.3, 0.4, COPPER, Math.PI / 4);
      for (const [x, z] of [
        [-0.1, 0],
        [0.07, 0.09],
        [0.07, -0.09],
      ])
        b.ball(0.055, -0.62 + x, 2.68, 0.4 + z, GOLD, 1);
      for (let i = 0; i < 6; i++) b.box(0.09, 0.22, 0.02, -0.3 + i * 0.22, 0.22, 0.59, '#f0d9a0');
    },
  },
};
