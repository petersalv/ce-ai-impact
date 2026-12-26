/**
 * The ground of Walk Europe: one height for every point of the map, worked out once from the island shapes.
 * The coast follows each shape exactly at sea level, so every walk and leap still lands where layout.json says.
 * No figure is carried here: hills, beaches and paths are scenery.
 */
export const SPAN = 68,
  STEP = 0.1,
  N = SPAN / STEP;
const FAR = -2.4,
  mix = (a, b, k) => a + (b - a) * k,
  soft = (a, b, v) => {
    const k = Math.min(1, Math.max(0, (v - a) / (b - a)));
    return k * k * (3 - 2 * k);
  };
const hash = (x, y) => {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/* Smooth noise from 0 to 1. */
export const noise = (x, y) => {
  const i = Math.floor(x),
    j = Math.floor(y),
    u = soft(0, 1, x - i),
    v = soft(0, 1, y - j);
  return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v);
};
const layers = (x, y) =>
  noise(x, y) * 0.55 + noise(x * 2.1 + 7, y * 2.1) * 0.29 + noise(x * 4.3, y * 4.3 + 3) * 0.16;

/** How steep a coast is by default, from 0 (all beach) to 1 (all cliff). */
const COAST = { north: 0.62, west: 0.42, alp: 0.6, south: 0.45, east: 0.4 };

