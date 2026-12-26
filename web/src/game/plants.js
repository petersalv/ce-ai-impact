/**
 * Trees, bushes and grass of Walk Europe. Leaves are small painted cards around each crown, lit as one round volume.
 * Every kind is one shape drawn many times, so a whole forest costs a handful of draw calls.
 */
const CELL = 256;

/* One sheet of leaves: broad leaves, needles, a palm frond and a tuft of grass. */
function sheet(rnd) {
  const c = document.createElement('canvas'),
    g = c.getContext('2d');
  c.width = c.height = CELL * 2;
  const grey = (v) => `rgb(${v},${v},${v})`,
    leaf = (x, y, l, w, a, v) => {
      g.save();
      g.translate(x, y);
      g.rotate(a);
      g.fillStyle = grey(v);
      g.beginPath();
      g.moveTo(0, 0);
      g.quadraticCurveTo(w, l * 0.45, 0, l);
      g.quadraticCurveTo(-w, l * 0.45, 0, 0);
      g.fill();
      g.strokeStyle = grey(Math.min(255, v + 26));
      g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(0, 2);
      g.lineTo(0, l - 3);
      g.stroke();
      g.restore();
    };
  /* broad leaves */
  for (let i = 0; i < 120; i++) {
    const a = rnd() * 6.28,
      r = Math.sqrt(rnd()) * 92;
    leaf(
      128 + Math.cos(a) * r,
      128 + Math.sin(a) * r,
      26 + rnd() * 14,
      11 + rnd() * 6,
      a - 1.57 + (rnd() - 0.5) * 2.4,
      (118 + 115 * (i / 120) + rnd() * 22) | 0,
    );
  }
  /* a branch of needles, from the top edge down */
  g.save();
  g.translate(CELL + 128, 6);
  g.lineCap = 'round';
  g.strokeStyle = grey(96);
  g.lineWidth = 6;
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(0, 226);
  g.stroke();
  for (let l = 0; l < 3; l++)
    for (let y = 4; y < 236; y += 5)
      for (const s of [-1, 1]) {
        const w =
          (18 + 92 * Math.sin(Math.min(1, (y + 26) / 170) * 1.9)) * (1 - 0.62 * (y / 240) ** 3);
        g.strokeStyle = grey((112 + l * 42 + rnd() * 40) | 0);
        g.lineWidth = 3.4;
        g.beginPath();
        g.moveTo(s * 2, y - 4);
        g.quadraticCurveTo(
          s * w * 0.6,
          y + 2 + rnd() * 6,
          s * w * (0.72 + rnd() * 0.28),
          y + 16 + rnd() * 12,
        );
        g.stroke();
      }
  g.restore();
  /* a palm frond */
  g.save();
  g.translate(128, CELL + 6);
  g.strokeStyle = grey(168);
  g.lineWidth = 6;
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(0, 236);
  g.stroke();
  for (let y = 14; y < 240; y += 6)
    for (const s of [-1, 1])
      leaf(
        0,
        y - 6,
        34 + 74 * Math.sin(Math.min(1, y / 238) * 2.7),
        6.5,
        -s * (1.02 - y / 520),
        (130 + rnd() * 90) | 0,
      );
  g.restore();
  /* grass */
  for (let i = 0; i < 46; i++) {
    const x = CELL + 40 + rnd() * 176,
      h = 90 + rnd() * 130,
      b = (rnd() - 0.5) * 90,
      G = g.createLinearGradient(0, CELL * 2, 0, CELL * 2 - h);
    G.addColorStop(0, grey(92));
    G.addColorStop(1, grey((190 + rnd() * 60) | 0));
    g.fillStyle = G;
    g.beginPath();
    g.moveTo(x - 5, CELL * 2);
    g.quadraticCurveTo(x - 2, CELL * 2 - h * 0.6, x + b, CELL * 2 - h);
    g.quadraticCurveTo(x + 6, CELL * 2 - h * 0.5, x + 5, CELL * 2);
    g.fill();
  }
  return c;
}

