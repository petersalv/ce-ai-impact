/**
 * Home · Europe in 10,000 points.
 *
 * The points are placed at build time (`lib/home-points.ts`): each one is an
 * equal share of the EU's covered employees, and the lit ones are in highly
 * exposed occupations. The plate's SVG map stays underneath as the no-script
 * view. The points are decorative.
 *
 * On arrival they appear one after another, in random order, until the map is
 * full; reduced or paused motion draws them all at once. The mouse, or a
 * finger, parts the points around it and they spring back to their places. A
 * tap sends one ring of light over the map, and a pressed door draws its line.
 * No script runs while idle: the light that circles the dial is CSS only
 * (cover.css), and this module just prints the brighter points it uncovers.
 */

import { isMotionPaused } from '../lib/motion-state';

export interface Point {
  /** Home position, in atlas units. */
  x: number;
  y: number;
  /** Offset from home and its velocity. */
  dx: number;
  dy: number;
  vx: number;
  vy: number;
}

/** How far the mouse is felt and how far it pushes, in atlas units. */
const REACH = 70;
const PUSH = 30;
/** A slightly loose spring: one soft overshoot on the way back. */
const STIFFNESS = 260;
const DAMPING = 20;

/** Moves a point for `dt` seconds, away from the mouse or back to its place. */
export function stepPoint(p: Point, mouseX: number, mouseY: number, dt: number): void {
  const ax = p.x - mouseX;
  const ay = p.y - mouseY;
  const push = Math.max(0, 1 / (Math.hypot(ax, ay) || REACH) - 1 / REACH) * PUSH;
  const ex = ax * push - p.dx;
  const ey = ay * push - p.dy;
  if (Math.hypot(ex, ey, p.vx / 9, p.vy / 9) < 0.05) {
    // At rest, exactly where it belongs.
    p.dx = ax * push;
    p.dy = ay * push;
    p.vx = p.vy = 0;
    return;
  }
  p.vx += (ex * STIFFNESS - p.vx * DAMPING) * dt;
  p.vy += (ey * STIFFNESS - p.vy * DAMPING) * dt;
  p.dx += p.vx * dt;
  p.dy += p.vy * dt;
}

/** Where the mouse is when it is not over the map: out of everyone's reach. */
const AWAY = 1e4;
const VIEW_W = 560;
const VIEW_H = 524;
/** How long the map takes to fill, in milliseconds. cover.css starts the dial's light after it. */
const FILL = 6000;

type Box = [x0: number, y0: number, x1: number, y1: number];

