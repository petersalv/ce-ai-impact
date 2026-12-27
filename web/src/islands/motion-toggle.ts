import {
  prefersReducedMotion,
  readStoredPausePreference,
  setMotionPaused,
} from '../lib/motion-state';

export function initMotionToggle(): void {
  const buttons = document.querySelectorAll<HTMLButtonElement>('[data-motion-toggle]');
  const statusEl = document.querySelector<HTMLElement>('[data-motion-status]');

  const syncButtons = (paused: boolean, announce: boolean): void => {
    // A plain button named by its action. Its words change, so it is not an
    // aria-pressed toggle (WAI-ARIA APG), and the name is the visible text.
    buttons.forEach((btn) => {
      btn.dataset.paused = paused ? 'true' : 'false';
      const text = paused ? 'Resume motion' : 'Pause motion';
      // An icon button keeps its icons and names itself through a hidden label.
      const label = btn.querySelector<HTMLElement>('[data-motion-label]');
      if (label) {
        label.textContent = text;
        if (btn.title) btn.title = text;
      } else {
        btn.textContent = text;
      }
    });
    // Announce a reader's change only, never the state on arrival.
    if (statusEl && announce) {
      statusEl.textContent = paused ? 'Motion paused.' : 'Motion resumed.';
    }
  };

  // A page restored from the back/forward cache can predate a pause on another page.
  const restore = () => {
    const paused = prefersReducedMotion() || readStoredPausePreference();
    setMotionPaused(paused);
    syncButtons(paused, false);
  };
  restore();
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) restore();
  });

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextPaused = btn.dataset.paused !== 'true';
      setMotionPaused(nextPaused, { persist: true });
      syncButtons(nextPaused, true);
    });
  });
}
