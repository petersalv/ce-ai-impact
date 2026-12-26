/**
 * Pure DOM reduced-motion & manual pause state (ZERO GSAP imports).
 * Loaded on all routes via BaseLayout + motion-toggle island (< 1 KB gz).
 */

const STORAGE_KEY = 'ce-ai-impact:motion-paused';

/**
 * Inlined in the head (BaseLayout): applies a stored pause, or the system's
 * reduced-motion setting, before the first paint and before any module runs.
 * The islands then start in the right state, and `initMotionToggle` has
 * nothing to change, so no scene or reveal is built twice on start-up.
 */
export const MOTION_STATE_SCRIPT = `try{if(matchMedia('(prefers-reduced-motion: reduce)').matches||localStorage.getItem('${STORAGE_KEY}')==='true')document.documentElement.setAttribute('data-motion','paused')}catch(e){}`;

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return true;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function isMotionPaused(): boolean {
  if (typeof document === 'undefined') {
    return true;
  }
  return (
    prefersReducedMotion() || document.documentElement.getAttribute('data-motion') === 'paused'
  );
}

export function readStoredPausePreference(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

/**
 * Applies the pause state. Only a reader's own choice is stored (`persist`),
 * so a system setting never becomes a saved pause, and listeners hear
 * `ce:motion-change` only when the state really changes.
 */
export function setMotionPaused(paused: boolean, options: { persist?: boolean } = {}): void {
  if (typeof document === 'undefined') {
    return;
  }
  const root = document.documentElement;
  const changed = (root.getAttribute('data-motion') === 'paused') !== paused;
  if (paused) {
    root.setAttribute('data-motion', 'paused');
  } else {
    root.removeAttribute('data-motion');
  }
  if (options.persist) {
    try {
      window.localStorage.setItem(STORAGE_KEY, paused ? 'true' : 'false');
    } catch {
      // Ignore storage failures in restricted browsing modes.
    }
  }
  if (changed) {
    window.dispatchEvent(new CustomEvent('ce:motion-change', { detail: { paused } }));
  }
}
