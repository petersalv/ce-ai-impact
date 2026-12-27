import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { isMotionPaused } from '../lib/motion-state';
import { between } from '../lib/steps';
import { smallViewport } from './scenes';

/**
 * Chapter 03 · One mark in two places. The rule outside the ring spans the
 * selected group, and the bar in the list has the length of its share. Both
 * move together from group to group, with the scroll or with a tap.
 */
interface Wheel {
  count: number;
  /** Move to a group. Nothing rests half way, so the bar never stops across a label. */
  go: (index: number) => void;
  reset: () => void;
}
const wheels = new WeakMap<HTMLElement, Wheel>();

/** Smallest ring worth holding above the list. */
const MIN_RING = 220;
/** Highest place for the held figure, under the reading island. */
const TOP = 68;

/** The list and the ring work as controls with or without motion. */
export function initWheel(host: HTMLElement): () => void {
  const buttons = Array.from(host.querySelectorAll<HTMLButtonElement>('[data-wheel-value]'));
  const rows = buttons.map((button) => button.closest('tr')!);
  const arcs = Array.from(host.querySelectorAll<SVGCircleElement>('[data-arc]'));
  const trace = host.querySelector<SVGCircleElement>('[data-wheel-trace]')!;
  const mark = host.querySelector<HTMLElement>('[data-wheel-mark]')!;
  const caption = host.querySelector<HTMLElement>('figcaption')!;
  const shares = arcs.map((arc) => Number(arc.dataset.arc));
  const starts = shares.map((_, i) => shares.slice(0, i).reduce((sum, share) => sum + share, 0));
  const events = new AbortController();
  const state = { at: 0 };
  let shown = 0;
  // Measured only when a row changes size, so no frame of the motion reads the layout.
  let bottoms: number[] = [];
  const measureRows = () => {
    bottoms = rows.map((row) => row.offsetTop + row.offsetHeight);
  };
  const paint = (position: number) => {
    state.at = position;
    trace.setAttribute('stroke-dasharray', `${between(shares, position)} 100`);
    trace.setAttribute('stroke-dashoffset', String(-between(starts, position)));
    mark.style.transform = `translateY(${between(bottoms, position)}px) scaleX(${between(shares, position) / 100})`;
    const active = Math.round(position);
    const colour = arcs[active]!.getAttribute('stroke')!;
    host.style.setProperty('--group', colour);
    if (active === shown) return;
    shown = active;
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === active)));
    caption.querySelector('strong')!.textContent = rows[active]!.querySelector('td')!.textContent;
    caption.querySelector('span')!.textContent = buttons[active]!.dataset.wheelValue!;
  };
  let target = 0;
  const go = (index: number) => {
    if (index === target) return;
    target = index;
    gsap.killTweensOf(state);
    if (isMotionPaused() || matchMedia('(prefers-reduced-motion: reduce)').matches) paint(index);
    else
      gsap.to(state, {
        at: index,
        duration: 0.5,
        ease: 'power2.inOut',
        onUpdate: () => paint(state.at),
      });
  };
  const reset = () => {
    target = 0;
    gsap.killTweensOf(state);
    paint(0);
  };
  wheels.set(host, { count: buttons.length, go, reset });
  measureRows();
  paint(0);
  // The rows change height with the text size and the width of the column.
  const resize = new ResizeObserver(() => {
    measureRows();
    paint(state.at);
  });
  buttons.forEach((button) => resize.observe(button));
  buttons.forEach((button, i) =>
    button.addEventListener(
      'click',
      () => {
        host.dataset.manual = 'true';
        // Only a choice is announced, not every group the scroll passes.
        caption.setAttribute('aria-live', 'polite');
        go(i);
      },
      { signal: events.signal },
    ),
  );
  return () => {
    events.abort();
    resize.disconnect();
    gsap.killTweensOf(state);
  };
}

/**
 * The scroll walks down the list. On a phone the ring and the list are held
 * together while it does; beside each other they need no hold, because both
 * stay in view as the page moves.
 */
export function wheelMotion(host: HTMLElement): () => void {
  const wheel = wheels.get(host);
  const stage = host.querySelector<HTMLElement>('.wheel-stage');
  const table = host.querySelector<HTMLElement>('.mix-table');
  const caption = host.querySelector<HTMLElement>('figcaption');
  if (!wheel || !stage || !table || !caption) return () => undefined;
  let top = TOP;
  const measure = () => {
    const viewport = smallViewport();
    const ring = viewport - TOP - table.offsetHeight - 40;
    const hold = innerWidth < 900 && viewport >= 640 && ring >= MIN_RING;
    host.classList.toggle('wheel-held', hold);
    host.style.setProperty('--wheel-fit', `${Math.floor(ring)}px`);
    // The spare room is shared above and below the figure.
    top = TOP + Math.max(0, Math.round((viewport - TOP - stage.offsetHeight) * 0.35));
    host.style.setProperty('--wheel-top', `${top}px`);
  };
  measure();
  const held = () => host.classList.contains('wheel-held');
  /** Scroll for which the whole figure is on screen beside the list. */
  const inView = () => innerHeight - TOP - 40 - host.offsetHeight;
  const update = (st: ScrollTrigger) => {
    if (host.dataset.manual) return;
    wheel.go(Math.min(wheel.count - 1, Math.floor(st.progress * wheel.count)));
  };
  ScrollTrigger.create({
    trigger: host,
    onRefreshInit: measure,
    start: () => {
      if (held()) return stage.parentElement!.getBoundingClientRect().top + scrollY - top;
      return inView() >= 240 ? 'bottom bottom-=20' : 'center 72%';
    },
    end: () => {
      if (held()) return `+=${stage.parentElement!.offsetHeight - stage.offsetHeight}`;
      return inView() >= 240 ? `top ${TOP + 20}px` : 'center 32%';
    },
    onUpdate: update,
    onRefresh: update,
  });
  // A choice stands until the figure leaves the screen.
  const forget = () => {
    delete host.dataset.manual;
    caption.setAttribute('aria-live', 'off');
  };
  ScrollTrigger.create({
    trigger: host,
    start: 'top bottom',
    end: 'bottom 65px',
    onLeave: forget,
    onLeaveBack: forget,
  });
  return () => {
    host.classList.remove('wheel-held');
    host.style.removeProperty('--wheel-fit');
    host.style.removeProperty('--wheel-top');
    if (!host.dataset.manual) wheel.reset();
  };
}