export function makePlants(T, surfaces, rnd) {
  const leaves = new T.CanvasTexture(sheet(rnd));
  leaves.anisotropy = 4;
  leaves.generateMipmaps = true;
  const V = (x, y, z) => new T.Vector3(x, y, z),
    UP = V(0, 1, 0);
  /* Corner of the sheet for each picture: x, y from below. */
  const PIC = { leaf: [0, 0.5], pine: [0.5, 0.5], palm: [0, 0], grass: [0.5, 0] };

  class Plant {
    p = [];
    n = [];
    u = [];
    c = [];
    s = [];
    /* A card at o. x and y are its half axes; normals open away from the heart of the crown. */
    card(pic, o, x, y, heart, tone, sway = 1, lift = 0.35) {
      const [a, b] = PIC[pic],
        k = [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, -1],
          [1, 1],
          [-1, 1],
        ];
      for (const [i, j] of k) {
        const v = o.clone().addScaledVector(x, i).addScaledVector(y, j),
          n = v.clone().sub(heart).normalize();
        n.y += lift;
        n.normalize();
        this.p.push(v.x, v.y, v.z);
        this.n.push(n.x, n.y, n.z);
        this.u.push(a + ((i + 1) / 2) * 0.5, b + ((j + 1) / 2) * 0.5);
        this.c.push(...tone);
        this.s.push(sway);
      }
    }
    /* Trunks use the same sheet and mark themselves with a negative sway, so they stay solid. */
    trunk(points, r0, r1, col, sides = 6) {
      for (let i = 0; i < points.length - 1; i++) {
        const a = V(...points[i]),
          b = V(...points[i + 1]),
          ra = r0 + ((r1 - r0) * i) / (points.length - 1),
          rb = r0 + ((r1 - r0) * (i + 1)) / (points.length - 1);
        for (let k = 0; k < sides; k++) {
          const f = (t, o, r) => {
            const w = (t / sides) * Math.PI * 2,
              d = V(Math.cos(w), 0, Math.sin(w));
            return [o.clone().addScaledVector(d, r), d];
          };
          for (const [v, d] of [
            f(k, a, ra),
            f(k, b, rb),
            f(k + 1, b, rb),
            f(k, a, ra),
            f(k + 1, b, rb),
            f(k + 1, a, ra),
          ]) {
            this.p.push(v.x, v.y, v.z);
            this.n.push(d.x, d.y, d.z);
            this.u.push(0, 0);
            this.c.push(...col);
            this.s.push(-1);
          }
        }
      }
    }
    berry(x, y, z, r, col, mark = -1) {
      const g = new T.OctahedronGeometry(r, 1),
        a = g.attributes.position;
      for (let i = 0; i < a.count; i++) {
        const v = V(a.getX(i), a.getY(i), a.getZ(i)),
          d = v.clone().normalize();
        this.p.push(v.x + x, v.y + y, v.z + z);
        this.n.push(d.x, d.y, d.z);
        this.u.push(0, 0);
        this.c.push(...col);
        this.s.push(mark);
      }
    }
    done() {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2));
      g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
      g.setAttribute('sway', new T.Float32BufferAttribute(this.s, 1));
      return g;
    }
  }
  const lin = (h) => new T.Color(h).toArray(),
    BARK = lin('#6b5140'),
    PALE = lin('#d9d5c8');
  /* A round crown: n cards on the skin of a squashed ball, darker below and inside. */
  const crown = (P, cx, cy, cz, r, ry, n, size, dark = 0.5) => {
    const heart = V(cx, cy - ry * 0.25, cz);
    for (let i = 0; i < n; i++) {
      const y = 1 - (2 * (i + 0.5)) / n,
        a = i * 2.39996,
        q = Math.sqrt(1 - y * y),
        d = V(Math.cos(a) * q, y, Math.sin(a) * q),
        w = 0.72 + 0.28 * rnd(),
        o = V(cx + d.x * r * w, cy + d.y * ry * w, cz + d.z * r * w),
        x = V(-d.z, (rnd() - 0.5) * 0.9, d.x).normalize(),
        z = d
          .clone()
          .add(V((rnd() - 0.5) * 0.9, 0.35, (rnd() - 0.5) * 0.9))
          .normalize(),
        yv = z.clone().cross(x).normalize(),
        t = (dark + (1 - dark) * (0.5 + 0.5 * d.y)) * (0.78 + 0.22 * w) * (0.88 + rnd() * 0.24),
        k = size * (0.8 + 0.4 * rnd());
      P.card('leaf', o, x.multiplyScalar(k), yv.multiplyScalar(k), heart, [
        t,
        t,
        t * (0.92 + 0.1 * rnd()),
      ]);
    }
  };
  const SHAPE = {
    round() {
      const P = new Plant();
      P.trunk(
        [
          [0, -0.05, 0],
          [0.01, 0.16, 0],
          [0, 0.36, 0.01],
        ],
        0.034,
        0.018,
        BARK,
      );
      crown(P, 0, 0.47, 0, 0.21, 0.19, 44, 0.095);
      crown(P, 0.11, 0.38, 0.06, 0.13, 0.11, 18, 0.08, 0.42);
      crown(P, -0.1, 0.4, -0.04, 0.14, 0.12, 18, 0.08, 0.42);
      return P.done();
    },
    birch() {
      const P = new Plant();
      P.trunk(
        [
          [0, -0.05, 0],
          [0.015, 0.25, 0],
          [0, 0.56, 0.01],
        ],
        0.021,
        0.009,
        PALE,
      );
      crown(P, 0, 0.56, 0, 0.13, 0.23, 34, 0.075, 0.55);
      crown(P, 0.05, 0.4, 0.02, 0.1, 0.1, 10, 0.06, 0.5);
      return P.done();
    },
    olive() {
      const P = new Plant();
      P.trunk(
        [
          [0, -0.05, 0],
          [0.04, 0.1, 0.01],
          [0.0, 0.22, 0],
        ],
        0.042,
        0.024,
        lin('#7b6a58'),
      );
      crown(P, -0.08, 0.31, 0, 0.15, 0.1, 22, 0.075, 0.5);
      crown(P, 0.1, 0.33, 0.03, 0.14, 0.1, 22, 0.075, 0.5);
      crown(P, 0.01, 0.38, -0.06, 0.13, 0.09, 14, 0.07, 0.6);
      return P.done();
    },
    orange() {
      const P = new Plant();
      P.trunk(
        [
          [0, -0.05, 0],
          [0, 0.2, 0],
        ],
        0.028,
        0.02,
        BARK,
      );
      crown(P, 0, 0.35, 0, 0.18, 0.165, 46, 0.075, 0.45);
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4,
          y = 0.27 + 0.16 * rnd();
        P.berry(Math.cos(a) * 0.185, y, Math.sin(a) * 0.185, 0.017, lin('#f08a1c'));
      }
      return P.done();
    },
    cypress() {
      const P = new Plant();
      P.trunk(
        [
          [0, -0.05, 0],
          [0, 0.14, 0],
        ],
        0.022,
        0.018,
        BARK,
      );
      for (let i = 0; i < 5; i++)
        crown(
          P,
          0,
          0.17 + i * 0.125,
          0,
          [0.075, 0.09, 0.082, 0.064, 0.036][i],
          0.1,
          12,
          0.058,
          0.55,
        );
      return P.done();
    },
    poplar() {
      const P = new Plant();
      P.trunk(
        [
          [0, -0.05, 0],
          [0, 0.22, 0],
        ],
        0.024,
        0.016,
        BARK,
      );
      for (let i = 0; i < 5; i++)
        crown(P, 0, 0.24 + i * 0.13, 0, [0.09, 0.115, 0.11, 0.09, 0.055][i], 0.11, 13, 0.075, 0.55);
      return P.done();
    },
    palm() {
      const P = new Plant(),
        top = V(0.06, 0.66, 0.02);
      P.trunk(
        [
          [0, -0.05, 0],
          [0.012, 0.2, 0],
          [0.032, 0.44, 0.01],
          [0.06, 0.66, 0.02],
        ],
        0.028,
        0.017,
        lin('#8d7357'),
        7,
      );
      for (let i = 0; i < 13; i++) {
        const a = i * 2.39996,
          up = 0.75 - 0.95 * (i / 13),
          d = V(Math.cos(a), 0, Math.sin(a)),
          side = V(-d.z, 0, d.x).multiplyScalar(0.085),
          mid = top
            .clone()
            .addScaledVector(d, 0.13)
            .add(V(0, 0.13 * up, 0)),
          end = mid
            .clone()
            .addScaledVector(d, 0.13)
            .add(V(0, 0.13 * (up - 1), 0));
        const t = 0.7 + 0.3 * rnd();
        const x1 = mid.clone().sub(top).multiplyScalar(0.5);
        /* the picture runs from its top edge down, so the axis points back to the trunk */
        P.card(
          'palm',
          top.clone().add(mid).multiplyScalar(0.5),
          side,
          x1.clone().negate().multiplyScalar(1.25),
          top.clone().sub(UP),
          [t, t, t],
          1,
        );
        P.card(
          'palm',
          mid.clone().add(end).multiplyScalar(0.5),
          side.clone().multiplyScalar(0.8),
          end.clone().sub(mid).multiplyScalar(-0.62),
          top.clone().sub(UP),
          [t * 0.9, t * 0.9, t * 0.85],
          1.4,
        );
      }
      return P.done();
    },
    snowpine: () => SHAPE.pine(true),
    pine(snow = false) {
      const P = new Plant();
      P.trunk(
        [
          [0, -0.05, 0],
          [0, 0.62, 0],
        ],
        0.026,
        0.006,
        lin('#5b4436'),
        5,
      );
      const tiers = 8;
      for (let l = 0; l < tiers; l++) {
        const k = l / (tiers - 1),
          y = 0.13 + 0.56 * k,
          r = 0.2 * (1 - k) ** 0.85 + 0.03,
          n = Math.round(9 - 4 * k);
        for (let i = 0; i < n; i++) {
          const a = (i / n) * 6.283 + l * 0.7 + rnd() * 0.3,
            d = V(Math.cos(a), -0.52 + 0.2 * k, Math.sin(a)).normalize(),
            t = (0.5 + 0.5 * k) * (0.86 + 0.28 * rnd()),
            /* half of the branches carry snow */
            tone = !snow
              ? [t, t, t]
              : rnd() < 0.42 + 0.3 * k
                ? [1.75, 1.72, 1.85]
                : [0.26, 0.33, 0.29];
          P.card(
            'pine',
            V(0, y, 0).addScaledVector(d, r * 0.62),
            V(-d.z, 0, d.x)
              .normalize()
              .multiplyScalar(r * 0.52),
            d.clone().multiplyScalar(-r * 0.66),
            V(0, y - 0.12, 0),
            tone,
            0.6,
            0.55,
          );
        }
      }
      for (let i = 0; i < 3; i++) {
        const a = i * 1.05;
        P.card(
          'pine',
          V(0, 0.72, 0),
          V(Math.cos(a), 0, Math.sin(a)).multiplyScalar(0.032),
          V(0, 0.075, 0),
          V(0, 0.55, 0),
          snow ? [1.8, 1.8, 1.9] : [1, 1, 1],
          0.6,
        );
      }
      return P.done();
    },
    bush() {
      const P = new Plant();
      crown(P, 0, 0.06, 0, 0.1, 0.075, 16, 0.062, 0.45);
      return P.done();
    },
    /* A clump of flowers: the heads take the tint, the leaves stay green. */
    flower() {
      const P = new Plant();
      for (let i = 0; i < 7; i++) {
        const a = i * 2.4,
          r = 0.045 * Math.sqrt(i / 7);
        P.berry(Math.cos(a) * r, 0.062 + rnd() * 0.02, Math.sin(a) * r, 0.0125, [1, 1, 1], -2);
      }
      P.trunk(
        [
          [0, -0.01, 0],
          [0, 0.056, 0],
        ],
        0.05,
        0.03,
        lin('#3f5f2c'),
        5,
      );
      return P.done();
    },
    grass() {
      const P = new Plant();
      for (let i = 0; i < 3; i++) {
        const a = i * 1.05 + 0.3;
        P.card(
          'grass',
          V(0, 0.034, 0),
          V(Math.cos(a), 0, Math.sin(a)).multiplyScalar(0.05),
          V(0, 0.038, 0),
          V(0, -0.6, 0),
          [1, 1, 1],
          0.5,
          1.4,
        );
      }
      return P.done();
    },
  };

  const mat = new T.MeshStandardMaterial({
    map: leaves,
    vertexColors: true,
    roughness: 0.82,
    side: T.DoubleSide,
    alphaToCoverage: true,
    envMapIntensity: 0.55,
  });
  const wind = `
    #ifdef USE_INSTANCING
    vec3 root=instanceMatrix[3].xyz;
    #else
    vec3 root=vec3(0.);
    #endif
    vS=sway;float g=max(sway,0.)*transformed.y;
    transformed.xz+=g*(vec2(.055,.03)*sin(uTime*1.5+root.x*1.3+root.z)+vec2(.018,.022)*sin(uTime*4.3+position.x*40.+position.z*31.));`;
  mat.onBeforeCompile = (s) => {
    s.uniforms.uTime = surfaces.shared.uT;
    surfaces.place(s, wind);
    s.vertexShader =
      'attribute float sway;varying float vS;uniform float uTime;\n' + s.vertexShader;
    /* Bark and fruit keep their own colour; only leaves take the tint of the country. */
    s.vertexShader = s.vertexShader.replace(
      '#include <color_vertex>',
      `vColor=color;
      #ifdef USE_INSTANCING_COLOR
      if(sway>=0.||sway<-1.5)vColor*=instanceColor.rgb;
      #endif`,
    );
    s.fragmentShader = 'varying float vS;\n' + s.fragmentShader;
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <map_fragment>',
        `float cut=1.;
        if(vS>=0.){vec4 k=texture2D(map,vMapUv);cut=clamp((k.a-.42)/max(fwidth(k.a),.001)+.5,0.,1.);if(cut<.02)discard;diffuseColor.rgb*=.35+1.05*k.r;}
        diffuseColor.a=cut;`,
      )
      /* Cards have no back: light them by the crown they belong to. */
      .replace(
        '#include <normal_fragment_begin>',
        'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;',
      )
      .replace(
        '#include <color_fragment>',
        '#include <color_fragment>\ndiffuseColor.rgb*=cloud(vW.xz)*(1.-.25*uWet);',
      )
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
        #if NUM_DIR_LIGHTS>0
        if(vS>=0.){float through=pow(max(dot(-geometryViewDir,directionalLights[0].direction),0.),3.)*.5+.16;
        reflectedLight.directDiffuse+=through*directionalLights[0].color*diffuseColor.rgb*vec3(.55,.6,.2)*getShade();}
        #endif`,
      );
    s.fragmentShader = s.fragmentShader.replace(
      'void main() {',
      `float shadeHere;float getShade(){return 1.;}
      void main() {`,
    );
  };
  const cast = new T.MeshDepthMaterial({
    depthPacking: T.RGBADepthPacking,
    map: leaves,
    alphaTest: 0.4,
    side: T.DoubleSide,
  });
  cast.onBeforeCompile = (s) => {
    s.vertexShader =
      'attribute float sway;varying float vS;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvS=sway;');
    s.fragmentShader =
      'varying float vS;\n' +
      s.fragmentShader.replace(
        '#include <alphatest_fragment>',
        'if(vS>=0.&&diffuseColor.a<.4)discard;',
      );
  };
  const made = {};
  return {
    material: mat,
    /* A field of one kind, ready for `max` plants. */
    field(kind, max) {
      const m = new T.InstancedMesh((made[kind] ??= SHAPE[kind]()), mat, max);
      m.customDepthMaterial = cast;
      m.frustumCulled = false;
      m.castShadow = kind !== 'grass' && kind !== 'flower';
      m.receiveShadow = true;
      m.setColorAt(0, new T.Color());
      m.count = 0;
      return m;
    },
  };
}
