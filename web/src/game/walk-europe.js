/**
 * Walk Europe, the game of /game/: a miniature of the 27 member states to walk around, with the report's figures in it.
 * Loaded by islands/game-start.ts as the page opens. The figures come from /data/game.json (lib/game.ts), the island
 * shapes from layout.json and the landmarks from themes.js. The parts share one scope: state, panels, scenes, journey, world.
 */
import { isMotionPaused, setMotionPaused } from '../lib/motion-state';
import { EU, D, OCC, MORE, DATE } from './data.js';
import { MARKUP } from './markup.js';
import { makeMusic } from './music.js';
import CSS from './style.css?inline';
import ATLAS from './atlas.webp?url';
import { makeLand, noise } from './land.js';
import { DETAIL } from './landmarks.js';
import { makeLens } from './lens.js';
import { makePlants } from './plants.js';
import {
  ASHLAR,
  BRICK,
  CLOTH,
  GLASS,
  METAL,
  PLASTER,
  TILES,
  WOOD,
  makeSurfaces,
} from './surfaces.js';
import { DARK, GOLD, STONE, T27, WATER, WHITE } from './themes.js';

/* ---------- Data and helpers ---------- */
const ROOT = document.createElement('div');
ROOT.className = 'walk-europe';
ROOT.innerHTML = `<style>${CSS}</style>${MARKUP}`;
document.body.append(ROOT);
const $ = (i) => document.getElementById(i),
  by = Object.fromEntries(D.map((d) => [d.id, d]));
for (const d of D) {
  d.t = { ...T27[d.id], ...DETAIL[d.id] };
  /* The ground before each landmark stays open: people gather there, and the view is clear. */
  d.houses = d.houses.filter(
    (h) =>
      !(Math.abs(h[0] - d.lm[0]) < 0.85 && h[1] > d.lm[1] && h[1] < d.lm[1] + 3.4) &&
      !(Math.abs(h[0] - d.lm[0]) < 1.25 && h[1] > d.lm[1] && h[1] < d.lm[1] + 2.3) &&
      !d.spots
        .slice(0, 2)
        .some((q) => Math.abs(h[0] - q[0]) < 0.6 && h[1] > q[1] && h[1] < q[1] + 1.9),
  );
  /* Some countries leave the land behind their landmark to the mountains. */
  if (d.t.open !== undefined) d.houses = d.houses.filter((h) => h[1] > d.lm[1] - d.t.open);
  d.occ = MORE[d.id].o;
  [d.rate, d.deficit, d.after] = MORE[d.id].x;
}
const the = (d) => (d.id === 'NL' ? 'the Netherlands' : d.name),
  p1 = (n) => n.toFixed(1) + '%',
  p2 = (n) => n.toFixed(2) + '%';
const ppl = (n) => (n >= 1e6 ? (n / 1e6).toFixed(2) + ' million' : n.toLocaleString('en-GB')),
  ord = (n) =>
    n +
    (['th', 'st', 'nd', 'rd'][((n % 100) - 20) % 10] || ['th', 'st', 'nd', 'rd'][n % 100] || 'th');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)),
  lerp = (a, b, k) => a + (b - a) * k,
  ease = (k) => (k < 0.5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2);
/* The sheet rises from below on an upright phone and sits on the right everywhere else. */
const small = () => innerWidth <= 760 && innerHeight > innerWidth;
let seed = 5;
const rnd = () =>
    ((seed = (Math.imul(seed ^ (seed >>> 15), 2246822519) + 0x9e3779b9) | 0) >>> 0) / 4294967296,
  any = (a) => a[Math.floor(rnd() * a.length)];
const inside = (p, x, y) => {
  let c = false;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2)
    if (
      p[i + 1] > y !== p[j + 1] > y &&
      x < ((p[j] - p[i]) * (y - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]
    )
      c = !c;
  return c;
};
for (const d of D) {
  let a = 1e9,
    b = 1e9,
    c = -1e9,
    e = -1e9;
  for (const p of d.shape)
    for (let i = 0; i < p.length; i += 2) {
      a = Math.min(a, p[i]);
      c = Math.max(c, p[i]);
      b = Math.min(b, p[i + 1]);
      e = Math.max(e, p[i + 1]);
    }
  d.bb = [a, b, c, e];
  d.k = clamp(d.r / 1.7, 0.8, 1.12);
  d.points = [
    ['Conclusion', d.lm[0], d.lm[1] + 1.35 * d.k, 0],
    ['Jobs', ...d.spots[0], 1],
    ['Safety net', ...d.spots[1], 2],
  ].map(([n, x, z, tab]) => ({ n, x: d.x + x, z: d.y + z, tab, d }));
  d.solid = [
    [d.x + d.lm[0], d.y + d.lm[1], 1.02 * d.k],
    ...d.houses.map((h) => [d.x + h[0], d.y + h[1], 0.3]),
    [d.points[1].x, d.points[1].z, 0.3],
    [d.points[2].x, d.points[2].z, 0.16],
  ];
}
for (const d of D) {
  let b = 1e9;
  for (let u = -3.2; u <= 3.2; u += 0.2)
    for (let w = 0.2; w <= 4.4; w += 0.2) {
      const x = d.lm[0] + u,
        z = d.lm[1] + w,
        front =
          d.solid.some(
            (q) => Math.abs(x + d.x - q[0]) < 0.5 && q[1] - z - d.y > 0 && q[1] - z - d.y < 1.1,
          ) || d.trees.some((q) => Math.abs(x - q[0]) < 0.3 && q[1] - z > -0.1 && q[1] - z < 0.7),
        c = Math.hypot(u + 0.9 * d.k, w - 2.9 * d.k) + (front ? 2.5 : 0);
      if (
        c < b &&
        [0, 1, 2, 3].every((a) =>
          d.shape.some((p) =>
            inside(p, x + Math.cos(a * 1.57) * 0.3, z + Math.sin(a * 1.57) * 0.3),
          ),
        ) &&
        !d.solid.some((q) => Math.hypot(x + d.x - q[0], z + d.y - q[1]) < q[2] + 0.35)
      ) {
        b = c;
        d.spawn = [x, z];
      }
    }
}
const landAt = (x, z) => {
  const f = (d) => {
    const u = x - d.x,
      v = z - d.y;
    return (
      u >= d.bb[0] &&
      u <= d.bb[2] &&
      v >= d.bb[1] &&
      v <= d.bb[3] &&
      d.shape.some((p) => inside(p, u, v))
    );
  };
  return S.at && f(S.at) ? S.at : D.find(f);
};

/* ---------- State ----------
   mode: start (the map or the list, before the first country) or play. calm: no motion, by system setting or by the button.
   kick() asks the world for a new picture; it draws nothing on its own when calm or covered. */
const quiet = matchMedia('(prefers-reduced-motion:reduce)');
const S = {
  at: null,
  x: 0,
  z: 0,
  y: 0,
  vx: 0,
  vz: 0,
  face: 0,
  hop: null,
  fly: null,
  goal: null,
  keys: new Set(),
  joy: null,
  near: null,
  seen: new Set(),
  trail: [],
  tour: null,
  mode: 'start',
  sound: true,
  calm: isMotionPaused(),
  push: 0,
  walk: 0,
  tab: 0,
  zoom: 1,
  sort: 'az',
  no3d: false,
};
let kick = () => {},
  /* The best place for the camera at each step of a story; the world fills it in. */
  frameOf = () => null;
let hint;
const tell = (s, ms = 5000) => {
  $('hint').textContent = s;
  kick();
  clearTimeout(hint);
  hint = setTimeout(() => {
    $('hint').textContent = '';
    kick();
  }, ms);
};
let ac, music;
/* Sound is one switch for music and small notes. It is on unless the visitor switched it off, and that choice is kept.
   Browsers allow it only after a touch or a key, and the music waits for the world, where its switch is in view. */
const HUSH = 'ce-ai-impact:game-sound';
try {
  S.sound = localStorage.getItem(HUSH) !== 'off';
} catch {
  /* Without storage, sound starts on. */
}
$('bs').setAttribute('aria-pressed', S.sound);
let playing = false;
function wake() {
  try {
    if (!S.sound || document.hidden) {
      if (playing) music.stop();
      playing = false;
      if (document.hidden) ac?.suspend();
      return;
    }
    if (!ac) {
      /* As a video does, it plays on an iPhone in silent mode too. */
      if (navigator.audioSession) navigator.audioSession.type = 'playback';
      ac = new AudioContext();
    }
    if (ac.state !== 'running') ac.resume().catch(() => {});
    if (playing || S.mode !== 'play') return;
    music ??= makeMusic(ac);
    music.region(S.at?.t.sky ?? S.first?.t.sky ?? 'west');
    music.start();
    playing = true;
  } catch {
    /* The world works without sound. */
  }
}
document.addEventListener('visibilitychange', () => ac && wake());
for (const e of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(e, wake);
const tone = (f, ms, v = 0.04, type = 'sine', at = 0) => {
  if (!S.sound || ac?.state !== 'running') return;
  try {
    const o = ac.createOscillator(),
      g = ac.createGain(),
      t = ac.currentTime + at;
    o.type = type;
    o.frequency.value = f;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v * 2.2, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1e3);
    o.connect(g).connect(ac.destination);
    o.start(t);
    o.stop(t + ms / 1e3);
  } catch {
    /* The world works without sound. */
  }
};
/* Three notes on arrival; the scale changes with the region. */
const SCALE = {
  north: [392, 466, 587],
  west: [392, 494, 587],
  alp: [349, 440, 523],
  south: [330, 415, 494],
  east: [330, 392, 494],
};
const chime = (d) => SCALE[d.t.sky].forEach((f, i) => tone(f, 520, 0.035, 'triangle', i * 0.13));
function arrive(d) {
  if (S.at === d) return;
  S.at = d;
  music?.region(d.t.sky);
  const first = !S.seen.has(d.id);
  S.seen.add(d.id);
  if (S.mode === 'start') return;
  S.trail.push(d);
  address(d);
  $('pn').textContent = d.name;
  $('po').textContent = d.t.spot;
  if (first) chime(d);
  if (S.seen.size === 27 && first) tell('You have visited all 27 countries.', 8000);
  /* The story opens for a visitor who chose the country, never under the finger of one passing through. */
  if (S.guide && (first || S.tour) && !S.joy && !S.keys.size && !S.goal?.land) tale(d, 0);
  else if (S.tale) leave();
  else show();
  if (!$('sheet').hidden) sheet(d, S.tab);
}
function calm(on) {
  S.calm = on;
  ROOT.classList.toggle('calm', on);
  const w = on ? 'Play' : 'Pause';
  $('bp').classList.toggle('is-on', on);
  $('bp').setAttribute('aria-label', w + ' motion');
  $('bp').querySelector('span').firstChild.data = w;
  $('cb').classList.toggle('is-on', on);
  $('cb').setAttribute('aria-label', w + ' motion');
  $('cb').querySelector('span').textContent = w + ' motion';
  if (on && S.scene) finish();
  kick();
}
calm(S.calm);
quiet.addEventListener('change', (e) => calm(e.matches));
$('bp').onclick = () => {
  calm(!S.calm);
  setMotionPaused(S.calm, { persist: true });
  tell(
    S.calm
      ? S.scene
        ? 'Motion paused. The scene shows its final picture.'
        : 'Motion paused. You can still walk, and journeys cut straight to the end.'
      : 'Motion on.',
    3500,
  );
};
$('bs').onclick = () => {
  S.sound = !S.sound;
  $('bs').setAttribute('aria-pressed', S.sound);
  try {
    localStorage.setItem(HUSH, S.sound ? 'on' : 'off');
  } catch {
    /* The choice lasts for this visit. */
  }
  wake();
};

/* ---------- Sources and country notes, shared by the four tabs ---------- */
const LIMIT = 'Technical exposure is an estimate. It does not predict job losses.';
const SRC = {
  model: ['Exposure', 'AI & Work in Europe, estimate for 2027, from ILO/NASK task scores'],
  staff: ['Employees', 'Eurostat, Structural Business Statistics, 2024'],
  mix: [
    'Occupations',
    'EU Labour Force Survey, ILOSTAT and UK Annual Population Survey, fitted to each sector',
  ],
  task: ['Tasks', 'ILO/NASK task descriptions and scores'],
  test: ['Year without the exposed jobs', 'AI & Work in Europe, stress test for 2027'],
  ameco: [
    'Unemployment, public debt and balance',
    'European Commission, AMECO autumn 2026 forecast, for 2027',
  ],
  cov: ['People who receive benefits', 'Eurostat, EU Labour Force Survey (lfsa_ugadra), 2025'],
  arr: ['Late housing payments', 'Eurostat, EU-SILC (ilc_mdes06), 2025'],
  loan: ['Homes owned with a loan', 'Eurostat, EU-SILC (ilc_lvho02), latest year, from 2024'],
};
const PART = { PT: 'mining and manufacturing', IE: 'mining and energy supply' };
function notes(d, tab) {
  const n = [];
  if (PART[d.id] && tab !== 2)
    n.push(
      `Partial coverage: counts for ${PART[d.id]} in ${d.name} are confidential or unavailable, so they are left out, not counted as zero.`,
    );
  if (d.id === 'LU')
    n.push(
      tab === 2
        ? 'The late payments survey counts residents. The workplace figures include cross-border commuters.'
        : 'Employees are counted where they work, so the figures include cross-border commuters who live in another country.',
    );
  if (tab === 2) {
    if (['ES', 'FR'].includes(d.id))
      n.push(
        `In ${d.name} the benefits question uses a different definition, so compare it with care.`,
      );
    if (['HR', 'SI', 'MT'].includes(d.id))
      n.push(`The benefits figure has low reliability in ${d.name}.`);
    n.push('Late payments include rent as well as mortgages.');
  }
  return n;
}
function foot(d, tab) {
  let k =
    tab === 2
      ? ['cov', 'ameco', 'arr', 'loan']
      : tab === 0
        ? ['model', 'staff', 'test', 'ameco']
        : ['model', 'staff', 'mix'];
  if (tab === 0) {
    const w = d.why.map((a) => a[2]).join(' ');
    if (/rent or mortgage/.test(w)) k.push('arr');
    if (/owned with a loan/.test(w)) k.push('loan');
    if (/unemployed for under a year/.test(w)) k.push('cov');
  }
  const n = notes(d, tab);
  return `<div class="limit"><p><b>${LIMIT}</b></p>${n.map((t) => `<p>${t}</p>`).join('')}</div><p class="full"><a href="/report/${d.slug}/">Read the full report for ${the(d)}</a></p><section class="src"><h3>Sources</h3><ul>${k.map((i) => `<li>${SRC[i][0]}<span>${SRC[i][1]}</span></li>`).join('')}<li>All figures<span>Archived ${DATE}, rounded for display</span></li></ul></section>`;
}

/* ---------- Country sheet ---------- */
const TABS = ['Conclusion', 'Jobs', 'Safety net', 'In Europe'];
const bars = (rows) => {
  const max = Math.max(...rows.map((r) => r[1]));
  return `<div class="bars">${rows.map(([n, v]) => `<div class="bar"><span>${n}<b>${p1(v)}</b></span><i style="width:${(v / max) * 100}%"></i></div>`).join('')}</div>`;
};
let back = null;
function sheet(d, tab) {
  const fresh = $('sheet').hidden;
  S.tab = tab;
  S.sheet = d;
  $('st').textContent = d.name;
  $('sheet').hidden = false;
  ROOT.classList.add('open');
  const list = !$('map').hidden;
  $('plate').hidden = S.mode === 'start' || small();
  $('sheet').setAttribute('aria-modal', list);
  $('map').inert = list;
  $('sw').hidden = !list || S.no3d;
  $('sw').textContent = `Walk to ${the(d)}`;
  $('tabs').innerHTML = TABS.map(
    (n, i) =>
      `<button role="tab" id="t${i}" aria-controls="body" aria-selected="${i === tab}" tabindex="${i === tab ? 0 : -1}" data-t="${i}">${n}</button>`,
  ).join('');
  $('body').setAttribute('aria-labelledby', 't' + tab);
  let h = '';
  if (tab === 0)
    h = `<p class="lede">${d.line}</p>${d.why.map(([a, b, c]) => `<div class="why"><h3>${a}</h3><b>${b}</b><p>${c}</p></div>`).join('')}<div class="limit" style="margin-top:0"><p><b>Hypothetical exercise, not a forecast.</b> The changes above imagine a year in which every highly exposed job is lost.</p></div>`;
  if (tab === 1) {
    const n = Math.round(d.pct / 5);
    h = `<div class="fig"><b>${p2(d.pct)}</b><span>of covered employees work in highly exposed jobs, about ${ppl(d.people)} people.</span></div>${d.win ? `<p class="sheet-p">Look for it in ice blue as you walk: ${n} of the 20 people here and ${d.lit} of the ${d.win} windows, both rounded.</p>` : ''}<h3>Jobs with the most exposed people</h3>${bars(d.jobs)}<h3>Sectors where they work</h3>${bars(d.sec)}<p class="sheet-p" style="font-size:14px;color:var(--muted)">Each bar is a share of all exposed employees in ${the(d)}.</p>`;
  }
  if (tab === 2) {
    const R = [
      ['Recently unemployed people who receive benefits or assistance, 2025', 'cov', p1],
      ['Unemployment forecast, 2027', 'un', p1],
      ['Public debt forecast, share of GDP, 2027', 'debt', p2],
      ['People in homes late on rent or mortgage, 2025', 'arr', p1],
      ['People in homes owned with a loan', 'loan', p1],
    ];
    h = `<p style="margin:0">What people would have to fall back on, and the state the country starts from.</p><p class="key"><span><i></i>${d.name}</span><span><i class="eu"></i>EU</span></p><div class="bars" style="gap:17px">${R.map(
      ([n, k, f]) => {
        const m = Math.max(d[k], EU[k], { debt: 140, cov: 60, loan: 60 }[k] || 12);
        return `<div class="bar"><span>${n}<b>${f(d[k])}</b></span><i style="width:${(d[k] / m) * 100}%"></i><i class="eu" style="width:${(EU[k] / m) * 100}%"></i><span class="e">EU ${f(EU[k])}</span></div>`;
      },
    ).join(
      '',
    )}</div><p class="sheet-p" style="font-size:14px;color:var(--muted)">“Recently” means unemployed for under a year, aged 15 to 74. Each row has its own scale. These are official statistics and forecasts, separate from the AI estimate.</p>`;
  }
  if (tab === 3) {
    const L = D.map((e) => e.pct),
      a = Math.min(...L),
      b = Math.max(...L),
      x = (v) => ((v - a) / (b - a)) * 100,
      o = [...D].sort((p, q) => q.pct - p.pct),
      i = o.indexOf(d),
      big = [...D].sort((p, q) => q.people - p.people);
    const go = [o[i - 1], o[i + 1], o[0], o[26], big[0]].filter(
      (e, j, A) => e && e !== d && A.indexOf(e) === j,
    );
    h = `<div class="fig"><b>${ord(d.rp)}</b><span>of 27 by share of employees in highly exposed jobs. By number of people it is ${ord(d.rn)}.</span></div><p class="sheet-p">${the(d)[0].toUpperCase() + the(d).slice(1)} has ${p2(d.pct)}. The EU has ${p2(EU.pct)}.</p><div class="strip" aria-hidden="true"><u></u>${D.filter(
      (e) => e !== d,
    )
      .map((e) => `<i style="left:${x(e.pct)}%"></i>`)
      .join(
        '',
      )}<i class="me" style="left:${x(d.pct)}%"></i><em style="left:${clamp(x(d.pct), 20, 80)}%">${d.name} ${p2(d.pct)}</em><span>${p2(a)} Lithuania</span><span>Luxembourg ${p2(b)}</span></div><h3>${list ? 'Compare with' : 'Compare in person'}</h3><div class="gos">${go.map((e) => `<button data-go="${e.id}">${e.name}<span>${p2(e.pct)}</span></button>`).join('')}</div>`;
  }
  const act = S.mode === 'play' && $('map').hidden && d === S.at && ['year', 'people', 'rain'][tab];
  if (act) {
    const b = `<button class="walk" style="margin:0 0 16px" data-act="${act}">${LOCAL[act].see}</button>`;
    h = tab ? b + h : h + b;
  }
  if (tab === 0) h += `<button class="copy" data-copy>Copy a link to ${the(d)}</button>`;
  $('body').innerHTML = h + foot(d, tab);
  $('sheet').scrollTop = 0;
  if (fresh) {
    $('sheet').style.transform = '';
    kick();
  }
}
/* Closing returns to what was underneath: the list, or the world. */
function closeSheet() {
  if ($('sheet').hidden) return;
  $('sheet').hidden = true;
  ROOT.classList.remove('open');
  $('map').inert = false;
  if (S.mode === 'play' && $('map').hidden) $('plate').hidden = !!S.tale;
  if (!$('map').hidden) (back?.isConnected ? back : $('mt')).focus();
  else $('stage').focus({ preventScroll: true });
  kick();
}
/* Before the first country there is nothing behind the map, so it stays: Home and the browser's Back lead out. */
const rooted = () => S.mode === 'start' && !$('map').hidden && (!S.no3d || S.broken);
function closeMap() {
  if ($('map').hidden || rooted()) return;
  if (S.mode === 'start') {
    openMap();
    return $('nl').focus();
  }
  $('map').hidden = true;
  cover(false);
  $('plate').hidden = !!S.tale;
  $('stage').focus({ preventScroll: true });
  kick();
}
const shut = () =>
  endOpening
    ? endOpening()
    : !$('post').hidden
      ? closePost()
      : !$('table').hidden
        ? closeTable()
        : S.job !== null
          ? meet(null)
          : S.scene
            ? closeScene()
            : !$('sheet').hidden
              ? closeSheet()
              : !$('map').hidden
                ? closeMap()
                : S.tale
                  ? leave()
                  : 0;
function openAt(p) {
  S.goal = null;
  S.face = Math.atan2(p.x - S.x, p.z - S.z);
  tone(660, 160, 0.03);
  tale(p.d, [4, 2, 3][p.tab]);
  $('tour').querySelector('h2').focus({ preventScroll: true });
}
const pick = (i) => {
  sheet(S.sheet, i);
  $('t' + i).focus({ preventScroll: true });
  $('t' + i).scrollIntoView({ block: 'nearest', inline: 'center' });
};
$('tabs').onclick = (e) => {
  if (e.target.dataset.t) pick(+e.target.dataset.t);
};
$('tabs').onkeydown = (e) => {
  const s = { ArrowRight: 1, ArrowLeft: -1 }[e.key],
    n = s ? (S.tab + s + 4) % 4 : e.key === 'Home' ? 0 : e.key === 'End' ? 3 : null;
  if (n !== null) {
    e.preventDefault();
    pick(n);
  }
};
$('body').onclick = (e) => {
  if ('copy' in e.target.dataset) return copyLink(e.target, S.sheet);
  const a = e.target.dataset.act;
  if (a) return enact(a);
  const g = e.target.closest('[data-go]')?.dataset.go;
  if (!g) return;
  if ($('map').hidden) fly(by[g], true);
  else {
    sheet(by[g], 3);
    $('st').focus({ preventScroll: true });
  }
};
$('sx').onclick = closeSheet;
$('mx').onclick = closeMap;
$('sw').onclick = () => travel(S.sheet);
$('bi').onclick = () => {
  if ($('sheet').hidden) {
    sheet(S.at, 0);
    $('st').focus({ preventScroll: true });
  } else closeSheet();
};
/* Phone: pull the sheet down by its heading to close it. */
{
  let y0 = null;
  const g = $('grab'),
    s = $('sheet');
  g.onpointerdown = (e) => {
    if (small() && !e.target.closest('button')) {
      y0 = e.clientY;
      g.setPointerCapture(e.pointerId);
      s.style.transition = 'none';
    }
  };
  g.onpointermove = (e) => {
    if (y0 !== null) s.style.transform = `translateY(${Math.max(0, e.clientY - y0)}px)`;
  };
  g.onpointerup = g.onpointercancel = (e) => {
    if (y0 === null) return;
    const n = e.clientY - y0;
    y0 = null;
    s.style.transition = 'transform .28s cubic-bezier(.2,.7,.2,1)';
    if (n > 80 && e.type === 'pointerup') {
      s.style.transform = '';
      closeSheet();
    } else s.style.transform = '';
  };
}

/* ---------- Map and list ---------- */
const path = (d) =>
  d.shape
    .map((p) => {
      let s = '';
      for (let i = 0; i < p.length; i += 2)
        s += (i ? 'L' : 'M') + (p[i] + d.x).toFixed(2) + ' ' + (p[i + 1] + d.y).toFixed(2);
      return s + 'Z';
    })
    .join('');