/** The smallest box around a run of x, y, x, y… */
function boxOf(values: number[]): Box {
  const xs = values.filter((_, i) => !(i % 2));
  const ys = values.filter((_, i) => i % 2);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

export async function initHomeField(): Promise<void> {
  const [canvas, warmCanvas, glow] = document.querySelectorAll<HTMLCanvasElement>('.cover-field');
  if (!canvas || !warmCanvas || !glow) return;

  const all: Point[] = [];
  try {
    const file = await (await fetch('/data/home-points.bin')).arrayBuffer();
    const at = new Uint16Array(file);
    for (let i = 0; i < at.length; i += 2) {
      all.push({ x: at[i]! / 10, y: at[i + 1]! / 10, dx: 0, dy: 0, vx: 0, vy: 0 });
    }
  } catch {
    return;
  }
  const warm = all.slice(0, +canvas.dataset.lit!);
  const ice = all.slice(warm.length);

  const styles = getComputedStyle(canvas);
  // Atlas units to CSS pixels, and to the pixels of the canvas.
  let scale = 0;
  let ratio = 0;
  /** The share of the points on the map so far. */
  let shown = 0;

  /**
   * Reprints every ink inside a box given in atlas units, or only adds the
   * points after the share `from`. The mouse then reprints just the patch it
   * disturbs, without redrawing 10,000 arcs on every frame.
   */
  function print([x0, y0, x1, y1]: Box, from = 0): void {
    const base = Math.max(0.7 / scale, 0.85);
    for (const [layer, points, colour, radius] of [
      [canvas!, ice, '--color-ice', base],
      [warmCanvas!, warm, '--color-warm', base * (scale < 0.6 ? 1.15 : 1.4)],
      [glow!, warm, '--home-glow', base * 1.8],
    ] as const) {
      // Out of sight until the map is full.
      if (from && layer === glow) continue;
      const ctx = layer.getContext('2d')!;
      ctx.save();
      ctx.beginPath();
      ctx.scale(ratio, ratio);
      ctx.rect(x0, y0, x1 - x0, y1 - y0);
      ctx.clip();
      if (!from) ctx.clearRect(x0, y0, x1 - x0, y1 - y0);
      ctx.fillStyle = styles.getPropertyValue(colour);
      ctx.beginPath();
      for (const p of points.slice(from * points.length, shown * points.length)) {
        const x = p.x + p.dx;
        const y = p.y + p.dy;
        if (x > x0 - 4 && x < x1 + 4 && y > y0 - 4 && y < y1 + 4) {
          ctx.moveTo(x + radius, y);
          ctx.arc(x, y, radius, 0, Math.PI * 2);
        }
      }
      ctx.fill();
      ctx.restore();
    }
  }
  const everything: Box = [0, 0, VIEW_W + 1, VIEW_H + 1];

  new ResizeObserver(([entry]) => {
    const { width, height } = entry!.contentRect;
    scale = Math.min(width / VIEW_W, height / VIEW_H);
    if (!scale) return;
    ratio = scale * Math.min(2, devicePixelRatio);
    // The map fills the bitmap; CSS centres it in its box (object-fit).
    canvas.width = warmCanvas.width = glow.width = Math.round(VIEW_W * ratio);
    canvas.height = warmCanvas.height = glow.height = Math.round(VIEW_H * ratio);
    print(everything);
  }).observe(canvas);

  // The map fills: a few points first, then many, then the last few.
  let start = 0;
  function fill(now: number): void {
    start ||= now;
    // Back from another page with its map already in place, or at rest: no wait.
    const t =
      isMotionPaused() || 'atlasArrived' in document.documentElement.dataset
        ? 1
        : Math.min(1, (now - start) / FILL);
    const from = shown;
    shown = t * t * (3 - 2 * t);
    print(everything, t < 1 ? from : 0);
    if (t < 1) requestAnimationFrame(fill);
  }
  canvas.closest('.cover-plate')!.classList.add('has-field');
  requestAnimationFrame(fill);

  let mouseX = AWAY;
  let mouseY = AWAY;
  let last = 0;
  let running = false;

  function frame(now: number): void {
    // The first frame, or one after a stall, counts as a single short step.
    const dt = last ? Math.min(0.03, (now - last) / 1000) : 0.016;
    last = now;
    const touched: number[] = [];
    for (const p of [...ice, ...warm]) {
      const { dx, dy } = p;
      stepPoint(p, mouseX, mouseY, dt);
      if (dx !== p.dx || dy !== p.dy) {
        touched.push(p.x + dx, p.y + dy, p.x + p.dx, p.y + p.dy);
      }
    }
    if (touched.length) {
      // A margin for the radius, on whole pixels so the patch leaves no seam.
      const snap = (v: number, i: number) => Math.round((v + (i < 2 ? -4 : 4)) * ratio) / ratio;
      print(boxOf(touched).map(snap) as Box);
      requestAnimationFrame(frame);
    } else {
      // Every point is at rest: stop until the mouse moves again.
      last = 0;
      running = false;
    }
  }
  function follow(x: number, y: number): void {
    mouseX = x;
    mouseY = y;
    if (!running) requestAnimationFrame(frame);
    running = true;
  }

  // cover.css lets the pointer through every layer, so offsets count from the stage.
  const stage = canvas.parentElement!;
  stage.addEventListener('pointermove', (event) => {
    if (!scale || isMotionPaused()) return;
    follow(
      (event.offsetX - stage.clientWidth / 2) / scale + VIEW_W / 2,
      (event.offsetY - stage.clientHeight / 2) / scale + VIEW_H / 2,
    );
  });
  stage.addEventListener('pointerleave', () => follow(AWAY, AWAY));

  // One ring of light from a tap on the map, or a line along the pressed door
  // (a tap ends too soon for :active). Both looks are in cover.css.
  const wave = document.querySelector<HTMLElement>('[data-home-wave]')!;
  document.addEventListener('click', (event) => {
    if (isMotionPaused()) return;
    const target = event.target as Element;
    if (target === stage) {
      wave.style.cssText = `--x:${event.offsetX}px;--y:${event.offsetY}px`;
      wave.animate({ '--r': ['0px', '500px'], opacity: [1, 0] }, 1500);
    }
    target
      .closest('.cover-door')
      ?.animate({ scale: ['0 1', '1', '1'] }, { duration: 900, pseudoElement: '::after' });
  });
}
