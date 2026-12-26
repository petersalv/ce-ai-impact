import gsap from 'gsap';
import { registerScene } from './scenes';

/**
 * Chapter 04 · Map → dots → ranking.
 *
 * The 27 countries leave the map as dots, line up at their rate rank and
 * then each line travels to its count rank, the focus line last. The same
 * stable country keys are used throughout. Since step 3 the figure is a held
 * scene: the scroll position sets the timeline's progress, so it reverses
 * when reading back up. The rendered HTML is the final ranking: without
 * JavaScript, with reduced motion or paused motion, or at 320 px or on a
 * short screen, nothing runs.
 */
const num = (el: Element, name: string): number => Number(el.getAttribute(name));

/** Remove every trace of the transition so the static figure, and its CSS, apply again. */
function settle(svg: SVGSVGElement): void {
  // Plain DOM on purpose: GSAP sets can wait while the global timeline is paused.
  const touched = svg.querySelectorAll<SVGElement>(
    '[data-ch04-morph-map], [data-ch04-axis], [data-ch04-label], [data-ch04-dot]',
  );
  for (const el of touched) {
    el.style.removeProperty('opacity');
    el.style.removeProperty('visibility');
    if (!el.getAttribute('style')) el.removeAttribute('style');
  }
  for (const wire of svg.querySelectorAll('.ch04-wire')) {
    wire.removeAttribute('stroke-dasharray');
    wire.removeAttribute('stroke-dashoffset');
  }
}

function buildTimeline(svg: SVGSVGElement): gsap.core.Timeline {
  const all = <T extends Element>(selector: string) =>
    Array.from(svg.querySelectorAll<T>(selector));
  const map = svg.querySelector<SVGGElement>('[data-ch04-morph-map]');
  const leftDots = all<SVGCircleElement>('[data-ch04-dot="left"]');
  const rightDots = all<SVGCircleElement>('[data-ch04-dot="right"]');
  const wires = all<SVGPathElement>('.ch04-wire');
  const focusWires = wires.filter((w) => w.dataset.focus === 'true');
  const contextWires = wires.filter((w) => w.dataset.focus !== 'true');
  const focusRight = rightDots.filter((d) => d.closest('.ch04-wire-group--active'));
  const contextRight = rightDots.filter((d) => !focusRight.includes(d));
  const leftLabels = all('[data-ch04-label="left"]');
  const rightLabels = all('[data-ch04-label="right"]');
  const leftAxis = all('[data-ch04-axis="left"]');
  const rightAxis = all('[data-ch04-axis="right"]');
  const tl = gsap.timeline({ paused: true, onComplete: () => settle(svg) });

  // 1 · Map: outlines under 27 dots of equal radius, one per country.
  tl.fromTo(map, { autoAlpha: 0.6 }, { autoAlpha: 0, duration: 0.42, ease: 'power1.inOut' }, 0.2);

  // 2 · Order: each dot travels to the height of its rate rank.
  leftDots
    .map((dot) => ({
      dot,
      from: { cx: num(dot, 'data-ox'), cy: num(dot, 'data-oy') },
      to: { cx: num(dot, 'cx'), cy: num(dot, 'cy') },
    }))
    .sort((a, b) => a.to.cy - b.to.cy)
    .forEach(({ dot, from, to }, i) => {
      tl.fromTo(
        dot,
        { attr: from },
        { attr: to, duration: 0.62, ease: 'power3.inOut' },
        0.3 + i * 0.012,
      );
    });
  tl.fromTo(leftAxis, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: 'none' }, 0.7);
  tl.fromTo(leftLabels, { opacity: 0 }, { opacity: 1, duration: 0.22, ease: 'none' }, 1.02);

  // 3 · Contrast: the second axis, then one line per state to its count rank.
  tl.fromTo(rightAxis, { opacity: 0 }, { opacity: 1, duration: 0.25, ease: 'none' }, 1.12);
  tl.fromTo(
    contextWires,
    { attr: { 'stroke-dasharray': 1, 'stroke-dashoffset': 1 } },
    { attr: { 'stroke-dashoffset': 0 }, duration: 0.5, ease: 'power2.out' },
    1.18,
  );
  tl.fromTo(contextRight, { opacity: 0 }, { opacity: 1, duration: 0.2, ease: 'none' }, 1.55);
  tl.fromTo(
    focusWires,
    { attr: { 'stroke-dasharray': 1, 'stroke-dashoffset': 1 } },
    { attr: { 'stroke-dashoffset': 0 }, duration: 0.7, ease: 'power2.inOut' },
    1.42,
  );
  // The focus dot rides its own line from the rate rank to the count rank.
  focusRight.forEach((dot) => {
    const path = dot.parentElement?.querySelector<SVGPathElement>('.ch04-wire');
    if (!path) return;
    const end = { cx: num(dot, 'cx'), cy: num(dot, 'cy') };
    const length = path.getTotalLength();
    const ride = { t: 0 };
    tl.fromTo(
      ride,
      { t: 0 },
      {
        t: 1,
        duration: 0.7,
        ease: 'power2.inOut',
        onUpdate: () => {
          const p = path.getPointAtLength(ride.t * length);
          dot.setAttribute('cx', p.x.toFixed(2));
          dot.setAttribute('cy', p.y.toFixed(2));
        },
        onComplete: () => {
          dot.setAttribute('cx', String(end.cx));
          dot.setAttribute('cy', String(end.cy));
        },
      },
      1.42,
    );
    tl.fromTo(dot, { opacity: 0 }, { opacity: 1, duration: 0.12, ease: 'none' }, 1.42);
  });
  tl.fromTo(rightLabels, { opacity: 0 }, { opacity: 1, duration: 0.22, ease: 'none' }, 2.02);
  return tl;
}

export function initRankMorph(
  root: HTMLElement,
  onMetricStep: (progress: number) => void,
): () => void {
  const scene = root.querySelector<HTMLElement>('[data-scene="rank"]');
  const svgs = Array.from(root.querySelectorAll<SVGSVGElement>('[data-ch04-morph]'));
  if (!scene || !svgs.length) return () => undefined;
  const timelines = new Map<SVGSVGElement, gsap.core.Timeline>();
  const settleAll = () => {
    for (const [svg, tl] of timelines) {
      tl.progress(1).kill();
      settle(svg);
    }
    timelines.clear();
  };
  return registerScene(scene, {
    progress: (p) => {
      // The figure that is on screen (wide or compact) follows the scroll; the other stays final.
      const svg = svgs.find((el) => el.getClientRects().length > 0);
      for (const [other, tl] of timelines) {
        if (other === svg) continue;
        tl.progress(1).kill();
        settle(other);
        timelines.delete(other);
      }
      if (!svg) return;
      let tl = timelines.get(svg);
      if (!tl) {
        tl = buildTimeline(svg);
        timelines.set(svg, tl);
      }
      // Let the reader see both columns before switching the unit on the right.
      const draw = Math.min(1, p / 0.63);
      if (tl.progress() !== draw) tl.progress(draw);
      onMetricStep(p);
    },
    final: settleAll,
  });
}
