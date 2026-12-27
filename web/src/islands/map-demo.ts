import { isMotionPaused } from '../lib/motion-state';

/**
 * 04A · A short demonstration that the countries of the map can be chosen. The
 * first time the map and its key figures are in view together, a light touch
 * falls on three countries in turn: each one lights up and its figures show
 * below, as they do for the reader. Then the map returns to its opening state.
 * It runs once per visit and any use of the map ends it. With reduced or paused
 * motion it does not run.
 */
const SETTLE = 900;
/** From the start of the touch until the country lights up. */
const PRESS = 280;
const HOLD = 1500;
/** Wait before looking again whether the map has finished drawing with the scroll. */
const RETRY = 200;
/** Nothing runs behind an open menu or panel. */
const PANEL = '.report-chapters-menu[open],dialog[open],[data-evidence-backdrop]:not([hidden])';

export function initMapDemo(
  root: HTMLElement,
  light: (country: SVGUseElement | null) => void,
): () => void {
  const map = root.querySelector<SVGSVGElement>('[data-ch04-demo]');
  const facts = root.querySelector<HTMLElement>('.ch04-map-facts');
  const touch = root.querySelector<SVGCircleElement>('[data-ch04-touch]');
  const area = map?.parentElement;
  if (!map || !facts || !touch || !area || isMotionPaused()) return () => undefined;

  const countries = Array.from(map.querySelectorAll<SVGUseElement>('[data-ch04-map-geo]'));
  const stops = map.dataset.ch04Demo!.split(',').map((stop) => {
    const [geo, x, y] = stop.split(' ');
    return { country: countries.find((el) => el.dataset.ch04MapGeo === geo), x: x!, y: y! };
  });
  const run = new AbortController();
  const { signal } = run;
  let timer = 0;
  let running = false;

  const stop = (): void => {
    if (signal.aborted) return;
    run.abort();
    window.clearTimeout(timer);
    seen.disconnect();
    touch.classList.remove('is-on');
    if (!running) return;
    light(null);
    // Screen readers hear the figures the reader asks for, not the demonstration.
    window.setTimeout(() => facts.setAttribute('aria-live', 'polite'), 100);
  };
  const show = (index: number): void => {
    const covered = document.querySelector(PANEL) !== null;
    // The figures can come into view before the countries have finished drawing.
    if (!index && (covered || countries.some((el) => el.style.opacity))) {
      timer = window.setTimeout(() => show(0), RETRY);
      return;
    }
    const next = stops[index];
    if (covered || !next?.country) return stop();
    const { country } = next;
    running = true;
    facts.setAttribute('aria-live', 'off');
    touch.setAttribute('cx', next.x);
    touch.setAttribute('cy', next.y);
    touch.classList.remove('is-on');
    // Restart the touch on the next country.
    void touch.getBoundingClientRect();
    touch.classList.add('is-on');
    timer = window.setTimeout(() => {
      light(country);
      timer = window.setTimeout(() => show(index + 1), HOLD);
    }, PRESS);
  };

  // Starts once the map and its figures have been in view for a moment, and ends if they leave.
  const inView = new Map<Element, boolean>();
  const seen = new IntersectionObserver(
    (entries) => {
      for (const { target, intersectionRatio } of entries)
        inView.set(target, intersectionRatio >= (target === map ? 0.6 : 0.9));
      const ready = Boolean(inView.get(map) && inView.get(facts));
      if (running) {
        if (!ready) stop();
        return;
      }
      window.clearTimeout(timer);
      if (ready) timer = window.setTimeout(() => show(0), SETTLE);
    },
    { threshold: [0.6, 0.9] },
  );
  seen.observe(map);
  seen.observe(facts);

  // Captured, so the demonstration is gone before the map answers the reader. A finger that
  // only scrolls past ends it once it runs, and does not cancel it before.
  const early = { signal, capture: true };
  area.addEventListener('pointerdown', () => running && stop(), { ...early, passive: true });
  area.addEventListener('click', stop, early);
  area.addEventListener('focus', stop, early);
  area.addEventListener(
    'pointerover',
    (event) => {
      if (event.pointerType !== 'touch' && countries.some((el) => el === event.target)) stop();
    },
    early,
  );
  document.addEventListener('visibilitychange', () => document.hidden && stop(), { signal });
  window.addEventListener('ce:motion-change', () => isMotionPaused() && stop(), { signal });
  return stop;
}
