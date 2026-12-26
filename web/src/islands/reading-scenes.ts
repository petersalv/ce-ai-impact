import gsap from 'gsap';
import { smallViewport } from './scenes';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { countUp } from '../lib/count-up';
import { isMotionPaused } from '../lib/motion-state';

const many = <T extends Element = HTMLElement>(selector: string, root: ParentNode = document) =>
  Array.from(root.querySelectorAll<T>(selector));

function showView(host: HTMLElement, side: number) {
  host.dataset.side = String(side);
  many('.pair-view', host).forEach((view, i) => (view.hidden = i !== side));
  many('button', host).forEach((b, i) => b.setAttribute('aria-pressed', String(i === side)));
}

// Interactive controls remain usable with reduced motion and with the global pause.
export function initReadingControls() {
  const cleanups: (() => void)[] = [];
  // iPhone Safari shows :active only on a page that listens for touches.
  const press = () => undefined;
  document.addEventListener('touchstart', press, { passive: true });
  cleanups.push(() => document.removeEventListener('touchstart', press));
  for (const host of many('[data-comparison]')) {
    host.classList.add('ready');
    const second =
      location.hash === '#' + host.id && new URLSearchParams(location.search).get('view') === '2';
    if (second) host.dataset.manual = 'true';
    showView(host, second ? 1 : 0);
    many('button', host).forEach((button, i) => {
      const select = () => {
        host.dataset.manual = 'true';
        showView(host, i);
        host.dispatchEvent(new Event('comparisonchange'));
      };
      button.addEventListener('click', select);
      cleanups.push(() => button.removeEventListener('click', select));
    });
  }
  for (const host of many('[data-wheel]')) {
    const buttons = many('button[data-wheel-value]', host);
    const arcs = many<SVGCircleElement>('[data-arc]', host);
    buttons.forEach((button, i) => {
      const select = () => {
        buttons.forEach((b, n) => b.setAttribute('aria-pressed', String(i === n)));
        arcs.forEach((a, n) => (a.style.opacity = n === i ? '1' : '.42'));
        host.querySelector('figcaption strong')!.textContent = button
          .closest('tr')!
          .querySelector('td')!.textContent;
        host.querySelector('figcaption span')!.textContent = button.dataset.wheelValue!;
        host.dispatchEvent(new CustomEvent('wheelchoice', { detail: i }));
      };
      button.addEventListener('click', select);
      cleanups.push(() => button.removeEventListener('click', select));
    });
  }
  return () => cleanups.forEach((fn) => fn());
}

function fits(height: number, viewport: number) {
  const narrow = innerWidth < 900;
  return (
    innerWidth >= 360 &&
    viewport >= 640 &&
    height <=
      (narrow ? Math.min(viewport * 0.42, innerWidth < 768 ? 340 : Infinity) : viewport * 0.68) &&
    viewport - 76 - height >= 220
  );
}

type Recipe = (timeline: gsap.core.Timeline) => void;

interface SceneOptions {
  /** What the figure draws, when it holds more than its marks. */
  marks?: Element[];
  /** A held scene drives this figure itself: leave it alone. */
  held?: () => boolean;
}

// Every island has set up its held scenes once the page is parsed.
let parsed = typeof document !== 'undefined' && document.readyState === 'complete';
if (!parsed && typeof document !== 'undefined')
  document.addEventListener('DOMContentLoaded', () => (parsed = true), { once: true });

const OPEN_PANEL = '.report-chapters-menu[open],dialog[open]';

/** One curve for every figure that draws itself. */
const EASE = 'power2.out';

/** Figures already drawn on this visit: each one draws once. */
const drawn = new WeakSet<Element>();

/**
 * The line a figure's top must reach before it draws: as soon as half of its
 * marks are on screen, so nobody reads an empty figure.
 */
const startLine = (toMiddle: number) =>
  Math.round(
    Math.max(innerHeight * 0.34, Math.min(innerHeight * 0.88, innerHeight - toMiddle - 24)),
  );

/**
 * Invoked from the existing director's matchMedia context. No independent scroll loop.
 *
 * A figure that draws itself waits out of sight in its opening pose, so the
 * reader first meets it empty and watches it draw as it comes into view. Only
 * marks move: words and figures are readable from the first frame. A figure is
 * never shown finished and then wound back: one already on screen when motion
 * starts keeps its final state, and each draws once per visit. Skipping past
 * it, an open panel, a hidden tab or the pause leave it final.
 */
