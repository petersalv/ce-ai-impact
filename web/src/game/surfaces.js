/**
 * What the world of Walk Europe is made of: ground, water, walls, leaves, sky and light. Every texture is drawn here
 * when the game opens, so nothing has to be downloaded or licensed.
 */
import { SPAN } from './land.js';

/** What a wall or a roof is made of. themes.js names the colours; the world chooses the finish. */
export const PLASTER = 0,
  TILES = 1,
  ASHLAR = 2,
  METAL = 3,
  GLASS = 4,
  WOOD = 5,
  BRICK = 6,
  CLOTH = 7,
  THATCH = 8,
  COPPERED = 9;

/* Noise that repeats without a seam. */
function weave(size, cells, seed) {
  const r = new Float32Array(cells * cells);
  let s = seed;
  for (let i = 0; i < r.length; i++) {
    s = (Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9) | 0;
    r[i] = (s >>> 0) / 4294967296;
  }
  const o = new Float32Array(size * size);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const u = (x / size) * cells,
        v = (y / size) * cells,
        i = Math.floor(u),
        j = Math.floor(v),
        a = u - i,
        b = v - j,
        p = a * a * (3 - 2 * a),
        q = b * b * (3 - 2 * b),
        g = (m, n) => r[(n % cells) * cells + (m % cells)];
      o[y * size + x] =
        (g(i, j) * (1 - p) + g(i + 1, j) * p) * (1 - q) +
        (g(i, j + 1) * (1 - p) + g(i + 1, j + 1) * p) * q;
    }
  return o;
}
function pile(size, start, count, seed) {
  const o = new Float32Array(size * size);
  let k = 0.5,
    sum = 0;
  for (let l = 0; l < count; l++, k *= 0.55) {
    const w = weave(size, start << l, seed + l * 97);
    for (let i = 0; i < o.length; i++) o[i] += w[i] * k;
    sum += k;
  }
  for (let i = 0; i < o.length; i++)
    o[i] = Math.min(1, Math.max(0, (o[i] / sum - 0.5) * 1.7 + 0.5));
  return o;
}
function textures(T) {
  const S = 256,
    a = pile(S, 4, 5, 11),
    b = pile(S, 6, 4, 53),
    c = pile(S, 32, 3, 71),
    n = new Uint8Array(S * S * 4),
    w = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const i = y * S + x,
        e = y * S + ((x + 1) % S),
        s = ((y + 1) % S) * S + x;
      n.set([a[i] * 255, b[i] * 255, c[i] * 255, 255], i * 4);
      /* slopes: a coarse swell in red and green, fine grain in blue and alpha */
      w.set(
        [
          (a[e] - a[i]) * 900 + 128,
          (a[s] - a[i]) * 900 + 128,
          (c[e] - c[i]) * 300 + 128,
          (c[s] - c[i]) * 300 + 128,
        ].map((v) => Math.min(255, Math.max(0, v))),
        i * 4,
      );
    }
  const made = (d) => {
    const t = new T.DataTexture(d, S, S, T.RGBAFormat);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.magFilter = T.LinearFilter;
    t.minFilter = T.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 4;
    t.needsUpdate = true;
    return t;
  };
  return [made(n), made(w)];
}

const SKYLIGHT = `
vec3 heaven(vec3 v,vec3 zen,vec3 hor,vec3 sunC,vec3 sunD){
  float h=max(v.y,0.),s=max(dot(v,sunD),0.);
  vec3 c=mix(hor,zen,1.-exp(-h*5.4));if(v.y<0.)c=mix(c,zen*.35,smoothstep(0.,-.12,v.y));
  c+=sunC*(.30*pow(s,6.)*(1.-h)+.55*pow(s,60.));
  return c;
}`;

