import { isMotionPaused } from '../lib/motion-state';

const MAX_OFFSET_PX = 5;

/**
 * Desktop-only subtle pointer parallax (<= 5px) on Plane 1 concentric cartographic arcs.
 * Zero idle frames: never runs a continuous rAF loop; halts immediately on reduced motion,
 * manual pause, offscreen state, or hidden tab.
 */
export function initAtlasParallax(): () => void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return () => undefined;
  }

  const stage = document.querySelector<HTMLElement>('[data-atlas-stage]');
  const arcs = document.querySelector<SVGGElement>('[data-atlas-arcs]');
  if (!stage || !arcs) {
    return () => undefined;
  }

  const desktopPointerMq = window.matchMedia(
    '(pointer: fine) and (min-width: 1024px) and (min-height: 640px)',
  );
  let isVisible = true;
  let pendingFrame: number | null = null;
  let targetX = 0;
  let targetY = 0;

  const resetPosition = (): void => {
    if (pendingFrame !== null) {
      window.cancelAnimationFrame(pendingFrame);
      pendingFrame = null;
    }
    targetX = 0;
    targetY = 0;
    arcs.style.transform = 'translate3d(0px, 0px, 0)';
  };

  const canAnimate = (): boolean =>
    desktopPointerMq.matches && isVisible && !document.hidden && !isMotionPaused();

  const applyFrame = (): void => {
    pendingFrame = null;
    if (!canAnimate()) {
      resetPosition();
      return;
    }
    arcs.style.transform = `translate3d(${targetX.toFixed(2)}px, ${targetY.toFixed(2)}px, 0)`;
  };

  const onPointerMove = (event: PointerEvent): void => {
    if (!canAnimate()) return;
    const rect = stage.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const normX = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
    const normY = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
    targetX = Math.max(-MAX_OFFSET_PX, Math.min(MAX_OFFSET_PX, normX * MAX_OFFSET_PX));
    targetY = Math.max(-MAX_OFFSET_PX, Math.min(MAX_OFFSET_PX, normY * MAX_OFFSET_PX));
    if (pendingFrame === null) {
      pendingFrame = window.requestAnimationFrame(applyFrame);
    }
  };

  const onPointerLeave = (): void => {
    resetPosition();
  };

  const onVisibilityChange = (): void => {
    if (document.hidden) {
      resetPosition();
    }
  };

  const onMotionChange = (): void => {
    if (isMotionPaused()) {
      resetPosition();
    }
  };

  const onMediaChange = (): void => {
    if (!desktopPointerMq.matches) {
      resetPosition();
    }
  };

  let observer: IntersectionObserver | null = null;
  if (typeof IntersectionObserver !== 'undefined') {
    observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        isVisible = Boolean(entry?.isIntersecting);
        if (!isVisible) {
          resetPosition();
        }
      },
      { threshold: 0.05 },
    );
    observer.observe(stage);
  }

  stage.addEventListener('pointermove', onPointerMove, { passive: true });
  stage.addEventListener('pointerleave', onPointerLeave, { passive: true });
  document.addEventListener('visibilitychange', onVisibilityChange);
  window.addEventListener('ce:motion-change', onMotionChange);
  desktopPointerMq.addEventListener('change', onMediaChange);

  return () => {
    resetPosition();
    observer?.disconnect();
    stage.removeEventListener('pointermove', onPointerMove);
    stage.removeEventListener('pointerleave', onPointerLeave);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    window.removeEventListener('ce:motion-change', onMotionChange);
    desktopPointerMq.removeEventListener('change', onMediaChange);
  };
}