export function readingMotion() {
  const cleanups: (() => void)[] = [];
  const recipes = new Map<Element, Recipe>();
  /** Figures waiting below the screen in their opening pose. */
  const armed = new Map<Element, gsap.core.Timeline>();
  /** Figures drawing now. Each runs on its own, so two can draw at once. */
  const running = new Map<Element, gsap.core.Timeline>();
  /** Figures that a held scene drives while it is live. */
  const held = new Map<Element, () => boolean>();
  const blocked = () =>
    isMotionPaused() ||
    document.hidden ||
    gsap.globalTimeline.paused() ||
    document.querySelector(OPEN_PANEL) !== null;
  const settle = (el: Element) => {
    running.get(el)?.progress(1).kill();
    running.delete(el);
    armed.get(el)?.progress(1).kill();
    armed.delete(el);
  };
  const finish = () => [...running.keys()].forEach(settle);
  const interrupt = () => {
    if (
      document.hidden ||
      document.querySelector(OPEN_PANEL + ',[data-evidence-backdrop]:not([hidden])')
    )
      finish();
  };
  document.addEventListener('visibilitychange', interrupt);
  document.addEventListener('toggle', interrupt, true);
  window.addEventListener('ce:evidence-state', interrupt);
  cleanups.push(() => {
    document.removeEventListener('visibilitychange', interrupt);
    document.removeEventListener('toggle', interrupt, true);
    window.removeEventListener('ce:evidence-state', interrupt);
  });
  /** Put a figure that is fully below the screen into its opening pose. */
  function arm(el: Element) {
    const recipe = recipes.get(el);
    if (!recipe || drawn.has(el) || armed.has(el) || running.has(el) || held.get(el)?.()) return;
    const rect = el.getBoundingClientRect();
    if (!rect.height || rect.top < innerHeight) return;
    const timeline = gsap.timeline({ paused: true, defaults: { ease: EASE } });
    recipe(timeline);
    // Some recipes add nothing (a figure a held scene already drives).
    if (timeline.getChildren().length) armed.set(el, timeline);
    else timeline.kill();
  }
  /** Below the screen, a figure still drawing finishes out of sight first. */
  function rearm(el: Element) {
    if (running.has(el) && el.getBoundingClientRect().top >= innerHeight) settle(el);
    arm(el);
  }
  function play(el: Element, recipe: Recipe) {
    if (held.get(el)?.()) {
      // Drop the pose without drawing over the held scene.
      armed.get(el)?.kill();
      armed.delete(el);
      return;
    }
    const rect = el.getBoundingClientRect();
    if (rect.top >= innerHeight) {
      // Still below the screen: show the result of a choice there, then wait.
      if (recipe !== recipes.get(el)) {
        settle(el);
        arm(el);
      }
      return;
    }
    if (blocked() || !rect.height || rect.bottom < 70) {
      settle(el);
      return;
    }
    running.get(el)?.progress(1).kill();
    let timeline = armed.get(el);
    armed.delete(el);
    if (timeline && recipe !== recipes.get(el)) {
      timeline.progress(1).kill();
      timeline = undefined;
    }
    if (timeline) timeline.play();
    else {
      timeline = gsap.timeline({ defaults: { ease: EASE } });
      recipe(timeline);
    }
    const own = timeline;
    drawn.add(el);
    running.set(el, own);
    own.eventCallback('onComplete', () => {
      if (running.get(el) === own) running.delete(el);
    });
  }
  function scene(el: Element, recipe: Recipe, options: SceneOptions = {}) {
    recipes.set(el, recipe);
    if (options.held) held.set(el, options.held);
    const enter = () => {
      if (armed.has(el)) play(el, recipe);
    };
    // An armed figure that the page jumped past (a link, a restored position) is finished.
    const sync = (st: ScrollTrigger) => {
      if (!armed.has(el)) return;
      if (st.progress >= 1) settle(el);
      else if (st.isActive) enter();
    };
    ScrollTrigger.create({
      trigger: el,
      // Near the end of the page the line may be out of reach: start at the bottom instead.
      start: () => {
        const { top } = el.getBoundingClientRect();
        const marks = (options.marks ?? [el]).map((mark) => mark.getBoundingClientRect());
        const from = Math.min(...marks.map((box) => box.top));
        const to = Math.max(...marks.map((box) => box.bottom));
        return Math.min(
          top + scrollY - startLine((from + to) / 2 - top),
          ScrollTrigger.maxScroll(window) - 1,
        );
      },
      end: 'bottom 72px',
      onEnter: enter,
      onUpdate: sync,
      onRefresh: sync,
      onLeave: () => settle(el),
    });
    // Leaving below the screen: finish there, or wait if it has not drawn yet.
    ScrollTrigger.create({
      trigger: el,
      start: 'top bottom',
      onLeaveBack: () => rearm(el),
    });
    if (parsed) arm(el);
  }
  // Islands that load after this one set up their held scenes before the page is parsed.
  const armAll = () => recipes.forEach((_, el) => rearm(el));
  if (!parsed) {
    document.addEventListener('DOMContentLoaded', armAll, { once: true });
    cleanups.push(() => document.removeEventListener('DOMContentLoaded', armAll));
  }
  // The exit below the screen can be missed by a few pixels (a slow scroll, a
  // phone toolbar, a choice still drawing): when the scroll stops, set up
  // every figure wholly below the screen that has not drawn yet.
  const sweep = () => {
    if (parsed) armAll();
  };
  ScrollTrigger.addEventListener('scrollEnd', sweep);
  cleanups.push(() => ScrollTrigger.removeEventListener('scrollEnd', sweep));
  function drawBars(t: gsap.core.Timeline, marks: HTMLElement[], origin = 'left') {
    if (!marks.length) return;
    t.fromTo(
      marks,
      { scaleX: 0, transformOrigin: origin },
      {
        scaleX: 1,
        duration: 0.6,
        stagger: { amount: Math.min(0.3, 0.075 * (marks.length - 1)) },
        clearProps: 'transform,transformOrigin',
      },
      0,
    );
  }
  // Chapter 01's four totals count up once. While they wait their numbers are
  // out of sight, not at zero, so the page never states a wrong total.
  for (const host of many('.v7-totals')) {
    const totals = many('strong', host).flatMap((el) => {
      const count = countUp(el.textContent!.trim());
      return count ? [{ el, count }] : [];
    });
    scene(host, (t) => {
      totals.forEach(({ el, count }, i) => {
        const state = { fraction: 0 };
        const at = i * 0.06;
        t.fromTo(
          el,
          { opacity: 0 },
          { opacity: 1, duration: 0.18, ease: 'none', clearProps: 'opacity' },
          at,
        ).to(
          state,
          {
            fraction: 1,
            duration: 0.7,
            onUpdate: () => {
              const { pad, text } = count.at(state.fraction);
              const rest = document.createElement('span');
              // The labels' type rule covers every span here: keep the figure's own.
              rest.style.font = 'inherit';
              rest.style.visibility = 'hidden';
              rest.textContent = pad;
              el.replaceChildren(...(pad ? [rest] : []), text);
            },
          },
          at,
        );
      });
    });
    cleanups.push(() =>
      totals.forEach(({ el, count }) => {
        el.textContent = count.final;
        el.style.removeProperty('opacity');
      }),
    );
  }
  // When the two views rank their rows differently, each row travels from its
  // old place to its new one and its bar goes from the old length to the new.
  // A sector missing from the other view stays put and draws its bar.
  function reorderRows(t: gsap.core.Timeline, host: HTMLElement, active: HTMLElement) {
    const rows = many('.pair-line', active);
    const before = many('.pair-view[hidden] .pair-line', host);
    const from = rows.map((row) =>
      before.findIndex((r) => r.dataset.sector === row.dataset.sector),
    );
    if (from.every((place, i) => place === i)) return false;
    const width = (row: HTMLElement) =>
      parseFloat(row.querySelector<HTMLElement>('.pair-track i')!.style.width);
    const tops = rows.map((row) => row.offsetTop);
    rows.forEach((row, i) => {
      const place = from[i]!;
      if (place === -1) {
        // A sector that only this view shows has no old place: its bar draws in.
        t.from(
          row.querySelector('.pair-track i'),
          {
            scaleX: 0,
            transformOrigin: 'left',
            duration: 0.48,
            clearProps: 'transform,transformOrigin',
          },
          0,
        );
        return;
      }
      t.fromTo(
        row,
        // Rows are opaque while they cross, so names never overprint: a rising
        // row covers a falling one, and highlighted sectors cover the rest.
        {
          y: tops[place]! - tops[i]!,
          zIndex: place - i + (row.classList.contains('emphasis') ? 14 : 4),
          background: 'var(--surface-bg)',
        },
        { y: 0, duration: 0.48, clearProps: 'transform,zIndex,background' },
        0,
      ).fromTo(
        row.querySelector('.pair-track i'),
        { scaleX: width(before[place]!) / width(row), transformOrigin: 'left' },
        { scaleX: 1, duration: 0.48, clearProps: 'transform,transformOrigin' },
        0,
      );
    });
    return true;
  }
  for (const host of many('[data-comparison]')) {
    const plate = host.querySelector<HTMLElement>('.comparison-plate')!;
    const bars = (tl: gsap.core.Timeline, changed = false) => {
      const active = host.querySelector<HTMLElement>('.pair-view:not([hidden])')!;
      const moved = changed ? reorderRows(tl, host, active) : false;
      if (!moved) drawBars(tl, many('.pair-track i', active));
      if (changed) {
        // New words replace the old ones: a label swap, not a movement.
        tl.fromTo(
          [...many('.pair-value', active), host.querySelector('.pair-insight')],
          { opacity: 0.4 },
          { opacity: 1, duration: 0.16, ease: 'none', clearProps: 'opacity' },
          0,
        );
      }
    };
    const redraw = () => play(plate, (tl) => bars(tl, true));
    const measure = () => {
      // The caption sits below the pinned portion and has its own reserved space.
      host.classList.add('guided', 'ready');
      showView(host, Number(host.dataset.side));
      const h = plate.offsetHeight;
      const viewport = smallViewport();
      // Short screens still get a two-step comparison as the figure moves
      // through the viewport. Only hold the plate when there is reading room.
      host.classList.toggle('guided', fits(h, viewport));
      // Reserve only the caption's own height under the pinned bars, so no
      // empty band is left before the next block once the scene ends.
      const note = host.querySelector<HTMLElement>('.pair-insight');
      host.style.paddingBottom =
        note && host.classList.contains('guided')
          ? Math.ceil(note.offsetHeight + parseFloat(getComputedStyle(note).marginTop) + 8) + 'px'
          : '';
      host.style.setProperty(
        '--rest',
        Math.round(72 + (viewport - 72 - h) * (innerWidth < 900 ? 0.24 : 0.39)) + 'px',
      );
    };
    measure();
    const update = (st: ScrollTrigger) => {
      if (host.classList.contains('guided'))
        host.style.setProperty('--part', String(0.04 + st.progress * 0.96));
      // Only the visibility trigger clears the choice. A restored anchor can
      // still be off screen during the first refresh, before the browser jumps.
      if (host.dataset.manual) return;
      const side = st.progress > (host.dataset.side === '1' ? 0.435 : 0.5) ? 1 : 0;
      if (String(side) === host.dataset.side) return;
      showView(host, side);
      redraw();
    };
    scene(plate, bars);
    host.addEventListener('comparisonchange', redraw);
    ScrollTrigger.create({
      trigger: host,
      onRefreshInit: measure,
      start: () =>
        host.classList.contains('guided')
          ? 'top ' + host.style.getPropertyValue('--rest')
          : 'center 68%',
      end: () =>
        !host.classList.contains('guided')
          ? 'center 35%'
          : '+=' +
            Math.max(
              1,
              host.offsetHeight -
                plate.offsetHeight -
                parseFloat(getComputedStyle(host).paddingBottom),
            ),
      onUpdate: update,
      onRefresh: update,
    });
    ScrollTrigger.create({
      trigger: host,
      start: 'top bottom',
      end: 'bottom 65px',
      onLeave: () => delete host.dataset.manual,
      onLeaveBack: () => delete host.dataset.manual,
    });
    cleanups.push(() => {
      host.classList.remove('guided');
      host.style.removeProperty('--part');
      host.classList.add('ready');
      showView(host, Number(host.dataset.side));
      host.removeEventListener('comparisonchange', redraw);
    });
  }
  for (const wheel of many('.group-wheel')) {
    const controls = wheel.closest('[data-wheel]')!;
    const select = (event: Event) => {
      const arc = many('[data-arc]', wheel)[(event as CustomEvent<number>).detail];
      if (!arc) return;
      play(wheel, (t) => {
        t.fromTo(
          arc,
          { attr: { 'stroke-width': 29 } },
          { attr: { 'stroke-width': 22 }, duration: 0.48 },
          0,
        ).fromTo(
          wheel.querySelector('figcaption'),
          { opacity: 0.4 },
          { opacity: 1, duration: 0.16, ease: 'none', clearProps: 'opacity' },
          0,
        );
      });
    };
    controls.addEventListener('wheelchoice', select);
    cleanups.push(() => controls.removeEventListener('wheelchoice', select));
    // One sweep round the wheel: each group's arc starts where the last one ends.
    const arcs = many<SVGCircleElement>('[data-arc]', wheel);
    const dashes = arcs.map((arc) => arc.getAttribute('stroke-dasharray')!);
    const total = dashes.reduce((sum, dash) => sum + parseFloat(dash), 0);
    scene(wheel, (t) => {
      const state = { swept: 0 };
      const paint = () => {
        let left = state.swept;
        arcs.forEach((arc, i) => {
          const share = parseFloat(dashes[i]!);
          const shown = Math.max(0, Math.min(share, left));
          left -= share;
          arc.setAttribute(
            'stroke-dasharray',
            state.swept >= total ? dashes[i]! : `${shown.toFixed(3)} 100`,
          );
        });
      };
      paint();
      t.to(state, { swept: total, duration: 0.9, onUpdate: paint });
    });
  }
  for (const tasks of many('.xray-list')) {
    scene(tasks, (t) => drawBars(t, many('.rail i', tasks)), {
      held: () => tasks.closest('[data-scene-live]') !== null,
    });
  }
  for (const map of many('.ch04-map-svg')) {
    const halo = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    halo.setAttribute('r', '0');
    halo.setAttribute('pointer-events', 'none');
    halo.setAttribute('aria-hidden', 'true');
    halo.setAttribute('fill', 'none');
    halo.setAttribute('stroke', '#ffbd7a');
    halo.setAttribute('stroke-width', '2');
    halo.style.opacity = '0';
    map.appendChild(halo);
    const focus = (event: Event) => {
      const shape = event.target;
      if (!(shape instanceof SVGUseElement) || !shape.hasAttribute('data-ch04-map-geo')) return;
      const bounds = shape.getBBox();
      const radius = Math.min(80, Math.max(9, Math.max(bounds.width, bounds.height) * 0.52));
      halo.setAttribute('cx', String(bounds.x + bounds.width / 2));
      halo.setAttribute('cy', String(bounds.y + bounds.height / 2));
      play(map, (t) =>
        t.fromTo(
          halo,
          { attr: { r: radius }, opacity: 0.95 },
          { attr: { r: radius + 14 }, opacity: 0, duration: 0.58 },
        ),
      );
    };
    map.addEventListener('pointerover', focus);
    map.addEventListener('focusin', focus);
    cleanups.push(() => {
      map.removeEventListener('pointerover', focus);
      map.removeEventListener('focusin', focus);
      halo.remove();
    });
    scene(map, (t) => {
      const countries = many('[data-ch04-map-geo]', map);
      if (countries.length)
        t.fromTo(
          countries,
          { opacity: 0.32 },
          { opacity: 1, duration: 0.45, stagger: { amount: 0.45 }, clearProps: 'opacity' },
        );
    });
  }
  for (const chart of many('.ch04-gap-list, .sector-balance')) {
    const bars = many('.ch04-bar-fill, .balance-fill', chart);
    if (bars.length) scene(chart, (t) => drawBars(t, bars), { marks: bars });
  }
  for (const slip of many('[data-payslip]')) {
    const strip = many('.pay-band > i', slip);
    scene(
      slip,
      (t) => {
        t.fromTo(
          strip,
          { scaleX: 0, transformOrigin: 'left' },
          { scaleX: 1, duration: 0.4, stagger: 0.18, clearProps: 'transform,transformOrigin' },
          0,
        );
        // The EU mark lands on the finished band.
        const eu = many('.eu-mark', slip);
        if (eu.length)
          t.fromTo(eu, { opacity: 0 }, { opacity: 1, duration: 0.24, clearProps: 'opacity' }, 0.66);
      },
      { marks: strip },
    );
  }
  for (const plot of many('.survey-plot')) {
    const axes = many('.survey-axis i', plot);
    if (!axes.length) continue;
    scene(
      plot,
      (t) =>
        t.fromTo(
          axes,
          { clipPath: 'inset(-12px 100% -12px -10px)' },
          {
            clipPath: 'inset(-12px -12px -12px -10px)',
            duration: 0.75,
            stagger: 0.12,
            clearProps: 'clipPath',
          },
        ),
      { marks: axes },
    );
  }
  for (const clock of many('.annual-clock svg')) {
    scene(clock, (t) =>
      t.fromTo(
        clock.querySelector('[data-ink]'),
        { attr: { 'stroke-dasharray': '1 1', 'stroke-dashoffset': 1 } },
        { attr: { 'stroke-dashoffset': 0 }, duration: 0.9 },
      ),
    );
  }
  // Start the whole comparison together. Registering adjacent rows as
  // separate scenes would finish row one the moment row two enters.
  const ranges = new Set(many('.delta-row').map((row) => row.parentElement!));
  for (const group of ranges) {
    scene(
      group,
      (t) => {
        many('.delta-row', group).forEach((row, i) => {
          const at = i * 0.1;
          t.fromTo(
            row.querySelector('.delta-track i'),
            { scaleX: 0 },
            { scaleX: 1, duration: 0.55 },
            at,
          ).fromTo(
            row.querySelector('.delta-track s'),
            { scale: 0.18, opacity: 0 },
            { scale: 1, opacity: 1, duration: 0.25, transformOrigin: 'center' },
            at + 0.45,
          );
        });
      },
      { marks: many('.delta-track', group) },
    );
  }
  for (const river of many('.job-river')) {
    const parts = many('i', river);
    scene(river, (t) => drawBars(t, parts), { marks: parts });
  }
  for (const host of many('.fork-graphic')) {
    scene(host.querySelector('svg')!, (t) => {
      many('svg g', host).forEach((branch, i) => {
        const col = many('.two-ledgers>div', host)[i]!;
        const paths = many('path', branch);
        const at = i * 0.45;
        t.fromTo(
          i ? paths : paths.reverse(),
          { attr: { 'stroke-dasharray': '1 1', 'stroke-dashoffset': 1 } },
          { attr: { 'stroke-dashoffset': 0 }, duration: 0.6, stagger: 0.012 },
          at,
        ).fromTo(
          col.querySelector('.ledger-sum'),
          { '--arrival': 0 },
          { '--arrival': 1, duration: 0.45 },
          at + 0.5,
        );
      });
    });
  }
  // One light per focus line, all set off together: one scene per figure.
  const wires = new Map<SVGSVGElement, { path: SVGPathElement; point: SVGCircleElement }[]>();
  for (const path of many<SVGPathElement>('.ch04-wire[data-focus="true"]')) {
    const point = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    point.setAttribute('r', '4.5');
    point.setAttribute('fill', '#ffbd7a');
    point.setAttribute('stroke', '#091d2b');
    point.setAttribute('pointer-events', 'none');
    point.style.opacity = '0';
    path.parentNode!.appendChild(point);
    const svg = path.ownerSVGElement!;
    wires.set(svg, [...(wires.get(svg) ?? []), { path, point }]);
    cleanups.push(() => point.remove());
  }
  for (const [svg, lines] of wires) {
    // The full map-to-rank morph already carries its own moving marker.
    const held = () => svg.closest('[data-scene-live]') !== null;
    scene(
      svg,
      (t) => {
        for (const { path, point } of lines) {
          const state = { fraction: 0 },
            length = path.getTotalLength();
          t.to(
            state,
            {
              fraction: 1,
              duration: 0.9,
              onUpdate: () => {
                const p = path.getPointAtLength(length * state.fraction);
                point.setAttribute('cx', String(p.x));
                point.setAttribute('cy', String(p.y));
                point.style.opacity = state.fraction < 1 ? '1' : '0';
              },
            },
            0,
          );
        }
      },
      { held },
    );
  }
  return () => {
    for (const el of [...running.keys(), ...armed.keys()]) settle(el);
    cleanups.forEach((f) => f());
  };
}
