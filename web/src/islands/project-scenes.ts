/**
 * The two scenes of The Project that need a script; every other effect on the
 * page is a CSS scroll timeline. There is no GSAP here: the field
 * draws only when the scroll or the pointer moves, so a still page stays idle.
 *
 * Without JavaScript, with reduced motion or when paused, the figures show
 * their published text and CSS paints the finished grid.
 */
import { countUp } from '../lib/count-up';
import { isMotionPaused } from '../lib/motion-state';

/** Dots in the field: 171 × 29 and 87 × 57 give the same count. */
export const FIELD_DOTS = 4959;
const GROUPS = 28;
const REACH = 46;

const ease = (t: number) => t * t * (3 - 2 * t);
const noise = (i: number) => {
  const n = Math.sin(i * 127.1) * 43758.5453;
  return n - Math.floor(n);
};

/** A dot's fixed path for a number of columns: where it leaves from, where it lands and its wait. */
interface DotPath {
  x: number;
  y: number;
  fromX: number;
  fromY: number;
  wait: number;
}
const layouts = new Map<number, DotPath[]>();

/** Worked out once per layout, so a frame only has to move the dots. */
function dotPaths(columns: number): DotPath[] {
  let dots = layouts.get(columns);
  if (!dots) {
    dots = Array.from({ length: FIELD_DOTS }, (_, i) => {
      const x = ((i % columns) + 0.5) / columns;
      const y = (Math.floor(i / columns) + 0.5) / (FIELD_DOTS / columns);
      // Dots leave from 28 loose groups and settle from left to right.
      const group = i % GROUPS;
      const angle = noise(i) * 6.283;
      const spread = Math.sqrt(noise(i + 9000)) * 0.12;
      return {
        x,
        y,
        fromX:
          ((group % 7) + 0.5 + (noise(group + 50) - 0.5) * 0.7) / 7 +
          Math.cos(angle) * spread * 0.6,
        fromY: (Math.floor(group / 7) + 0.5) / 4 + Math.sin(angle) * spread,
        wait: x * 0.45 + noise(i + 500) * 0.15,
      };
    });
    layouts.set(columns, dots);
  }
  return dots;
}

const settledAt = ({ wait }: DotPath, progress: number) =>
  ease(Math.max(0, Math.min(1, (progress - wait) / 0.4)));

/** Pure: where a dot is, from 0 to 1 on both axes, and how settled it is. */
export function fieldDot(i: number, columns: number, progress: number) {
  const path = dotPaths(columns)[i]!;
  const { x, y, fromX, fromY } = path;
  const settled = settledAt(path, progress);
  return { x: fromX + (x - fromX) * settled, y: fromY + (y - fromY) * settled, settled };
}

function initField(stage: HTMLElement): void {
  const canvas = stage.querySelector('canvas');
  const context = canvas?.getContext('2d');
  if (!canvas || !context) return;
  const style = getComputedStyle(stage);
  const resting = style.getPropertyValue('--surface-accent');
  const moving = style.getPropertyValue('--surface-accent-strong');
  let pointer: { x: number; y: number } | null = null;
  let pending = false;
  let drawn = '';

  const draw = () => {
    pending = false;
    const live = !isMotionPaused();
    stage.classList.toggle('is-live', live);
    const box = stage.getBoundingClientRect();
    if (!live || box.bottom < 0 || box.top > innerHeight) return;
    // Complete when the field's centre reaches the middle of the screen.
    const start = innerHeight * 0.96;
    const end = innerHeight * 0.5 - box.height / 2;
    const progress = Math.max(0, Math.min(1, (start - box.top) / (start - end)));
    const scale = Math.min(2, devicePixelRatio);
    const state = [progress, box.width, scale, pointer?.x, pointer?.y].join();
    if (state === drawn) return;
    drawn = state;
    const width = Math.floor(box.width * scale);
    const height = Math.floor(box.height * scale);
    // A new size also clears the canvas; otherwise clear it without a new bitmap.
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    } else {
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.clearRect(0, 0, width, height);
    }
    context.setTransform(scale, 0, 0, scale, 0, 0);
    const columns = box.width < 640 ? 87 : 171;
    const size = (box.width / columns) * 0.52;
    const paths = dotPaths(columns);
    for (const settling of [false, true]) {
      context.fillStyle = settling ? moving : resting;
      for (const path of paths) {
        const settled = settledAt(path, progress);
        if ((settled > 0 && settled < 1) !== settling) continue;
        let x = (path.fromX + (path.x - path.fromX) * settled) * box.width;
        let y = (path.fromY + (path.y - path.fromY) * settled) * box.height;
        if (pointer) {
          const dx = x - pointer.x;
          const dy = y - pointer.y;
          const distance = Math.hypot(dx, dy) || 1;
          const push = Math.max(0, 1 - distance / REACH) * 14;
          x += (dx / distance) * push;
          y += (dy / distance) * push;
        }
        context.fillRect(x - size / 2, y - size / 2, size, size);
      }
    }
  };
  const schedule = () => {
    if (pending) return;
    pending = true;
    requestAnimationFrame(draw);
  };
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', schedule);
  addEventListener('ce:motion-change', schedule);
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    stage.addEventListener('pointermove', (event) => {
      const box = stage.getBoundingClientRect();
      pointer = { x: event.clientX - box.left, y: event.clientY - box.top };
      schedule();
    });
    stage.addEventListener('pointerleave', () => {
      pointer = null;
      schedule();
    });
  }
  draw();
}

/** The count of the report's Chapter 01, once, for totals still below the screen. */
function initTotals(grid: HTMLElement): void {
  if (isMotionPaused() || grid.getBoundingClientRect().top < innerHeight) return;
  const totals = [...grid.querySelectorAll('dd')].flatMap((el) => {
    const count = countUp(el.textContent!.trim());
    return count ? [{ el, count }] : [];
  });
  // Out of sight while they wait, never at zero.
  grid.classList.add('is-waiting');
  const observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      const from = performance.now();
      const step = (now: number) => {
        grid.classList.remove('is-waiting');
        let running = false;
        totals.forEach(({ el, count }, i) => {
          const t = isMotionPaused() ? 1 : Math.max(0, Math.min(1, (now - from - i * 70) / 800));
          running ||= t < 1;
          el.style.visibility = t > 0 ? '' : 'hidden';
          const { pad, text } = count.at(1 - (1 - t) ** 3);
          const rest = document.createElement('span');
          rest.style.visibility = 'hidden';
          rest.textContent = pad;
          el.replaceChildren(...(pad ? [rest] : []), text);
        });
        if (running) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    },
    { rootMargin: '0px 0px -18% 0px' },
  );
  observer.observe(grid);
  addEventListener('ce:motion-change', () => grid.classList.remove('is-waiting'));
}

export function initProjectScenes(): void {
  document.querySelectorAll<HTMLElement>('[data-field]').forEach(initField);
  document.querySelectorAll<HTMLElement>('.volume-grid').forEach(initTotals);
}
