import { registerScene } from './scenes';

/** The centre only shows observed subtotals. The outer stroke follows the
 * reader continuously between those stops, without counting up the labels.
 * The steps change at 0.225 and 0.575: on a phone, as the line for the next
 * step under the ring is well in view and the last one reaches the ring. */
export function contributionFrame(p: number, totals: number[]) {
  const phase = Math.max(0, Math.min(2, (p - 0.05) / 0.35));
  const index = Math.min(1, Math.floor(phase));
  const t = phase - index;
  const eased = t * t * (3 - 2 * t);
  return {
    step: Math.round(phase) + 1,
    extent: totals[index]! + (totals[index + 1]! - totals[index]!) * eased,
  };
}

export function initFold(root: HTMLElement): () => void {
  const scene = root.querySelector<HTMLElement>('[data-scene="fold"]');
  const figure = scene?.querySelector<HTMLElement>('[data-fold]');
  const plot = figure?.querySelector<HTMLElement>('.fold-plot');
  const trace = figure?.querySelector<SVGCircleElement>('.fold-trace');
  if (!scene || !figure || !plot || !trace) return () => undefined;
  const buttons = Array.from(figure.querySelectorAll<HTMLButtonElement>('[data-fold-step]'));
  const values = Array.from(figure.querySelectorAll<HTMLElement>('[data-fold-value]'));
  const arcs = Array.from(figure.querySelectorAll<SVGCircleElement>('[data-fold-arc]'));
  const captions = Array.from(scene.querySelectorAll<HTMLElement>('[data-fold-caption]'));
  const totals = buttons.map((button) => Number(button.dataset.total));
  const description = plot.getAttribute('aria-label')!;
  const events = new AbortController();
  let manual = false;
  // The lines follow the scroll only: a tap changes the ring, not the copy.
  const caption = (step: number) =>
    captions.forEach((line, i) => {
      line.dataset.state = i < step - 1 ? 'past' : i === step - 1 ? 'now' : 'next';
    });
  const show = (step: number, extent = totals[step - 1]!) => {
    trace.setAttribute('stroke-dasharray', `${extent} 100`);
    if (figure.dataset.step === String(step)) return;
    figure.dataset.step = String(step);
    plot.setAttribute(
      'aria-label',
      step === 3 ? description : buttons[step - 1]!.getAttribute('aria-label')!,
    );
    buttons.forEach((button, i) => {
      button.setAttribute('aria-pressed', String(i === step - 1));
      values[i]!.hidden = i !== step - 1;
      arcs[i]!.style.opacity = i < step ? '1' : '0';
    });
  };
  buttons.forEach((button, i) => {
    button.disabled = false;
    button.addEventListener(
      'click',
      () => {
        manual = true;
        show(i + 1);
      },
      { signal: events.signal },
    );
  });
  const leave = new IntersectionObserver(([entry]) => {
    if (entry?.isIntersecting || !manual) return;
    manual = false;
    if (!scene.hasAttribute('data-scene-live')) show(3);
    else show(entry!.boundingClientRect.bottom < 0 ? 3 : 1);
  });
  leave.observe(scene);
  const release = registerScene(scene, {
    progress(p) {
      if (manual) return;
      const frame = contributionFrame(p, totals);
      show(frame.step, frame.extent);
      caption(frame.step);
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
