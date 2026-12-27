import gsap from 'gsap';
import { isMotionPaused } from '../lib/motion-state';
import { between, stepPosition } from '../lib/steps';
import { registerScene } from './scenes';

/** The centre only shows observed subtotals. The gold fills the ring
 * continuously between those stops, without counting up the labels. */
export function contributionFrame(p: number, totals: number[]) {
  const position = stepPosition(p, totals.length);
  return { step: Math.round(position) + 1, position, extent: between(totals, position) };
}

export function initFold(root: HTMLElement): () => void {
  const scene = root.querySelector<HTMLElement>('[data-scene="fold"]');
  const figure = scene?.querySelector<HTMLElement>('[data-fold]');
  const plot = figure?.querySelector<HTMLElement>('.fold-plot');
  if (!scene || !figure || !plot) return () => undefined;
  const buttons = Array.from(figure.querySelectorAll<HTMLButtonElement>('[data-fold-step]'));
  const values = Array.from(figure.querySelectorAll<HTMLElement>('[data-fold-value]'));
  const arcs = Array.from(figure.querySelectorAll<SVGCircleElement>('[data-fold-arc]'));
  const captions = Array.from(scene.querySelectorAll<HTMLElement>('[data-fold-caption]'));
  const totals = buttons.map((button) => Number(button.dataset.total));
  const shares = arcs.map((arc) => Number(arc.dataset.foldArc));
  const description = plot.getAttribute('aria-label')!;
  const events = new AbortController();
  let manual = false;
  // The caption and centre always describe the same subtotal, including during a tap.
  const caption = (step: number) =>
    captions.forEach((line, i) => {
      line.dataset.state = i < step - 1 ? 'past' : i === step - 1 ? 'now' : 'next';
    });
  const state = { at: totals.length - 1 };
  /** Ring, key and centre at one position: the gold and its marker advance together. */
  const paint = (position: number) => {
    state.at = position;
    const extent = between(totals, position);
    figure.style.setProperty('--fold-at', position.toFixed(4));
    arcs.forEach((arc, i) => {
      const start = totals[i - 1] ?? 0;
      const filled = Math.max(0, Math.min(shares[i]!, extent - start));
      arc.setAttribute('stroke-dasharray', `${filled} 100`);
      arc.style.visibility = filled > 0 ? '' : 'hidden';
      buttons[i]!.style.setProperty('--fill', (filled / shares[i]!).toFixed(4));
    });
    const step = Math.round(position) + 1;
    if (figure.dataset.step === String(step)) return;
    figure.dataset.step = String(step);
    caption(step);
    plot.setAttribute(
      'aria-label',
      step === 3 ? description : buttons[step - 1]!.getAttribute('aria-label')!,
    );
    buttons.forEach((button, i) => {
      button.setAttribute('aria-pressed', String(i === step - 1));
      values[i]!.hidden = i !== step - 1;
    });
  };
  const show = (step: number) => {
    gsap.killTweensOf(state);
    paint(step - 1);
  };
  buttons.forEach((button, i) => {
    button.disabled = false;
    button.addEventListener(
      'click',
      () => {
        manual = true;
        gsap.killTweensOf(state);
        if (isMotionPaused() || matchMedia('(prefers-reduced-motion: reduce)').matches) paint(i);
        else {
          gsap.to(state, {
            at: i,
            duration: 0.5,
            ease: 'power2.inOut',
            onUpdate: () => paint(state.at),
          });
        }
      },
      { signal: events.signal },
    );
  });
  caption(Number(figure.dataset.step));
  const leave = new IntersectionObserver(([entry]) => {
    if (entry?.isIntersecting || !manual) return;
    manual = false;
    if (!scene.hasAttribute('data-scene-live')) show(3);
    else show(entry!.boundingClientRect.bottom < 0 ? 3 : 1);
  });
  leave.observe(scene);
  const release = registerScene(scene, {
    // The line for each step is part of the held figure, so little room is left under it.
    reading: 84,
    share: 0.48,
    progress(p) {
      if (manual) return;
      const frame = contributionFrame(p, totals);
      gsap.killTweensOf(state);
      paint(frame.position);
    },
    final() {
      manual = false;
      show(3);
    },
  });
  return () => {
    events.abort();
    leave.disconnect();
    release();
    show(3);
    buttons.forEach((button) => (button.disabled = true));
  };
}