/* How far the aerial picture leans: the depth of the map as a part of its true depth (sine of the camera's height). */
const TILT = Math.sin(0.98);
/* The aerial picture, also used by the opening and the postcard, and the place it covers on the map. */
const aerial = new Image();
aerial.src = ATLAS;
let FIELD;
{
  const B = [0, 1, 2, 3].map((i) =>
      (i < 2 ? Math.min : Math.max)(...D.map((d) => d.bb[i] + (i % 2 ? d.y : d.x))),
    ),
    X = B[0] - 1.5,
    Z = B[1] - 1.5,
    w = B[2] - B[0] + 3,
    h = (B[3] - B[1] + 3) * TILT;
  /* A picture of this same world from the air (scripts in the notes of the game). The shapes under it are what the
     visitor sees until it arrives, and those over it answer the finger. */
  FIELD = [X, Z, w, h / TILT];
  $('ms').setAttribute('viewBox', `${X} ${Z * TILT} ${w} ${h}`);
  $('ms').innerHTML =
    `<path transform="scale(1 ${TILT})" d="${D.map(path).join('')}" fill="#7f8f5c"/><image href="${ATLAS}" x="${X}" y="${Z * TILT}" width="${w}" height="${h}" preserveAspectRatio="none"/>` +
    D.map(
      (d) =>
        `<g data-go="${d.id}"><circle class="hit" cx="${d.x}" cy="${d.y * TILT}" r="2.6"/><path transform="scale(1 ${TILT})" d="${path(d)}"/></g>`,
    ).join('') +
    D.map(
      (d) =>
        `<text data-t="${d.id}" x="${d.x + d.lm[0]}" y="${(d.y + d.lm[1] + 1.5 * d.k) * TILT}" dy=".6em">${d.id === 'EL' ? 'GR' : d.id}</text>`,
    ).join('') +
    '<g id="me" pointer-events="none"><circle r="1.15" fill="#ffbd7a" stroke="#091d2b" stroke-width=".35"/><circle r="1.9" fill="none" stroke="#ffbd7a" stroke-width=".22"/></g>';
}
/* Country codes keep a readable size on every screen. */
const label = () => {
  const v = $('ms').viewBox.baseVal,
    b = $('ms').getBoundingClientRect(),
    k = Math.min(b.width / v.width, b.height / v.height);
  if (k) $('ms').style.setProperty('font-size', Math.max(1.5, 13 / k) + 'px');
};
function rows() {
  $('list').innerHTML = [...D]
    .sort((a, b) => (S.sort === 'az' ? a.name.localeCompare(b.name) : b.pct - a.pct))
    .map(
      (d) =>
        `<li><button class="to" data-go="${d.id}" aria-label="${d.name}, ${p2(d.pct)}${S.seen.has(d.id) ? ', visited' : ''}. ${S.no3d ? 'Open its figures' : 'Go there'}">${d.name}${S.seen.has(d.id) ? '<small>visited</small>' : ''}<b>${p2(d.pct)}</b></button>${S.no3d ? '' : `<button class="fg" data-fig="${d.id}" aria-label="Figures for ${the(d)}">Figures</button>`}</li>`,
    )
    .join('');
  document
    .querySelectorAll('[data-s]')
    .forEach((b) => b.setAttribute('aria-pressed', b.dataset.s === S.sort));
}
const cover = (on) => {
  for (const i of ['stage', 'home', 'plate', 'dock', 'cw', 'tour', 'on']) $(i).inert = on;
};
function openMap(list) {
  $('sheet').hidden = true;
  ROOT.classList.remove('open');
  $('map').inert = false;
  $('map').hidden = false;
  $('plate').hidden = true;
  $('intro').hidden = true;
  cover(true);
  S.keys.clear();
  S.joy = null;
  S.no3d = S.broken || !!list;
  $('map').classList.toggle('list', S.no3d);
  rows();
  $('mt').textContent = S.no3d
    ? 'The 27 countries'
    : S.mode === 'start'
      ? 'Where shall we start?'
      : 'Where to?';
  $('ml').textContent = S.no3d
    ? 'Open any country to read its figures and conclusion.'
    : S.mode === 'start'
      ? 'Pick a country on the map or in the list.'
      : `${S.seen.size} of 27 visited. You are in ${the(S.at)}.`;
  $('ms')
    .querySelectorAll('g[data-go]')
    .forEach((g) => g.classList.toggle('here', S.mode === 'play' && g.dataset.go === S.at?.id));
  $('ms')
    .querySelectorAll('text')
    .forEach(
      (t) => (t.style.display = S.mode === 'play' && t.dataset.t === S.at?.id ? 'none' : ''),
    );
  $('me').style.display = S.mode === 'play' ? '' : 'none';
  $('me').setAttribute('transform', `translate(${S.x} ${S.z * TILT})`);
  $('qq').hidden = $('pc').hidden = S.mode === 'start' || S.no3d;
  $('walks').hidden = S.no3d;
  $('nl').hidden = S.mode !== 'start' || S.no3d;
  $('mx').hidden = rooted();
  $('map').scrollTop = $('side').scrollTop = 0;
  label();
  $('mt').focus({ preventScroll: true });
}
addEventListener('resize', () => {
  if (!$('map').hidden) label();
});
$('bm').onclick = () => openMap();
$('map').onclick = (e) => {
  const s = e.target.closest('[data-s]'),
    f = e.target.closest('[data-fig]'),
    g = e.target.closest('[data-go]');
  if (s) {
    S.sort = s.dataset.s;
    rows();
  } else if (f || (g && S.no3d)) {
    back = e.target.closest('button');
    sheet(by[f ? f.dataset.fig : g.dataset.go], 0);
    $('st').focus({ preventScroll: true });
  } else if (g) {
    S.tour = null;
    travel(by[g.dataset.go]);
  }
};
/* The map and the list light up together. */
{
  const hot = (e) => {
    const i = e.target.closest?.('[data-go]')?.dataset.go;
    $('ms')
      .querySelectorAll('g.hot')
      .forEach((g) => g.classList.remove('hot'));
    if (i) $('ms').querySelector(`g[data-go=${i}]`).classList.add('hot');
  };
  $('map').addEventListener('pointerover', hot);
  $('list').addEventListener('focusin', hot);
}
/* From the map or a sheet: go there, starting the world if it is the first country. */
function travel(d) {
  $('sheet').hidden = $('map').hidden = true;
  ROOT.classList.remove('open');
  $('map').inert = false;
  cover(false);
  if (S.mode === 'play') {
    $('plate').hidden = false;
    fly(d);
    $('stage').focus({ preventScroll: true });
  } else enter(d);
}

/* ---------- Start ---------- */
let world = null;
const load = () =>
  (world ??= start().catch((e) => {
    console.error(e);
    S.broken = true;
    throw e;
  }));
$('nl').onclick = () => openMap(true);
async function enter(d) {
  $('wt').textContent = `Preparing ${the(d)}…`;
  $('wait').hidden = false;
  $('intro').hidden = true;
  try {
    await load();
  } catch {
    $('wait').hidden = true;
    openMap(true);
    $('ml').textContent =
      'The 3D world cannot open on this device. Every country’s figures are here.';
    return;
  }
  $('wait').hidden = true;
  S.mode = 'play';
  $('plate').hidden = $('dock').hidden = $('home').hidden = false;
  const x = d.x + d.spawn[0],
    z = d.y + d.spawn[1];
  S.x = x;
  S.z = z;
  S.at = null;
  S.first = d;
  if (ac) wake();
  if (!S.calm) {
    S.x = x - 3;
    S.z = z - 5;
    S.sweep = 1;
    S.fly = { x0: S.x, z0: S.z, x1: x, z1: z, k: 0, s: 0.5, h: 5, d };
  } else S.snap = true;
  if (S.calm) arrive(d);
  else $('plate').hidden = true;
  $('stage').focus({ preventScroll: true });
  kick();
}

/* ---------- Europe as data: Night view and Lift Europe ----------
   One scene at a time, seen from above, with its key, the written value of one country and a table of all of them.
   Every light and every height comes from the same figures as the country sheets. */
const TOP = 7,
  SEA = -0.55,
  LIFT = {
    pct: { max: Math.max(...D.map((d) => d.pct)), line: 5 },
    people: { max: Math.max(...D.map((d) => d.people)), line: 5e5 },
  };
const lights = (d) => Math.round(d.pct),
  high = (d) => (d[S.m] / LIFT[S.m].max) * TOP,
  rank = (d) => (S.scene === 'lift' && S.m === 'people' ? d.rn : d.rp);
/* 100 places for the lights: the same spacing in every country, so no island looks brighter only for being small. */
const LAMPS = (() => {
  const ok = (d, x, z) =>
    [0, 1, 2, 3, 4, 5].every((a) =>
      d.shape.some((p) => inside(p, x + Math.cos(a * 1.047) * 0.2, z + Math.sin(a * 1.047) * 0.2)),
    );
  const grid = (d, s) => {
    const o = [];
    let r = 0;
    for (let z = d.bb[1]; z < d.bb[3]; z += s * 0.866, r++)
      for (let x = d.bb[0] + ((r % 2) * s) / 2; x < d.bb[2]; x += s)
        if (ok(d, x, z)) o.push([x, z]);
    return o;
  };
  let s = 0.42,
    all;
  do {
    s -= 0.01;
    all = D.map((d) => grid(d, s));
  } while (all.some((g) => g.length < 100));
  return D.map((d, i) => {
    const g = all[i],
      far = (c) => g.map((p) => Math.hypot(p[0] - c[0], p[1] - c[1])).sort((a, b) => a - b)[99];
    let c = g[0],
      b = 1e9;
    for (const p of g) {
      const n = far(p) + 0.02 * Math.hypot(p[0] - d.lm[0], p[1] - d.lm[1]);
      if (n < b) {
        b = n;
        c = p;
      }
    }
    const L = [...g]
        .sort((p, q) => Math.hypot(p[0] - c[0], p[1] - c[1]) - Math.hypot(q[0] - c[0], q[1] - c[1]))
        .slice(0, 100),
      on = new Set([0]);
    /* The ice-blue ones are spread out evenly: their place inside a country means nothing. */
    while (on.size < lights(d)) {
      let m = -1,
        k = 0;
      L.forEach((p, j) => {
        const n = Math.min(...[...on].map((o) => Math.hypot(p[0] - L[o][0], p[1] - L[o][1])));
        if (n > m) {
          m = n;
          k = j;
        }
      });
      on.add(k);
    }
    d.patch = [c[0], c[1], far(c)];
    return L.map((p, j) => ({ x: d.x + p[0], z: d.y + p[1], on: on.has(j), d }));
  }).flat();
})();
Object.assign(S, {
  scene: null,
  m: 'pct',
  sel: null,
  focus: null,
  job: null,
  t: 0,
  done: true,
  yaw: 0,
  refit: false,
});
const DUR = { night: 4.9, lift: 4.4, people: 4.6, rain: 4.2, year: 8 };
/* Scenes inside a country: its square with 100 employees and their jobs, ten recently unemployed people in the rain, and the hypothetical year. */
const LOCAL = {
    year: { tab: 0, title: 'The 2027 exercise', see: 'Play the hypothetical year' },
    people: { tab: 1, title: 'A hundred people', go: 'See jobs', see: 'See it as 100 people' },
    rain: { tab: 2, title: 'The umbrella', go: 'Figures', see: 'See it as ten people in the rain' },
  },
  local = () => LOCAL[S.scene],
  covered = (d) => Math.round(d.cov / 10);
const SAY = {
  night: 'Every country has 100 lights. The blue ones are its employees in highly exposed jobs.',
  pct: 'The higher the island, the larger the share of its employees in highly exposed jobs.',
  people: 'The higher the island, the more people there work in highly exposed jobs.',
};
const SAY2 = {
  people: (d) => `If ${the(d)} had 100 employees, ${lights(d)} would work in highly exposed jobs.`,
  rain: (d) =>
    `Of every ten recently unemployed people in ${the(d)}, about ${['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][covered(d)]} ${covered(d) === 1 ? 'receives' : 'receive'} benefits or assistance.`,
  year: (d) => `Imagine a year in which every highly exposed job in ${the(d)} is lost.`,
};
const KEYS2 = {
  people:
    '<span>1 figure = 1 in 100 employees</span><p><i class="lamp"></i>Highly exposed job</p><p><i class="lamp off"></i>Any other job</p>',
  rain: '<p>Under the umbrella: receives support. In the rain: does not.</p>',
  year: '<p><b>Hypothetical exercise, not a forecast.</b> Nobody returns to work during the year. The labour force and GDP stay fixed.</p>',
};
const COL =
  '<svg class="col" viewBox="0 0 26 40" aria-hidden="true"><path d="M5 3h16v33H5z"/><path class="ln" d="M5 14h16M5 25h16"/><path class="sea" d="M0 36.500h26"/></svg>';
const KEYS = {
  night:
    '<span>1 light = 1 in 100 employees</span><p><i class="lamp"></i>Highly exposed job</p><p><i class="lamp off"></i>Any other job</p>',
  pct: COL + '<p>Zero is sea level. Each line is 5%.</p>',
  people: COL + '<p>Zero is sea level. Each line is 500,000.</p>',
};
const yearTable = (d) =>
  `<table class="yr"><caption class="sr">${d.name}, before and after the hypothetical year</caption><thead><tr><td></td><th scope="col">2027 forecast</th><th scope="col">After</th></tr></thead><tbody>${[
    ['Unemployment', d.rate],
    ['Public deficit / GDP', d.deficit],
    ['Public debt / GDP', d.after],
  ]
    .map(([n, v]) => `<tr><th scope="row">${n}</th><td>${p2(v[0])}</td><td>${p2(v[1])}</td></tr>`)
    .join(
      '',
    )}</tbody></table>${d.deficit[0] === 0 ? '<p class="sm">A surplus absorbs part or all of the shortfall before a deficit appears. The debt figure assumes borrowing for the full amount.</p>' : ''}`;
/* The note that travels with a figure, in a few words. */
const brief = (d, r) =>
  r
    ? ['ES', 'FR'].includes(d.id)
      ? '. Different definition, compare with care'
      : ['HR', 'SI', 'MT'].includes(d.id)
        ? '. Low reliability'
        : ''
    : PART[d.id]
      ? '. Partial coverage'
      : d.id === 'LU'
        ? '. Includes cross-border commuters'
        : '';
function paint() {
  const L = local();
  $('ct').className = L ? '' : 'sr';
  $('ct').textContent = L ? L.title : 'Europe as data';
  $('cq').hidden = !!L;
  const J = S.job;
  $('cu').hidden = $('cd').hidden = !!L && J === null;
  $('cg').hidden = !L || J !== null;
  $('cr').hidden = S.scene === 'year';
  $('cw').textContent = J !== null ? 'All 100 people' : 'All Europe';
  $('cu').setAttribute(
    'aria-label',
    J !== null ? 'Previous job, with more people' : 'Next higher country',
  );
  $('cd').setAttribute(
    'aria-label',
    J !== null ? 'Next job, with fewer people' : 'Next lower country',
  );
  $('scene').classList.toggle('plain', S.scene === 'rain');
  if (J === null && S.scene !== 'year') $('cj').innerHTML = '';
  $('cl').textContent =
    S.scene === 'rain' ? 'Survey figures for 2025, separate from the AI estimate.' : LIMIT;
  $('cp').querySelector('span').textContent = S.done ? 'Replay' : 'Skip';
  $('cp').classList.toggle('is-on', !S.done);
  /* One exposed occupation of this country, with its tasks. */
  if (J !== null) {
    const d = S.sel,
      [i, share, n] = d.occ[J],
      [name, tasks] = OCC[i],
      e = tasks.filter((t) => t[1]).length;
    $('ct').textContent = 'Meet the jobs';
    $('cs').textContent = name;
    $('cm').hidden = true;
    $('cw').hidden = false;
    $('ck').className = 'key2';
    $('ck').innerHTML =
      `<p>${e} of its ${tasks.length} tasks count as exposed, with a score of at least 50 out of 100. The task list is the same in every country.</p>`;
    $('cv').innerHTML =
      `<span class="nm">${d.name}</span><b>${p2(share)}</b><span>of exposed employees, about ${n.toLocaleString('en-GB')} people. ${ord(J + 1)} of ${d.occ.length} jobs</span>`;
    $('cu').disabled = J === 0;
    $('cd').disabled = J === d.occ.length - 1;
    $('cj').innerHTML = `<ul class="tasks">${[...tasks]
      .sort((a, b) => b[1] - a[1])
      .map(
        ([t, x], k) =>
          `<li class="${x ? 'ex' : ''}" style="animation-delay:${k * 70}ms"><b>${x ? 'Exposed' : 'Not exposed'}</b>${t}</li>`,
      )
      .join('')}</ul>`;
    S.refit = true;
    kick();
    return;
  }
  if (S.scene === 'year') $('cj').innerHTML = yearTable(S.sel);
  if (L) {
    const d = S.sel,
      r = S.scene === 'rain';
    $('cs').textContent = SAY2[S.scene](d);
    $('cm').hidden = $('cw').hidden = true;
    $('ck').innerHTML = KEYS2[S.scene];
    $('ck').className = S.scene === 'people' ? 'key2 night' : 'key2';
    $('cg').textContent = L.go;
    const note = brief(d, r);
    $('cv').innerHTML =
      `<span class="nm">${d.name}</span><b>${r ? p1(d.cov) : p2(d.pct)}</b><span>${r ? `of people unemployed for under a year. EU ${p1(EU.cov)}` : `of employees. EU ${p2(EU.pct)}`}${note}</span>`;
    S.refit = true;
    kick();
    return;
  }
  const n = S.scene,
    k = n === 'night' ? n : S.m,
    d = S.sel;
  document
    .querySelectorAll('[data-scene]')
    .forEach((b) => b.setAttribute('aria-pressed', b.dataset.scene === n));
  document
    .querySelectorAll('[data-m]')
    .forEach((b) => b.setAttribute('aria-pressed', b.dataset.m === S.m));
  $('cs').textContent = SAY[k];
  $('cm').hidden = n === 'night';
  $('ck').innerHTML = KEYS[k];
  $('ck').className = 'key2 ' + n;
  const note = PART[d.id]
    ? '. Partial coverage, see the table'
    : d.id === 'LU'
      ? '. Includes cross-border commuters'
      : '';
  $('cv').innerHTML =
    `<span class="nm">${d.name}</span><b>${k === 'people' ? d.people.toLocaleString('en-GB') : p2(d.pct)}</b><span>${k === 'night' ? `of employees, shown as ${lights(d)} blue lights out of 100` : `${k === 'people' ? 'people' : 'of employees'}, ${ord(rank(d))} of 27`}${note}</span>`;
  $('cu').disabled = rank(d) === 1;
  $('cd').disabled = rank(d) === 27;
  $('cw').hidden = !S.focus;
  S.refit = true;
  kick();
}
const finish = () => {
  if (S.scene && !S.done) {
    S.done = S.snap = true;
    paint();
  }
};
function play() {
  S.job = null;
  S.t = 0;
  S.done = S.calm;
  if (S.calm) S.snap = true;
  S.focus = null;
  paint();
}
function openScene(n) {
  if (!$('sheet').hidden) closeSheet();
  if (!S.scene) {
    /* a journey under way ends where it was going */
    for (const f of [S.fly, S.hop])
      if (f) {
        S.x = f.x1;
        S.z = f.z1;
        S.y = 0;
        const l = landAt(S.x, S.z);
        S.fly = S.hop = null;
        if (l) arrive(l);
      }
    S.sweep = 0;
    S.goal = S.joy = null;
    S.vx = S.vz = 0;
    S.keys.clear();
    $('joy').hidden = true;
    S.z1 = S.zoom;
    S.sel = S.at ?? S.first;
    S.yaw = 0;
  }
  S.zoom = 1;
  S.scene = n;
  ROOT.classList.add('scene');
  $('scene').hidden = false;
  $('dock').hidden = $('plate').hidden = true;
  S.shot = S.mood = null;
  $('hint').textContent = '';
  clearTimeout(hint);
  play();
}
function closeScene() {
  if (!S.scene) return;
  const was = local();
  S.scene = S.focus = S.job = null;
  S.done = true;
  S.zoom = S.z1;
  if (S.calm) S.snap = true;
  ROOT.classList.remove('scene', 'finale');
  $('end').hidden = true;
  show();
  $('hint').textContent = '';
  $('scene').hidden = $('cw').hidden = true;
  $('dock').hidden = false;
  $('plate').hidden = !!S.tale;
  if (S.tale) tale(S.tale.d, S.tale.i);
  (S.tale ? $('tour').querySelector('h2') : was ? $('stage') : $('bo')).focus({
    preventScroll: true,
  });
  kick();
}
/* Night view goes closer, so the 100 lights can be counted; Lift Europe keeps all heights in view. */
function choose(d) {
  if (!d) return;
  S.sel = d;
  S.focus = S.scene === 'night' ? d : null;
  S.zoom = 1;
  if (!S.done) {
    S.done = true;
    S.snap = true;
  }
  paint();
}
$('bo').onclick = () => {
  const on = $('more').hidden;
  $('more').hidden = !on;
  $('bo').setAttribute('aria-expanded', on);
};
addEventListener('pointerdown', (e) => {
  if (e.target.closest('#dock')) return;
  $('more').hidden = true;
  $('bo').setAttribute('aria-expanded', false);
});
$('more').onclick = (e) => {
  if (!e.target.closest('#bi, #be')) return;
  $('more').hidden = true;
  $('bo').setAttribute('aria-expanded', false);
};
$('be').onclick = () => {
  openScene('night');
  $('ct').focus({ preventScroll: true });
};
$('scene').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.scene) {
    if (b.dataset.scene !== S.scene) openScene(b.dataset.scene);
  } else if (b.dataset.m) {
    /* a hard cut: the two measures are different questions */ S.m = b.dataset.m;
    S.done = S.snap = true;
    paint();
  }
};
$('cx').onclick =
  closeScene; /* The blue figures are the country's largest exposed jobs, in order; the arrows go on to the rest. */
function meet(i) {
  S.job = i;
  if (!S.done) {
    S.done = S.snap = true;
  }
  paint();
  $('scene').scrollTop = 0;
  if (i === null) $('cg').focus({ preventScroll: true });
}
$('cg').onclick = () => {
  if (S.scene === 'people') {
    meet(0);
    return $('ct').focus({ preventScroll: true });
  }
  const d = S.sel,
    t = local().tab;
  closeScene();
  sheet(d, t);
  $('st').focus({ preventScroll: true });
};
const enact = (n) => {
  openScene(n);
  $('ct').focus({ preventScroll: true });
};
$('cb').onclick = () => $('bp').click();
$('cp').onclick = () => {
  if (!S.done) return finish();
  play();
  if (S.calm) tell('Motion is paused, so the scene shows its final picture.', 4000);
};
const beside = (n) => {
  const o = [...D].sort((a, b) => rank(a) - rank(b));
  choose(o[rank(S.sel) - 1 + n]);
};
$('cu').onclick = () => (S.job !== null ? meet(S.job - 1) : beside(-1));
$('cd').onclick = () => (S.job !== null ? meet(S.job + 1) : beside(1));
$('cw').onclick = () => {
  if (S.job !== null) return meet(null);
  S.focus = null;
  paint();
  $('cd').focus({ preventScroll: true });
};

