import { isMotionPaused } from '../lib/motion-state';

/**
 * 03A · A short demonstration of "Where do you fit in?". The first time the
 * examples are in view, three of them light up in turn while the ring on the
 * chart travels to each one. Their scores stay hidden for the reader to find.
 * It runs once per visit and any use of the finder or the chart ends it. With
 * reduced or paused motion it does not run.
 */
const DEMO = ['2221', '2642', '2643'];
const SETTLE = 900;
const HOLD = 1300;
/** Wait before looking again whether the chart has finished drawing with the scroll. */
const RETRY = 200;

export function initFinderDemo(
  root: HTMLElement,
  chart: HTMLElement,
  select: HTMLSelectElement,
): void {
  const examples = root.querySelector<HTMLElement>('.finder-tries');
  if (!examples || isMotionPaused()) return;
  const run = new AbortController();
  let timer = 0;
  let lit: HTMLElement | null = null;

  const point = (code: string): void => {
    lit?.removeAttribute('data-demo');
    lit = code ? examples.querySelector<HTMLElement>(`[data-try="${code}"]`) : null;
    lit?.setAttribute('data-demo', '');
    chart.dispatchEvent(new CustomEvent('preview', { detail: code }));
  };
  const stop = (): void => {
    if (run.signal.aborted) return;
    run.abort();
    window.clearTimeout(timer);
    seen.disconnect();
    if (lit) point('');
  };
  const show = (index: number): void => {
    // The examples come into view before the chart can show the ring.
    if (!index && !chart.hasAttribute('data-drawn')) {
      timer = window.setTimeout(() => show(0), RETRY);
      return;
    }
    const code = DEMO[index];
    if (!code) return stop();
    point(code);
    timer = window.setTimeout(() => show(index + 1), HOLD);
  };

  // Starts once the examples have been in view for a moment, and ends if they leave.
  const seen = new IntersectionObserver(
    ([entry]) => {
      window.clearTimeout(timer);
      if (entry!.intersectionRatio >= 0.9) timer = window.setTimeout(() => show(0), SETTLE);
      else if (lit) stop();
    },
    { threshold: 0.9 },
  );
  seen.observe(examples);

  const { signal } = run;
  for (const area of [root, chart]) {
    area.addEventListener('pointerdown', stop, { signal, passive: true });
    area.addEventListener('focusin', stop, { signal });
  }
  // Every choice goes through the select, a link with an occupation too.
  select.addEventListener('change', stop, { signal });
  document.addEventListener('visibilitychange', () => document.hidden && stop(), { signal });
  window.addEventListener('ce:motion-change', () => isMotionPaused() && stop(), { signal });
}
