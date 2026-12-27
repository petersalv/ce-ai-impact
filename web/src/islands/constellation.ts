import { familyOf } from '../lib/occupation-families';
import { isMotionPaused } from '../lib/motion-state';
import { refreshScenes, registerScene } from './scenes';

/**
 * 03A · The constellation of occupations.
 *
 * One canvas across the window, on ink. Every star is one of the 433 scored
 * ISCO-08 unit groups, placed across at its real score; up and down only
 * separates stars with close scores. Nothing on the canvas is decoration and
 * nothing moves at rest. With the scroll: the scale appears, the stars settle
 * from a loose cloud into rows, the frontier at 60 is drawn, the 32 groups
 * above it light up from the highest score down, then four familiar
 * occupations are named along the scale, the Chapter 02 example among them.
 * Reading back up reverses it.
 *
 * The finder below sends the chosen family of work ('family' event) or
 * occupation (through the select): its stars stay lit, the rest dim, and the
 * sequence gives way to the finished chart, since the reader is now exploring.
 *
 * Without JavaScript the SVG swarm stays. With reduced or paused motion, or
 * when the scene is not held, the canvas shows the final constellation.
 */
export interface Star {
  code: string;
  name: string;
  score: number;
  high: boolean;
  inherited: boolean;
  /** Final position in CSS pixels. */
  x: number;
  y: number;
  /** Loose start, same x. */
  y0: number;
  /** 0 for the lowest score, 1 for the highest, for the left-to-right settle. */
  order: number;
  /** Among stars above 60, 0 for the highest score. */
  litRank: number;
}

const ICE = '#7ddeff';
const WARM = '#ffbd7a';
const MUTED = '#c3dbe5';
const TEXT = '#f8f7f2';
const GRID = 'rgba(195, 219, 229, 0.16)';
/** Familiar occupations named on the chart ('example' is the one followed in Chapter 02), with the text row that keeps them apart. */
const LANDMARKS = [
  ['5223', 'top'],
  ['4132', 'second'],
  ['example', 'above-axis'],
  ['2341', 'axis'],
] as const;
type LabelRow = (typeof LANDMARKS)[number][1];
/** Compact chart under the finder: never lower than this, and with this room left below it. */
const COMPACT_MIN = 160;
const FINDER_ROOM = 410;
const MONO = '"IBM Plex Mono", "IBM Plex Mono Fallback", Consolas, monospace';