/* The same figures as a table, from either scene and from the list without 3D. */
let from = null;
function openTable() {
  from = document.activeElement;
  const rain = S.scene === 'rain',
    night = S.scene === 'night' || S.scene === 'people',
    ppl1 = S.scene === 'lift' && S.m === 'people',
    o = [...D].sort((a, b) => (ppl1 ? a.rn - b.rn : a.rp - b.rp)),
    T = [...new Set(D.flatMap((d) => notes(d, rain ? 2 : 1)))].filter(
      (t) => !rain || !/^Late|late payments/.test(t),
    );
  if (rain) o.sort((a, b) => b.cov - a.cov);
  $('bt').textContent = rain
    ? 'The umbrella in figures'
    : S.scene === 'people'
      ? '100 people in figures'
      : night
        ? 'The lights in figures'
        : S.scene
          ? 'The heights in figures'
          : 'The 27 countries in figures';
  $('bb').innerHTML = rain
    ? `<p style="margin:0 0 14px">People unemployed for under a year who receive benefits, 2025. The EU has <b>${p1(EU.cov)}</b>.</p><table><thead><tr><th scope="col">Country</th><th scope="col">Exact share</th><th scope="col">Under the umbrella, of 10</th></tr></thead><tbody>${o.map((d) => `<tr${d === S.sel ? ' class="me"' : ''}><th scope="row">${d.name}</th><td>${p1(d.cov)}</td><td>${covered(d)}</td></tr>`).join('')}</tbody></table><div class="limit"><p><b>These are survey figures, separate from the AI estimate.</b></p>${T.map((t) => `<p>${t}</p>`).join('')}</div><section class="src"><h3>Sources</h3><ul><li>${SRC.cov[0]}<span>${SRC.cov[1]}</span></li><li>All figures<span>Archived ${DATE}, rounded for display</span></li></ul></section>`
    : `<p style="margin:0 0 14px">Covered employees in highly exposed jobs, estimate for 2027. The EU has <b>${p2(EU.pct)}</b>.</p><table><thead><tr><th scope="col">Country</th>${night ? `<th scope="col">Exact share</th><th scope="col">Blue ${S.scene === 'people' ? 'figures' : 'lights'}, of 100</th>` : '<th scope="col">Share</th><th scope="col">Rank</th><th scope="col">People</th><th scope="col">Rank</th>'}</tr></thead><tbody>${o.map((d) => `<tr${S.scene && d === S.sel ? ' class="me"' : ''}><th scope="row">${d.name}</th><td>${p2(d.pct)}</td>${night ? `<td>${lights(d)}</td>` : `<td>${d.rp}</td><td>${d.people.toLocaleString('en-GB')}</td><td>${d.rn}</td>`}</tr>`).join('')}</tbody></table>
<div class="limit"><p><b>${LIMIT}</b></p>${night ? '<p>The scene rounds to whole numbers, so two countries that look the same can have different shares. The place of each light or figure means nothing.</p>' : ''}${T.map((t) => `<p>${t}</p>`).join('')}</div><section class="src"><h3>Sources</h3><ul>${['model', 'staff', 'mix'].map((i) => `<li>${SRC[i][0]}<span>${SRC[i][1]}</span></li>`).join('')}<li>All figures<span>Archived ${DATE}, rounded for display</span></li></ul></section>`;
  const src = (k) =>
      `<section class="src"><h3>Sources</h3><ul>${k.map((i) => `<li>${SRC[i][0]}<span>${SRC[i][1]}</span></li>`).join('')}<li>All figures<span>Archived ${DATE}, rounded for display</span></li></ul></section>`,
    tab = (h, rows) =>
      `<table><thead><tr>${h.map((t) => `<th scope="col">${t}</th>`).join('')}</tr></thead><tbody>${rows.map(([c, ...r]) => `<tr${c === S.sel?.name ? ' class="me"' : ''}><th scope="row">${c}</th>${r.map((v) => `<td>${v}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  if (S.job !== null) {
    const d = S.sel;
    $('bt').textContent = `Exposed jobs in ${the(d)}`;
    $('bb').innerHTML =
      `<p style="margin:0 0 14px">All highly exposed employees in ${the(d)}, by occupation.</p>` +
      tab(
        ['Occupation', 'Share', 'People', 'Exposed tasks'],
        d.occ.map(([i, s, n]) => [
          OCC[i][0],
          p2(s),
          n.toLocaleString('en-GB'),
          `${OCC[i][1].filter((t) => t[1]).length} of ${OCC[i][1].length}`,
        ]),
      ) +
      `<div class="limit"><p><b>${LIMIT}</b></p>${notes(d, 1)
        .map((t) => `<p>${t}</p>`)
        .join('')}</div>` +
      src(['model', 'task', 'staff', 'mix']);
  }
  if (S.scene === 'year') {
    $('bt').textContent = 'The 2027 exercise in figures';
    const o2 = [...D].sort((a, b) => a.name.localeCompare(b.name));
    $('bb').innerHTML =
      '<p style="margin:0 0 14px"><b>Hypothetical exercise, not a forecast.</b> It imagines a year in which every highly exposed job is lost and nobody returns to work. The labour force and GDP stay fixed.</p><h3>Unemployment</h3>' +
      tab(
        ['Country', '2027 forecast', 'After the year'],
        o2.map((d) => [d.name, ...d.rate.map(p2)]),
      ) +
      '<h3>Public accounts, share of GDP</h3>' +
      tab(
        ['Country', 'Deficit', 'After', 'Debt', 'After'],
        o2.map((d) => [d.name, ...d.deficit.map(p2), ...d.after.map(p2)]),
      ) +
      `<div class="limit"><p><b>${LIMIT}</b></p><p>A deficit of 0.00% means a balance or a surplus. A surplus absorbs part or all of the shortfall before a deficit appears. The debt figure assumes borrowing for the full amount.</p>${D.filter(
        (d) => PART[d.id],
      )
        .map((d) => `<p>${notes(d, 1)[0]}</p>`)
        .join('')}</div>` +
      src(['model', 'staff', 'test', 'ameco']);
  }
  $('table').hidden = false;
  $('table').scrollTop = 0;
  cover(true);
  $('map').inert = $('scene').inert = true;
  $('bt').focus({ preventScroll: true });
}
function closeTable() {
  $('table').hidden = true;
  $('map').inert = $('scene').inert = false;
  cover(!$('map').hidden);
  from?.focus({ preventScroll: true });
  kick();
}
$('cf').onclick = $('lf').onclick = openTable;
$('bx').onclick = closeTable;

/* ---------- The journey: opening, higher or lower, guided walks, postcard and a link for each country ---------- */
const HOME = `${location.origin}${location.pathname}`,
  SITE = 'aiexposure.eu',
  DISPLAY = "'Source Serif 4', Georgia, serif",
  BODY = 'Inter, sans-serif',
  MONO = "'IBM Plex Mono', monospace",
  num = (n) => n.toLocaleString('en-GB');

/* Opening. The same 10,000 points as the home page: equal shares of the EU's covered employees, each country with its own
   number and its own blue ones (largest remainder). They gather on the map and rise into the 27 islands. */
const POINTS = (() => {
  const T = D.reduce((a, d) => a + d.emp, 0),
    X = D.reduce((a, d) => a + d.people, 0);
  const split = (v, n) => {
    const o = v.map(Math.floor);
    let r = n - o.reduce((a, b) => a + b);
    for (const [i] of v.map((x, i) => [i, x - Math.floor(x)]).sort((a, b) => b[1] - a[1])) {
      if (r-- <= 0) break;
      o[i]++;
    }
    return o;
  };
  const hot = Math.round((1e4 * X) / T);
  return {
    n: split(
      D.map((d) => (1e4 * d.emp) / T),
      1e4,
    ),
    on: split(
      D.map((d) => (1e4 * d.people) / T),
      hot,
    ),
    hot,
  };
})();
let endOpening = null;
function opening() {
  return new Promise((done) => {
    const box = $('opening'),
      c = box.querySelector('canvas'),
      g = c.getContext('2d'),
      W = innerWidth,
      H = innerHeight,
      q = Math.min(devicePixelRatio || 1, 2),
      m = $('ms').getScreenCTM(),
      P = D.map((d) => new Path2D(path(d))),
      sides = D.map((_, i) => ['#4a3f31', '#54483a'][i % 2]);
    c.width = W * q;
    c.height = H * q;
    box.hidden = false;
    box.style.opacity = 1;
    $('oc').innerHTML =
      `10,000 points, each an equal share of the EU’s covered employees. The <b>${num(POINTS.hot)}</b> blue ones work in highly exposed jobs.`;
    const pts = [];
    D.forEach((d, i) => {
      for (let k = 0; k < POINTS.n[i];) {
        const x = lerp(d.bb[0], d.bb[2], Math.random()),
          y = lerp(d.bb[1], d.bb[3], Math.random());
        if (d.shape.some((s) => inside(s, x, y))) {
          pts.push({
            x: (x + d.x) * m.a + m.e,
            y: (y + d.y) * m.d * TILT + m.f,
            u: Math.random() * W,
            v: Math.random() * H,
            w: Math.random() * 0.5,
            i,
            on: k < POINTS.on[i],
          });
          k++;
        }
      }
    });
    pts.sort((a, b) => a.on - b.on);
    let t = 0,
      last = 0,
      raf = 0;
    const f = (a, b) => ease(clamp((t - a) / (b - a), 0, 1)),
      late = D.map((d) => ((d.x + 26) / 52) * 0.45),
      z = W < 761 ? 1.5 : 2.1;
    const end = () => {
      if (!endOpening) return;
      endOpening = null;
      cancelAnimationFrame(raf);
      box.hidden = true;
      c.width = c.height = 0;
      $('mt').focus({ preventScroll: true });
      done();
    };
    endOpening = end;
    const step = (ms) => {
      t += last ? Math.min(0.1, (ms - last) / 1e3) : 0;
      last = ms;
      if (t >= 3.5) return end();
      g.setTransform(q, 0, 0, q, 0, 0);
      g.clearRect(0, 0, W, H);
      const up = D.map((_, i) => f(2 + late[i], 2.5 + late[i])),
        flat = f(3.05, 3.4),
        h = up.map((u) => u * (1 - flat) * (W < 761 ? 9 : 14));
      for (let i = 0; i < 27; i++) {
        if (!up[i]) continue;
        g.globalAlpha = Math.min(1, up[i] * 1.6);
        const at = (y) => g.setTransform(q * m.a, 0, 0, q * m.d * TILT, q * m.e, q * (m.f - y));
        g.fillStyle = sides[i];
        for (let y = 0; y < h[i]; y += 1.5) {
          at(y);
          g.fill(P[i]);
        }
        at(h[i]);
        if (aerial.complete && aerial.naturalWidth) {
          g.save();
          g.clip(P[i]);
          g.drawImage(aerial, ...FIELD);
          g.restore();
        } else {
          g.fillStyle = '#7f8f5c';
          g.fill(P[i]);
        }
      }
      g.setTransform(q, 0, 0, q, 0, 0);
      let on = null;
      const fade = 1 - f(2.75, 3.2);
      if (fade)
        for (const p of pts) {
          if (p.on !== on) {
            on = p.on;
            g.fillStyle = on ? '#7ddeff' : '#c3dbe5';
            g.globalAlpha = (on ? 1 : 0.62) * fade;
          }
          const k = clamp((t - p.w) / 1.05, 0, 1),
            e = 1 - (1 - k) ** 3,
            s = on ? z + 0.5 : z;
          g.fillRect(lerp(p.u, p.x, e) - s / 2, lerp(p.v, p.y, e) - s / 2 - h[p.i], s, s);
        }
      g.globalAlpha = 1;
      box.style.opacity = 1 - f(3.2, 3.5);
      raf = requestAnimationFrame(step);
    };
    $('ok').focus({ preventScroll: true });
    raf = requestAnimationFrame(step);
  });
}
$('opening').onclick = () => endOpening?.();
async function begin() {
  openMap();
  if (S.calm) return void load().catch(() => {});
  import('./three.js').catch(() => {});
  await opening();
  load().catch(() => {});
}

/* Walks of five stops. The first one is chosen for its landscapes; the order of the others comes from the figures. */
const five = (f) => [...D].sort(f).slice(0, 5),
  WALKS = [
    {
      n: 'Start the journey',
      name: 'Five landscapes',
      stops: ['ES', 'NL', 'AT', 'FI', 'EL'].map((i) => by[i]),
      first: true,
    },
    {
      n: 'Where most people are exposed',
      stops: five((a, b) => a.rn - b.rn),
    },
    {
      n: 'The highest shares',
      stops: five((a, b) => a.rp - b.rp),
    },
    {
      n: 'Weakest safety nets',
      stops: five((a, b) => a.cov - b.cov),
    },
  ];
$('walks').innerHTML =
  WALKS.map(
    (w, i) =>
      `${i === 1 ? '<h3>Or follow the figures</h3>' : ''}<button data-walk="${i}"${w.first ? ' class="lead"' : ''}>${w.n}<small>${w.first ? 'Five countries, about four minutes: ' : ''}${w.stops.map((d) => (w.first && d.id === 'NL' ? 'the Netherlands' : d.name)).join(', ')}</small></button>`,
  ).join('') + '<h3>Or choose a country</h3>';
$('walks').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  e.stopPropagation();
  S.tour = { w: WALKS[b.dataset.walk], i: 0 };
  S.guide = true;
  if (S.at === S.tour.w.stops[0]) {
    closeMap();
    return tale(S.at, 0);
  }
  travel(S.tour.w.stops[0]);
};

/* ---------- The story of a country ----------
   Five short steps with one button: arriving, how exposed its jobs are, which jobs, the safety net and what it all means.
   The landscape acts each one out: evening falls and one light in a hundred stands for one employee in a hundred; the
   office lights up; it rains on ten people and an umbrella; the sun comes back for the conclusion.
   Every sentence is built from the country's report. Walking away closes the story; a button brings it back. */
Object.assign(S, { guide: true, tale: null, shot: null, mood: null, said: null });
const TEN = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'],
  /* The end of the journey can be reached from the third country on. */
  nextStop = (d) => {
    const T = S.tour;
    if (T && T.w.stops[T.i] === d) return T.w.stops[T.i + 1] ?? null;
    const left = D.filter((q) => !S.seen.has(q.id));
    return (
      left.sort((a, b) => Math.hypot(a.x - d.x, a.y - d.y) - Math.hypot(b.x - d.x, b.y - d.y))[0] ??
      null
    );
  },
  about = (d) =>
    d.people >= 1e6
      ? `${(d.people / 1e6).toFixed(2)} million people`
      : `${(Math.round(d.people / 100) * 100).toLocaleString('en-GB')} people`;
const STEPS = [
  /* Arriving */
  (d) => ({
    k: d.t.own === d.name ? 'Welcome to' : d.t.own,
    h: d.name,
    p: S.ask
      ? `Across the EU, <b>${p2(EU.pct)}</b> of employees work in jobs highly exposed to AI. Is ${the(d)} higher or lower?`
      : d.t.spot,
    row: S.ask
      ? '<button class="main" data-do="higher">Higher</button><button class="main" data-do="lower">Lower</button>'
      : '<button class="main" data-do="next">How exposed are its jobs?</button>',
  }),
  /* The share */
  (d) => {
    const up = d.pct > EU.pct,
      tie = p2(d.pct) === p2(EU.pct);
    return {
      k: tie
        ? 'Level with the EU'
        : `${S.said ? (S.said === (up ? 'higher' : 'lower') ? 'Yes, ' : 'No, ') : ''}${S.said ? 'it is ' + (up ? 'higher' : 'lower') : up ? 'Above the EU' : 'Below the EU'}`,
      h: `<span class="num" data-n="${d.pct}">${p2(d.pct)}</span>`,
      p: `of employees work in highly exposed jobs, about ${about(d)}: <i class="lamp"></i> <b>${lights(d)}</b> in 100.`,
      eu: [d.pct, EU.pct],
      lim: `${ord(d.rp)} of 27${brief(d)}. ${LIMIT}`,
      next: 'Which jobs?',
    };
  },
  /* The jobs */
  (d) => ({
    k: 'Most exposed jobs',
    h: d.jobs[0][0],
    bars: d.jobs.slice(0, 3),
    lim: `Share of the exposed employees in ${the(d)}.`,
    next: 'Is there a safety net?',
  }),
  /* The safety net */
  (d) => ({
    k: 'When a job is lost',
    h: `About ${TEN[covered(d)]} in ten ${covered(d) === 1 ? 'gets' : 'get'} support`,
    p: `<b class="plain">${p1(d.cov)}</b> of people unemployed for under a year receive benefits or assistance. In the EU, ${p1(EU.cov)}.`,
    lim: `Survey figures for 2025, separate from the AI estimate${brief(d, true)}.`,
    next: 'What does it mean?',
  }),
  /* The conclusion */
  (d) => {
    const [, v, t] = d.why[1],
      n = nextStop(d),
      end = S.tour ? !n : S.seen.size > 2;
    return {
      k: 'The conclusion',
      h: d.line,
      p: `<b class="plain">${v}</b> ${t.split(/(?<=\.)\s/)[0]}`,
      row: `${end || !n ? `<button class="${n ? '' : 'main'}" data-do="end">See all Europe</button>` : ''}${n ? `<button class="main" data-do="go">Next: ${n.name}</button>` : ''}`,
    };
  },
];
/* Show or hide the card and the button that brings it back. */
function show() {
  const T = S.tale;
  ROOT.classList.toggle('tour', !!T);
  $('tour').hidden = !T;
  $('on').hidden = !!T || S.mode !== 'play' || !S.at || !!S.fly;
  if (S.at) $('on').textContent = `The story of ${the(S.at)}`;
  kick();
}
function tale(d, i) {
  S.goal = null;
  S.vx = S.vz = 0;
  S.tale = { d, i, t: 0 };
  S.last = i;
  $('hint').textContent = '';
  $('plate').hidden = true;
  const held = $('tour').contains(document.activeElement),
    q = STEPS[i](d),
    max = Math.max(d.pct, EU.pct) * 1.08;
  $('tour').innerHTML =
    `<header><p class="kick">${q.k}</p><ol class="steps" aria-label="Step ${i + 1} of 5">${STEPS.map((_, j) => `<li class="${j < i ? 'was' : j === i ? 'now' : ''}"></li>`).join('')}</ol><button class="x" aria-label="Close the story and walk"><svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg></button></header><h2 tabindex="-1">${q.h}</h2>${q.p ? `<p class="say">${q.p}</p>` : ''}${
      q.eu
        ? `<div class="scale" aria-hidden="true">${[
            [d.name, q.eu[0], 'me'],
            ['EU', q.eu[1], ''],
          ]
            .map(
              ([n, v, c]) =>
                `<p class="${c}"><span>${n}</span><i style="--w:${(v / max) * 100}%"></i><b>${p2(v)}</b></p>`,
            )
            .join('')}</div>`
        : ''
    }${
      q.bars
        ? `<div class="scale jobs">${q.bars.map(([n, v]) => `<p class="me"><span>${n}</span><i style="--w:${(v / q.bars[0][1]) * 100}%"></i><b>${p1(v)}</b></p>`).join('')}</div>`
        : ''
    }${q.lim ? `<p class="lim">${q.lim}</p>` : ''}<div class="row">${q.row ?? `<button class="main" data-do="next">${q.next}</button>`}${i ? `<button class="quiet" data-do="all">All figures</button>` : ''}</div>`;
  S.mood = [null, 'dusk', null, 'rain', 'dawn'][i];
  S.shot = frameOf(d, i);
  if (S.calm) S.snap = true;
  show();
  count($('tour').querySelector('.num'));
  if (held) $('tour').querySelector('h2').focus({ preventScroll: true });
  if (i) tone([0, 392, 440, 349, 523][i], 420, 0.03, 'triangle');
}
/* The figure climbs to its value as the lights come on. */
function count(e) {
  if (!e || S.calm) return;
  const n = +e.dataset.n,
    t0 = performance.now() + 500,
    f = (t) => {
      if (!e.isConnected) return;
      const k = clamp((t - t0) / 1900, 0, 1);
      e.textContent = p2(n * (1 - (1 - k) ** 3));
      if (k < 1) requestAnimationFrame(f);
    };
  e.setAttribute('aria-label', p2(n));
  e.textContent = p2(0);
  requestAnimationFrame(f);
}
function leave() {
  if (!S.tale) return;
  const held = $('tour').contains(document.activeElement);
  S.tale = S.shot = S.mood = null;
  $('plate').hidden = !!S.scene || S.mode !== 'play' || !$('map').hidden;
  show();
  if (held) $('stage').focus({ preventScroll: true });
}
$('on').onclick = () => {
  tale(S.at, S.lastAt === S.at.id ? S.last : 0);
  $('tour').querySelector('h2').focus({ preventScroll: true });
};
$('tour').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const { d, i } = S.tale,
    o = b.dataset.do;
  S.lastAt = d.id;
  if (!o) {
    leave();
    return tell(
      matchMedia('(pointer:coarse)').matches
        ? 'Drag anywhere to walk, even over the sea.'
        : 'Walk with the arrow keys or by clicking, even over the sea.',
      4500,
    );
  }
  if (o === 'higher' || o === 'lower') {
    S.said = o;
    return tale(d, 1);
  }
  if (o === 'next') {
    S.said = null;
    return tale(d, i + 1);
  }
  if (o === 'all') {
    sheet(d, [0, 1, 1, 2, 0][i]);
    return $('st').focus({ preventScroll: true });
  }
  if (o === 'end') return finale();
  if (o === 'go') {
    const n = nextStop(d);
    if (S.tour) S.tour.i++;
    S.guide = true;
    fly(n);
  }
};
const asking = (on) => {
  S.ask = on;
  $('qq').setAttribute('aria-pressed', on);
  $('qq').textContent = 'Ask me to guess first: ' + (on ? 'on' : 'off');
};
$('qq').onclick = () => asking(!S.ask);
asking(true);

/* The end: all of Europe at night, each country with its 100 lights. */
function finale() {
  S.tale = S.tour = null;
  show();
  ROOT.classList.add('finale');
  openScene('night');
  $('end').hidden = false;
  const n = S.seen.size;
  $('end').innerHTML =
    `<p class="kick">Europe, 2027</p><h2 tabindex="-1">Every country has 100 lights</h2><p class="say">The blue ones are its employees in highly exposed jobs. Across the EU they are <b>${p2(EU.pct)}</b> of all covered employees. You have met ${n === 27 ? 'all 27 countries' : `${TEN[n] ?? n} of 27 countries`}.</p><p class="lim">${LIMIT}</p><div class="row"><button class="main" data-do="card">Make your postcard</button><button data-do="on">${n === 27 ? 'Walk again' : 'Keep exploring'}</button></div>`;
  $('end').querySelector('h2').focus({ preventScroll: true });
}
$('end').onclick = (e) => {
  const o = e.target.closest('button')?.dataset.do;
  if (!o) return;
  closeScene();
  if (o === 'card') openPost();
  else openMap();
};

/* Postcard, drawn on the visitor's device: the route, one finding with its limit, and the address of the site. */
let card = null;
const visited = () => [...new Set(S.trail)];
function openPost() {
  const V = visited();
  $('sheet').hidden = true;
  ROOT.classList.remove('open');
  $('pick').innerHTML = [...V]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((d) => `<option value="${d.id}">${d.name}</option>`)
    .join('');
  $('pick').value = (S.at ?? V.at(-1)).id;
  $('ps').textContent = '';
  postFrom = document.activeElement;
  $('post').hidden = false;
  $('post').scrollTop = 0;
  cover(true);
  $('map').inert = true;
  $('pt').focus({ preventScroll: true });
  $('pv').hidden = true;
  return postcard().then(() => {
    $('pv').hidden = false;
  });
}
let postFrom = null;
function closePost() {
  $('post').hidden = true;
  $('map').inert = false;
  cover(!$('map').hidden);
  if (!$('map').hidden) $('mt').focus({ preventScroll: true });
  else {
    $('plate').hidden = false;
    (postFrom?.isConnected && postFrom.offsetWidth ? postFrom : $('stage')).focus({
      preventScroll: true,
    });
  }
  kick();
}
async function postcard() {
  const d = by[$('pick').value],
    V = visited();
  await Promise.all(
    [`600 40px ${DISPLAY}`, `400 30px ${BODY}`, `600 30px ${BODY}`, `400 26px ${MONO}`].map((f) =>
      document.fonts.load(f),
    ),
  ).catch(() => {});
  const c = document.createElement('canvas'),
    g = c.getContext('2d');
  c.width = 1080;
  c.height = 1440;
  const text = (s, x, y, f, col, al = 'left') => {
    g.font = f;
    g.fillStyle = col;
    g.textAlign = al;
    g.fillText(s, x, y);
  };
  const wrap = (s, w, f) => {
    g.font = f;
    const o = [];
    let l = '';
    for (const k of s.split(' ')) {
      if (l && g.measureText(l + ' ' + k).width > w) {
        o.push(l);
        l = k;
      } else l = l ? l + ' ' + k : k;
    }
    o.push(l);
    return o;
  };
  g.fillStyle = '#f8f7f2';
  g.fillRect(0, 0, 1080, 1440);
  g.save();
  g.beginPath();
  g.roundRect(36, 36, 1008, 936, 22);
  g.clip();
  const bg = g.createRadialGradient(560, 560, 60, 560, 560, 760);
  bg.addColorStop(0, '#003547');
  bg.addColorStop(1, '#04293a');
  g.fillStyle = bg;
  g.fillRect(36, 36, 1008, 936);
  text('Walk Europe', 80, 128, `600 76px ${DISPLAY}`, '#f8f7f2');
  text(`${V.length} of 27 countries`, 1000, 122, `400 27px ${MONO}`, '#c3dbe5', 'right');
  /* the map of the page, brighter where the visitor has been */
  const k = 16.9,
    ox = 540,
    oy = 566;
  g.translate(ox, oy);
  g.scale(k, k);
  g.lineJoin = 'round';
  await aerial.decode().catch(() => {});
  g.save();
  g.scale(1, TILT);
  if (aerial.naturalWidth) g.drawImage(aerial, ...FIELD);
  for (const e of D) {
    const v = S.seen.has(e.id) && V.includes(e),
      p = new Path2D(path(e));
    if (!v) {
      g.fillStyle = aerial.naturalWidth ? 'rgba(6, 34, 50, 0.62)' : '#2b4a55';
      g.fill(p);
    } else {
      if (!aerial.naturalWidth) {
        g.fillStyle = '#7f8f5c';
        g.fill(p);
      }
      g.strokeStyle = '#fff6e2';
      g.lineWidth = 0.2;
      g.stroke(p);
    }
  }
  g.restore();
  g.strokeStyle = '#ffbd7a';
  g.lineWidth = 0.42;
  g.lineCap = 'round';
  g.setLineDash([0.1, 0.95]);
  const legs = new Set();
  for (let i = 1; i < S.trail.length; i++) {
    const a = S.trail[i - 1],
      b = S.trail[i],
      id = [a.id, b.id].sort().join();
    if (legs.has(id)) continue;
    legs.add(id);
    g.beginPath();
    const u = a.y * TILT,
      w = b.y * TILT;
    g.moveTo(a.x, u);
    g.quadraticCurveTo((a.x + b.x) / 2 + (w - u) * 0.16, (u + w) / 2 - (b.x - a.x) * 0.16, b.x, w);
    g.stroke();
  }
  g.setLineDash([]);
  V.forEach((e, i) => {
    g.beginPath();
    g.arc(e.x, e.y * TILT, 1.12, 0, 7);
    g.fillStyle = '#ffbd7a';
    g.fill();
    g.strokeStyle = '#091d2b';
    g.lineWidth = 0.22;
    g.stroke();
    g.font = `600 1.35px ${BODY}`;
    g.fillStyle = '#091d2b';
    g.textAlign = 'center';
    g.fillText(i + 1, e.x, e.y * TILT + 0.48);
  });
  g.restore();
  let names = V.map((e) => e.name),
    r = wrap(names.join(', '), 960, `600 30px ${BODY}`);
  while (r.length > 2) {
    names.pop();
    r = wrap(names.join(', ') + ` and ${V.length - names.length} more`, 960, `600 30px ${BODY}`);
  }
  r.forEach((l, i) => text(l, 60, 1030 + i * 40, `600 30px ${BODY}`, '#11212d'));
  let y = 1030 + r.length * 40;
  g.fillStyle = '#c0cbce';
  g.fillRect(60, y - 14, 960, 2);
  const fig = p2(d.pct),
    say = `of covered employees in ${the(d)} work in highly exposed jobs. EU ${p2(EU.pct)}${brief(d)}.`;
  text(fig, 56, y + 100, `600 104px ${BODY}`, '#124ad1');
  const w = g.measureText(fig).width + 92;
  wrap(say, 1020 - w, `400 31px ${BODY}`).forEach((l, i) =>
    text(l, w, y + 42 + i * 41, `400 31px ${BODY}`, '#11212d'),
  );
  text(LIMIT, 60, 1318, `400 27px ${BODY}`, '#11212d');
  text(
    'Estimate for 2027. Distances and sizes on the map are not to scale.',
    60,
    1354,
    `400 23px ${BODY}`,
    '#526572',
  );
  text(SITE, 60, 1404, `400 27px ${MONO}`, '#11212d');
  text(
    new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }),
    1020,
    1404,
    `400 27px ${MONO}`,
    '#526572',
    'right',
  );
  const blob = await new Promise((o) => c.toBlob(o, 'image/png'));
  if (card) URL.revokeObjectURL(card.url);
  card = { blob, url: URL.createObjectURL(blob), name: `walk-europe-${d.name.toLowerCase()}.png` };
  $('pi').src = card.url;
  $('pl').href = `/report/${d.slug}/`;
  $('pl').textContent = `Read the full report for ${the(d)}`;
  $('pi').alt =
    `Postcard of a walk through ${V.map((e) => e.name).join(', ')}. ${fig} ${say} ${LIMIT} ${SITE}`;
}
$('pick').onchange = postcard;
$('px').onclick = closePost;
$('pc').onclick = (e) => {
  e.stopPropagation();
  openPost();
};
$('pv').onclick = () => {
  if (!card) return;
  const a = document.createElement('a');
  a.href = card.url;
  a.download = card.name;
  a.click();
  $('ps').textContent = 'The picture is on its way to your downloads.';
};

/* Each country has its own address: #spain. It follows the visitor, and opening it goes straight there. */
const slug = (d) => d.name.toLowerCase(),
  named = () => D.find((d) => '#' + slug(d) === location.hash.toLowerCase());
const address = (d) => {
  if (named() !== d) history.replaceState(history.state, '', '#' + slug(d));
};
addEventListener('hashchange', () => {
  const d = named();
  if (!d || d === S.at || S.fly?.d === d || S.no3d) return;
  endOpening?.();
  if (!$('post').hidden) closePost();
  if (!$('table').hidden) closeTable();
  if (S.scene) closeScene();
  S.tour = null;
  leave();
  travel(d);
});
setTimeout(() => {
  const d = named();
  if (d) enter(d);
  else begin();
});
async function copyLink(b, d) {
  const u = HOME + '#' + slug(d);
  try {
    await navigator.clipboard.writeText(u);
    b.textContent = 'Link copied';
  } catch {
    const i = document.createElement('input');
    i.className = 'link';
    i.readOnly = true;
    i.value = u;
    i.setAttribute('aria-label', `Link to ${the(d)}`);
    b.replaceWith(i);
    i.focus();
    i.select();
  }
}

/* ---------- Moving ---------- */
function fly(d, keep) {
  if (keep && !small()) sheet(d, 3);
  else closeSheet();
  S.goal = null;
  S.hop = null;
  S.joy = null;
  $('joy').hidden = true;
  const x = d.x + d.spawn[0],
    z = d.y + d.spawn[1];
  kick();
  const n = Math.hypot(x - S.x, z - S.z);
  if (n < 0.4) return;
  S.tale = S.shot = S.mood = null;
  show();
  if (S.calm) {
    S.fly = null;
    S.y = S.vx = S.vz = 0;
    S.x = x;
    S.z = z;
    arrive(d);
    S.snap = true;
    return;
  }
  S.fly = {
    x0: S.x,
    z0: S.z,
    x1: x,
    z1: z,
    k: 0,
    s: 1 / (1.25 + n * 0.036),
    h: 1.2 + n * 0.07,
    d,
  };
  S.face = Math.atan2(x - S.x, z - S.z);
  [523, 659, 784].forEach((f, i) => tone(f, 260, 0.03, 'sine', i * 0.07));
}
function hopTo(x, z) {
  if (S.calm) {
    S.x = x;
    S.z = z;
    S.vx = S.vz = 0;
    const l = landAt(x, z);
    if (l) arrive(l);
    S.hop = null;
    kick();
    return;
  }
  const n = Math.hypot(x - S.x, z - S.z);
  S.hop = { x0: S.x, z0: S.z, x1: x, z1: z, k: 0, s: 1 / (0.3 + n * 0.1), h: 0.55 + n * 0.22 };
  tone(440, 150, 0.03, 'triangle');
  tone(587, 150, 0.025, 'triangle', 0.06);
}
const clear = (d, x, z, m = 0.2) => !d.solid.some((q) => Math.hypot(x - q[0], z - q[1]) < q[2] + m);
/* Shortest way round houses and coves inside one country, on a .25 grid. */
function route(d, x, z, near) {
  const g = 0.25,
    ok = (i, j) => {
      const a = i * g,
        b = j * g;
      return (
        clear(d, a, b) &&
        landAt(a, b) === d &&
        landAt(a + 0.12, b) &&
        landAt(a - 0.12, b) &&
        landAt(a, b + 0.12) &&
        landAt(a, b - 0.12)
      );
    },
    key = (i, j) => i + ',' + j;
  const si = Math.round(S.x / g),
    sj = Math.round(S.z / g),
    from = new Map([[key(si, sj), null]]),
    best = new Map([[key(si, sj), 0]]),
    open = [[0, si, sj]],
    known = new Map();
  let end = null,
    n = 0;
  while (open.length && n++ < 2500) {
    let m = 0;
    for (let i = 1; i < open.length; i++) if (open[i][0] < open[m][0]) m = i;
    const [, i, j] = open.splice(m, 1)[0],
      k = key(i, j);
    if (Math.hypot(i * g - x, j * g - z) < near) {
      end = k;
      break;
    }
    for (let a = -1; a < 2; a++)
      for (let b = -1; b < 2; b++) {
        if (!a && !b) continue;
        const q = key(i + a, j + b);
        if (!known.has(q)) known.set(q, ok(i + a, j + b));
        if (!known.get(q)) continue;
        const c = best.get(k) + Math.hypot(a, b) * g;
        if (c < (best.get(q) ?? 1e9)) {
          best.set(q, c);
          from.set(q, k);
          open.push([c + Math.hypot((i + a) * g - x, (j + b) * g - z), i + a, j + b]);
        }
      }
  }
  if (!end) return null;
  const P = [];
  for (let k = end; k; k = from.get(k)) P.unshift(k.split(',').map((v) => v * g));
  return P.slice(1);
}
/* The nearest open ground to a point, in one country or in any. */
function ground(x, z, d) {
  for (let r = 0; r < 24; r += r < 2.4 ? 0.15 : 0.4)
    for (let a = 0; a < 6.28; a += r < 2.4 ? 0.52 : 0.26) {
      const u = x + Math.cos(a) * r,
        w = z + Math.sin(a) * r,
        l = landAt(u, w);
      if (l && (!d || l === d) && clear(l, u, w)) return [u, w];
      if (!r) break;
    }
}
/* Go to a point or a place in a straight line, over roofs and water. With motion paused it is a direct cut. */
function walkTo(x, z, p) {
  const d = landAt(x, z);
  if (!d || S.fly || S.hop) return;
  const q = p ? [x, z] : ground(x, z, d);
  leave();
  if (!q) return;
  S.goal = { x: q[0], z: q[1], p, t: 0 };
  kick();
  if (S.calm) settle();
}
/* The end of a way at once: with motion paused, or if something holds the visitor back. */
function settle() {
  const { x, z, p } = S.goal,
    q = ground(x, z, landAt(x, z));
  S.goal = null;
  S.vx = S.vz = S.y = 0;
  if (!q) return;
  [S.x, S.z] = q;
  S.snap = S.calm;
  const l = landAt(...q);
  if (l && l !== S.at) arrive(l);
  if (p) openAt(p);
}
function step(dt) {
  if (S.fly) {
    const f = S.fly;
    f.k = Math.min(1, f.k + dt * f.s);
    const e = ease(f.k);
    S.x = lerp(f.x0, f.x1, e);
    S.z = lerp(f.z0, f.z1, e);
    S.y = Math.sin((f.d === S.first && !S.at ? 0.5 + f.k * 0.5 : f.k) * Math.PI) * f.h;
    if (f.k === 1) {
      S.fly = null;
      S.y = 0;
      if ($('map').hidden && ($('sheet').hidden || !small())) $('plate').hidden = !!S.tale;
      arrive(f.d);
      tone(220, 140, 0.04);
    }
    return;
  }
  if (S.hop) {
    const f = S.hop;
    f.k = Math.min(1, f.k + dt * f.s);
    S.x = lerp(f.x0, f.x1, f.k);
    S.z = lerp(f.z0, f.z1, f.k);
    S.y = Math.sin(f.k * Math.PI) * f.h;
    if (f.k === 1) {
      S.hop = null;
      S.y = 0;
      const l = landAt(S.x, S.z);
      if (l) arrive(l);
    }
    return;
  }
  /* Short, equal steps: a slow phone draws fewer pictures, but the visitor covers the same ground. */
  for (let left = dt; left > 1e-4 && !S.hop && !S.fly; left -= 1 / 40) walk(Math.min(left, 1 / 40));
}
/* On foot, and with the balloon over roofs and water. Only landmarks and umbrellas stand in the way, and the visitor slides
   round them without losing pace. */
/* The balloon stays within reach of a coast: this is how far it may go out to sea. */
const REACH = 5;
function walk(dt) {
  let ux = 0,
    uz = 0,
    top = S.y > 0.2 ? 6.4 : 5;
  const K = S.keys;
  if (K.size) {
    ux = (K.has('r') ? 1 : 0) - (K.has('l') ? 1 : 0);
    uz = (K.has('d') ? 1 : 0) - (K.has('u') ? 1 : 0);
  } else if (S.joy) {
    ux = S.joy.x;
    uz = S.joy.z;
  } else if (S.goal) {
    const g = S.goal;
    ux = g.x - S.x;
    uz = g.z - S.z;
    const n = Math.hypot(ux, uz);
    if ((g.t += dt) > 7) return settle();
    if (n < (g.p ? 1 : 0.14)) {
      S.goal = null;
      ux = uz = 0;
      if (g.p) {
        S.y = 0;
        return openAt(g.p);
      }
    } else {
      /* far goals at a run, slowing down for the last steps */
      top = clamp(n * 3, 1.4, clamp(n * 1.3, top, 9));
      ux /= n;
      uz /= n;
    }
  }
  let n = Math.hypot(ux, uz);
  if (n > 1) {
    ux /= n;
    uz /= n;
    n = 1;
  }
  const k = 1 - Math.exp(-dt * 9);
  S.vx = lerp(S.vx, ux * top, k);
  S.vz = lerp(S.vz, uz * top, k);
  const v = Math.hypot(S.vx, S.vz);
  let x = S.x + S.vx * dt,
    z = S.z + S.vz * dt,
    roof = false;
  if (v > 0.05) {
    let a = Math.atan2(S.vx, S.vz) - S.face;
    a = Math.atan2(Math.sin(a), Math.cos(a));
    S.face += a * (1 - Math.exp(-dt * 14));
    S.walk += v * dt;
  } else S.vx = S.vz = 0;
  const ax = x + S.vx * 0.1,
    az = z + S.vz * 0.1;
  for (const d of D) {
    if (Math.abs(d.x - x) > d.r + 6 || Math.abs(d.y - z) > d.r + 6) continue;
    d.solid.forEach((s, i) => {
      const tall = !i || i === d.solid.length - 1,
        dx = x - s[0],
        dz = z - s[1],
        q = Math.hypot(dx, dz);
      if (!tall) {
        roof ||= q < s[2] + 0.2 || Math.hypot(ax - s[0], az - s[1]) < s[2] + 0.2;
        return;
      }
      const r = s[2] + 0.14;
      if (q >= r) return;
      /* round it, on the side the visitor is heading for */
      const into = -(dx * S.vx + dz * S.vz) / (q * v || 1),
        turn = into > 0 && v > 0.05 ? ((dz * S.vx - dx * S.vz >= 0 ? 1 : -1) * v * dt) / r : 0,
        a = Math.atan2(dx, dz) + turn;
      x = s[0] + Math.sin(a) * r;
      z = s[1] + Math.cos(a) * r;
    });
  }
  let far = 1e9,
    nx = x,
    nz = z;
  for (const d of D) {
    const a = clamp(x, d.x + d.bb[0], d.x + d.bb[2]),
      b = clamp(z, d.y + d.bb[1], d.y + d.bb[3]),
      q = Math.hypot(x - a, z - b);
    if (q < far) [far, nx, nz] = [q, a, b];
  }
  if (far > REACH) {
    x = nx + ((x - nx) / far) * REACH;
    z = nz + ((z - nz) / far) * REACH;
  }
  S.x = x;
  S.z = z;
  const l = landAt(S.x, S.z),
    up = roof ? 0.9 : l && landAt(ax, az) ? 0 : 0.6;
  S.y = up || S.y > 0.02 ? lerp(S.y, up, 1 - Math.exp(-dt * (up > S.y ? 13 : 9))) : 0;
  /* a jump over a roof; the balloon only for the water */
  S.air = lerp(S.air || 0, l && !(up && !roof) ? 0 : 1, 1 - Math.exp(-dt * 8));
  if (l && l !== S.at) arrive(l);
  /* Nobody is left in the sea or on a roof: when the finger lifts, the balloon glides to the nearest open ground. */
  if (!n && !S.goal && (roof || !l)) {
    const q = ground(S.x + S.vx * 0.12, S.z + S.vz * 0.12);
    if (q) S.goal = { x: q[0], z: q[1], land: true, t: 0 };
  }
}
const KEY = {
  ArrowLeft: 'l',
  ArrowRight: 'r',
  ArrowUp: 'u',
  ArrowDown: 'd',
  a: 'l',
  d: 'r',
  w: 'u',
  s: 'd',
};
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'Escape') return shut();
  if (S.scene) {
    const t = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (t && e.target === $('stage')) {
      e.preventDefault();
      turn(t * 0.12);
    }
    return;
  }
  if (S.mode !== 'play' || !$('map').hidden || e.target.closest?.('.panel')) return;
  const k = KEY[e.key] ?? KEY[e.key.toLowerCase()],
    c = e.key.toLowerCase();
  if (k) {
    e.preventDefault();
    S.keys.add(k);
    S.goal = null;
    leave();
    kick();
  } else if (e.key === ' ' && !e.target.closest?.('button')) {
    e.preventDefault();
    if (!S.hop && !S.fly && !S.calm) {
      hopTo(S.x, S.z);
      kick();
    }
  } else if (c === 'm') openMap();
  else if ((e.key === 'Enter' || c === 'e') && S.near && !e.target.closest?.('button')) {
    e.preventDefault();
    openAt(S.near);
  }
});
addEventListener('keyup', (e) => {
  const k = KEY[e.key] ?? KEY[e.key.toLowerCase()];
  if (k) S.keys.delete(k);
});
addEventListener('blur', () => S.keys.clear());

/* ---------- World ---------- */
let turn = () => {};
async function start() {
  const T = await import('./three.js');
  const stage = $('stage'),
    V = (...a) => new T.Vector3(...a),
    TAU = Math.PI * 2,
    tick = () => new Promise((r) => setTimeout(r));
  stage.tabIndex = 0;
  const phone =
      matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) <= 820,
    dpr = Math.min(devicePixelRatio || 1, phone ? 2 : 2);
  const R = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  R.shadowMap.enabled = true;
  R.shadowMap.type = T.PCFSoftShadowMap;
  R.shadowMap.autoUpdate = false;
  stage.prepend(R.domElement);
  R.domElement.setAttribute('aria-hidden', 'true');
  const sc = new T.Scene(),
    cam = new T.PerspectiveCamera(30, 1, 1, 220);
  R.toneMapping = T.ACESFilmicToneMapping;
  sc.background = new T.Color('#0d2a3b');
  sc.fog = new T.Fog('#0d2a3b', 26, 64);
  const hemi = new T.HemisphereLight(0xbfd8ee, 0x6b5a48, 0.55),
    sun = new T.DirectionalLight(0xffd3a0, 3.4);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -15,
    right: 15,
    top: 15,
    bottom: -15,
    near: 1,
    far: 90,
  });
  sun.shadow.normalBias = 0.03;
  sun.shadow.bias = -0.0006;
  sc.add(hemi, sun, sun.target);
  const clock = { value: 0 };
  /* The ink of the site runs through every colour of the world. Ice (data) and warm (visitor) stay pure. */
  const PURE = new Set(['#7ddeff', '#ffbd7a']),
    INK = new T.Color('#1d4257'),
    hsl = {},
    tone3 = (c, s = 0.88, k = 0.03) => {
      const o = new T.Color(c);
      if (PURE.has(c)) return o;
      o.getHSL(hsl);
      return o.setHSL(hsl.h, hsl.s * s, hsl.l * 0.94).lerp(INK, k);
    };
  const memo = new Map(),
    mute = (c) => {
      let o = memo.get(c);
      if (!o) memo.set(c, (o = tone3(c)));
      return o;
    };
  /* The ground comes first: everything else stands on it. */
  const land = makeLand(D, inside, SEA);
  for (const [i, d] of D.entries()) {
    d.no = i + 1;
    land.shape(d);
    if (i % 5 === 4) {
      $('wb').style.transform = `scaleX(${(i / 27) * 0.3})`;
      await tick();
    }
  }
  $('wb').style.transform = 'scaleX(.3)';
  await tick();
  const home = (d, x, z) => d.shape.some((p) => inside(p, x, z)),
    level = (d, x, z) => land.at(d.x + x, d.y + z);
  for (const d of D) {
    /* Paths from where the visitor lands to the landmark and to both places, worn by use. */
    d.ways = [[...d.spots, [d.lm[0], d.lm[1] + 1.5 * d.k]].map(([x, z]) => [x, z])]
      .flat()
      .map((q) => {
        const at = [S.x, S.z];
        [S.x, S.z] = [d.x + d.spawn[0], d.y + d.spawn[1]];
        const P = route(d, d.x + q[0], d.y + q[1], 0.75);
        [S.x, S.z] = at;
        return P && [[d.x + d.spawn[0], d.y + d.spawn[1]], ...P, [d.x + q[0], d.y + q[1]]];
      })
      .filter(Boolean);
    for (const P of d.ways) land.path(P, 0.2);
    for (const h of d.houses) {
      land.shade(d.x + h[0], d.y + h[1], 0.52, 0.75);
      land.path(
        [
          [d.x + h[0], d.y + h[1] + 0.12],
          [d.x + h[0], d.y + h[1] + 0.42],
        ],
        0.3,
      );
    }
    land.shade(d.x + d.lm[0], d.y + d.lm[1], 1.62 * d.k, 0.55);
    for (const q of d.spots)
      land.path(
        [
          [d.x + q[0] - 0.2, d.y + q[1] + 0.1],
          [d.x + q[0] + 0.2, d.y + q[1] + 0.1],
        ],
        0.7,
      );
  }
  /* Is this spot open country, away from walls, paths and the view of the landmark? */
  const offWay = (d, x, z) => {
      let m = 9;
      for (const P of d.ways)
        for (const q of P) m = Math.min(m, Math.hypot(q[0] - d.x - x, q[1] - d.y - z));
      return m;
    },
    wild = (d, x, z, m) =>
      home(d, x, z) &&
      land.edge(d.x + x, d.y + z) > m + 0.12 &&
      !d.solid.some((q) => Math.hypot(d.x + x - q[0], d.y + z - q[1]) < q[2] + m) &&
      !(Math.abs(x - d.lm[0]) < 1.35 * d.k && z > d.lm[1] && z < d.lm[1] + 3) &&
      !d.spots.some((q) => Math.hypot(x - q[0], z - q[1]) < 0.75 + m) &&
      offWay(d, x, z) > m + 0.12;
  /* A few ploughed fields where nothing else stands. */
  for (const d of D) {
    d.plots = [];
    if (d.t.air === 'snow') continue;
    for (let g = 0; g < 160 && d.plots.length < (d.t.fields ?? 4); g++) {
      const x = lerp(d.bb[0], d.bb[2], rnd()),
        z = lerp(d.bb[1], d.bb[3], rnd()),
        w = 0.55 + rnd() * 0.5,
        h = 0.4 + rnd() * 0.35;
      if (
        [-1, 0, 1].every((a) =>
          [-1, 0, 1].every((b) => wild(d, x + (a * w) / 2, z + (b * h) / 2, 0.06)),
        ) &&
        land.at(d.x + x, d.y + z) < 0.3 &&
        !d.trees.some((q) => Math.abs(q[0] - x) < w / 2 && Math.abs(q[1] - z) < h / 2) &&
        !d.plots.some((q) => Math.hypot(q[0] - x, q[1] - z) < 0.8)
      ) {
        d.plots.push([x, z, w, h]);
        land.plot(d.x + x, d.y + z, w, h, (rnd() - 0.5) * 0.3);
      }
    }
  }
  /* Merge many small coloured solids into one mesh per country. */
  class Build {
    constructor(finish = ASHLAR) {
      this.p = [];
      this.n = [];
      this.c = [];
      this.f = [];
      this.finish = finish;
      this.as = null;
      this.floor = 0;
      this.white = 0;
      this.m = new T.Matrix4();
    }
    put(g, m, col, finish) {
      const q = g.index ? g.toNonIndexed() : g,
        a = q.attributes.position,
        c = mute(col),
        v = V(),
        all = this.m.clone().multiply(m),
        nm = new T.Matrix3().getNormalMatrix(all),
        k =
          (this.as ??
            (col === GOLD
              ? METAL
              : col === WATER || col === DOOR || col === PANE
                ? GLASS
                : (finish ?? this.finish))) +
          10 * this.white;
      if (!q.attributes.normal) q.computeVertexNormals();
      const n = q.attributes.normal;
      for (let i = 0; i < a.count; i++) {
        v.fromBufferAttribute(a, i).applyMatrix4(all);
        this.p.push(v.x, v.y, v.z);
        v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize();
        this.n.push(v.x, v.y, v.z);
        this.c.push(c.r, c.g, c.b);
        this.f.push(k, this.floor);
      }
    }
    at(x, y, z, ry = 0, sx = 1, sy = 1, sz = 1) {
      return new T.Matrix4().compose(
        V(x, y, z),
        new T.Quaternion().setFromAxisAngle(V(0, 1, 0), ry),
        V(sx, sy, sz),
      );
    }
    box(w, h, d, x, y, z, c, r = 0) {
      this.put(G.box, this.at(x, y + h / 2, z, r, w, h, d), c);
    }
    cyl(a, b, h, n, x, y, z, c, r = 0) {
      this.put(turned(new T.CylinderGeometry(a, b, h, n), n), this.at(x, y + h / 2, z, r), c);
    }
    cone(r, h, n, x, y, z, c, t = 0) {
      this.put(
        turned(new T.ConeGeometry(r, h, n), n),
        this.at(x, y + h / 2, z, t),
        c,
        r > 0.1 ? TILES : undefined,
      );
    }
    ball(r, x, y, z, c, s = 1) {
      this.put(
        r > 0.2 ? G.ball : r > 0.05 ? G.dot : G.tiny,
        this.at(x, y, z, 0, r, r * s, r),
        c,
        PLASTER,
      );
    }
    /* A profile turned on its axis; `long` stretches it along x. */
    lathe(p, n, x, y, z, c, long = 1) {
      const g = turned(
        new T.LatheGeometry(
          p.map((q) => new T.Vector2(...q)),
          n,
        ),
        n,
      );
      this.put(g, this.at(x, y, z, 0, long, 1, 1), c);
    }
    /* Whatever f builds, turned about a point. */
    turn(a, x, z, f) {
      const m = this.m.clone();
      this.m.multiply(this.at(x, 0, z, a));
      f();
      this.m.copy(m);
    }
    /* A level hoop. */
    flat(r, t, y, c) {
      this.put(new T.TorusGeometry(r, t, 6, 48).rotateX(Math.PI / 2), this.at(0, y, 0), c);
    }
    /* A dark opening with a round head: a door or a window. */
    hole(w, h, x, y, z, c, t = 0) {
      const o = 0.004;
      if (w > 0.05)
        this.put(
          G.hole,
          this.at(x - Math.sin(t) * o, y - 0.012, z - Math.cos(t) * o, t, w + 0.045, h + 0.045),
          STONE,
        );
      this.put(G.hole, this.at(x, y, z, t, w, h), c, GLASS);
    }
    roof(w, h, d, x, y, z, c, t = 0) {
      this.put(G.roof, this.at(x, y, z, t, w, h, d), c, TILES);
    }
    rod(a, b, r, c) {
      const p = V(...a),
        q = V(...b),
        d = q.clone().sub(p);
      this.put(
        new T.CylinderGeometry(r, r, d.length(), 6),
        new T.Matrix4().compose(
          p.add(q).multiplyScalar(0.5),
          new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()),
          V(1, 1, 1),
        ),
        c,
        PLASTER,
      );
    }
    /* A thin girder: four sides, no ends. For lattices of many pieces. */
    bar(a, b, r, c) {
      const p = V(...a),
        q = V(...b),
        d = q.clone().sub(p);
      this.put(
        turned(new T.CylinderGeometry(r, r, d.length(), 4, 1, true), 4),
        new T.Matrix4().compose(
          p.add(q).multiplyScalar(0.5),
          new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()),
          V(1, 1, 1),
        ),
        c,
        PLASTER,
      );
    }
    /* An upright wall cut from an outline, with real openings. It faces +z before it is turned. */
    plate(outline, holes, depth, x, y, z, c, turn = 0) {
      const line = (P, S) => {
          P.forEach((q, i) => (i ? S.lineTo(...q) : S.moveTo(...q)));
          return S;
        },
        s = line(outline, new T.Shape());
      s.holes = holes.map((h) => line(h, new T.Path()));
      this.put(new T.ExtrudeGeometry(s, { depth, bevelEnabled: false }), this.at(x, y, z, turn), c);
    }
    wall(a, b, h, t, c) {
      this.box(
        Math.hypot(b[0] - a[0], b[1] - a[1]),
        h,
        t,
        (a[0] + b[0]) / 2,
        0,
        (a[1] + b[1]) / 2,
        c,
        -Math.atan2(b[1] - a[1], b[0] - a[0]),
      );
    }
    ring(r, t, p, c) {
      this.put(new T.TorusGeometry(r, t, 8, 48), this.at(...p), c);
    }
    arc(r, t, p, turn, c) {
      this.put(new T.TorusGeometry(r, t, 8, 24, Math.PI), this.at(...p, turn), c);
    }
    tri(a, b, c, col) {
      const g = new T.BufferGeometry();
      g.setAttribute(
        'position',
        new T.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...b], 3),
      );
      this.put(g, new T.Matrix4(), col);
    }
    sail(a, l, c1, c2) {
      const m = new T.Matrix4().makeRotationZ(a);
      for (const [w, h, x, c, z] of [
        [0.045, l, 0, c1, 0],
        [0.24, l * 0.74, 0.14, c2, -0.01],
      ])
        this.put(
          G.box,
          m
            .clone()
            .multiply(
              new T.Matrix4().compose(
                V(x, c === c1 ? l / 2 : l * 0.6, z),
                new T.Quaternion(),
                V(w, h, 0.02),
              ),
            ),
          c,
        );
    }
    /* The landmark and what stands in front of it go last, so the square can be cleared. */
    mesh(material = surfaces.solid) {
      const N = this.p.length / 9,
        near = [],
        last = [];
      for (let i = 0; i < N; i++)
        (this.away?.some((r) => i * 9 >= r[0] && i * 9 < r[1]) ? last : near).push(i);
      const base = near.length * 3,
        sort = (a, k) => {
          const o = new Float32Array(a.length);
          [...near, ...last].forEach((t, i) => {
            for (let j = 0; j < 3 * k; j++) o[i * 3 * k + j] = a[t * 3 * k + j];
          });
          return new T.BufferAttribute(o, k);
        },
        g = new T.BufferGeometry();
      g.setAttribute('position', sort(this.p, 3));
      g.setAttribute('normal', sort(this.n, 3));
      g.setAttribute('color', sort(this.c, 3));
      g.setAttribute('aF', sort(this.f, 2));
      this.p = this.n = this.c = this.f = null;
      const m = new T.Mesh(g, material);
      m.castShadow = m.receiveShadow = true;
      m.base = base;
      return m;
    }
  }
  /* Few sides mean a real edge; many sides mean a round wall. */
  const turned = (g, n) => {
      if (n > 8) return g;
      const o = g.toNonIndexed();
      o.computeVertexNormals();
      return o;
    },
    DOOR = '#4d4741',
    PANE = '#22343f';
  const prism = new T.BufferGeometry();
  prism.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [
        -0.5, 0, 0.5, 0.5, 0, 0.5, 0.5, 1, 0, -0.5, 0, 0.5, 0.5, 1, 0, -0.5, 1, 0, 0.5, 0, -0.5,
        -0.5, 0, -0.5, -0.5, 1, 0, 0.5, 0, -0.5, -0.5, 1, 0, 0.5, 1, 0, -0.5, 0, -0.5, -0.5, 0, 0.5,
        -0.5, 1, 0, 0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 1, 0,
      ],
      3,
    ),
  );
  const arch = new T.BufferGeometry(),
    rim = [
      [-0.5, 0],
      [0.5, 0],
      ...[0, 1, 2, 3, 4].map((i) => [
        Math.cos((i * Math.PI) / 4) / 2,
        0.75 + Math.sin((i * Math.PI) / 4) / 4,
      ]),
    ];
  arch.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      rim.slice(2).flatMap((p, i) => [...rim[0], 0, ...rim[i + 1], 0, ...p, 0]),
      3,
    ),
  );
  const G = {
      hole: arch,
      box: new T.BoxGeometry(1, 1, 1),
      ball: new T.IcosahedronGeometry(1, 5),
      dot: new T.IcosahedronGeometry(1, 3),
      tiny: new T.IcosahedronGeometry(1, 1),
      roof: prism,
    },
    surfaces = makeSurfaces(T, R, land, clock),
    plants = makePlants(T, surfaces, rnd);
  prism.computeVertexNormals();
  arch.computeVertexNormals();
  sc.environment = surfaces.env;
  sc.environmentIntensity = 0.5;
  sc.add(surfaces.sky);
  /* A house: walls, a tiled roof with real eaves, framed windows, a door and a chimney; often a smaller one beside it. */
  function house(b, d, x0, z0, t, win) {
    const c = any(t.w),
      w = t.tall ? 0.33 : 0.42,
      h = t.tall ? 0.6 + rnd() * 0.22 : 0.33 + rnd() * 0.15,
      dp = 0.36,
      f = dp / 2 + 0.004,
      y0 = level(d, x0, z0),
      turn = (rnd() - 0.5) * 0.7,
      m = b.at(x0, y0, z0, turn),
      style = t.roof;
    b.m.copy(m);
    b.floor = y0;
    b.white = t.air === 'snow' ? 1 : 0;
    b.finish = t.brick ? BRICK : PLASTER;
    const cap = (x, z, w, d, h, c) => {
      if (style === 'flat') {
        b.box(w + 0.03, 0.035, d + 0.03, x, h, z, c);
        for (const s of [-1, 1]) {
          b.box(w + 0.03, 0.05, 0.025, x, h + 0.03, z + (s * d) / 2, c);
          b.box(0.025, 0.05, d, x + (s * w) / 2, h + 0.03, z, c);
        }
      } else if (style === 'dome') {
        b.box(w + 0.02, 0.03, d + 0.02, x, h, z, WHITE);
        if (rnd() > 0.5) {
          b.cyl(w * 0.34, w * 0.34, 0.05, 20, x, h + 0.03, z, WHITE);
          b.as = PLASTER;
          b.ball(w * 0.33, x, h + 0.07, z, t.r, 0.92);
          b.as = null;
        }
      } else {
        const rise = (t.tall ? 0.27 : 0.2) * (d / 0.36);
        b.roof(w + 0.07, rise, d + 0.1, x, h, z, t.r);
        b.as = WOOD;
        b.box(w + 0.07, 0.018, d + 0.1, x, h - 0.012, z, '#6f5a48');
        b.as = null;
        /* gable walls close the ends under the tiles */
        b.box(0.045, 0.13, 0.05, x + w * 0.27, h + rise * 0.55, z - d * 0.16, '#a08672');
        b.box(0.055, 0.02, 0.06, x + w * 0.27, h + rise * 0.55 + 0.13, z - d * 0.16, '#6b5a4e');
      }
    };
    b.box(w + 0.02, 0.32, dp + 0.02, 0, -0.3, 0, '#8f8371');
    b.box(w, h + 0.1, dp, 0, -0.1, 0, c);
    if (style === 'step') {
      b.roof(dp * 0.96, 0.24, w - 0.02, 0, h, 0, t.r, Math.PI / 2);
      for (const z of [dp / 2 - 0.02, -dp / 2 + 0.02])
        for (let i = 0; i < 5; i++) b.box(w - i * 0.078, 0.062, 0.04, 0, h + i * 0.062, z, c);
    } else cap(0, 0, w, dp, h, c);
    if (rnd() > 0.45 && !t.tall) {
      const s = rnd() > 0.5 ? 1 : -1,
        c2 = any(t.w),
        h2 = h * 0.72;
      b.box(0.2, h2 + 0.1, 0.26, s * (w / 2 + 0.08), -0.1, -0.03, c2);
      cap(s * (w / 2 + 0.08), -0.03, 0.2, 0.26, h2, c2);
      b.box(0.07, 0.075, 0.012, s * (w / 2 + 0.09), h2 * 0.45, 0.1, PANE);
      b.box(0.09, 0.012, 0.02, s * (w / 2 + 0.09), h2 * 0.45 - 0.012, 0.106, WHITE);
    }
    const pane = (x, y, z, r = 0) => {
      const p = V(x, y, z).applyMatrix4(m);
      win.push([p.x, p.y, p.z, turn + r]);
      b.as = WOOD;
      const o = b.at(x, y - 0.012, z - Math.cos(r) * 0.003 - 0.0, r);
      b.put(G.box, o.multiply(b.at(0, 0.055, -0.004, 0, 0.098, 0.122, 0.01)), WHITE);
      if (t.shutter)
        for (const s of [-1, 1])
          b.put(
            G.box,
            b.at(x, y, z, r).multiply(b.at(s * 0.062, 0.045, 0.004, 0, 0.03, 0.108, 0.01)),
            t.shutter,
          );
      b.as = null;
    };
    const rows = [];
    for (let y = 0.13; y < h - 0.1; y += 0.19) rows.push(y);
    for (const y of rows) for (const s of [-1, 1]) pane(s * w * 0.27, y, f);
    if (Math.abs(turn) > 0.12) {
      const s = turn > 0 ? -1 : 1;
      for (const y of rows) pane(s * (w / 2 + 0.004), y, -0.02, (s * Math.PI) / 2);
    }
    b.as = WOOD;
    b.box(0.085, 0.15, 0.014, 0, 0, f, t.door ?? '#5d4334');
    b.as = null;
    b.box(0.12, 0.018, 0.06, 0, 0, f + 0.02, '#9a8f7e');
    if (t.balcony) {
      b.as = WOOD;
      b.box(0.13, 0.13, 0.08, 0, 0.26, dp / 2 + 0.03, any(['#2f7f5f', '#b5372c', '#2d5f9a']));
      b.as = null;
    }
    if (t.beam && rnd() > 0.3) {
      b.as = WOOD;
      for (const s of [-1, 0, 1]) b.box(0.018, h, 0.012, s * w * 0.48, 0, f, '#5a3d2c');
      b.box(w, 0.018, 0.012, 0, h * 0.55, f, '#5a3d2c');
      b.box(w, 0.018, 0.012, 0, h - 0.02, f, '#5a3d2c');
      b.as = null;
    }
    if (t.trim) for (const s of [-1, 1]) b.box(0.03, h, 0.03, s * w * 0.49, 0, dp * 0.49, WHITE);
    b.m.identity();
    b.floor = b.white = 0;
    b.finish = ASHLAR;
  }
  /* The plants of each country: its own trees where the layout puts them, then groves and bushes on open ground. */
  const LEAF = {
      pine: ['#2f5638', '#294c33', '#3a5f3a'],
      snowpine: ['#7f978a', '#75907f', '#889c90'],
      birch: ['#7f9a3f', '#94a144', '#a59a3c'],
      cypress: ['#2f4f30', '#365434'],
      poplar: ['#5c7f35', '#6b8a3a'],
      palm: ['#587f3a', '#4d7436'],
      olive: ['#74825a', '#69784f', '#7f8a66'],
      orange: ['#39662c', '#437030'],
      round: ['#4f7a34', '#5d8638', '#456e33', '#6d8c3b'],
      bush: ['#51713a', '#62793d', '#466434'],
      grass: ['#7d8f45'],
    },
    GREEN = Object.fromEntries(
      Object.entries(LEAF).map(([k, v]) => [k, v.map((c) => new T.Color(c))]),
    );
  const plant = (d, kind, x, z, s, tint) => {
    const y = level(d, x, z),
      o = ((d.plants ??= {})[kind] ??= { m: [], c: [] }),
      q = new T.Quaternion().setFromAxisAngle(V(0, 1, 0), rnd() * TAU),
      c = (tint ? new T.Color(tint) : any(GREEN[kind]).clone()).multiplyScalar(0.86 + rnd() * 0.3);
    if (kind === 'grass') c.copy(d.lush).multiplyScalar(1.05 + rnd() * 0.75);
    o.m.push(
      ...new T.Matrix4().compose(
        V(d.x + x, y - 0.01, d.y + z),
        q,
        V(s, s * (0.9 + rnd() * 0.25), s),
      ).elements,
    );
    o.c.push(c.r, c.g, c.b);
    if (kind !== 'grass' && kind !== 'flower')
      land.shade(d.x + x, d.y + z, (kind === 'bush' ? 0.16 : 0.27) * s, 0.5);
  };
  /* Nothing tall grows in front of the office and the umbrella, where the visitor looks in. */
  const inView = (d, x, z) =>
    d.spots
      .slice(0, 2)
      .some(
        (q) => Math.abs(x - q[0]) < 0.62 + (z - q[1]) * 0.3 && z > q[1] - 0.5 && z < q[1] + 2.6,
      ) ||
    (Math.abs(x - d.lm[0]) < 1.25 && z > d.lm[1] && z < d.lm[1] + 3.9);
  const tree = (d, x, z) => !inView(d, x, z) && plant(d, d.t.tree, x, z, 1.05 + rnd() * 0.5);
  function wood(d) {
    const area = (d.bb[2] - d.bb[0]) * (d.bb[3] - d.bb[1]),
      open = (x, z, m) =>
        wild(d, x, z, m) &&
        !d.plots.some(
          (q) => Math.abs(q[0] - x) < q[2] / 2 + 0.12 && Math.abs(q[1] - z) < q[3] / 2 + 0.12,
        );
    for (const [x, z] of d.trees)
      if (level(d, x, z) < 1.1 && land.slope(d.x + x, d.y + z) < 1.3) tree(d, x, z);
    for (let g = 0; g < area * 9; g++) {
      const x = lerp(d.bb[0], d.bb[2], rnd()),
        z = lerp(d.bb[1], d.bb[3], rnd()),
        grove = noise((d.x + x) * 0.9 + 40, (d.y + z) * 0.9);
      if (
        !open(x, z, 0.14) ||
        land.slope(d.x + x, d.y + z) > 1.1 ||
        level(d, x, z) > 0.95 ||
        level(d, x, z) < -0.24
      )
        continue;
      if (grove > 0.6 && rnd() < 0.55 && !inView(d, x, z))
        plant(d, rnd() < 0.82 ? d.t.tree : (d.t.tree2 ?? d.t.tree), x, z, 0.85 + rnd() * 0.55);
      else if (rnd() < 0.12 && d.t.air !== 'snow') plant(d, 'bush', x, z, 0.7 + rnd() * 0.8);
    }
    if (d.t.air !== 'snow')
      for (let g = 0; g < area * 34; g++) {
        const x = lerp(d.bb[0], d.bb[2], rnd()),
          z = lerp(d.bb[1], d.bb[3], rnd()),
          y = level(d, x, z);
        if (
          home(d, x, z) &&
          y > -0.2 &&
          y < 0.6 &&
          land.slope(d.x + x, d.y + z) < 0.7 &&
          offWay(d, x, z) > 0.17 &&
          !d.spots.some((q) => Math.abs(x - q[0]) < 0.52 && Math.abs(z - q[1]) < 0.38) &&
          land.edge(d.x + x, d.y + z) > 0.2 &&
          !d.solid.some((q) => Math.hypot(d.x + x - q[0], d.y + z - q[1]) < q[2]) &&
          !d.plots.some((q) => Math.abs(q[0] - x) < q[2] / 2 && Math.abs(q[1] - z) < q[3] / 2) &&
          noise((d.x + x) * 2.2, (d.y + z) * 2.2 + 9) > 0.36
        )
          plant(d, 'grass', x, z, 0.75 + rnd() * 0.7);
      }
  }
  function extra(b, d, x, z, t) {
    const e = t.extra,
      y = level(d, x, z);
    b.m.makeTranslation(0, y, 0);
    b.floor = -9;
    b.as = CLOTH;
    const beds = {
      tulip: ['#e0382c', '#f5c230', '#e56aa0', '#f4efe2'],
      lavender: ['#8a6fd0', '#7d62c4', '#9179d4', '#8468c9'],
    }[e];
    if (beds)
      for (let i = 0; i < 4; i++)
        for (let k = 0; k < 8; k++)
          plant(d, 'flower', x - 0.3 + k * 0.085, z - 0.18 + i * 0.12, 0.95 + rnd() * 0.3, beds[i]);
    else if (e === 'rose')
      for (let i = 0; i < 14; i++)
        plant(
          d,
          'flower',
          x + (rnd() - 0.5) * 0.5,
          z + (rnd() - 0.5) * 0.4,
          1.1 + rnd() * 0.4,
          any(['#d23f6c', '#e88aa3', '#f3d9dc']),
        );
    else if (e === 'sheep')
      for (let i = 0; i < 2; i++) {
        const u = x + (rnd() - 0.5) * 0.4,
          v = z + (rnd() - 0.5) * 0.3;
        b.ball(0.085, u, 0.1, v, WHITE, 0.85);
        b.ball(0.04, u + 0.09, 0.12, v, DARK, 1);
      }
    b.as = null;
    b.floor = 0;
    b.m.identity();
    if (e === 'lake' || !e) tree(d, x, z);
  }

  const sea = new T.Mesh(new T.PlaneGeometry(700, 700), surfaces.sea);
  sea.rotation.x = -Math.PI / 2;
  sea.position.y = SEA;
  sea.receiveShadow = true;
  sc.add(sea);
  /* What grows by itself in each part of Europe. */
  const LUSH = {
    north: '#7f9a78',
    west: '#6d8b42',
    alp: '#5c8544',
    south: '#8f8a4a',
    east: '#8a9148',
  };
  const spins = [],
    icons = [],
    iconMat = new T.MeshLambertMaterial({
      color: '#ffbd7a',
      emissive: '#ffbd7a',
      emissiveIntensity: 0.35,
    });
  /* A small person in simple clothes: coat, legs and arms take shades of one colour; the head, of another. */
  function people() {
    const join = (parts) => {
      const p = [],
        n = [],
        c = [];
      for (const [g, k, m] of parts) {
        const q = (g.index ? g.toNonIndexed() : g).applyMatrix4(m ?? new T.Matrix4());
        p.push(...q.attributes.position.array);
        n.push(...q.attributes.normal.array);
        for (let i = 0; i < q.attributes.position.count; i++) c.push(k, k, k);
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
      g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
      return g;
    };
    const at = (x, y, z, rx = 0, rz = 0) =>
        new T.Matrix4()
          .makeRotationX(rx)
          .multiply(new T.Matrix4().makeRotationZ(rz))
          .setPosition(x, y, z),
      ball = (r, a, b, c = 0) => new T.SphereGeometry(r, a, b, 0, TAU, 0, c || Math.PI);
    return [
      join([
        [new T.CylinderGeometry(0.019, 0.015, 0.13, 6), 0.3, at(-0.021, -0.055, 0.012, -0.12)],
        [new T.CylinderGeometry(0.019, 0.015, 0.13, 6), 0.26, at(0.021, -0.055, -0.008, 0.12)],
        [new T.CylinderGeometry(0.036, 0.046, 0.115, 9), 1, at(0, 0.055, 0)],
        [ball(0.0365, 9, 5, 1.6), 1.05, at(0, 0.112, 0)],
        [
          new T.CylinderGeometry(0.0125, 0.0115, 0.115, 5),
          0.86,
          at(-0.047, 0.058, 0.006, -0.15, -0.16),
        ],
        [
          new T.CylinderGeometry(0.0125, 0.0115, 0.115, 5),
          0.86,
          at(0.047, 0.058, -0.004, 0.15, 0.16),
        ],
      ]),
      join([
        [ball(0.0335, 9, 6), 1],
        [ball(0.0365, 9, 4, 1.42), 0.14, at(0, 0.003, -0.003, -0.55)],
        [new T.CylinderGeometry(0.013, 0.015, 0.03, 6), 0.8, at(0, -0.036, 0)],
      ]),
    ];
  }
  const HM = new T.Matrix4();
  const lit = [],
    [bodyG, headG] = people(),
    folkMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
  /* Exposed employees carry their own light when evening comes. */
  const eveU = { value: 0 };
  folkMat.onBeforeCompile = (s) => {
    s.uniforms.uEve = eveU;
    s.fragmentShader = ('uniform float uEve;\n' + s.fragmentShader).replace(
      '#include <emissivemap_fragment>',
      'if(vColor.b>1.05)totalEmissiveRadiance+=vec3(.07,.5,.85)*(.2+uEve*1.05);',
    );
  };
  /* The big umbrella of the safety net, the same in every country. */
  const shades = (() => {
    const b = new Build();
    b.floor = -9;
    b.as = WOOD;
    b.cyl(0.018, 0.022, 0.98, 10, 0, 0, 0, '#7a5a3e');
    b.as = PLASTER;
    b.cyl(0.13, 0.15, 0.04, 16, 0, 0, 0, '#8f8778');
    b.as = CLOTH;
    /* eight panels that sag between the ribs, with a short valance */
    for (let i = 0; i < 16; i++) {
      const c = Math.floor(i / 2) % 2 ? '#e6e0d2' : '#2c5f7d',
        at = (k, r, y) => [Math.cos((k / 16) * TAU) * r, y, Math.sin((k / 16) * TAU) * r],
        R0 = (k) => (k % 2 ? 0.5 : 0.53);
      b.tri(at(i + 1, R0(i + 1) * 0.5, 0.95), at(i, R0(i) * 0.5, 0.95), [0, 1.06, 0], c);
      for (const T3 of [
        [at(i, R0(i), 0.76), at(i, R0(i) * 0.5, 0.95), at(i + 1, R0(i + 1) * 0.5, 0.95)],
        [at(i, R0(i), 0.76), at(i + 1, R0(i + 1) * 0.5, 0.95), at(i + 1, R0(i + 1), 0.76)],
        [at(i, R0(i), 0.76), at(i + 1, R0(i + 1), 0.76), at(i + 1, R0(i + 1), 0.7)],
        [at(i, R0(i), 0.76), at(i + 1, R0(i + 1), 0.7), at(i, R0(i), 0.7)],
      ])
        b.tri(...T3, c);
    }
    b.ball(0.028, 0, 1.05, 0, GOLD, 1);
    const m = new T.InstancedMesh(b.mesh().geometry, surfaces.solid, 27);
    m.frustumCulled = false;
    m.castShadow = m.receiveShadow = true;
    sc.add(m);
    return m;
  })();
  /* It is taken away while it would stand in front of what is being shown. */
  const shade = (d, on1) => {
    shades.setMatrixAt(
      D.indexOf(d),
      new T.Matrix4()
        .makeScale(...(on1 ? [1, 1, 1] : [0, 0, 0]))
        .setPosition(d.x + d.spots[1][0], level(d, ...d.spots[1]), d.y + d.spots[1][1]),
    );
    shades.instanceMatrix.needsUpdate = true;
  };
  for (const d of D) shade(d, true);
  let noShade = null;
  let made = 0;
  for (const d of D) {
    const t = d.t,
      shapes = d.shape.map((p) => {
        const s = new T.Shape();
        for (let i = 0; i < p.length; i += 2) s[i ? 'lineTo' : 'moveTo'](p[i], -p[i + 1]);
        return s;
      }),
      grp = new T.Group();
    grp.position.set(d.x, 0, d.y);
    d.screens = [];
    const x1 = (i) => d.spots[i][0];
    sc.add(grp);
    d.g = grp;
    const snow = t.air === 'snow';
    /* The ground: the country's own colour, closer to that of real grass and earth. */
    d.lush = new T.Color(t.g).lerp(new T.Color(t.lush ?? LUSH[t.sky]), snow ? 0.75 : 0.62);
    const g0 = land.mesh(T, d),
      n0 = g0.attributes.position.count,
      col = new Float32Array(n0 * 3),
      ak = new Float32Array(n0 * 2),
      arid = t.arid ?? { south: 0.75, east: 0.35, west: 0.15, alp: 0.05, north: 0 }[t.sky];
    for (let i = 0; i < n0; i++) {
      d.lush.toArray(col, i * 3);
      ak[i * 2] = snow ? 1 : 0;
      ak[i * 2 + 1] = arid;
    }
    g0.setAttribute('color', new T.BufferAttribute(col, 3));
    g0.setAttribute('aK', new T.BufferAttribute(ak, 2));
    d.ground = new T.Mesh(g0, surfaces.ground);
    d.ground.receiveShadow = d.ground.castShadow = true;
    grp.add(d.ground);
    /* Lift Europe raises a plain slab of each country, so that heights stay easy to compare. */
    const slab = new T.ExtrudeGeometry(shapes, { depth: 0.5, bevelEnabled: false });
    slab.rotateX(-Math.PI / 2);
    slab.translate(0, -0.5, 0);
    d.slab = new T.Mesh(
      slab,
      new T.MeshLambertMaterial({ color: d.lush.clone().multiplyScalar(1.5) }),
    );
    d.slab.visible = false;
    grp.add(d.slab);
    const b = new Build();
    d.shapes = shapes;
    b.m.makeTranslation(d.lm[0], 0, d.lm[1]).multiply(new T.Matrix4().makeScale(d.k, d.k, d.k));
    b.floor = -9;
    b.white = snow ? 1 : 0;
    /* The paved square around the landmark, with a step at its edge. */
    b.cyl(1.38, 1.4, 0.05, 48, 0, -0.03, 0, '#a99c86');
    b.cyl(1.25, 1.25, 0.05, 48, 0, -0.012, 0, '#c9bda5');
    b.white = 0;
    b.floor = 0.03;
    const mark0 = b.p.length,
      r = t.land(b);
    b.away = [[mark0, b.p.length]];
    /* how high it stands, for the camera of the last step */
    d.high = (r?.spin ? 2.9 : 0) || 1;
    for (let i = mark0 + 1; i < b.p.length; i += 3) d.high = Math.max(d.high, b.p[i]);
    const front = (x, z, f) => {
      const n = b.p.length;
      f();
      const u = x - d.lm[0],
        w = z - d.lm[1];
      if (Math.abs(u) < 2.2 && w > -1.7 && w < 3.6) b.away.push([n, b.p.length]);
    };
    b.m.identity();
    b.floor = b.white = 0;
    b.as = null;
    if (r?.spin) {
      const k = new Build(PLASTER);
      r.spin.make(k);
      const m = k.mesh();
      m.position.set(
        d.lm[0] + r.spin.at[0] * d.k,
        r.spin.at[1] * d.k,
        d.lm[1] + r.spin.at[2] * d.k,
      );
      m.scale.setScalar(d.k);
      grp.add(m);
      d.spin = m;
      if (r.spin.hang) {
        const { n, r: R1, make } = r.spin.hang,
          q = new Build(PLASTER);
        make(q);
        const one = q.mesh(),
          h = new T.InstancedMesh(one.geometry, surfaces.solid, n);
        h.castShadow = h.receiveShadow = true;
        h.frustumCulled = false;
        m.add(h);
        m.hang = (a) => {
          for (let i = 0; i < n; i++) {
            const u = (i / n) * TAU;
            h.setMatrixAt(
              i,
              HM.makeRotationZ(-a).setPosition(Math.cos(u) * R1, Math.sin(u) * R1, 0),
            );
          }
          h.instanceMatrix.needsUpdate = true;
        };
        m.hang(0);
      }
      spins.push([m, r.spin.speed, d]);
    }
    const win = [];
    for (const [x, z] of d.houses) front(x, z, () => house(b, d, x, z, t, win));
    wood(d);
    if (t.extra) d.trees.forEach(([x, z], i) => i % 4 === 0 && extra(b, d, x, z, t));
    /* Lit windows: the exposed share of this country's windows, rounded. */
    d.win = win.length;
    d.lit = Math.round((win.length * d.pct) / 100);
    for (let i = win.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [win[i], win[j]] = [win[j], win[i]];
    }
    b.as = GLASS;
    win.forEach(([x, y, z, r], i) =>
      i < d.lit
        ? lit.push([x + d.x, y + 0.045, z + d.y, r])
        : front(x, z - 0.21, () => b.box(0.076, 0.095, 0.008, x, y, z, PANE, r)),
    );
    b.as = null;
    /* Jobs: a small glass office with its screens on. Safety net: a big umbrella. */
    const place1 = (i, f) => {
      const [x, z] = d.spots[i],
        n0 = b.p.length;
      b.m.makeTranslation(x, level(d, x, z), z);
      b.floor = -9;
      f();
      b.m.identity();
      b.as = null;
      if (Math.abs(x - d.lm[0]) < 2.2 && z - d.lm[1] > -1.7) b.away.push([n0, b.p.length]);
    };
    place1(0, () => {
      b.finish = PLASTER;
      b.box(0.94, 0.3, 0.6, 0, -0.28, 0.02, '#b9b2a4');
      b.box(0.8, 0.045, 0.46, 0, 0.42, 0, '#e9e6de');
      b.box(0.86, 0.02, 0.52, 0, 0.455, 0, '#4a555c');
      b.as = WOOD;
      b.box(0.8, 0.4, 0.02, 0, 0.02, -0.22, '#9a7452');
      b.as = METAL;
      for (const u of [-0.39, -0.13, 0.13, 0.39])
        b.box(0.014, 0.4, 0.014, u, 0.02, 0.22, '#59636a');
      for (const u of [-0.39, 0.39]) b.box(0.014, 0.4, 0.014, u, 0.02, -0.21, '#59636a');
      for (const u of [-0.26, 0, 0.26]) {
        b.as = WOOD;
        b.box(0.2, 0.012, 0.12, u, 0.13, 0.03, '#d8c3a0');
        b.box(0.012, 0.11, 0.1, u - 0.09, 0.02, 0.03, '#b89c74');
        b.box(0.012, 0.11, 0.1, u + 0.09, 0.02, 0.03, '#b89c74');
        b.as = PLASTER;
        b.box(0.125, 0.082, 0.008, u, 0.165, -0.004, '#1b242a');
        b.box(0.02, 0.03, 0.02, u, 0.14, -0.012, '#1b242a');
        d.screens.push([x1(0) + u, level(d, ...d.spots[0]) + 0.206, d.spots[0][1] + 0.002]);
      }
      b.finish = ASHLAR;
    });
    grp.add((d.mesh = b.mesh()));
    /* Twenty people per country; those in ice blue stand for exposed employees. */
    d.folk = [];
    const n = Math.round(d.pct / 5);
    for (let g = 0; d.folk.length < 20 && g < 3000; g++) {
      const x = lerp(d.bb[0], d.bb[2], rnd()),
        z = lerp(d.bb[1], d.bb[3], rnd());
      if (
        ![0, 1, 2, 3].every((a) =>
          d.shape.some((p) =>
            inside(p, x + Math.cos(a * 1.57) * 0.4, z + Math.sin(a * 1.57) * 0.4),
          ),
        ) ||
        d.solid.some((s) => Math.hypot(x + d.x - s[0], z + d.y - s[1]) < s[2] + 0.42)
      )
        continue;
      d.folk.push({
        x,
        z,
        r: 0.16 + rnd() * 0.2,
        a: rnd() * TAU,
        s: (rnd() > 0.5 ? 1 : -1) * (0.5 + rnd() * 0.7),
      });
    }
    d.folk.forEach((f, i) => {
      f.c =
        i < n
          ? new T.Color('#7ddeff').multiplyScalar(1.5)
          : mute(
              any(['#efe7d6', '#d9c7a4', '#7c3f34', '#3f5468', '#8c8f6a', '#5a4a40', '#b98a4e']),
            );
      f.h = mute(any(['#f1cfae', '#c99770', '#8a5a3c', '#e6b890']));
    });
    for (const p of d.points) {
      const m = new T.Mesh(new T.OctahedronGeometry(0.085), iconMat);
      p.y = land.at(p.x, p.z);
      m.position.set(p.x, p.y + (p.tab ? 1.25 : 0.75), p.z);
      sc.add(m);
      p.o = m;
      icons.push(p);
    }
    if (++made % 2 === 0) {
      $('wb').style.transform = `scaleX(${0.3 + (made / 27) * 0.62})`;
      await tick();
    }
  }
  const M = new T.Matrix4(),
    glow = new T.InstancedMesh(
      new T.BoxGeometry(0.08, 0.1, 0.01),
      new T.MeshBasicMaterial({ color: '#7ddeff' }),
      lit.length + 81,
    ),
    ICE0 = new T.Color('#7ddeff');
  lit.forEach((p, i) => glow.setMatrixAt(i, M.makeRotationY(p[3]).setPosition(p[0], p[1], p[2])));
  /* The screens in the office of every country. */
  D.flatMap((d) => d.screens.map((q) => [q[0] + d.x, q[1], q[2] + d.y])).forEach((p, i) =>
    glow.setMatrixAt(lit.length + i, M.makeScale(1.4, 0.72, 0.4).setPosition(...p)),
  );
  /* Their light on the ground, seen when evening falls. */
  const pool = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { k: { value: 0 } },
      vertexShader:
        'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying vec2 vU;uniform float k;void main(){float r=length(vU-.5)*2.;gl_FragColor=vec4(vec3(.2,.72,1.)*pow(max(0.,1.-r),2.)*k,1.);}',
    }),
    lit.length,
  );
  lit.forEach((p, i) => {
    const x = p[0] + Math.sin(p[3]) * 0.14,
      z = p[2] + Math.cos(p[3]) * 0.14;
    pool.setMatrixAt(i, M.makeScale(0.62, 1, 0.5).setPosition(x, land.at(x, z) + 0.035, z));
  });
  pool.frustumCulled = false;
  sc.add(pool);
  glow.frustumCulled = false;
  sc.add(glow);
  const bodies = new T.InstancedMesh(bodyG, folkMat, 540),
    heads = new T.InstancedMesh(headG, folkMat, 540);
  bodies.castShadow = true;
  for (const m of [bodies, heads]) {
    m.frustumCulled = false;
    m.count = 0;
    m.setColorAt(0, new T.Color());
    sc.add(m);
  }
  let crowd = '';
  const FOLK = V(0.82, 0.82, 0.82);
  /* The traveller, the one warm figure, with a ring of light on the ground: a long coat, a hat, a scarf and a rucksack. */
  const who = new T.Group(),
    WARM = '#ffbd7a',
    dressed = (c, glow1 = 0) =>
      new T.MeshStandardMaterial({
        color: c,
        roughness: 0.85,
        emissive: c,
        emissiveIntensity: glow1,
      }),
    mk = (g, m, x, y, z, rx = 0) => {
      const o = new T.Mesh(g, m);
      o.position.set(x, y, z);
      o.rotation.x = rx;
      o.castShadow = true;
      who.add(o);
      return o;
    },
    lathe = (p, n = 24) =>
      new T.LatheGeometry(
        p.map((q) => new T.Vector2(...q)),
        n,
      );
  {
    const coat = dressed('#f2a04e', 0.34),
      dark = dressed('#33251d'),
      felt = dressed('#7a4a26', 0.08),
      pack = dressed('#5d6b52');
    mk(
      lathe([
        [0.001, 0.42],
        [0.036, 0.418],
        [0.062, 0.395],
        [0.071, 0.34],
        [0.075, 0.26],
        [0.098, 0.13],
        [0.104, 0.115],
        [0.09, 0.118],
      ]),
      coat,
      0,
      0,
      0,
    );
    mk(
      lathe([
        [0.078, 0.262],
        [0.082, 0.254],
        [0.08, 0.243],
        [0.077, 0.24],
      ]),
      dark,
      0,
      0,
      0,
    );
    mk(new T.SphereGeometry(0.052, 18, 14), dressed('#e3b08c'), 0, 0.468, 0.004);
    mk(
      lathe([
        [0.001, 0.548],
        [0.034, 0.545],
        [0.047, 0.53],
        [0.053, 0.495],
        [0.092, 0.484],
        [0.094, 0.478],
        [0.05, 0.484],
      ]),
      felt,
      0,
      0,
      0,
      0,
    );
    mk(new T.TorusGeometry(0.047, 0.018, 8, 20), dressed('#8f2f2a'), 0, 0.424, 0, Math.PI / 2);
    mk(new T.BoxGeometry(0.105, 0.125, 0.06), pack, 0, 0.315, -0.092);
    mk(
      new T.CylinderGeometry(0.02, 0.02, 0.12, 10).rotateZ(Math.PI / 2),
      dressed('#b8a888'),
      0,
      0.392,
      -0.092,
    );
  }
  const arms = [-1, 1].map((s) => {
      const g = new T.CylinderGeometry(0.021, 0.018, 0.17, 8);
      g.translate(0, -0.075, 0);
      const m = mk(g, dressed('#e08f3f', 0.3), s * 0.078, 0.385, 0);
      m.rotation.z = s * 0.2;
      return m;
    }),
    scarf = mk(
      new T.BoxGeometry(0.03, 0.12, 0.012).translate(0, -0.06, 0),
      dressed('#8f2f2a'),
      -0.04,
      0.42,
      -0.045,
      0.45,
    ),
    feet = [-1, 1].map((s) => {
      const g = new T.CylinderGeometry(0.021, 0.019, 0.15, 8);
      g.translate(0, -0.07, 0);
      return mk(g, dressed('#33251d'), s * 0.034, 0.155, 0);
    });
  /* The balloon that carries the traveller between countries. */
  const kite = new T.Group();
  {
    const gores = 16,
      line = [
        [0.09, 1.02],
        [0.2, 1.16],
        [0.4, 1.42],
        [0.56, 1.7],
        [0.62, 1.98],
        [0.57, 2.26],
        [0.41, 2.48],
        [0.2, 2.6],
        [0.001, 2.63],
      ],
      g = lathe(line, gores * 3),
      a = g.attributes.position,
      c = new Float32Array(a.count * 3),
      A = new T.Color('#f0a052'),
      B = new T.Color('#f7efe0');
    for (let i = 0; i < a.count; i++) {
      const x = a.getX(i),
        z = a.getZ(i),
        t = (Math.atan2(z, x) / TAU + 1) * gores,
        k = 1 + 0.035 * Math.abs(Math.sin(t * Math.PI));
      a.setX(i, x * k);
      a.setZ(i, z * k);
    }
    const q = g.toNonIndexed(),
      b = q.attributes.position,
      col = new Float32Array(b.count * 3);
    for (let i = 0; i < b.count; i += 3) {
      const x = (b.getX(i) + b.getX(i + 1) + b.getX(i + 2)) / 3,
        z = (b.getZ(i) + b.getZ(i + 1) + b.getZ(i + 2)) / 3,
        y = (b.getY(i) + b.getY(i + 1) + b.getY(i + 2)) / 3,
        n = Math.floor((Math.atan2(z, x) / TAU + 1) * gores) % 2,
        k = y > 1.86 && y < 2.12 ? B : n ? A : B;
      for (let j = 0; j < 3; j++) k.toArray(col, (i + j) * 3);
    }
    void c;
    q.setAttribute('color', new T.BufferAttribute(col, 3));
    const skin = new T.Mesh(
      q,
      new T.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.7,
        side: T.DoubleSide,
        emissive: '#ff9a4a',
        emissiveIntensity: 0.07,
      }),
    );
    skin.castShadow = true;
    kite.add(skin);
    const k = new Build(WOOD);
    k.as = WOOD;
    k.cyl(0.13, 0.11, 0.13, 16, 0, 0.03, 0, '#8a6038');
    k.ring(0.13, 0.012, [0, 0.16, 0], '#5f4026');
    for (let i = 0; i < 8; i++) {
      const u = (i * TAU) / 8;
      k.rod(
        [Math.cos(u) * 0.125, 0.15, Math.sin(u) * 0.125],
        [Math.cos(u) * 0.12, 1.05, Math.sin(u) * 0.12],
        0.0035,
        '#4a3b2e',
      );
    }
    kite.add(k.mesh());
  }
  who.add(kite);
  /* Behind a house or a tree, the outline of the traveller still shows. */
  const ghosts = [];
  {
    const g = new T.MeshBasicMaterial({
      color: WARM,
      transparent: true,
      opacity: 0.5,
      depthFunc: T.GreaterDepth,
      depthWrite: false,
    });
    for (const [q, y] of [
      [new T.ConeGeometry(0.1, 0.36, 12), 0.24],
      [new T.SphereGeometry(0.055, 12, 8), 0.47],
    ]) {
      const m = new T.Mesh(q, g);
      m.position.y = y;
      who.add(m);
      ghosts.push(m);
    }
  }
  sc.add(who);
  const flatRing = (a, b, o) => {
      const m = new T.Mesh(
        new T.RingGeometry(a, b, 40),
        new T.MeshBasicMaterial({ color: WARM, transparent: true, opacity: o, depthWrite: false }),
      );
      m.rotation.x = -Math.PI / 2;
      sc.add(m);
      return m;
    },
    halo = flatRing(0.2, 0.225, 0.9),
    aura = flatRing(0.02, 0.42, 0.16),
    mark = flatRing(0.16, 0.21, 0.9);
  /* Snow */
  const NS = 260,
    flakes = new Float32Array(NS * 3).map(() => Math.random()),
    fg = new T.BufferGeometry();
  fg.setAttribute('position', new T.BufferAttribute(new Float32Array(NS * 3), 3));
  const snow = new T.Points(
    fg,
    new T.PointsMaterial({
      color: '#fff',
      size: 0.05,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    }),
  );
  snow.frustumCulled = false;
  sc.add(snow);
  /* ---------- Light ----------
     Late afternoon everywhere, cooler to the north and drier to the south. The story of each country changes the hour:
     evening for the share of exposed jobs, rain for the safety net, first sun for the conclusion. */
  const tint = (
      zen,
      hor,
      sunC,
      sunI,
      hemiC,
      hemiI,
      envI,
      deep,
      shoal,
      expo,
      wet = 0,
      cloudy = 1,
    ) => ({
      zen: new T.Color(zen),
      hor: new T.Color(hor),
      sunC: new T.Color(sunC),
      sunI,
      hemiC: new T.Color(hemiC),
      hemiI,
      envI,
      deep: new T.Color(deep),
      shoal: new T.Color(shoal),
      expo,
      wet,
      cloudy,
    }),
    SKY = {
      north: tint(
        '#4d86b0',
        '#c9d3d6',
        '#ffdcb4',
        3.1,
        '#c4dcf5',
        1.0,
        0.5,
        '#0d3a50',
        '#3d8794',
        0.98,
      ),
      west: tint(
        '#3f7fae',
        '#ddcfb4',
        '#ffd2a0',
        3.7,
        '#bfd9f0',
        0.9,
        0.5,
        '#0c3d52',
        '#2f8a8c',
        1.0,
      ),
      alp: tint(
        '#3a7ab0',
        '#d8d2c0',
        '#ffd8aa',
        3.8,
        '#bcd8f2',
        0.9,
        0.5,
        '#0c4152',
        '#2f8f8c',
        1.0,
      ),
      south: tint(
        '#3f86b8',
        '#eccf9f',
        '#ffca8e',
        4.1,
        '#c6daea',
        0.85,
        0.5,
        '#0a4760',
        '#2fa3a2',
        1.0,
      ),
      east: tint(
        '#4480aa',
        '#e6cda4',
        '#ffcf9a',
        3.8,
        '#c2d8ea',
        0.88,
        0.5,
        '#0d3f52',
        '#35908c',
        1.0,
      ),
      night: tint(
        '#07182a',
        '#0f2738',
        '#8fb4e0',
        0.8,
        '#7fa3cc',
        0.75,
        0.16,
        '#0a2a3e',
        '#154a5c',
        1.0,
        0,
        0.2,
      ),
      dusk: tint(
        '#1c3a66',
        '#8a7280',
        '#ffa070',
        0.85,
        '#8ea6d6',
        1.15,
        0.24,
        '#0d2f45',
        '#1f5a68',
        1.12,
        0,
        0.3,
      ),
      rain: tint(
        '#74889a',
        '#a9b7bf',
        '#e2eaf0',
        1.15,
        '#c3d3e0',
        2.0,
        0.42,
        '#21485a',
        '#4c8088',
        1.04,
        1,
        0.2,
      ),
      dawn: tint(
        '#3f7cb6',
        '#f7d2ac',
        '#ffbf80',
        4.6,
        '#c8d6ec',
        0.85,
        0.55,
        '#0c4158',
        '#3a9a98',
        1.04,
        0,
        0.7,
      ),
    },
    light = tint(
      '#3f7fae',
      '#ddcfb4',
      '#ffd2a0',
      3.7,
      '#bfd9f0',
      0.9,
      0.5,
      '#0c3d52',
      '#2f8a8c',
      1.0,
    );
  /* ---------- Scenes ---------- */
  /* Night view: 2,700 lights in one call. They shine over roofs, so none is ever hidden. */
  const lampU = {
      uC: { value: -1 },
      uOff: { value: 0 },
      uT: { value: 0 },
      uS: { value: 1 },
      uP: { value: 1 },
    },
    lamps = (() => {
      const g = new T.BufferGeometry(),
        n = LAMPS.length,
        p = new Float32Array(n * 3),
        a = new Float32Array(n * 2),
        ci = new Float32Array(n);
      LAMPS.sort((x, y) => x.on - y.on).forEach((l, i) => {
        p.set([l.x, 0.08, l.z], i * 3);
        ci[i] = D.indexOf(l.d);
        const r = Math.random();
        a.set([l.on ? 1 : 0, l.on ? 2.4 + r * 2.1 : 1.1 + r * 1.1], i * 2);
      });
      g.setAttribute('position', new T.BufferAttribute(p, 3));
      g.setAttribute('a', new T.BufferAttribute(a, 2));
      g.setAttribute('ci', new T.BufferAttribute(ci, 1));
      const m = new T.Points(
        g,
        new T.ShaderMaterial({
          uniforms: lampU,
          transparent: true,
          depthTest: false,
          depthWrite: false,
          vertexShader: `attribute vec2 a;attribute float ci;uniform float uT,uS,uP,uC,uOff;varying float vOn,vK;
      void main(){vec4 q=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*q;vOn=a.x;vK=smoothstep(a.y,a.y+.35,uT)*(uC<-.5||abs(ci-uC)<.5?1.:0.)*(1.-a.x*uOff);gl_PointSize=mix(max(.14*uS/-q.z,1.5*uP),max(.3*uS/-q.z,3.4*uP)*3.,a.x);}`,
          fragmentShader: `varying float vOn,vK;void main(){float r=length(gl_PointCoord-.5)*2.,c;vec3 k;if(vOn>.5){float s=1.-smoothstep(.27,.37,r);c=max(s,.55*pow(max(0.,1.-r),2.2));k=mix(vec3(.03,.5,1.15),vec3(.16,.95,1.7),1.-smoothstep(0.,.26,r));}else{c=(1.-smoothstep(.72,1.,r))*.8;k=vec3(.2,.22,.24);}gl_FragColor=vec4(k,c*vK);if(gl_FragColor.a<.01)discard;}`,
        }),
      );
      m.frustumCulled = false;
      m.visible = false;
      m.renderOrder = 5;
      sc.add(m);
      return m;
    })();
  /* Lift Europe: a block under each island, from the surface of the sea to the ground, with a line at every step of the key. */
  const stepU = { value: 1 },
    blockMat = new T.MeshLambertMaterial({ color: '#58b4d8' });
  blockMat.onBeforeCompile = (s) => {
    s.uniforms.uL = stepU;
    s.vertexShader =
      'varying float vH;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvH=(modelMatrix*vec4(position,1.)).y+.55;',
      );
    s.fragmentShader =
      'varying float vH;uniform float uL;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
    float g=vH/uL,w=max(fwidth(g),.0001),near=abs(g-floor(g+.5));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012,.07,.12),(1.-smoothstep(w*.8,w*1.7,near))*step(.5,g));`,
      );
  };
  for (const d of D) {
    const g = new T.ExtrudeGeometry(d.shapes, {
      depth: 0.98,
      bevelEnabled: true,
      bevelSize: 0.14,
      bevelThickness: 0.01,
      bevelSegments: 1,
    });
    g.rotateX(-Math.PI / 2);
    g.translate(0, 0.01, 0);
    const m = new T.Mesh(g, blockMat);
    m.position.set(d.x, SEA, d.y);
    m.visible = false;
    m.castShadow = m.receiveShadow = true;
    m.d = d;
    sc.add(m);
    d.block = m;
    d.rim = d.shape.flatMap((p) => {
      const o = [];
      for (let i = 0; i < p.length; i += 2) o.push([p[i] + d.x, p[i + 1] + d.y]);
      return o;
    });
  }
  /* The steps of a story, acted out where they belong. Places are worked out once for each country. */
  const cast = (d) =>
      (d.cast ??= (() => {
        const cx = d.lm[0],
          cz = d.lm[1] + 1.5 * d.k + 0.35,
          g = [],
          ok = (x, z, m) =>
            home(d, x, z) &&
            land.edge(d.x + x, d.y + z) > 0.16 &&
            !d.solid.some((q) => Math.hypot(d.x + x - q[0], d.y + z - q[1]) < q[2] + m);
        /* one hundred places in front of the landmark, as people stand: near each other, not in lines */
        for (let i = -22; i <= 22; i++)
          for (let j = -14; j <= 22; j++) {
            const x = cx + (i + (j % 2) / 2) * 0.2 + (noise(i * 3.1, j * 2.7) - 0.5) * 0.09,
              z = cz + j * 0.19 + (noise(i * 2.3 + 9, j * 3.3) - 0.5) * 0.08;
            if (ok(x, z, 0.02)) g.push([x, z, Math.hypot((x - cx) * 0.72, z - cz)]);
          }
        const crowd = g.sort((a, b) => a[2] - b[2]).slice(0, 100),
          on = [0];
        while (on.length < lights(d)) {
          let m = -1,
            k = 0;
          crowd.forEach((p, j) => {
            const n =
              Math.min(...on.map((o) => Math.hypot(p[0] - crowd[o][0], p[1] - crowd[o][1]))) -
              p[2] * 0.12;
            if (n > m) {
              m = n;
              k = j;
            }
          });
          on.push(k);
        }
        /* ten people by the umbrella: those with support stand under it */
        const [ux, uz] = d.spots[1],
          n = covered(d),
          rain = [];
        for (let i = 0; i < n; i++) {
          const a = 1.57 + ((i - (n - 1) / 2) * 4.4) / Math.max(n, 3);
          rain.push([ux + Math.cos(a) * 0.29, uz + Math.sin(a) * 0.26]);
        }
        for (const r of [0.85, 1.05, 1.25, 0.72])
          for (let a = 0; a < 26 && rain.length < 10; a++) {
            const u = 1.57 + (a % 2 ? 1 : -1) * Math.ceil(a / 2) * 0.25,
              q = [ux + Math.cos(u) * r, uz + Math.sin(u) * r];
            if (
              ok(...q, 0.06) &&
              !rain.slice(n).some((o) => Math.hypot(o[0] - q[0], o[1] - q[1]) < 0.3)
            )
              rain.push(q);
          }
        return { crowd, on, rain };
      })()),
    floorAt = (d, x, z) =>
      Math.max(
        land.at(d.x + x, d.y + z),
        Math.hypot(x - d.lm[0], z - d.lm[1]) < 1.36 * d.k ? 0.04 * d.k : -9,
      );
  /* Where the camera stands for each step: the side with the clearest view of the subject. */
  frameOf = (d, i) => {
    const h1 = clamp(d.high * 0.92, 1.7, 3),
      [x, z, y, h, el] = [
        [d.lm[0], d.lm[1] + 0.4, 0.4 * h1, 8.9 + 1.9 * h1, 0.33],
        [d.lm[0], d.lm[1] + 1.5 * d.k + 0.3, 0.2, 9.6, 0.62],
        [d.spots[0][0], d.spots[0][1], floorAt(d, ...d.spots[0]) + 0.25, 4.4, 0.3],
        [d.spots[1][0], d.spots[1][1] + 0.2, floorAt(d, ...d.spots[1]) + 0.3, 6.4, 0.42],
        [d.lm[0], d.lm[1] + 0.2, 0.5 * h1, 7.6 + 1.9 * h1, 0.15],
      ][i],
      wish = [0.12, 0, 0.3, -0.25, 0.34][i],
      wide = i === 2 ? 0.32 : 0.24,
      span = innerWidth > innerHeight ? 1.6 : 1,
      blocks = [];
    /* its own houses and trees, and those of the neighbours that could step into the picture */
    for (const o of D) {
      const ox = o.x - d.x,
        oy = o.y - d.y;
      if (Math.hypot(ox, oy) > h + 7) continue;
      for (const q of o.houses) blocks.push([q[0] + ox, q[1] + oy, 0.34, 0.78 + level(o, ...q)]);
      if (i !== 2 || o !== d)
        blocks.push([o.spots[0][0] + ox, o.spots[0][1] + oy, 0.45, 0.48 + level(o, ...o.spots[0])]);
      if (o !== d || i === 2 || i === 3)
        blocks.push([o.lm[0] + ox, o.lm[1] + oy, 1.6 * o.k, o.high * 0.8, 5]);
      for (const [k, p] of Object.entries(o.plants)) {
        if (k === 'grass' || k === 'flower' || k === 'bush') continue;
        for (let j = 0; j < p.m.length; j += 16)
          blocks.push([
            p.m[j + 12] - d.x,
            p.m[j + 14] - d.y,
            wide,
            p.m[j + 13] + 0.72 * p.m[j + 5],
          ]);
      }
    }
    let best = 0,
      rise = el,
      m = 1e9;
    for (const e of i === 0 || i === 4 ? [el] : [el, el + 0.14, el + 0.3])
      for (let a = -0.95; a <= 0.96; a += 0.1) {
        const u = Math.sin(a),
          w = Math.cos(a),
          up = Math.tan(e),
          far = h * Math.cos(e);
        let bad = Math.abs(a - wish) * 1.1 + (e - el) * 4;
        for (const q of blocks) {
          const dx = q[0] - x,
            dz = q[1] - z,
            s = dx * u + dz * w,
            t = Math.abs(dx * w - dz * u);
          if (s < 0.35 || s - q[2] > far) continue;
          /* the closer to the lens, the more it hides */
          const half = [1.1, 1.0, 0.5, 0.75, 0.9][i] * span * Math.max(1 - s / h, 0) + q[2],
            over =
              q[3] - (y - (i === 2 ? 0.1 : 0.3) + (Math.min(s, far) - (i === 3 ? 0.7 : 0)) * up);
          if (t < half && over > 0)
            bad += (0.35 + over) * (1 - (0.5 * t) / half) * (q[4] ?? (i === 2 || i === 3 ? 2 : 1));
        }
        for (let s = 0.6; s < far; s += 0.4)
          if (land.at(d.x + x + u * s, d.y + z + w * s) > y - 0.1 + s * up) bad += 2;
        if (bad < m) {
          m = bad;
          best = a;
          rise = e;
        }
      }
    return { x: d.x + x, z: d.y + z, y, h, el: rise, yaw: best };
  };
  /* Light on the ground around each exposed employee. */
  const auras = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    pool.material,
    16,
  );
  auras.frustumCulled = false;
  auras.visible = false;
  sc.add(auras);
  function perform(dt) {
    const Q1 = S.tale && !S.fly ? S.tale : null,
      i = Q1?.i;
    for (const m of crowd2) m.visible = i > 0 && i < 4;
    auras.visible = i === 1;
    rain.visible = i === 3;
    if (!Q1) return;
    Q1.t += dt;
    const t = S.calm ? 99 : Q1.t,
      d = Q1.d,
      c = cast(d),
      put = (k, x, z, y, s, turn, a, b) => {
        M.makeRotationY(turn)
          .scale(V3.setScalar(Math.max(0.001, s)))
          .setPosition(d.x + x, y + 0.112 * s, d.y + z);
        crowd2[0].setMatrixAt(k, M);
        crowd2[1].setMatrixAt(k, M.setPosition(d.x + x, y + 0.237 * s, d.y + z));
        crowd2[0].setColorAt(k, a);
        crowd2[1].setColorAt(k, b);
      };
    if (i === 1) {
      const n = lights(d);
      crowd2[0].count = crowd2[1].count = c.crowd.length;
      auras.count = n;
      c.crowd.forEach(([x, z], k) => {
        const s = ease(clamp((t - 0.25 - ((k * 37) % 100) / 125) / 0.55, 0, 1)),
          j = c.on.indexOf(k),
          lit1 = j >= 0 && t > 1.35 + (j / n) * 1.5;
        put(
          k,
          x,
          z,
          floorAt(d, x, z) + (s < 1 ? Math.sin(s * Math.PI) * 0.06 : 0),
          0.98 * s,
          ((k * 53) % 100) / 100 - 0.5 + cur.yaw,
          lit1 ? ICE : COATS[(k * 7 + (k >> 3)) % 8],
          lit1 ? ICE : SKIN[(k * 3) % 4],
        );
        if (j >= 0) {
          const g = lit1 ? 0.62 * Math.min(1, (t - 1.35 - (j / n) * 1.5) * 3) : 0.001;
          auras.setMatrixAt(
            j,
            M.makeScale(g, 1, g).setPosition(d.x + x, floorAt(d, x, z) + 0.05, d.y + z),
          );
        }
      });
      auras.instanceMatrix.needsUpdate = true;
    }
    if (i === 2) {
      const [x, z] = d.spots[0],
        y = level(d, x, z) + 0.02;
      crowd2[0].count = crowd2[1].count = 3;
      [-0.26, 0, 0.26].forEach((u, k) =>
        put(
          k,
          x + u + 0.03 * (k - 1),
          z - 0.1,
          y - 0.01,
          1,
          k * 0.2 - 0.2,
          COATS[k * 2 + 1],
          SKIN[k],
        ),
      );
    }
    if (i === 3) {
      const n = covered(d),
        [ux, uz] = d.spots[1],
        f0 = floorAt(d, ux, uz);
      crowd2[0].count = crowd2[1].count = c.rain.length;
      c.rain.forEach(([x, z], k) => {
        const s = ease(clamp((t - 0.3 - k * 0.07) / 0.5, 0, 1)),
          wet = k >= n && t > 1.4;
        put(
          k,
          x,
          z,
          floorAt(d, x, z),
          1.12 * s,
          Math.atan2(ux - x, uz - z) * (k < n ? 0 : 0.25) + cur.yaw,
          wet ? WET : COATS[(k * 7 + (k >> 3)) % 8],
          SKIN[(k * 3) % 4],
        );
      });
      const P = rg.attributes.position.array,
        w = clock.value;
      for (let k = 0; k < DROPS; k++) {
        const q = drops[k],
          x = q[0] * 1.5,
          z = q[2] * 1.5,
          lo = Math.hypot(x, z) < 0.52 ? f0 + 0.8 : f0 - 0.5,
          y = f0 + 3.2 - ((q[1] + w * 1.5) % 1) * 3.7,
          v2 = y < lo ? -9 : y;
        P.set(
          [
            d.x + ux + x,
            v2,
            d.y + uz + z,
            d.x + ux + x + 0.012,
            v2 < 0 && v2 < -5 ? -9 : v2 + 0.12,
            d.y + uz + z,
          ],
          k * 6,
        );
      }
      rg.attributes.position.needsUpdate = true;
    }
    for (const m of crowd2) m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true;
  }
  const V3 = V();
  /* Inside a country. A hundred employees on its square, the exposed ones from the front row on; or ten people and an umbrella. */
  /* All the plants of the countries in view, one mesh for each kind. */
  const woods = {};
  for (const k of new Set(D.flatMap((d) => Object.keys(d.plants)))) {
    sc.add(
      (woods[k] = plants.field(
        k,
        D.reduce((n, d) => n + (d.plants[k]?.c.length ?? 0) / 3, 0),
      )),
    );
    for (const d of D)
      if (d.plants[k]) {
        d.plants[k].m = new Float32Array(d.plants[k].m);
        d.plants[k].c = new Float32Array(d.plants[k].c);
      }
  }
  const sow = (near) => {
    for (const k in woods) {
      const w = woods[k];
      let n = 0;
      for (const d of near) {
        const p = d.plants[k];
        if (!p || (k === 'grass' && Math.hypot(d.x - S.x, d.y - S.z) > 15)) continue;
        w.instanceMatrix.array.set(p.m, n * 16);
        w.instanceColor.array.set(p.c, n * 3);
        n += p.c.length / 3;
      }
      w.count = n;
      /* only what is drawn goes to the graphics chip: a border must not cost a picture */
      for (const [a, z] of [
        [w.instanceMatrix, 16],
        [w.instanceColor, 3],
      ]) {
        a.clearUpdateRanges();
        if (n) a.addUpdateRange(0, n * z);
        a.needsUpdate = true;
      }
    }
  };
  const crowd2 = [bodyG, headG].map((g) => {
      const m = new T.InstancedMesh(g, folkMat, 100);
      m.frustumCulled = false;
      m.visible = false;
      m.castShadow = true;
      m.setColorAt(0, new T.Color());
      sc.add(m);
      return m;
    }),
    ICE = new T.Color('#7ddeff').multiplyScalar(1.5);
  const COATS = [
      '#d9c7a4',
      '#7c3f34',
      '#3f5468',
      '#8c8f6a',
      '#e6dfd0',
      '#5a4a40',
      '#b98a4e',
      '#59696f',
    ].map(mute),
    SKIN = ['#f1cfae', '#c99770', '#8a5a3c', '#e6b890'].map(mute),
    WET = new T.Color('#6d7f8c');
  const brolly = new T.Group();
  {
    const pole = new T.Mesh(
      new T.CylinderGeometry(0.022, 0.022, 1.25, 8),
      new T.MeshLambertMaterial({ color: '#8a6a4a' }),
    );
    pole.position.y = 0.625;
    const p = [],
      c = [],
      A = new T.Color('#2f6a8c'),
      B = new T.Color('#eef2f0');
    for (let i = 0; i < 10; i++)
      for (let j = 0; j < 5; j++) {
        const f = (i, j) => {
            const a = (i / 10) * TAU,
              r = j / 5;
            return [Math.cos(a) * r, Math.sqrt(1 - r * r * 0.96) * 0.42, Math.sin(a) * r];
          },
          k = i % 2 ? A : B;
        for (const q of [
          f(i, j),
          f(i + 1, j + 1),
          f(i, j + 1),
          f(i, j),
          f(i + 1, j),
          f(i + 1, j + 1),
        ]) {
          p.push(...q);
          c.push(k.r, k.g, k.b);
        }
      }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
    g.computeVertexNormals();
    const top = new T.Mesh(
      g,
      new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
    );
    top.position.y = 1;
    pole.castShadow = top.castShadow = true;
    brolly.add(pole, top);
    brolly.top = top;
    brolly.visible = false;
    sc.add(brolly);
  }
  const DROPS = 420,
    drops = Array.from({ length: DROPS }, () => [
      Math.random() * 4.4 - 2.2,
      Math.random(),
      Math.random() * 3 - 1.3,
    ]),
    rg = new T.BufferGeometry();
  rg.setAttribute('position', new T.BufferAttribute(new Float32Array(DROPS * 6), 3));
  const rain = new T.LineSegments(
    rg,
    new T.LineBasicMaterial({ color: '#b9d3e2', transparent: true, opacity: 0.75 }),
  );
  rain.frustumCulled = false;
  rain.visible = false;
  sc.add(rain);
  const GAP = 0.24,
    ROW = 0.29,
    RIM = 1;
  function enactment(d, t) {
    const cx = d.x + d.lm[0],
      cz = d.y + d.lm[1],
      put = (i, x, z, s, y = 0) => {
        M.makeScale(s, s, s);
        M.setPosition(x, 0.04 + 0.12 * s + y, z);
        crowd2[0].setMatrixAt(i, M);
        M.setPosition(x, 0.04 + 0.285 * s + y, z);
        crowd2[1].setMatrixAt(i, M);
      };
    if (scene === 'people') {
      const n = lights(d);
      crowd2[0].count = crowd2[1].count = 100;
      for (let i = 0; i < 100; i++) {
        const r = Math.floor(i / 10),
          c = i % 10,
          x = cx + (c - 4.5) * GAP,
          z = cz + (4.5 - r) * GAP,
          a = i * 2.4,
          s = clamp((t - 0.5 - (((i * 37) % 100) / 100) * 1.1) / 0.9, 0, 1),
          e = ease(s);
        put(
          i,
          lerp(x + Math.cos(a) * 0.9, x, e),
          lerp(z + Math.sin(a) * 0.9, z, e),
          0.95 * Math.min(1, s * 4),
          s < 1 ? Math.abs(Math.sin(s * 12)) * 0.03 : 0,
        );
        const on = i < n && t > 2.8 + (i / n) * 1.4;
        crowd2[0].setColorAt(i, on ? ICE : COATS[(i * 7) % 8]);
        crowd2[1].setColorAt(i, on ? ICE : SKIN[(i * 3) % 4]);
      }
    } else {
      const n = covered(d),
        R = Math.max(0.2, (n * ROW) / 2),
        ux = cx + (n / 2 - 5) * ROW,
        open = ease(clamp((t - 2.2) / 1.1, 0, 1));
      crowd2[0].count = crowd2[1].count = 10;
      for (let i = 0; i < 10; i++) {
        const x = cx + (i - 4.5) * ROW,
          s = clamp((t - 0.4 - i * 0.09) / 0.7, 0, 1);
        put(i, x, cz + lerp(0.7, 0, ease(s)), 1.15 * Math.min(1, s * 4));
        const dry = i < n && t > 2.8;
        crowd2[0].setColorAt(i, dry || t < 1.2 ? COATS[(i * 7) % 8] : WET);
        crowd2[1].setColorAt(i, SKIN[(i * 3) % 4]);
      }
      brolly.visible = n > 0 && t > 1.9;
      brolly.position.set(ux, 0.03, cz - 0.12);
      brolly.top.scale.set(
        Math.max(0.05, R * open),
        lerp(1.6, Math.min(1, R + 0.25), open),
        Math.max(0.05, Math.max(0.42, R) * open),
      );
      rain.visible = t > 1.1;
      const P = rg.attributes.position.array,
        w = clock.value,
        rz = Math.max(0.42, R) * open;
      for (let i = 0; i < DROPS; i++) {
        const q = drops[i],
          x = q[0],
          z = q[2],
          top = 3,
          lo =
            open > 0.5 && ((x + cx - ux) / R) ** 2 + ((z + 0.12) / rz) ** 2 < 1 ? RIM + 0.3 : 0.04,
          y = top - ((q[1] + w * 1.5) % 1) * (top - 0.04),
          v2 = y < lo ? -9 : y;
        P.set([cx + x, v2, cz + z, cx + x, v2 < 0 ? -9 : v2 + 0.13, cz + z], i * 6);
      }
      rg.attributes.position.needsUpdate = true;
    }
    for (const m of crowd2) {
      m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true;
    }
  }
  const pins = D.map((d) => {
    const e = document.createElement('button');
    e.className = 'pin';
    e.tabIndex = -1;
    e.style.visibility = 'hidden';
    e.onclick = () => choose(d);
    $('over').append(e);
    return { d, e };
  });
  turn = (a) => {
    S.yaw = clamp(S.yaw + a, -1.2, 1.2);
    S.refit = true;
    kick();
  };
  let scene = null;
  /* Dress the world for a scene, or put everything back. */
  function dress(n) {
    scene = n;
    const lift = n === 'lift';
    brolly.visible = rain.visible = false;
    const sq = n === 'people' || n === 'rain';
    for (const m of crowd2) m.visible = sq;
    lamps.visible = n === 'night' || n === 'year';
    lampU.uC.value = n === 'year' ? D.indexOf(S.sel) : -1;
    lampU.uOff.value = 0;
    glow.visible = pool.visible = bodies.visible = heads.visible = !n;
    for (const m of Object.values(woods)) m.visible = !lift && !(sq || n === 'night');
    crowd = '';
    for (const d of D) {
      d.block.visible = lift;
      d.mesh.geometry.setDrawRange(0, sq && d === S.sel ? d.mesh.base : Infinity);
      d.mesh.visible = d.ground.visible = !lift;
      d.slab.visible = lift;
      if (d.spin) d.spin.visible = !lift && !(sq && d === S.sel);
      d.g.position.y = 0;
    }
    for (const p of pins) p.e.style.visibility = 'hidden';
    for (const p of icons) p.e.style.visibility = 'hidden';
    for (const q of names) q.e.style.visibility = 'hidden';
  }
  /* How steeply the camera looks down while walking. */
  const EL = 0.66;
  /* The clear part of the screen, and the camera that fits the islands into it. */
  const probe = new T.PerspectiveCamera(30, 1, 1, 900),
    aim = { x: 0, z: 0, h: 100, el: 1, yaw: 0, ox: 0, oy: 0 },
    cur = { el: EL, yaw: 0, ox: 0, oy: 0 };
  const place = (c, x, z, h, el, yaw, y = 0.4) => {
    c.position.set(
      x + Math.sin(yaw) * Math.cos(el) * h,
      y + Math.sin(el) * h,
      z + Math.cos(yaw) * Math.cos(el) * h,
    );
    c.lookAt(x, y + 0.02 * h * Math.sin(el), z);
  };
  function fit() {
    const P = $('end').hidden ? $('scene') : $('end'),
      low = small(),
      r = low ? [10, 12, W - 10, P.offsetTop - 14] : [24, 24, P.offsetLeft - 24, H - 24],
      pts = [],
      f = S.focus || (scene === 'year' && S.sel),
      L = scene !== 'year' && LOCAL[scene],
      r0 = scene === 'rain';
    if (L && S.job !== null && S.job < lights(S.sel)) {
      const d = S.sel,
        cx = d.x + d.lm[0] + ((S.job % 10) - 4.5) * GAP,
        cz = d.y + d.lm[1] + (4.5 - Math.floor(S.job / 10)) * GAP;
      for (const a of [-1, 1])
        for (const b of [-1, 1])
          for (const y of [0, 0.4]) pts.push([cx + a * 0.62, y, cz + b * 0.3]);
    } else if (L) {
      const d = S.sel,
        cx = d.x + d.lm[0],
        cz = d.y + d.lm[1],
        q = r0 ? 1.6 : 1.3;
      for (const a of [-1, 1])
        for (const y of [0, r0 ? 1.75 : 0.4])
          for (const b of [-1, 1]) pts.push([cx + a * q, y, cz + b * (r0 ? 0.35 : 1.25)]);
    } else if (f) {
      const [x, z, q] = f.patch;
      for (let a = 0; a < 6.2; a += 0.5)
        pts.push([f.x + x + Math.cos(a) * (q + 0.3), 0.1, f.y + z + Math.sin(a) * (q + 0.3)]);
      r[1] += 54;
    } else
      for (const d of D) {
        const y = scene === 'lift' ? SEA + high(d) : 0;
        for (const p of d.rim) pts.push([p[0], y, p[1]]);
      }
    let a = 1e9,
      b = 1e9,
      c = -1e9,
      e = -1e9;
    for (const p of pts) {
      a = Math.min(a, p[0]);
      c = Math.max(c, p[0]);
      b = Math.min(b, p[2]);
      e = Math.max(e, p[2]);
    }
    Object.assign(aim, {
      x: (a + c) / 2,
      z: (b + e) / 2,
      el: r0 ? 0.4 : L ? 0.78 : scene === 'lift' ? 0.95 : 1.12,
      yaw: f ? 0 : S.yaw,
    });
    probe.aspect = W / H;
    probe.updateProjectionMatrix();
    const box = (h) => {
      place(probe, aim.x, aim.z, h, aim.el, aim.yaw);
      probe.updateMatrixWorld();
      let l = 1e9,
        t = 1e9,
        R = -1e9,
        B = -1e9;
      for (const p of pts) {
        v.set(...p).project(probe);
        const x = ((v.x + 1) / 2) * W,
          y = ((1 - v.y) / 2) * H;
        l = Math.min(l, x);
        R = Math.max(R, x);
        t = Math.min(t, y);
        B = Math.max(B, y);
      }
      return [l, t, R, B];
    };
    let lo = 4,
      hi = 700;
    for (let i = 0; i < 18; i++) {
      const m = (lo + hi) / 2,
        q = box(m);
      if (q[2] - q[0] < r[2] - r[0] && q[3] - q[1] < r[3] - r[1]) hi = m;
      else lo = m;
    }
    aim.h = hi * S.zoom;
    const q = box(aim.h);
    aim.ox = (q[0] + q[2] - r[0] - r[2]) / 2;
    aim.oy = (q[1] + q[3] - r[1] - r[3]) / 2;
    S.refit = false;
  }
  function act(dt) {
    if (!S.done) {
      S.t += dt;
      if (S.t >= DUR[scene]) {
        S.done = true;
        paint();
      }
    }
    const t = S.done ? 99 : S.t;
    if (scene === 'year') {
      /* the exposed lights of this country go out for a few seconds and come back */ lampU.uT.value =
        1 + t * 3;
      lampU.uP.value = R.getPixelRatio();
      lampU.uS.value = (H * R.getPixelRatio()) / (2 * Math.tan(Math.PI / 12));
      const f = (a, b) => ease(clamp((t - a) / (b - a), 0, 1));
      lampU.uOff.value = S.done ? 0 : f(2, 3) - f(6.6, 7.6);
    } else if (LOCAL[scene]) enactment(S.sel, t);
    else if (scene === 'night') {
      lampU.uT.value = t;
      lampU.uP.value = R.getPixelRatio();
      lampU.uS.value = (H * R.getPixelRatio()) / (2 * Math.tan(Math.PI / 12));
    } else {
      /* first down to zero, then all up at one speed: each stops at its own figure */
      stepU.value = (LIFT[S.m].line / LIFT[S.m].max) * TOP;
      const sink = Math.min(1, t / 1.1),
        up = clamp((t - 1.2) / 3.1, 0, 1) * TOP;
      for (const d of D) {
        const h = Math.min(high(d), up),
          y = t < 1.2 ? -SEA * (1 - ease(sink)) : h;
        d.g.position.y = SEA + y;
        d.block.scale.y = Math.max(0.001, y - 0.03);
        d.block.visible = y > 0.02;
      }
    }
  }
  /* Labels: the chosen country, both ends of the ranking, then every other one with room to spare. */
  function pin() {
    if (LOCAL[scene]) return;
    const lift = scene === 'lift',
      ppl1 = lift && S.m === 'people',
      P = $('end').hidden ? $('scene') : $('end'),
      lim = small() ? P.offsetTop - 4 : H - 6,
      right = small() ? W - 6 : P.offsetLeft - 8,
      got = [],
      show = S.done && !busyCam;
    if (S.focus) got.push([0, 0, 130, 64]);
    const o = [...pins].sort((a, b) => rank(a.d) - rank(b.d)),
      L = [...new Set([pins.find((p) => p.d === S.sel), o[0], o[26], ...o])];
    /* Except for those three, a label never covers the lights or the top of another island. */
    const keep = D.map((d) => {
      const y = lift ? SEA + high(d) : 0.1,
        q = lift ? 0.9 : d.patch[2] * 0.8,
        at = (x, z) => {
          v.set(d.x + (lift ? 0 : d.patch[0]) + x, y, d.y + (lift ? 0 : d.patch[1]) + z).project(
            cam,
          );
          return [((v.x + 1) / 2) * W, ((1 - v.y) / 2) * H];
        },
        a = at(-q, -q),
        b = at(q, q);
      return [
        Math.min(a[0], b[0]),
        Math.min(a[1], b[1]),
        Math.max(a[0], b[0]),
        Math.max(a[1], b[1]),
        d,
      ];
    });
    for (const [pi, p] of L.entries()) {
      const d = p.d,
        me = d === S.sel,
        txt =
          (me ? d.name : d.id === 'EL' ? 'GR' : d.id) +
          ' ' +
          (lift
            ? ppl1
              ? d.people >= 1e6
                ? (d.people / 1e6).toFixed(2) + 'm'
                : Math.round(d.people / 1e3) + 'k'
              : p2(d.pct)
            : lights(d));
      let ok = false;
      if (show) {
        if (p.e.textContent !== txt) {
          p.e.textContent = txt;
          p.w = 0;
        }
        p.e.classList.toggle('me', me);
        p.w ||= p.e.offsetWidth;
        const w = p.w / 2,
          h = 24;
        if (lift) v.set(d.x, SEA + high(d), d.y);
        else v.set(d.x + d.patch[0], 0.1, d.y + d.patch[1] - d.patch[2] - 0.1);
        v.project(cam);
        const wide = ((v.x + 1) / 2) * W,
          a = clamp(((v.x + 1) / 2) * W, w + 5, right - w),
          b = ((1 - v.y) / 2) * H + (lift ? h / 2 : 0);
        ok =
          wide > 0 &&
          wide < right &&
          b > h + 5 &&
          b < lim &&
          (pi < 3 ||
            !keep.some(
              (q) => q[4] !== d && a - w < q[2] && a + w > q[0] && b - h < q[3] && b > q[1],
            )) &&
          !got.some(
            (q) => a - w < q[2] + 3 && a + w > q[0] - 3 && b - h < q[3] + 2 && b > q[1] - 2,
          );
        if (ok) {
          got.push([a - w, b - h, a + w, b]);
          p.e.style.transform = `translate(${(a - w).toFixed(1)}px,${(b - h).toFixed(1)}px)`;
        }
      }
      p.e.style.visibility = ok ? 'visible' : 'hidden';
    }
  }
  let busyCam = false;
  function tapScene(x, y) {
    if (!S.done) return finish();
    if (scene === 'people') {
      const d = S.sel;
      let b = null,
        m = 34;
      for (let i = 0; i < lights(d); i++) {
        v.set(
          d.x + d.lm[0] + ((i % 10) - 4.5) * GAP,
          0.2,
          d.y + d.lm[1] + (4.5 - Math.floor(i / 10)) * GAP,
        ).project(cam);
        const n = Math.hypot(((v.x + 1) / 2) * W - x, ((1 - v.y) / 2) * H - y);
        if (n < m) {
          m = n;
          b = i;
        }
      }
      if (b !== null) meet(b);
      return;
    }
    if (LOCAL[scene]) return;
    ray.setFromCamera(new T.Vector2((x / W) * 2 - 1, 1 - (y / H) * 2), cam);
    if (scene === 'lift') {
      const q = ray.intersectObjects(D.map((d) => d.block))[0];
      if (q) return choose(q.object.d);
    }
    let b = null,
      m = 44;
    for (const d of D) {
      v.set(d.x, scene === 'lift' ? SEA + high(d) : 0, d.y).project(cam);
      const n = Math.hypot(((v.x + 1) / 2) * W - x, ((1 - v.y) / 2) * H - y);
      if (n < m) {
        m = n;
        b = d;
      }
    }
    if (ray.ray.intersectPlane(flat, v)) {
      const l = scene === 'night' && landAt(v.x, v.z);
      if (l) b = l;
    }
    choose(b);
  }
  /* Labels */
  const over = $('over'),
    names = D.map((d) => {
      const e = document.createElement('button');
      e.className = 'tag c';
      e.tabIndex = -1;
      e.textContent = d.name;
      e.style.visibility = 'hidden';
      e.onclick = () => fly(d);
      over.append(e);
      return { d, e };
    });
  for (const p of icons) {
    const e = document.createElement('button');
    e.className = 'tag s';
    e.textContent = p.n;
    e.style.visibility = 'hidden';
    e.onclick = (ev) => {
      ev.stopPropagation();
      if (S.near === p) openAt(p);
      else walkTo(p.x, p.z, p);
    };
    over.append(e);
    p.e = e;
  }

  /* ---------- Detail that adapts ----------
     Sharpness goes first, then shadows, then snow. A step that brings no gain means the screen itself is capped
     (Low Power Mode holds an iPhone at 30), so the detail comes back. */
  const LV = [
      [1, 2, 260, 1],
      [0.82, 2, 260, 1],
      [0.7, 2, 260, 0],
      [0.64, 1, 260, 0],
      [0.64, 0, 260, 0],
      [0.55, 0, 0, 0],
    ],
    Q = { lv: 0, sum: 0, n: 0, good: 0, ban: -1, from: null, cap: false, fps: 0, low: 99 };
  function detail(lv) {
    const was = LV[Q.lv];
    Q.lv = lv;
    const [r, sh] = LV[lv];
    R.setPixelRatio(dpr * r);
    const z = sh === 2 && !phone ? 2048 : sh === 2 ? 1536 : 768;
    if (sun.shadow.mapSize.x !== z || was[1] !== sh) {
      sun.shadow.mapSize.set(z, z);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
    }
    sun.shadow.intensity = sh ? 1 : 0;
    if (!LV[lv][3]) lens.off();
    S.dirty = 2;
  }
  function pace(ms) {
    Q.sum += ms;
    /* a slow phone is helped within half a second, a good one is judged calmly */
    if (++Q.n < (Q.sum / Q.n > 30 ? 16 : 45)) return;
    const a = Q.sum / Q.n;
    Q.sum = Q.n = 0;
    Q.fps = 1e3 / a;
    Q.low = Math.min(Q.low, Q.fps);
    if (Q.from && Q.lv >= Q.from.lv + 2) {
      const gain = a < Q.from.a * 0.9;
      if (!gain && a < 37) {
        Q.cap = true;
        detail(Q.from.lv);
      }
      Q.from = null;
      return;
    }
    if (a > (Q.cap ? 37 : 20) && Q.lv < 5) {
      Q.from ??= { lv: Q.lv, a };
      Q.ban = Q.lv;
      Q.good = 0;
      detail(Math.min(5, Q.lv + (a > 40 ? 2 : 1)));
    } else {
      Q.from = null;
      if (a < 17.6 && Q.lv > 0 && Q.lv - 1 !== Q.ban && ++Q.good > 12) {
        Q.good = 0;
        detail(Q.lv - 1);
      }
    }
  }

  let W = 1,
    H = 1,
    base = 0;
  const lens = makeLens(T, R),
    sky = surfaces.skyU;
  const size = () => {
    W = innerWidth;
    H = innerHeight;
    R.setSize(W, H, false);
    cam.aspect = W / H;
    cam.updateProjectionMatrix();
    S.dirty = 2;
    S.refit = true;
    kick();
  };
  /* A phone starts one step below the sharpest picture, and earns it when there is time to spare. */
  detail(phone ? 1 : 0);
  addEventListener('resize', size);
  const v = V(),
    look = { x: 0, z: 0, h: 0 },
    look0 = { x: 0, z: 0, h: 0 };
  let last = 0,
    raf = 0,
    first = true,
    odd = 0;
  const seen = () =>
    S.mode === 'play' &&
    $('table').hidden &&
    $('post').hidden &&
    $('map').hidden &&
    $('intro').hidden &&
    !document.hidden;
  const busy = () =>
    S.scene || scene
      ? S.dirty > 0 ||
        !S.done ||
        (scene === 'rain' && !S.calm) ||
        busyCam ||
        S.refit ||
        scene !== S.scene
      : !S.calm ||
        busyCam ||
        S.dirty > 0 ||
        S.fly ||
        S.hop ||
        S.goal ||
        S.joy ||
        S.keys.size ||
        S.vx ||
        S.vz ||
        S.y > 0;
  /* One picture is asked for at a time; none when the world is covered, hidden, or still with motion paused. */
  kick = () => {
    S.dirty = Math.max(S.dirty || 0, 2);
    if (!raf && seen()) {
      last = 0;
      raf = requestAnimationFrame(frame);
    }
  };
  document.addEventListener('visibilitychange', () => {
    S.keys.clear();
    kick();
  });
  R.domElement.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    tell('The world stopped for a moment. The map and the figures still work.', 8000);
  });
  R.domElement.addEventListener('webglcontextrestored', () => {
    first = true;
    kick();
  });
  /* While the visitor only looks, people, water and snow are drawn 30 times a second instead of 60 or 120, and the phone
     stays cool. The first step brings the full rate back. */
  let still = 0;
  const moving = () =>
    S.scene ||
    scene ||
    S.fly ||
    S.hop ||
    S.goal ||
    S.joy ||
    S.sweep ||
    S.keys.size ||
    pinch ||
    busyCam ||
    Math.hypot(S.vx, S.vz) > 0.02;
  function frame(ms) {
    raf = 0;
    if (!S.pose && !seen()) return;
    const gap = last ? ms - last : 16;
    if (moving() || S.dirty > 0) still = ms;
    const idle = ms - still > 1500;
    if (idle && gap < 30 && !S.pose) {
      raf = requestAnimationFrame(frame);
      return;
    }
    last = ms;
    if (gap < 250 && !idle && !S.pose) pace(gap);
    if (S.dirty > 0) S.dirty--;
    draw(Math.min(0.14, gap / 1e3));
    if (!raf && !S.pose && busy() && seen()) raf = requestAnimationFrame(frame);
    else last = 0;
  }
  function draw(dt) {
    clock.value += S.calm ? 0 : dt;
    const t = clock.value,
      pose = S.pose;
    if (S.scene !== scene) dress(S.scene);
    if (S.scene) act(dt);
    else if (!pose) step(dt);
    const on = scene,
      cut = first || S.snap || (S.calm && !S.fly),
      k = cut ? 1 : 1 - Math.exp(-dt * (S.fly ? 9 : S.shot ? 2.4 : 6));
    /* On a phone the sheet covers the lower part, elsewhere the right side: keep the traveller in the clear area. */
    const open = !$('sheet').hidden,
      low = small(),
      tall = H > W,
      shot = !on && !pose && !S.fly && !S.hop && !S.sweep ? S.shot : null,
      /* What the panels cover: the subject stays in the middle of what is left. */
      card = $('tour').hidden ? null : $('tour'),
      under = on
        ? 0
        : open && low
          ? H - $('sheet').offsetTop
          : low && card
            ? H - card.offsetTop
            : 0,
      beside =
        on || low
          ? 0
          : open
            ? W - $('sheet').offsetLeft
            : card
              ? -(card.offsetLeft + card.offsetWidth) * (H < 480 ? 1 : 0.5)
              : 0,
      dist = shot
        ? shot.h * (tall ? 1 : (shot.wide ?? 0.82))
        : (tall ? 19 : H < 480 ? 12.5 : 14.5) * S.zoom + (S.fly ? S.y * 1.5 : S.y * 0.5);
    if (first && S.sweep) look.h = tall ? 70 : 56;
    if (S.sweep) {
      S.sweep -= dt / 3.4;
      if (S.sweep < 0) S.sweep = 0;
    }
    look.h = S.sweep
      ? lerp(look.h, dist, 1 - Math.exp(-dt * (1.1 + (1 - S.sweep) * 2.6)))
      : lerp(look.h || dist, dist, k);
    const tx = shot ? shot.x : S.x + S.vx * 0.18,
      tz = shot ? shot.z : S.z + S.vz * 0.18 - 0.35,
      feetAt = S.fly || S.hop ? 0.05 : Math.max(0, land.at(S.x, S.z)),
      ty = shot ? shot.y : feetAt + 0.35 + (S.fly ? S.y * 0.55 : 0),
      c = first ? 1 : k;
    look.x = lerp(look.x, tx, c);
    look.z = lerp(look.z, tz, c);
    look.y = lerp(look.y ?? ty, ty, c);
    base = lerp(base, feetAt, first || S.calm ? 1 : 1 - Math.exp(-dt * 14));
    first = S.snap = false;
    if (pose) Object.assign(look, pose);
    let el = pose?.el ?? shot?.el ?? EL;
    /* In a scene, and on the way back from it, the camera has its own height, angle and turn. */
    if (on && S.refit) fit();
    {
      const g = on
          ? aim
          : {
              el,
              yaw: shot ? shot.yaw + (S.calm ? 0 : Math.sin(t * 0.16) * 0.045) : 0,
              ox: beside / 2,
              oy: under / 2 - (under ? 26 : 0),
            },
        c = cut ? 1 : 1 - Math.exp(-dt * (on ? 3.4 : shot ? 2.4 : 6));
      if (on) for (const i of ['x', 'z', 'h']) look[i] = lerp(look0[i], aim[i], c);
      for (const i in cur) cur[i] = lerp(cur[i], g[i], c);
      const far = on
        ? Math.max(
            (Math.abs(look.h - aim.h) / aim.h) * 300,
            Math.abs(look.x - aim.x) * 9,
            Math.abs(look.z - aim.z) * 9,
          )
        : 0;
      busyCam =
        Math.max(
          far,
          Math.abs(cur.ox - g.ox),
          Math.abs(cur.oy - g.oy),
          Math.abs(cur.yaw - g.yaw) * 200,
          Math.abs(cur.el - g.el) * 200,
        ) > 0.8;
      if (!busyCam)
        Object.assign(cur, on ? { el: aim.el, yaw: aim.yaw, ox: aim.ox, oy: aim.oy } : g);
      if (on && !busyCam) Object.assign(look, { x: aim.x, z: aim.z, h: aim.h });
    }
    Object.assign(look0, {
      x: look.x,
      z: look.z,
      h: look.h,
      lx: S.at && S.at.x + S.at.lm[0],
      lz: S.at && S.at.y + S.at.lm[1],
    });
    el = pose ? el : cur.el;
    if (cur.ox || cur.oy) cam.setViewOffset(W, H, cur.ox, cur.oy, W, H);
    else if (cam.view?.enabled) cam.clearViewOffset();
    const deep = on || look.h > 90 ? 900 : 260;
    if (cam.far !== deep) {
      cam.far = deep;
      cam.updateProjectionMatrix();
    }
    place(
      cam,
      look.x,
      look.z,
      look.h,
      el,
      pose ? (pose.yaw ?? 0) : cur.yaw,
      pose ? (pose.y ?? 0.4) : on ? 0.4 : look.y,
    );
    /* Haze: distant islands fade into the colour of the horizon. */
    const deep2 = on && !LOCAL[on];
    sc.fog.near = look.h + (deep2 ? 45 : pose ? (pose.fog ?? 14) : 4);
    sc.fog.far = look.h + (deep2 ? 160 : pose ? 90 : tall ? 46 : 52);
    const s =
        SKY[
          pose?.sky ??
            (on === 'night' || on === 'year'
              ? 'night'
              : on === 'rain'
                ? 'rain'
                : on === 'lift'
                  ? 'west'
                  : (!on && !S.fly && S.mood) || (S.at?.t.sky ?? 'west'))
        ],
      q = cut ? 1 : 1 - Math.exp(-dt * (S.mood ? 2.1 : 1.8));
    for (const i in light)
      if (light[i].lerp) light[i].lerp(s[i], q);
      else light[i] = lerp(light[i], s[i], q);
    sky.zen.value.copy(light.zen);
    sky.hor.value.copy(light.hor);
    sky.sunC.value.copy(light.sunC).multiplyScalar(Math.min(1.2, light.sunI * 0.3));
    /* Seen from above the haze is blue; along the horizon it is the colour of the sky. */
    sc.fog.color.copy(light.hor).lerp(light.zen, clamp((cur.el - 0.2) * 1.4, 0, 0.42));
    sc.background.copy(sc.fog.color);
    sun.color.copy(light.sunC);
    sun.intensity = light.sunI;
    hemi.color.copy(light.hemiC);
    hemi.intensity = light.hemiI;
    sc.environmentIntensity = light.envI;
    surfaces.water.uDeep.value.copy(light.deep);
    surfaces.water.uShoal.value.copy(light.shoal);
    surfaces.shared.uCloud.value = light.cloudy;
    surfaces.shared.uWet.value = light.wet;
    R.toneMappingExposure = light.expo;
    /* As the sun goes, the windows of the exposed share take over. */
    const eve = clamp(1 - (light.sunI - 0.5) / 2.2, 0, 1) * (1 - light.wet * 0.7);
    glow.material.color.copy(ICE0).multiplyScalar(1.05 + eve * 3.2);
    pool.material.uniforms.k.value = eve * 0.62;
    eveU.value = eve;
    surfaces.shared.uFlood.value.set(look0.lx ?? 0, look0.lz ?? 0, S.at?.k ?? 1, eve);
    lens.uniforms.uNight.value = eve;
    lens.uniforms.uBlur.value = on && !LOCAL[on] ? 0 : shot ? 0.3 : 1;
    surfaces.sky.position.copy(cam.position);
    /* The light moves in whole steps, so shadows do not shimmer. */
    const L = LOCAL[on],
      z = L ? 6 : on ? 36 : (pose?.sh ?? (shot ? 7 : tall ? 11 : 13)),
      up2 = on && !L ? 2.4 : 1,
      st = z / 64,
      cx = Math.round(look.x / st) * st,
      cz = Math.round(look.z / st) * st;
    sun.position.set(cx - 21 * up2, 14.5 * up2, cz + 9 * up2);
    sun.target.position.set(cx, 0, cz);
    if (sun.shadow.camera.right !== z) {
      Object.assign(sun.shadow.camera, {
        left: -z,
        right: z,
        top: z,
        bottom: -z,
        far: on && !L ? 150 : 90,
      });
      sun.shadow.camera.updateProjectionMatrix();
    }
    for (const d of D)
      d.g.visible =
        !!pose ||
        on === 'night' ||
        on === 'lift' ||
        !!S.sweep ||
        Math.hypot(d.x - look.x, d.y - look.z) < (S.fly ? 42 : 36);
    /* Only islands that can throw a shadow into the picture go into the shadow map. */
    for (const d of D) {
      const c = L
        ? d === S.sel
        : on
          ? false
          : !!pose ||
            (Math.abs(d.x - look.x) - d.r < (tall ? 8 : 13) * S.zoom &&
              Math.abs(d.y - look.z + 3) - d.r < (tall ? 12 : 11) * S.zoom);
      for (const m of d.g.children) {
        m.castShadow = c;
        if (m.children[0]) m.children[0].castShadow = c;
      }
    }
    if (!on) perform(dt);
    shades.visible = on !== 'lift';
    const bare = (on ? on === 'people' || on === 'rain' : [0, 1, 2, 4].includes(S.tale?.i))
      ? (S.tale?.d ?? S.sel)
      : null;
    if (bare !== noShade) {
      if (noShade) shade(noShade, true);
      if (bare) shade(bare, false);
      noShade = bare;
    }
    const acting = S.tale && !S.fly && (S.tale.i === 1 || S.tale.i === 3) ? S.tale.d : null;
    for (const [m, sp] of spins) {
      m.rotation.z += S.calm ? 0 : dt * sp;
      if (!S.calm && m.hang && m.parent.visible) m.hang(m.rotation.z);
    }
    /* People: only those of the countries in view are drawn, all in two calls. */
    const near = D.filter(
        (d) => pose || (Math.abs(d.x - look.x) < (tall ? 11 : 17) && Math.abs(d.y - look.z) < 17),
      ),
      ids = near.map((d) => d.id).join() + (acting ? '-' + acting.id : ''),
      fresh = ids !== crowd;
    crowd = ids;
    if (fresh) sow(near);
    if (!on && (fresh || !S.calm)) {
      let i = 0;
      for (const d of near)
        for (const f of d === acting ? [] : d.folk) {
          const a = f.a + t * f.s,
            x = d.x + f.x + Math.cos(a) * f.r,
            zz = d.y + f.z + Math.sin(a) * f.r,
            y = Math.abs(Math.sin(t * 7 + f.a)) * 0.012 + land.at(x, zz);
          /* They face the way they walk. */
          M.makeRotationY(-a + (f.s > 0 ? 0 : Math.PI))
            .scale(FOLK)
            .setPosition(x, y + 0.092, zz);
          bodies.setMatrixAt(i, M);
          heads.setMatrixAt(i, M.setPosition(x, y + 0.092 + 0.125, zz));
          if (fresh) {
            bodies.setColorAt(i, f.c);
            heads.setColorAt(i, f.h);
          }
          i++;
        }
      bodies.count = heads.count = i;
      for (const m of [bodies, heads]) {
        m.instanceMatrix.needsUpdate = true;
        if (fresh) m.instanceColor.needsUpdate = true;
      }
    }
    const mv = Math.hypot(S.vx, S.vz),
      wk = S.walk * 7;
    who.visible = !pose && !on && !shot;
    for (const m of ghosts) m.visible = S.y < 0.05;
    who.position.set(
      S.x,
      base + S.y + (S.y ? 0 : Math.abs(Math.sin(wk)) * 0.025 * Math.min(1, mv / 3)),
      S.z,
    );
    who.rotation.set(S.fly ? 0 : mv > 0.3 ? 0.1 + Math.min(0.2, S.y * 0.3) : 0, S.face, 0);
    const stride = 0.75 * Math.min(1, mv / 3);
    feet.forEach((f, i) => (f.rotation.x = Math.sin(wk + i * Math.PI) * stride));
    arms.forEach((f, i) => (f.rotation.x = -Math.sin(wk + i * Math.PI) * stride * 0.8));
    scarf.rotation.x = 0.45 + Math.min(0.9, mv * 0.13) + (S.calm ? 0 : 0.1 * Math.sin(t * 6));
    const over = S.y < 0.05 && !on;
    halo.visible = aura.visible = !pose && over && !shot;
    halo.position.set(S.x, base + 0.05, S.z);
    aura.position.set(S.x, base + 0.045, S.z);
    halo.scale.setScalar(1 + (S.calm ? 0 : 0.06 * Math.sin(t * 3)));
    if (on === 'people' && S.job !== null && S.job < lights(S.sel)) {
      const d = S.sel;
      halo.visible = true;
      halo.scale.setScalar(0.5);
      halo.position.set(
        d.x + d.lm[0] + ((S.job % 10) - 4.5) * GAP,
        0.05,
        d.y + d.lm[1] + (4.5 - Math.floor(S.job / 10)) * GAP,
      );
    }
    mark.visible = !!S.goal && !S.goal.p && !pose;
    if (mark.visible) {
      mark.position.set(S.goal.x, land.at(S.goal.x, S.goal.z) + 0.06, S.goal.z);
      mark.scale.setScalar(1 + 0.2 * Math.sin(t * 8));
    }
    const ks = S.fly
      ? Math.min(1, S.at ? S.fly.k * 7 : 1, (1 - S.fly.k) * 7)
      : S.hop
        ? 0
        : clamp((S.air || 0) * 1.25 - 0.12, 0, 1);
    kite.scale.setScalar(Math.max(0.001, ks));
    kite.visible = ks > 0;
    let best = null,
      bd = 1.25;
    for (const p of icons) {
      p.o.rotation.y = t * 1.6;
      p.o.position.y = p.y + (p.tab ? 1.25 : 0.62) + Math.sin(t * 2 + p.x) * 0.04;
      p.o.visible = !pose && !on && !shot && p.d === S.at;
      const n = Math.hypot(p.x - S.x, p.z - S.z);
      if (!on && p.d === S.at && n < bd) {
        bd = n;
        best = p;
      }
    }
    if (S.near !== best) {
      S.near = best;
      if (best) tone(880, 90, 0.02);
    }
    const NF = LV[Q.lv][2] / (phone ? 2 : 1),
      so = S.at?.t.air === 'snow' && NF && !pose && !on ? 0.9 : 0;
    snow.material.opacity = lerp(snow.material.opacity, so, q);
    snow.visible = snow.material.opacity > 0.02;
    if (snow.visible) {
      fg.setDrawRange(0, NF);
      const a = fg.attributes.position.array;
      for (let i = 0; i < NF; i++) {
        a[i * 3] = look.x + (((flakes[i * 3] + t * 0.03 + Math.sin(t + i) * 0.004) % 1) - 0.5) * 18;
        a[i * 3 + 1] = (1 - ((flakes[i * 3 + 1] + t * (0.09 + 0.05 * flakes[i * 3 + 2])) % 1)) * 7;
        a[i * 3 + 2] = look.z + (flakes[i * 3 + 2] - 0.5) * 16;
      }
      fg.attributes.position.needsUpdate = true;
    }
    odd++;
    sun.shadow.intensity = LV[Q.lv][1] && on !== 'night' && on !== 'year' ? 1 : 0;
    R.shadowMap.needsUpdate =
      sun.shadow.intensity > 0 && (S.calm || !!on || (S.fly ? !(odd % 3) : !phone || !(odd % 2)));
    surfaces.sky.visible = cam.far > 100;
    if (LV[Q.lv][3]) lens.render(sc, cam);
    else R.render(sc, cam);
    if (on) pin();
    else if (!pose) tags(open);
  }
  /* Places first, then signs to the nearest countries. A sign whose country is off screen waits at the edge, pointing the way. */
  function tags(open) {
    const low0 = small(),
      K0 = $('tour').hidden ? null : $('tour'),
      flat0 = H <= 480 && W > H,
      C = flat0 ? null : K0,
      P = (flat0 && K0) || $('plate'),
      pw = P.hidden ? 0 : P.offsetWidth + P.offsetLeft + 6,
      ph = P.offsetHeight + P.offsetTop + 6,
      off = !$('map').hidden || S.fly || S.shot || S.sweep > 0.25,
      right = open && !low0 ? $('sheet').offsetLeft - 6 : W - 6,
      /* the bar is at the foot of the page on a computer and at the top on a phone */
      story = $('on').hidden ? H - 8 : $('on').offsetTop,
      dock = $('dock').offsetTop > H / 2 ? Math.min(story, $('dock').offsetTop) : story,
      low =
        open && low0
          ? $('sheet').offsetTop - 6
          : (C ? C.offsetTop : $('hint').textContent ? $('hint').offsetTop : dock) - 8,
      taken = [];
    const put = (e, x, y, z, edge, under) => {
      v.set(x, y, z).project(cam);
      let a = ((v.x + 1) / 2) * W,
        b = ((1 - v.y) / 2) * H;
      const w = (e.w ??= e.offsetWidth + 4) / 2,
        h = edge ? 36 : 38,
        top = a - w < pw && pw ? ph : 8;
      if (!edge && (a < -40 || a > right + 40 || b < top || b > low + 60)) return false;
      a = clamp(a, w + 4, right - w);
      b = clamp(b, top + h, low);
      const t2 = a - w < pw && pw ? ph : 8;
      b = Math.max(b, t2 + h);
      const side = w + 14,
        spots = edge
          ? [0, 42, -42].map((y) => [0, y])
          : under
            ? [
                [0, 52],
                [0, 62],
                [side, 50],
                [-side, 50],
                [side, 34],
                [-side, 34],
                [0, 76],
                [0, 92],
                [0, 0],
                [0, -40],
              ]
            : [0, 40, -40, 80, -80].map((y) => [0, y]),
        fits = ([x, y]) =>
          a + x >= w + 4 &&
          a + x <= right - w &&
          b + y >= t2 + h &&
          b + y <= low &&
          !taken.some(
            (t) => Math.abs(t[0] - a - x) < t[2] + w + 4 && Math.abs(t[1] - b - y) < h + 3,
          );
      /* A sign keeps its place while it still fits, so it does not jump as the visitor walks. */
      const kept = under && e.spot < 8 && spots[e.spot],
        q = kept && fits(kept) ? kept : spots.find(fits);
      if (!q) return false;
      e.spot = spots.indexOf(q);
      a += q[0];
      b += q[1];
      taken.push([a, b, w]);
      e.style.transform = `translate(${a.toFixed(1)}px,${b.toFixed(1)}px) translate(-50%,-100%)`;
      return true;
    };
    v.set(S.x, 0.5, S.z).project(cam);
    taken.push([((v.x + 1) / 2) * W, ((1 - v.y) / 2) * H + 22, 16]);
    /* the two buttons in the corner */
    taken.push([W - 14 - $('dock').offsetWidth / 2, 62, $('dock').offsetWidth / 2]);
    /* The name of the landmark's sign goes below it, so nothing covers the building. */
    for (const p of icons) {
      if (off) p.e.spot = null;
      const n = p === S.near,
        s = n ? 'See ' + p.n.toLowerCase() : p.n;
      if (p.e.textContent !== s) {
        p.e.textContent = s;
        p.e.w = null;
      }
      p.e.classList.toggle('near', n);
      p.e.style.visibility =
        !off && !open && p.d === S.at && put(p.e, p.x, p.tab ? 1.7 : 1, p.z, false, !p.tab)
          ? 'visible'
          : 'hidden';
    }
    const list =
      off || (open && low0)
        ? []
        : names
            .filter((n) => n.d !== S.at && Math.hypot(n.d.x - S.x, n.d.y - S.z) < 20)
            .sort(
              (p, q) => Math.hypot(p.d.x - S.x, p.d.y - S.z) - Math.hypot(q.d.x - S.x, q.d.y - S.z),
            )
            .slice(0, W > 760 && H > 480 ? 5 : C || $('hint').textContent ? 2 : 3);
    for (const n of names) n.on = false;
    for (const n of list) n.on = put(n.e, n.d.x, 0.3, n.d.y, true);
    for (const n of names) n.e.style.visibility = n.on ? 'visible' : 'hidden';
  }
  /* ---------- Touch and mouse: drag to walk, tap to go there, pinch or wheel to zoom ---------- */
  const ray = new T.Raycaster(),
    flat = new T.Plane(V(0, 1, 0), 0),
    fingers = new Map();
  let p0 = null,
    dragged = false,
    pinch = 0;
  const gapOf = () => {
    const [a, b] = [...fingers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  stage.addEventListener('pointerdown', (e) => {
    /* A drag may start on a sign: it only counts as a press if the finger does not move. */
    const sign = e.target.closest('.tag');
    if ((e.target.closest('button') && !sign) || S.mode !== 'play') return;
    dragged = false;
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (!sign) stage.setPointerCapture(e.pointerId);
    if (fingers.size === 2) {
      pinch = gapOf() / 1;
      S.z0 = S.zoom;
      p0 = null;
      S.joy = null;
      $('joy').hidden = true;
      return;
    }
    if (p0) return;
    p0 = { id: e.pointerId, x: e.clientX, y: e.clientY, u: e.clientX, moved: false, sign };
    if (!$('sheet').hidden && small()) closeSheet();
  });
  stage.addEventListener('pointermove', (e) => {
    const f = fingers.get(e.pointerId);
    if (f) {
      f.x = e.clientX;
      f.y = e.clientY;
    }
    if (fingers.size === 2 && pinch) {
      S.zoom = S.scene
        ? clamp((S.z0 * pinch) / gapOf(), 0.35, 1.3)
        : clamp((S.z0 * pinch) / gapOf(), 0.6, 2);
      S.refit = true;
      kick();
      return;
    }
    if (!p0 || e.pointerId !== p0.id) return;
    const dx = e.clientX - p0.x,
      dy = e.clientY - p0.y,
      n = Math.hypot(dx, dy);
    if (n > 9 && !p0.moved) {
      p0.moved = dragged = true;
      if (p0.sign) stage.setPointerCapture(e.pointerId);
    }
    if (!p0.moved) return;
    if (S.scene) {
      if (!S.focus && S.done) turn((p0.u - e.clientX) * 0.006);
      p0.u = e.clientX;
      return;
    }
    S.goal = null;
    leave();
    const j = $('joy');
    j.hidden = false;
    j.style.left = p0.x + 'px';
    j.style.top = p0.y + 'px';
    const c = Math.min(1, 46 / n);
    j.firstElementChild.style.transform = `translate(${dx * c}px,${dy * c}px)`;
    /* a short drag walks slowly, a full one at full pace */
    const m = Math.min(1, n / 46) ** 1.5;
    S.joy = { x: (dx / n) * m, z: (dy / n) * m };
    kick();
  });
  const up = (e) => {
    fingers.delete(e.pointerId);
    if (fingers.size < 2) pinch = 0;
    if (!p0 || e.pointerId !== p0.id) return;
    const p = p0;
    p0 = null;
    S.joy = null;
    $('joy').hidden = true;
    kick();
    if (p.moved || p.sign || e.type === 'pointercancel') return;
    if (S.scene) return tapScene(e.clientX, e.clientY);
    ray.setFromCamera(new T.Vector2((e.clientX / W) * 2 - 1, 1 - (e.clientY / H) * 2), cam);
    if (!ray.ray.intersectPlane(flat, v)) return;
    /* Forgive taps that just miss the coast. */
    for (let r = 0.2; !landAt(v.x, v.z) && r < 0.9; r += 0.2)
      for (let a = 0; a < 6.2; a += 0.78) {
        const x = v.x + Math.cos(a) * r,
          z = v.z + Math.sin(a) * r;
        if (landAt(x, z)) {
          v.x = x;
          v.z = z;
          break;
        }
      }
    if (S.tale) return;
    if (landAt(v.x, v.z)) {
      const q = icons.find((q) => q.d === S.at && Math.hypot(q.x - v.x, q.z - v.z) < 0.7);
      if (q) walkTo(q.x, q.z, q);
      else walkTo(v.x, v.z);
    }
  };
  stage.addEventListener('pointerup', up);
  stage.addEventListener(
    'click',
    (e) => {
      if (dragged && e.target.closest('.tag')) e.stopPropagation();
      dragged = false;
    },
    true,
  );
  stage.addEventListener('pointercancel', up);
  stage.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      S.zoom = clamp(S.zoom * Math.exp(e.deltaY * 0.0012), S.scene ? 0.35 : 0.6, S.scene ? 1.3 : 2);
      S.refit = true;
      kick();
    },
    { passive: false },
  );
  /* Compile everything before the first step, so arriving does not stutter. */
  size();
  for (const d of D) d.g.visible = true;
  await R.compileAsync?.(sc, cam);
  $('wb').style.transform = 'scaleX(1)';
}

/* ---------- Back ----------
   While a panel is open there is one entry of its own in the history, so Back closes the panel and never leaves the page by surprise. */
const LAYERS = ['sheet', 'map', 'scene', 'table', 'post'].map($),
  layered = () => LAYERS.some((e) => !e.hidden && !(e === $('map') && rooted()));
/* Closing a panel by its button takes its entry out of the history, which happens a moment later. */
let leaving = false;
new MutationObserver(() => {
  if (leaving) return;
  const own = !!history.state?.walk;
  if (layered() && !own) history.pushState({ walk: true }, '');
  else if (!layered() && own) {
    leaving = true;
    history.back();
  }
}).observe(ROOT, { attributes: true, attributeFilter: ['hidden'], subtree: true });
addEventListener('popstate', () => {
  if (history.state?.walk) return;
  if (leaving) leaving = false;
  else if (layered()) shut();
  else return;
  if (S.at) address(S.at);
  if (layered()) history.pushState({ walk: true }, '');
});
addEventListener('ce:motion-change', (e) => {
  if (e.detail.paused !== S.calm) calm(e.detail.paused);
});