export function makeLand(D, inside, SEA) {
  /* E: distance to the coast, positive on land. H: height. */
  const E = new Float32Array(N * N).fill(FAR),
    H = new Float32Array(N * N).fill(-1.6),
    O = new Uint8Array(N * N),
    spot = (i) => -SPAN / 2 + (i + 0.5) * STEP,
    cell = (x) => (x + SPAN / 2) / STEP - 0.5;

  /* Free ground for hills: as far as possible from everything the visitor uses, and behind the landmark. */
  function peaks(d, edge) {
    const [count = 0, tall = 1, wide = 1.35] = d.t.hills ?? [],
      busy = [
        [d.lm[0], d.lm[1], 1.25 * d.k],
        [...d.spawn, 0.55],
        ...d.houses.map((h) => [...h, 0.3]),
        ...d.spots.map((h) => [...h, 0.75]),
        ...[0, 0.5, 1].map((k) => [
          mix(d.lm[0], d.spawn[0], k),
          mix(d.lm[1] + 1.4, d.spawn[1], k),
          0.7,
        ]),
      ],
      out = [];
    while (out.length < count) {
      let best = null;
      for (let x = d.bb[0]; x < d.bb[2]; x += 0.2)
        for (let z = d.bb[1]; z < d.bb[3]; z += 0.2) {
          if (!d.shape.some((p) => inside(p, x, z))) continue;
          /* never between the visitor and the places where the story is told */
          if (
            d.spots
              .slice(0, 2)
              .some((q) => Math.abs(x - q[0]) < 1.2 && z > q[1] - 0.6 && z < q[1] + 2.8)
          )
            continue;
          let r = Math.min(wide * 0.52, edge(x, z) * 0.8 + 0.1);
          for (const b of busy) r = Math.min(r, Math.hypot(x - b[0], z - b[1]) - b[2]);
          const s = r - (z > d.lm[1] + 0.4 ? 0.45 : 0);
          if (r > 0.26 && (!best || s > best.s)) best = { x, z, r, s };
        }
      if (!best) break;
      best.r = Math.min(wide, best.r * 1.95);
      best.h =
        tall *
        (0.45 + 0.55 * Math.min(1, best.r / 1.1)) *
        (0.86 + 0.28 * hash(out.length, d.x * 9));
      if (best.z > d.lm[1] - 0.2) best.h *= 0.42;
      /* a hill, never a needle */
      best.h = Math.min(best.h, best.r * 1.3);
      out.push(best);
      busy.push([best.x, best.z, best.r * 0.3]);
    }
    return out;
  }

  function shape(d) {
    const segs = [];
    for (const p of d.shape)
      for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2)
        segs.push(p[j], p[j + 1], p[i] - p[j], p[i + 1] - p[j + 1]);
    const S = new Float64Array(segs),
      edge = (x, z) => {
        let m = 1e9;
        for (let i = 0; i < S.length; i += 4) {
          const a = x - S[i],
            b = z - S[i + 1],
            u = S[i + 2],
            v = S[i + 3],
            k = Math.min(1, Math.max(0, (a * u + b * v) / (u * u + v * v || 1))),
            q = (a - u * k) ** 2 + (b - v * k) ** 2;
          if (q < m) m = q;
        }
        return Math.sqrt(m);
      };
    const hills = (d.hills = peaks(d, edge)),
      flat = [
        [d.lm[0], d.lm[1], 1.45 * d.k],
        ...d.houses.map((h) => [...h, 0.34]),
        ...d.spots.map((h) => [...h, 0.7]),
        [...d.spawn, 0.4],
      ],
      cliff = d.t.cliff ?? COAST[d.t.sky],
      roll = d.t.roll ?? 0.2,
      lo = (v) => Math.max(1, Math.floor(cell(v))),
      hi = (v) => Math.min(N - 2, Math.ceil(cell(v)));
    for (let j = lo(d.y + d.bb[1] + FAR); j <= hi(d.y + d.bb[3] - FAR); j++)
      for (let i = lo(d.x + d.bb[0] + FAR); i <= hi(d.x + d.bb[2] - FAR); i++) {
        const wx = spot(i),
          wz = spot(j),
          x = wx - d.x,
          z = wz - d.y,
          q = j * N + i;
        let e = edge(x, z);
        if (e > -FAR + 0.3 && !d.shape.some((p) => inside(p, x, z))) continue;
        if (!d.shape.some((p) => inside(p, x, z))) e = -e;
        if (e <= E[q]) continue;
        E[q] = e;
        O[q] = d.no;
        /* Small bays and points break the straight lines of the shape without moving its coast far. */
        const w = e + (layers(wx * 2.6, wz * 2.6) - 0.5) * 0.2 * soft(0.75, 0.1, Math.abs(e)),
          steep = soft(0.3, 0.62, noise(wx * 0.55 + 31, wz * 0.55) * 0.7 + cliff * 0.5 - 0.08);
        let y;
        if (w <= 0) y = SEA + Math.max(-1.05, w * mix(0.55, 1.6, steep));
        else {
          const shelf = soft(0, 0.62, w),
            wall = 0.06 * soft(0, 0.05, w) + 0.94 * soft(0.05, 0.3, w);
          y = SEA * (1 - mix(shelf, wall, steep));
          let calm = 1,
            mild = 1;
          for (const f of flat) {
            const q = Math.hypot(x - f[0], z - f[1]);
            calm = Math.min(calm, soft(f[2], f[2] + 0.7, q));
            mild = Math.min(mild, soft(f[2] - 0.04, f[2] + 0.42, q));
          }
          y += (layers(wx * 0.62, wz * 0.62) - 0.42) * 2 * roll * calm * soft(0.25, 1.1, w);
          for (const p of hills) {
            const r = Math.hypot(x - p.x, z - p.z) / p.r,
              k = 1 - r;
            if (k <= 0) continue;
            /* A ridge is sharp noise: folded at the middle, so crests and gullies run down the slope. */
            const a = 1 - Math.abs(2 * layers(wx * 1.5 + 11, wz * 1.5) - 1),
              b = 1 - Math.abs(2 * noise(wx * 3.7, wz * 3.7 + 5) - 1);
            y = Math.max(
              y,
              y * 0.4 + p.h * mild * soft(0, 1, k) ** 1.1 * (0.55 + 0.42 * a * a + 0.2 * b * k),
            );
          }
        }
        H[q] = y;
      }
  }

  const read = (A, x, z) => {
    const u = Math.min(N - 2, Math.max(0, cell(x))),
      v = Math.min(N - 2, Math.max(0, cell(z))),
      i = Math.floor(u),
      j = Math.floor(v),
      q = j * N + i;
    return mix(mix(A[q], A[q + 1], u - i), mix(A[q + N], A[q + N + 1], u - i), v - j);
  };
  const at = (x, z) => read(H, x, z),
    slope = (x, z) =>
      Math.hypot(at(x + 0.1, z) - at(x - 0.1, z), at(x, z + 0.1) - at(x, z - 0.1)) / 0.2;

  /* The mesh of one country, in its own coordinates, down to where the water hides it. */
  function mesh(T, d) {
    const P = [],
      Q = [],
      I = [],
      id = new Map(),
      i0 = Math.max(1, Math.floor(cell(d.x + d.bb[0] - 1.5))),
      i1 = Math.min(N - 3, Math.ceil(cell(d.x + d.bb[2] + 1.5))),
      j0 = Math.max(1, Math.floor(cell(d.y + d.bb[1] - 1.5))),
      j1 = Math.min(N - 3, Math.ceil(cell(d.y + d.bb[3] + 1.5)));
    const put = (i, j) => {
      const q = j * N + i;
      let k = id.get(q);
      if (k === undefined) {
        id.set(q, (k = P.length / 3));
        P.push(spot(i) - d.x, H[q], spot(j) - d.y);
        const a = (H[q - 1] - H[q + 1]) / (2 * STEP),
          b = (H[q - N] - H[q + N]) / (2 * STEP),
          n = Math.hypot(a, 1, b);
        Q.push(a / n, 1 / n, b / n);
      }
      return k;
    };
    for (let j = j0; j < j1; j++)
      for (let i = i0; i < i1; i++) {
        const q = j * N + i;
        if (Math.max(E[q], E[q + 1], E[q + N], E[q + N + 1]) < -0.95) continue;
        /* Two islands never draw the same strip of sea floor: the nearer one has it. */
        if (O[q] !== d.no) continue;
        const a = put(i, j),
          b = put(i + 1, j),
          c = put(i, j + 1),
          e = put(i + 1, j + 1);
        if (Math.abs(H[q] - H[q + N + 1]) < Math.abs(H[q + 1] - H[q + N])) I.push(a, c, e, a, e, b);
        else I.push(a, c, b, b, c, e);
      }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(Q, 3));
    g.setIndex(I);
    return g;
  }

  /* Coast distance and height, for the sea and the ground to read. */
  function picture(T) {
    const a = new Uint16Array(N * N * 4);
    for (let i = 0; i < N * N; i++) {
      a[i * 4] = T.DataUtils.toHalfFloat(E[i]);
      a[i * 4 + 1] = T.DataUtils.toHalfFloat(H[i]);
    }
    const t = new T.DataTexture(a, N, N, T.RGBAFormat, T.HalfFloatType);
    t.magFilter = t.minFilter = T.LinearFilter;
    t.needsUpdate = true;
    return t;
  }

  /* A drawing of what lies on the ground. Red: shade where things stand. Green: trodden paths. Blue: ploughed fields. */
  const C = 2048,
    sheet = document.createElement('canvas'),
    c = sheet.getContext('2d'),
    u = C / SPAN;
  sheet.width = sheet.height = C;
  c.fillStyle = '#000';
  c.fillRect(0, 0, C, C);
  c.globalCompositeOperation = 'lighter';
  c.setTransform(u, 0, 0, u, C / 2, C / 2);
  c.lineCap = c.lineJoin = 'round';
  const shade = (x, z, r, k = 0.6) => {
      const g = c.createRadialGradient(x, z, r * 0.25, x, z, r);
      g.addColorStop(0, `rgba(255,0,0,${k})`);
      g.addColorStop(0.55, `rgba(255,0,0,${k * 0.55})`);
      g.addColorStop(1, 'rgba(255,0,0,0)');
      c.fillStyle = g;
      c.fillRect(x - r, z - r, 2 * r, 2 * r);
    },
    path = (P, w = 0.2) => {
      if (P.length < 2) return;
      for (const [k, a] of [
        [1.9, 0.3],
        [1.25, 0.35],
        [0.7, 0.4],
      ]) {
        c.strokeStyle = `rgba(0,255,0,${a})`;
        c.lineWidth = w * k;
        c.beginPath();
        c.moveTo(...P[0]);
        for (let i = 1; i < P.length - 1; i++)
          c.quadraticCurveTo(...P[i], (P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2);
        c.lineTo(...P.at(-1));
        c.stroke();
      }
    },
    plot = (x, z, w, h, turn) => {
      c.save();
      c.translate(x, z);
      c.rotate(turn);
      for (const [k, a] of [
        [0, 0.5],
        [0.05, 0.5],
      ]) {
        c.fillStyle = `rgba(0,0,255,${a})`;
        c.fillRect(-w / 2 + k, -h / 2 + k, w - 2 * k, h - 2 * k);
      }
      c.restore();
    };
  return {
    E,
    H,
    at,
    slope,
    edge: (x, z) => read(E, x, z),
    shape,
    mesh,
    picture,
    sheet,
    shade,
    path,
    plot,
  };
}