const clamp = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x);
const ease = (x: number) => {
  const t = clamp(x);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
/** Small deterministic generator, so the loose cloud is the same on every visit. */
function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const parseScore = (text: string | undefined) => Number((text ?? '').replace(/,/g, ''));

/** A soft warm star drawn once and stamped, instead of shadowBlur on every frame. */
function starSprite(radius: number, dpr: number): HTMLCanvasElement {
  const size = Math.ceil(radius * 7 * dpr);
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = size;
  const ctx = sprite.getContext('2d')!;
  const c = size / 2;
  const glow = ctx.createRadialGradient(c, c, 0, c, c, c);
  glow.addColorStop(0, 'rgba(255, 189, 122, 0.55)');
  glow.addColorStop(0.35, 'rgba(255, 189, 122, 0.18)');
  glow.addColorStop(1, 'rgba(255, 189, 122, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = WARM;
  ctx.beginPath();
  ctx.arc(c, c, radius * dpr, 0, Math.PI * 2);
  ctx.fill();
  return sprite;
}

export interface Layout {
  width: number;
  height: number;
  left: number;
  right: number;
  top: number;
  bottom: number;
  radius: number;
  /** How far the landmark names show: 1 with room for them, 0 once the chart is compact. */
  names: number;
  /** Last score on the scale. */
  max: number;
  x: (score: number) => number;
}

export function layoutStars(stars: Star[], width: number, height: number): Layout {
  const radius = width < 480 ? 1.9 : width < 1000 ? 2.4 : 2.9;
  const side = width < 480 ? 10 : 24;
  // No occupation reaches 80: on phones the scale ends there, so the stars use the whole width.
  const max = width < 480 ? 80 : 100;
  // Two rows of names fit above the stars; a compact chart keeps one, for the reader's choice.
  const names = clamp((height - 220) / 30);
  const layout: Layout = {
    width,
    height,
    left: side,
    right: width - side,
    top: 30 + 20 * names,
    bottom: height - 26,
    radius,
    names,
    max,
    x: (score) => side + (score / max) * (width - 2 * side),
  };
  const gap = radius * 2 + 1.4;
  const lanes: number[] = [];
  const placed = [...stars].sort((a, b) => a.score - b.score || a.code.localeCompare(b.code));
  const laneOf = new Map<Star, number>();
  for (const star of placed) {
    const x = layout.x(star.score);
    let lane = lanes.findIndex((prev) => x - prev >= gap);
    if (lane === -1) lane = lanes.length;
    lanes[lane] = x;
    laneOf.set(star, lane);
    star.x = x;
  }
  const half = Math.ceil(lanes.length / 2);
  const mid = (layout.top + layout.bottom) / 2;
  const room = (layout.bottom - layout.top) / 2 - radius;
  // Where the window is wide the rows open up to fill the height; on phones they close in to fit.
  const step = half ? Math.min(gap * 3, room / half) : gap;
  // Closed in, the stars get smaller instead of running into each other.
  layout.radius = Math.min(radius, Math.max(1.3, (step - 0.6) / 2));
  const rand = seeded(20261218);
  placed.forEach((star, i) => {
    const lane = laneOf.get(star)!;
    // A little vertical scatter inside each row, so the rows read as a sky and
    // not as a grid. Across, every star stays exactly at its score.
    const row = mid + (lane % 2 === 0 ? 1 : -1) * Math.ceil(lane / 2) * step;
    const jitter = (rand() - 0.5) * Math.max(0, step - gap * 0.9);
    star.y = Math.min(layout.bottom, Math.max(layout.top, row + jitter));
    star.y0 = layout.top + 4 + rand() * (layout.bottom - layout.top - 8);
    star.order = placed.length > 1 ? i / (placed.length - 1) : 0;
  });
  return layout;
}

export function initConstellation(root: HTMLElement): boolean {
  const box = root.querySelector<HTMLElement>('[data-constellation]');
  const canvas = box?.querySelector('canvas');
  const select = root.querySelector<HTMLSelectElement>('select');
  const svg = root.querySelector('svg');
  const ctx = canvas?.getContext('2d');
  if (!box || !canvas || !ctx || !select || !svg) return false;

  const threshold = Number(root.dataset.threshold ?? 60);
  const unscored = Number(root.dataset.unscored ?? 0);
  const dots = new Map(
    Array.from(svg.querySelectorAll<SVGCircleElement>('circle[data-code]'), (c) => [
      c.dataset.code!,
      c,
    ]),
  );
  const stars: Star[] = Array.from(select.options, (o) => ({
    code: o.value,
    name: o.dataset.name ?? o.text,
    score: parseScore(o.dataset.score),
    high: 'high' in o.dataset,
    inherited: dots.get(o.value)?.classList.contains('inherited') ?? o.dataset.kind === 'inherited',
    x: 0,
    y: 0,
    y0: 0,
    order: 0,
    litRank: 0,
  })).filter((s) => Number.isFinite(s.score));
  [...stars]
    .filter((s) => s.high)
    .sort((a, b) => b.score - a.score)
    .forEach((s, i) => (s.litRank = i));
  const highCount = stars.filter((s) => s.high).length;
  const byCode = new Map(stars.map((s) => [s.code, s]));
  const font = getComputedStyle(root).fontFamily;

  root.dataset.constellation = '';
  box.hidden = false;

  let layout: Layout | null = null;
  let dpr = 1;
  let sprite: HTMLCanvasElement | null = null;
  let progress = 1;
  let family: string | null = null;
  let picked: Star | null = null;
  /** The occupation pointed at while the finder shows how it works. */
  let shownStar: Star | null = null;
  /** The ring travels from one occupation to the next. */
  const GLIDE = 420;
  let ring: { x: number; y: number } | null = null;
  let origin: { x: number; y: number } | null = null;
  let glideStart = 0;
  let frame = 0;
  /** The reader has taken over: the scroll no longer drives the chart. */
  let explored = false;

  /** A ring, a leader and the name, beside the chart's edge or above the axis. */
  function name(star: Star, row: LabelRow, alpha: number, strong = false): void {
    if (!layout) return;
    const { width, height, radius } = layout;
    const { x, y } = star;
    const ly = { top: 18, second: 40, 'above-axis': height - 72, axis: height - 32 }[row];
    const up = ly < y;
    ctx!.font = `${strong ? 600 : 400} 13px ${font}`;
    ctx!.textAlign = 'left';
    let text = star.name;
    while (text.length > 8 && ctx!.measureText(text).width > width - 16)
      text = text.replace(/…$/, '').slice(0, -2).trimEnd() + '…';
    const w = ctx!.measureText(text).width;
    // Names start at their star; far right they are centred on it instead.
    const lx = Math.min(width - 8 - w, Math.max(8, x - (x > width * 0.7 ? w / 2 : 10)));
    ctx!.globalAlpha = alpha;
    ctx!.strokeStyle = TEXT;
    ctx!.lineWidth = 1;
    ctx!.beginPath();
    ctx!.arc(x, y, radius + 3.5, 0, Math.PI * 2);
    ctx!.moveTo(x, y + (up ? -1 : 1) * (radius + 3.5));
    ctx!.lineTo(x, up ? ly + 5 : ly - 13);
    ctx!.stroke();
    ctx!.lineWidth = 5;
    ctx!.lineJoin = 'round';
    ctx!.strokeStyle = '#091d2b';
    ctx!.strokeText(text, lx, ly);
    ctx!.fillStyle = TEXT;
    ctx!.fillText(text, lx, ly);
    ctx!.globalAlpha = 1;
  }

  /** Where the ring is now: at its star, or on the way there. */
  function ringAt(star: Star): Star {
    const k = origin ? ease((performance.now() - glideStart) / GLIDE) : 1;
    if (!origin || k >= 1) {
      origin = null;
      ring = { x: star.x, y: star.y };
      return star;
    }
    ring = { x: origin.x + (star.x - origin.x) * k, y: origin.y + (star.y - origin.y) * k };
    return { ...star, ...ring };
  }
  /** Paints the ring at its new star, moving there when there is one to leave and motion is on. */
  function glide(): void {
    cancelAnimationFrame(frame);
    origin = ring && !isMotionPaused() ? ring : null;
    glideStart = performance.now();
    const step = () => {
      paint();
      if (origin) frame = requestAnimationFrame(step);
    };
    step();
  }

  function paint(): void {
    if (!ctx || !layout || !sprite) return;
    const view = layout;
    const p = progress;
    const { width, height, radius: r } = view;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    // 1 · Scale: score ticks, faint, then their labels.
    ctx.font = `11px ${MONO}`;
    ctx.textBaseline = 'alphabetic';
    ctx.globalAlpha = clamp(p / 0.12);
    ctx.lineWidth = 1;
    for (let v = 0; v <= view.max; v += 20) {
      const x = view.x(v);
      ctx.strokeStyle = GRID;
      ctx.setLineDash([1, 3]);
      ctx.beginPath();
      ctx.moveTo(Math.round(x) + 0.5, view.top - 6);
      ctx.lineTo(Math.round(x) + 0.5, view.bottom + 4);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = v === threshold ? WARM : MUTED;
      ctx.textAlign = v === 0 ? 'left' : v === view.max ? 'right' : 'center';
      ctx.fillText(String(v), x, height - 8);
    }
    ctx.globalAlpha = 1;

    // 2 · Frontier at 60, drawn from the top.
    const frontier = clamp((p - 0.5) / 0.1);
    if (frontier > 0) {
      const x = Math.round(view.x(threshold)) + 0.5;
      ctx.strokeStyle = WARM;
      ctx.setLineDash([3, 2]);
      ctx.beginPath();
      ctx.moveTo(x, view.top - 26);
      ctx.lineTo(x, view.top - 26 + (view.bottom - view.top + 30) * frontier);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 3 · Stars: the dimmed ones first, then the neutral, then the warm ones on top.
    const lit = (s: Star) =>
      s.high ? clamp((p - 0.6 - (s.litRank / Math.max(1, highCount)) * 0.18) / 0.04) : 0;
    const on = (s: Star) => family === null || familyOf(s.code) === family;
    const warm: Array<[number, number, number]> = [];
    for (const pass of [false, true]) {
      for (const s of stars) {
        if (on(s) !== pass) continue;
        const k = ease((p - 0.06 - s.order * 0.14) / 0.3);
        const y = s.y0 + (s.y - s.y0) * k;
        const glowing = pass ? lit(s) : 0;
        if (glowing > 0) warm.push([s.x, y, glowing]);
        if (glowing >= 1) continue;
        ctx.globalAlpha = pass ? (family === null ? 0.42 + 0.4 * k : 1) * (1 - glowing) : 0.2;
        ctx.fillStyle = ctx.strokeStyle = ICE;
        ctx.beginPath();
        ctx.arc(s.x, y, r, 0, Math.PI * 2);
        if (s.inherited) ctx.stroke();
        else ctx.fill();
      }
    }
    const size = sprite.width / dpr;
    for (const [x, y, a] of warm) {
      ctx.globalAlpha = a;
      ctx.drawImage(sprite, x - size / 2, y - size / 2, size, size);
    }
    ctx.globalAlpha = 1;

    // 4 · Names: the reader's choice, the top of a family, or the landmarks.
    const shown = clamp((p - 0.84) / 0.1);
    const named = shown * view.names;
    // The finder's demonstration waits for this.
    root.toggleAttribute('data-drawn', shown === 1);
    if (!shown) return;
    if (picked) return name(ringAt(picked), 'top', 1, true);
    if (shownStar) return name(ringAt(shownStar), 'top', 1, true);
    ring = null;
    if (family !== null) {
      const top = stars.filter(on).sort((a, b) => b.score - a.score)[0];
      if (top) name(top, 'top', 1);
      return;
    }
    for (const [code, row] of LANDMARKS) {
      const star = byCode.get(code === 'example' ? (root.dataset.example ?? '') : code);
      if (star && named) name(star, row, named);
    }
    // The groups without a score, apart from the scale.
    if (!unscored || !named) return;
    ctx.globalAlpha = named;
    ctx.strokeStyle = ctx.fillStyle = MUTED;
    ctx.lineWidth = 1;
    for (let i = 0; i < unscored; i++) {
      ctx.beginPath();
      ctx.arc(view.left + 3 + i * 8, 14, 2.5, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.font = `11px ${MONO}`;
    ctx.textAlign = 'left';
    ctx.fillText('Not scored', view.left + 6 + unscored * 8, 18);
    ctx.globalAlpha = 1;
  }
  const resize = () => {
    const width = Math.round(canvas.clientWidth);
    const height = Math.round(canvas.clientHeight);
    if (width < 200 || height < 120) return;
    const nextDpr = Math.min(2, window.devicePixelRatio || 1);
    if (layout && layout.width === width && layout.height === height && dpr === nextDpr) return;
    dpr = nextDpr;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    layout = layoutStars(stars, width, height);
    sprite = starSprite(layout.radius, dpr);
    paint();
  };
  resize();
  new ResizeObserver(resize).observe(canvas);

  // A click on or near a star chooses it, through the select, so the finder hears it too.
  canvas.addEventListener('click', (event) => {
    if (!layout) return;
    const rect = canvas.getBoundingClientRect();
    const px = event.clientX - rect.left;
    const py = event.clientY - rect.top;
    let best: Star | null = null;
    let dist = 18;
    for (const s of stars) {
      const d = Math.hypot(s.x - px, s.y - py);
      if (d < dist) {
        dist = d;
        best = s;
      }
    }
    if (!best) return;
    select.value = best.code;
    select.dispatchEvent(new Event('change'));
  });

  const explore = () => {
    explored = true;
    progress = 1;
    shownStar = null;
    glide();
  };
  select.addEventListener('change', () => {
    picked = byCode.get(select.value) ?? null;
    family = picked && familyOf(picked.code);
    explore();
  });
  root.addEventListener('example', paint);
  // The finder's short demonstration: nothing is chosen, and an empty code ends it.
  root.addEventListener('preview', (event) => {
    if (explored) return;
    shownStar = byCode.get((event as CustomEvent<string>).detail) ?? null;
    glide();
  });
  root.addEventListener('family', (event) => {
    family = (event as CustomEvent<string>).detail || null;
    picked = null;
    explore();
  });
  // Names use the body font, which may arrive after the first paint.
  void document.fonts.ready.then(paint);

  // The list and the card grow and shrink: the scenes below start from the new height.
  const finder = document.querySelector<HTMLElement>('[data-occupation-finder]');
  let known = finder?.offsetHeight ?? 0;
  if (finder)
    new ResizeObserver(() => {
      if (finder.offsetHeight === known) return;
      known = finder.offsetHeight;
      refreshScenes();
    }).observe(finder);

  registerScene(root.closest<HTMLElement>('[data-scene]') ?? root, {
    stacked: true,
    // Finished before it is held, so it can be read at full size before the finder arrives.
    lead: 0.45,
    // Under it, the search, the result and the list need the window more than the chart does.
    compact: ({ svh, phone, top }) =>
      Math.max(COMPACT_MIN, Math.min(0.29 * svh, phone ? 210 : 270, svh - top - FINDER_ROOM)),
    progress: (p) => {
      if (explored) return;
      if (Math.abs(p - progress) < 0.002 && p < 1) return;
      progress = p;
      paint();
    },
    final: () => {
      progress = 1;
      paint();
    },
  });
  return true;
}
