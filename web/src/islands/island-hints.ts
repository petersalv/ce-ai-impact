/**
 * First-visit hints for the floating menu. One small label hops under the chapter
 * menu, the territory and the motion pause, says what each does and leaves: about 4.5 s
 * in all, once per browser.
 *
 * They start as the report opens and run to the end while the reader scrolls: the island
 * holds open for them (`data-hinting`, read by report-island.ts) and folds afterwards.
 * Using the menu, or Escape, ends them. The label never takes a tap, and it is hidden from
 * assistive technology because every button already carries its own name.
 * Reduced motion and *Pause motion* give direct cuts from one label to the next.
 */
import { isMotionPaused } from '../lib/motion-state';

export const HINTS_SEEN_KEY = 'ce-ai-impact:menu-hints-seen';

const HOLD = 1250;
const HOP = 340;
const EDGE = 8;
const PADDING = 26;

interface Step {
  target: string;
  text: (button: HTMLElement) => string;
}

const STEPS: readonly Step[] = [
  { target: '.report-island__summary', text: () => 'Jump to a chapter' },
  { target: '[data-picker-open]', text: () => 'Switch country' },
  {
    target: '[data-motion-toggle]',
    text: (button) => (button.dataset.paused === 'true' ? 'Resume animations' : 'Pause animations'),
  },
];

export interface HintPlace {
  left: number;
  width: number;
  /** Where the tail points, from the left of the label. */
  tail: number;
}

/** Pure: centre the label under its button, inside the page's edges, tail on the button. */
export function placeHint(centre: number, width: number, room: number): HintPlace {
  const left = Math.max(EDGE, Math.min(centre - width / 2, room - EDGE - width));
  return { left, width, tail: centre - left };
}

const wait = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

function part(className: string, tag = 'span'): HTMLElement {
  const element = document.createElement(tag);
  element.className = className;
  return element;
}

export function initIslandHints(): void {
  const island = document.querySelector<HTMLElement>('[data-island]');
  if (!island) return;
  try {
    if (window.localStorage.getItem(HINTS_SEEN_KEY) === 'true') return;
  } catch {
    // Without storage they could not be remembered, and would come back on every page.
    return;
  }

  const hint = part('island-hint', 'div');
  const pill = part('island-hint__pill', 'div');
  const tail = part('island-hint__tail');
  const label = part('island-hint__text');
  const measure = part('island-hint__measure');
  hint.setAttribute('aria-hidden', 'true');
  pill.append(tail, label);
  hint.append(pill, measure);

  const run = new AbortController();
  let timer = 0;
  let target: HTMLElement | null = null;

  const stop = () => {
    if (run.signal.aborted) return;
    run.abort();
    window.clearTimeout(timer);
    target?.classList.remove('island-hint-target');
    hint.classList.remove('is-on');
    window.setTimeout(() => hint.remove(), 200);
    if ('hinting' in island.dataset) {
      delete island.dataset.hinting;
      // Let the island fold now if the reader has scrolled meanwhile.
      window.dispatchEvent(new Event('scroll'));
    }
  };

  const show = (index: number, from?: HintPlace) => {
    const step = STEPS[index];
    const button = step && island.querySelector<HTMLElement>(step.target);
    if (!step || !button) {
      stop();
      return;
    }
    const words = step.text(button);
    measure.textContent = words;
    label.textContent = words;
    const box = button.getBoundingClientRect();
    const to = placeHint(
      box.left + box.width / 2,
      Math.ceil(measure.getBoundingClientRect().width) + PADDING,
      document.documentElement.clientWidth,
    );
    hint.style.transform = `translateX(${to.left}px)`;
    pill.style.width = `${to.width}px`;
    pill.style.setProperty('--tail', `${to.tail}px`);
    hint.classList.add('is-on');
    target?.classList.remove('island-hint-target');
    target = button;
    target.classList.add('island-hint-target');

    if (!isMotionPaused()) {
      if (from) hop(from, to);
      else
        pill.animate([{ transform: 'translateY(-12px) scale(.72)' }, { transform: 'none' }], {
          duration: 380,
          easing: 'cubic-bezier(.3,1.35,.5,1)',
        });
    }
    timer = window.setTimeout(() => show(index + 1, to), HOLD + (from ? HOP : 0));
  };

  const hop = (from: HintPlace, to: HintPlace) => {
    const travel = { duration: HOP, easing: 'cubic-bezier(.45,.05,.25,1)' };
    const point = (x: number) => `translateX(${x}px) rotate(45deg)`;
    hint.animate(
      [{ transform: `translateX(${from.left}px)` }, { transform: `translateX(${to.left}px)` }],
      travel,
    );
    pill.animate([{ width: `${from.width}px` }, { width: `${to.width}px` }], travel);
    tail.animate([{ transform: point(from.tail) }, { transform: point(to.tail) }], travel);
    label.animate([{ opacity: 0 }, { opacity: 0, offset: 0.4 }, { opacity: 1 }], HOP);
    // A short crouch, off the ground, a soft landing.
    pill.animate(
      [
        { transform: 'none' },
        { transform: 'scale(1.03,.9)', offset: 0.16 },
        { transform: 'translateY(-5px)', offset: 0.52 },
        { transform: 'translateY(1.5px) scale(1.03,.93)', offset: 0.82 },
        { transform: 'none' },
      ],
      { duration: HOP + 120, easing: 'ease-in-out' },
    );
  };

  const start = async () => {
    // A tab opened in the background waits until someone looks at it.
    if (document.hidden) {
      await new Promise<void>((resolve) =>
        document.addEventListener('visibilitychange', () => resolve(), { once: true }),
      );
    }
    // Measure with the real font, but never wait long for it.
    await Promise.race([document.fonts.load('500 13px Inter').catch(() => []), wait(250)]);
    if (run.signal.aborted) return;
    if (island.querySelector('details[open]')) {
      stop();
      return;
    }
    try {
      window.localStorage.setItem(HINTS_SEEN_KEY, 'true');
    } catch {
      // Nothing to remember it with: showing them once now is still right.
    }
    const folded = island.dataset.islandState === 'mini';
    island.dataset.hinting = '';
    if (folded) {
      window.dispatchEvent(new Event('scroll'));
      await wait(400);
      if (run.signal.aborted) return;
    }
    island.append(hint);
    // Settle the hidden state first, so the label fades in.
    void hint.offsetWidth;
    show(0);
  };

  const { signal } = run;
  const width = window.innerWidth;
  island.addEventListener('pointerdown', stop, { signal, passive: true });
  island.addEventListener(
    'focusin',
    () => {
      if (island.querySelector(':focus-visible')) stop();
    },
    { signal },
  );
  window.addEventListener('keydown', (event) => event.key === 'Escape' && stop(), { signal });
  window.addEventListener('pagehide', stop, { signal });
  // Phones resize when the address bar hides on scroll: only a new width moves the buttons.
  window.addEventListener('resize', () => window.innerWidth !== width && stop(), { signal });
  void start();
}
