/**
 * Zero idle frames with GSAP ScrollTrigger.
 *
 * While it is enabled, ScrollTrigger keeps an empty requestAnimationFrame
 * loop queued (`_rafBugFix` in gsap/ScrollTrigger.js, a repaint workaround
 * for scrolling in Firefox). The loop does no style, layout or paint work,
 * but it wakes the page on every frame, so a report left still never stops
 * producing frames. This gate parks that one loop half a second after the
 * reader's last scroll, wheel, touch, pointer or key event, and restarts it
 * on the next one. Any other frame callback passes straight through, and if
 * a later GSAP release words the loop differently nothing is parked.
 */
const KEEP_ALIVE =
  /^function\s*[\w$]*\s*\(\)\s*\{\s*return\s+[\w$.]+\s*&&\s*requestAnimationFrame\(\s*[\w$]+\s*\)\s*;?\s*\}$/;
const IDLE_MS = 500;
const WAKE_EVENTS = ['scroll', 'wheel', 'touchstart', 'pointerdown', 'keydown', 'resize'];

let installed = false;

/** True for a callback whose whole body re-queues itself and does nothing else. */
export function isKeepAliveLoop(callback: unknown): boolean {
  return (
    typeof callback === 'function' && KEEP_ALIVE.test(Function.prototype.toString.call(callback))
  );
}

export function parkIdleKeepAlive(win: Window = window): void {
  if (installed || typeof win.requestAnimationFrame !== 'function') return;
  installed = true;
  const native = win.requestAnimationFrame.bind(win);
  const known = new WeakMap<FrameRequestCallback, boolean>();
  let lastActivity = win.performance.now();
  let parked: FrameRequestCallback | null = null;

  win.requestAnimationFrame = (callback: FrameRequestCallback): number => {
    let loop = known.get(callback);
    if (loop === undefined) {
      loop = isKeepAliveLoop(callback);
      known.set(callback, loop);
    }
    if (loop && win.performance.now() - lastActivity > IDLE_MS) {
      parked = callback;
      return 0;
    }
    return native(callback);
  };

  const wake = (): void => {
    lastActivity = win.performance.now();
    if (!parked) return;
    const callback = parked;
    parked = null;
    native(callback);
  };
  for (const type of WAKE_EVENTS) {
    win.addEventListener(type, wake, { capture: true, passive: true });
  }
}
