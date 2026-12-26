/**
 * The report's floating island (9.6). While the reader scrolls down it folds to Home,
 * the progress ring and the motion pause; a deliberate move up opens it out again.
 *
 * "Deliberate" is read from distance or speed: 72 px of travel upwards, or a flick
 * faster than 0.9 px per millisecond. Small corrections and the jitter of a thumb
 * leave it alone. It stays open near the top and the end of the report, while its
 * menu is open, while focus is inside it, so a keyboard reader never loses it, and
 * while the first-visit hints point at its buttons (islands/island-hints.ts).
 * The pause button is part of the folded capsule too: it never hides (WCAG 2.2.2).
 */

export type IslandState = 'full' | 'mini';

export interface IslandInput {
  /** Scroll position now and at the previous frame, in px. */
  y: number;
  lastY: number;
  /** Milliseconds since the previous frame. */
  dt: number;
  /** Signed travel in the current direction so far, in px (down positive). */
  travel: number;
  /** Height of the page and of the viewport, in px. */
  scrollHeight: number;
  viewportHeight: number;
  /** Menu open, focus inside or hints showing: the island holds open. */
  held: boolean;
  state: IslandState;
}

export const ISLAND_TOP_ZONE = 140;
export const ISLAND_FOLD_TRAVEL = 40;
export const ISLAND_OPEN_TRAVEL = 72;
export const ISLAND_OPEN_SPEED = 0.9;

/** Pure: the next state and the travel to carry forward. */
export function nextIslandState(input: IslandInput): { state: IslandState; travel: number } {
  const { y, lastY, dt, scrollHeight, viewportHeight, held, state } = input;
  const dy = y - lastY;
  // Keep counting in one direction; a change of direction starts again from zero.
  const travel =
    dy === 0 ? input.travel : Math.sign(dy) === Math.sign(input.travel) ? input.travel + dy : dy;

  const nearTop = y < ISLAND_TOP_ZONE;
  const nearEnd = y + viewportHeight >= scrollHeight - 8;
  if (held || nearTop || nearEnd) return { state: 'full', travel };

  if (state === 'full' && travel > ISLAND_FOLD_TRAVEL) return { state: 'mini', travel };
  if (state === 'mini' && dy < 0) {
    const speed = dt > 0 ? -dy / dt : 0;
    if (-travel > ISLAND_OPEN_TRAVEL || speed > ISLAND_OPEN_SPEED) return { state: 'full', travel };
  }
  return { state, travel };
}

export interface IslandOptions {
  /** Draw the page's scroll progress on the ring. The report leaves this to its
   * scroll director (lib/motion.ts); The Project has no director, so the island does it. */
  progress?: boolean;
  /** Close the menu on Escape and on a tap outside it. The report's
   * chapter-navigation.ts already does this. */
  dismiss?: boolean;
}

export function initReportIsland(options: IslandOptions = {}): void {
  const island = document.querySelector<HTMLElement>('[data-island]');
  const menu = island?.querySelector<HTMLDetailsElement>('details');
  if (!island || !menu) return;
  const ring = options.progress ? island.querySelector<SVGElement>('[data-scroll-progress]') : null;

  let state: IslandState = 'full';
  let lastY = window.scrollY;
  let lastT = performance.now();
  let travel = 0;
  let pending = false;

  // Keyboard focus holds the island open; a tap on the pause leaves it folded.
  const keyboardFocus = () => island.querySelector(':focus-visible') !== null;
  const isHeld = () => menu.open || keyboardFocus() || 'hinting' in island.dataset;

  const apply = (next: IslandState) => {
    if (next === state) return;
    state = next;
    island.dataset.islandState = next;
  };

  const update = () => {
    pending = false;
    const now = performance.now();
    const y = Math.max(0, window.scrollY);
    const result = nextIslandState({
      y,
      lastY,
      dt: now - lastT,
      travel,
      scrollHeight: document.documentElement.scrollHeight,
      viewportHeight: window.innerHeight,
      held: isHeld(),
      state,
    });
    travel = result.travel;
    lastY = y;
    lastT = now;
    apply(result.state);
    if (ring) {
      const range = document.documentElement.scrollHeight - window.innerHeight;
      const value = range > 0 ? Math.min(1, y / range) : 0;
      ring.style.setProperty('--progress', value.toFixed(4));
    }
  };

  const schedule = () => {
    if (pending) return;
    pending = true;
    window.requestAnimationFrame(update);
  };

  // A tap on the folded ring opens the menu at once, and the capsule opens out with it.
  island.addEventListener('focusin', () => {
    if (keyboardFocus()) apply('full');
  });
  menu.addEventListener('toggle', () => {
    if (menu.open) apply('full');
  });

  if (options.dismiss) {
    const summary = menu.querySelector('summary');
    document.addEventListener('click', (event) => {
      if (!menu.open || !(event.target instanceof Element)) return;
      if (!menu.contains(event.target) || event.target.closest('a')) menu.open = false;
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && menu.open) {
        menu.open = false;
        summary?.focus({ preventScroll: true });
      }
    });
  }

  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  window.addEventListener('pageshow', () => {
    lastY = window.scrollY;
    travel = 0;
    schedule();
  });
  update();
}