export function makeSurfaces(T, R, land, clock) {
  const [grain, slopes] = textures(T),
    field = land.picture(T),
    paint = new T.CanvasTexture(land.sheet);
  paint.flipY = false;
  paint.anisotropy = 4;
  const shared = {
    uT: clock,
    uN: { value: grain },
    uW: { value: slopes },
    uE: { value: field },
    uS: { value: paint },
    uCloud: { value: 1 },
    uWet: { value: 0 },
    uFlood: { value: new T.Vector4() },
  };
  const HEAD = `varying vec3 vW;uniform float uT,uCloud,uWet;uniform vec4 uFlood;uniform sampler2D uN,uW,uE,uS;
  float cloud(vec2 p){return 1.-uCloud*.34*smoothstep(.5,.78,texture2D(uN,p*.017+vec2(uT*.0021,uT*.0011)).r);}\n`;
  const place = (s, extra = '') => {
    Object.assign(s.uniforms, shared);
    s.vertexShader =
      'varying vec3 vW;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        ${extra}
        #ifdef USE_INSTANCING
        vW=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
        #else
        vW=(modelMatrix*vec4(transformed,1.)).xyz;
        #endif`,
      );
    s.fragmentShader = HEAD + s.fragmentShader;
  };
  const swap = (s, a, b) => (s.fragmentShader = s.fragmentShader.replace(a, a + '\n' + b));

  /* ---------- Ground ---------- */
  const ground = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
  ground.onBeforeCompile = (s) => {
    place(s, 'vK=aK;vN=normal;');
    s.vertexShader = 'attribute vec2 aK;varying vec2 vK;varying vec3 vN;\n' + s.vertexShader;
    s.fragmentShader = 'varying vec2 vK;varying vec3 vN;float gRough;\n' + s.fragmentShader;
    swap(
      s,
      '#include <color_fragment>',
      `
    vec2 p=vW.xz;
    vec3 lie=texture2D(uS,p/${SPAN}.+.5).rgb;
    vec4 a=texture2D(uN,p*.071),b=texture2D(uN,p*.37+.31),c=texture2D(uN,p*1.7+.13);
    float up=normalize(vN).y,y=vW.y,fine=c.b*.6+texture2D(uN,p*4.1).b*.4;
    vec2 wall=vec2((p.x+p.y)*.8,vW.y*1.5);float stone=texture2D(uN,wall*1.1).b*.55+texture2D(uN,wall*.45+.2).g*.45;
    vec3 lush=diffuseColor.rgb,dry=mix(lush,vec3(dot(lush,vec3(.4,.5,.1))),.35)*vec3(1.42,1.14,.78)+vec3(.03,.018,.004);
    float arid=vK.y;
    vec3 col=mix(lush*vec3(.66,.78,.62),lush,smoothstep(.25,.7,a.r*.55+b.g*.45));
    col=mix(col,dry,smoothstep(.62-.5*arid,.86-.3*arid,a.g*.6+b.r*.4)*.75);
    col*=.66+.68*fine;
    /* ploughed fields, each with its own crop */
    float crop=smoothstep(.45,.75,lie.b+(fine-.5)*.35);
    if(crop>.01){
      float t=fract(floor(a.b*5.)*.37+floor(b.b*2.)*.21),row=.5+.5*sin((p.x*.92+p.y*.38+(b.r-.5)*.1)*52.);
      vec3 k=t<.33?vec3(.50,.36,.13):t<.66?vec3(.20,.27,.07):vec3(.28,.17,.095);
      col=mix(col,k*(.66+.5*row)*(.75+.5*fine),crop*.9);
    }
    /* trodden earth */
    float way=smoothstep(.42,.72,lie.g+(b.b-.5)*.35+(fine-.5)*.3);
    col=mix(col,mix(vec3(.36,.27,.175),vec3(.47,.385,.27),fine)*(.8+.4*b.r),way*.92);
    /* rock on the slopes, in beds, and sand by the water */
    float bed=.5+.5*sin(y*46.+b.r*7.+a.r*9.),steep=smoothstep(.84,.6,up+(b.g-.5)*.24);
    vec3 rock=mix(vec3(.225,.2,.18),vec3(.43,.385,.33),stone*.75+bed*.28);
    rock=mix(rock,rock*vec3(1.18,.98,.76),arid);
    col=mix(col,rock*(.55+.85*stone),steep);
    float low=smoothstep(-.2,-.42,y+(b.r-.5)*.16)*(1.-steep*.85);
    vec3 sand=mix(vec3(.66,.545,.37),vec3(.50,.47,.42),clamp(vK.x,0.,1.)*.8)*(.78+.42*fine);
    col=mix(col,sand,low);
    /* snow lies on what is level, and on the high ground everywhere */
    float peak=smoothstep(.62,1.02,y+(b.g-.5)*.5),snow=max(vK.x*smoothstep(-.42,-.12,y+(b.r-.5)*.2),peak*step(.001,vK.x+peak));
    snow*=smoothstep(.5,.8,up+(b.r-.5)*.3)*smoothstep(-.35,.25,a.r*.5+b.g*.5-way*.55+.06);
    col=mix(col,vec3(.80,.85,.92)*(.9+.14*fine),snow);
    /* the sea leaves a dark, shining band */
    float wet=smoothstep(-.415,-.53,y+(b.r-.5)*.04);
    col*=mix(1.,.5,wet);col*=1.-.42*uWet*(1.-snow);
    col*=1.-.62*lie.r;
    diffuseColor.rgb=col*cloud(p);
    gRough=mix(mix(.96,.62,snow),.24,max(wet,uWet*way*.8));`,
    );
    swap(s, '#include <roughnessmap_fragment>', 'roughnessFactor=gRough;');
    swap(
      s,
      '#include <normal_fragment_maps>',
      `{vec4 f=texture2D(uW,vW.xz*1.35),g=texture2D(uW,vW.xz*.42);vec2 k=(f.ba-.5)*1.1+(f.rg-.5)*.7+(g.rg-.5)*.55;
      float cliffy=smoothstep(.86,.6,normalize(vN).y);vec2 q=vec2((vW.x+vW.z)*.8,vW.y*1.5);vec4 r=texture2D(uW,q*1.1);
      vec3 b3=mix(vec3(k.x,0.,k.y),vec3((r.b-.5)*1.4+(r.r-.5)*1.2,(r.a-.5)*1.8+(r.g-.5)*1.2,(r.b-.5)*1.1),cliffy);
      normal=normalize(normal-(viewMatrix*vec4(b3,0.)).xyz*.85);}`,
    );
  };

  /* ---------- Sea ---------- */
  const water = {
    uDeep: { value: new T.Color('#0b3a50') },
    uShoal: { value: new T.Color('#2f8f96') },
  };
  const sea = new T.MeshStandardMaterial({ transparent: true, roughness: 0.16, metalness: 0 });
  sea.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, water);
    place(s);
    s.fragmentShader = 'uniform vec3 uDeep,uShoal;float gFoam;\n' + s.fragmentShader;
    swap(
      s,
      '#include <color_fragment>',
      `
    vec2 p=vW.xz;vec2 at=p/${SPAN}.+.5;
    vec4 q=texture2D(uE,at);float in1=step(abs(at.x-.5),.499)*step(abs(at.y-.5),.499);
    float off=mix(2.4,-q.r,in1),deep=mix(1.2,-.55-q.g,in1);
    float n1=texture2D(uN,p*.21+vec2(uT*.006,-uT*.004)).r,n2=texture2D(uN,p*.9-vec2(uT*.013,uT*.009)).b;
    float dk=1.-exp(-max(deep,0.)*3.1);
    vec3 col=mix(uShoal,uDeep,smoothstep(.05,1.,dk))*(.82+.36*n1);
    /* swell folds over as it reaches the shore */
    float phase=off*4.6+uT*.42+n1*2.2,crest=pow(.5+.5*sin(phase*2.),9.);
    float lace=texture2D(uN,p*.62+vec2(uT*.004,0.)).g*.6+n2*.4;
    float foam=crest*smoothstep(.95,.12,off)*smoothstep(.34,.66,lace)*.62;
    foam+=smoothstep(.1+.05*sin(uT*.8+n1*9.),.0,off-.05*n2)*(.55+.45*smoothstep(.3,.6,lace));
    foam=clamp(foam,0.,1.)*step(0.,off);
    gFoam=foam;
    diffuseColor.rgb=mix(col,vec3(.86,.92,.93),foam)*mix(cloud(p),1.,.7);
    diffuseColor.a=max(mix(.16,1.,smoothstep(.0,.55,deep)),max(foam*.95,smoothstep(.4,.82,off)));`,
    );
    swap(s, '#include <roughnessmap_fragment>', 'roughnessFactor=mix(.17+.2*uWet,.9,gFoam);');
    swap(
      s,
      '#include <normal_fragment_maps>',
      `{vec2 w=vW.xz;vec2 k=(texture2D(uW,w*.17+vec2(uT*.011,uT*.004)).rg-.5)*.62+(texture2D(uW,w*.43-vec2(uT*.012,-uT*.017)).rg-.5)*.5+(texture2D(uW,w*1.25+vec2(-uT*.03,uT*.021)).ba-.5)*(.42+.8*uWet);
      normal=normalize(normal-(viewMatrix*vec4(k.x,0.,k.y,0.)).xyz*.62);}`,
    );
  };

  /* ---------- Buildings and objects ---------- */
  const solid = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
  solid.onBeforeCompile = (s) => {
    place(s, 'vF=aF;vO=position;vN=normal;');
    s.vertexShader = 'attribute vec2 aF;varying vec2 vF;varying vec3 vO,vN;\n' + s.vertexShader;
    s.fragmentShader =
      `varying vec2 vF;varying vec3 vO,vN;float gRough,gMetal;vec2 gBump;
      float dice(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\n` +
      s.fragmentShader;
    swap(
      s,
      '#include <color_fragment>',
      `
    float white=step(9.5,vF.x),kind=floor(vF.x-10.*white+.5);vec3 nn=normalize(vN);vec2 side=normalize(vec2(-nn.z,nn.x)+1e-4);
    vec2 uv=abs(nn.y)>.8?vO.xz:vec2(dot(vO.xz,side),vO.y);
    vec3 col=diffuseColor.rgb;gRough=.88;gMetal=0.;gBump=vec2(0.);
    vec4 big=texture2D(uN,uv*.31+vO.xz*.07),mid=texture2D(uN,uv*1.9+.2);
        if(kind==1.){ /* tiles, row on row */
      vec2 t=uv*vec2(26.,24.);t.y*=1.25;float fade=1.-smoothstep(.35,.9,max(fwidth(t.x),fwidth(t.y)));
      float r=floor(t.y),x=t.x+.5*mod(r,2.);vec2 f=vec2(fract(x),fract(t.y));
      float tint=dice(vec2(floor(x),r));
      col*=mix(1.,(.72+.5*tint)*mix(.62,1.08,smoothstep(0.,.3,f.y))*(.84+.3*sin(f.x*3.14159)),fade);
      col*=.74+.5*big.r;gBump=vec2((f.x-.5)*.9*fade,0.);gRough=.8;
    }else if(kind==2.||kind==6.){ /* cut stone or brick */
      vec2 t=kind==2.?uv*vec2(9.,21.):uv*vec2(17.,40.);float fade=1.-smoothstep(.3,.8,max(fwidth(t.x),fwidth(t.y)));
      float r=floor(t.y),x=t.x+.5*mod(r,2.);vec2 f=vec2(fract(x),fract(t.y));
      float tint=dice(vec2(floor(x),r)),gap=smoothstep(0.,.09,f.x)*smoothstep(1.,.91,f.x)*smoothstep(0.,.14,f.y)*smoothstep(1.,.86,f.y);
      col*=mix(1.,(.9+.2*tint)*mix(.76,1.,gap),fade)*(.72+.52*big.r)*(.86+.28*mid.b);
      gBump=(vec2(1.-smoothstep(0.,.16,f.x),0.)-vec2(smoothstep(.84,1.,f.x),0.))*fade*.5;
    }else if(kind==3.){gMetal=.92;gRough=.26+.3*mid.r;col*=.9+.2*big.r;}
    else if(kind==4.){gRough=.07;gMetal=.0;col*=.55;}
    else if(kind==5.){col*=.7+.55*texture2D(uN,uv*vec2(5.,.5)).b;gRough=.8;}
    else if(kind==8.){float r=texture2D(uN,uv*vec2(7.,.45)).b;col*=.55+.8*r;gBump=vec2(r-.5,0.)*.8;gRough=1.;}
    else if(kind==9.){col*=.72+.4*big.r+.16*texture2D(uN,uv*vec2(2.4,.3)).g;gRough=.5;gMetal=.25;}
    else if(kind==7.){col*=.88+.24*mid.b;gRough=.95;}
    else{ /* limewash, stained by rain */
      col*=.86+.2*big.r+.08*mid.b;col*=1.-.16*smoothstep(.45,.9,texture2D(uN,uv*vec2(1.3,.12)).g);
    }
    if(kind!=4.&&kind!=3.){float base=smoothstep(.0,.2,vO.y-vF.y);col*=mix(.68,1.,base);}
    float cap=white*smoothstep(.42,.7,nn.y+(mid.r-.5)*.35)*(1.-step(3.5,kind)*step(kind,4.5));col=mix(col,vec3(.82,.87,.93)*(.9+.15*mid.b),cap);gRough=mix(gRough,.65,cap);
    diffuseColor.rgb=col*cloud(vW.xz)*(1.-.22*uWet);gRough=mix(gRough,gRough*.5,uWet);`,
    );
    swap(s, '#include <roughnessmap_fragment>', 'roughnessFactor=gRough;');
    swap(s, '#include <metalnessmap_fragment>', 'metalnessFactor=gMetal;');
    /* In the evening lamps in the pavement light the landmark from below. */
    swap(
      s,
      '#include <emissivemap_fragment>',
      `{vec2 r=vW.xz-uFlood.xy;float q=1.-smoothstep(1.*uFlood.z,1.4*uFlood.z,length(r));
      float face=.45+.55*max(0.,dot(normalize(vN.xz+1e-4),normalize(r+1e-4)))*(1.-abs(vN.y));
      totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.86,.68)*q*face*uFlood.w*(.18+1.15*exp(-max(vW.y,0.)*1.15));}`,
    );
    swap(
      s,
      '#include <normal_fragment_maps>',
      `{vec3 n=normalize(vN);vec3 u=normalize(vec3(-n.z,0.,n.x)+1e-4);normal=normalize(normal-(viewMatrix*vec4(u*gBump.x,0.)).xyz);}`,
    );
  };

  /* ---------- Light ----------
     One sky feeds the reflections of water, glass and metal. */
  const skyU = {
      zen: { value: new T.Color('#2f6c9c') },
      hor: { value: new T.Color('#f0cfa4') },
      sunC: { value: new T.Color('#ffd9a0') },
      sunD: { value: new T.Vector3(-0.8, 0.45, 0.3).normalize() },
    },
    dome = (inner) =>
      new T.ShaderMaterial({
        side: T.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: { ...skyU, uN: shared.uN, uT: clock, uCloud: shared.uCloud },
        vertexShader:
          'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `varying vec3 vD;uniform vec3 zen,hor,sunC,sunD;uniform float uT;uniform sampler2D uN;${SKYLIGHT}
        void main(){vec3 v=normalize(vD);vec3 c=heaven(v,zen,hor,sunC,sunD);
        ${
          inner
            ? 'c=mix(c,vec3(.05,.09,.11),smoothstep(.02,-.25,v.y));c+=sunC*9.*smoothstep(.985,.999,dot(v,sunD));'
            : `float h=max(v.y,.02);vec2 q=v.xz/h*.045+vec2(uT*.0012,0.);
            float k=texture2D(uN,q).r*.6+texture2D(uN,q*2.7+.4).g*.28+texture2D(uN,q*7.).b*.12;
            float m=smoothstep(.5,.78,k)*smoothstep(.02,.16,v.y);
            c=mix(c,mix(hor*.86+sunC*.12,vec3(1.)*dot(hor,vec3(.4))+sunC*.42,smoothstep(.5,.95,k)),m*.8);`
        }
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        }`,
      });
  const box = new T.Scene(),
    ball = new T.SphereGeometry(1, 32, 20);
  box.add(new T.Mesh(ball, dome(true)));
  const pm = new T.PMREMGenerator(R),
    env = pm.fromScene(box, 0.02, 0.1, 10).texture;
  pm.dispose();
  const sky = new T.Mesh(ball, dome(false));
  sky.scale.setScalar(200);
  sky.frustumCulled = false;
  sky.renderOrder = -1;
  return { ground, sea, solid, env, sky, skyU, water, shared, place, swap, grain };
}
