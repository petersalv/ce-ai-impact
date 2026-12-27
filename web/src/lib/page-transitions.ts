/**
 * Cross-document view transitions.
 *
 * CSS turns them on only under `prefers-reduced-motion: no-preference`
 * (see `motion.css`). This script runs inline in the head because
 * `pagereveal` fires before the first paint, earlier than any module script.
 * It skips the transition when the reader paused motion, and lets the atlas
 * travel between Home and a report, or between two reports, only when the
 * map is on screen on both pages and the new page opens at its top. A deep
 * link to a chapter gets the plain cross-fade, so no map flies in from
 * off screen. A map that arrives this way skips its entry score
 * (`data-atlas-arrived`: the outline is drawn only the first time).
 *
 * Kept as a string so it can be inlined without a request and tested here.
 */
export const ATLAS_TRANSITION_NAME = 'atlas';
export const ATLAS_FLAG_KEY = 'ce-ai-impact:vt-atlas';
export const PAUSE_KEY = 'ce-ai-impact:motion-paused';

export const PAGE_TRANSITION_SCRIPT = `(() => {
  const paused = () => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
    try { return localStorage.getItem('${PAUSE_KEY}') === 'true'; } catch { return false; }
  };
  const onScreen = (el) => {
    if (!el) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.bottom > 0 && r.top < innerHeight;
  };
  const atlas = () => document.querySelector('[data-atlas-stage]');
  const skip = (vt) => {
    // Cancelling before the first frame rejects ready with AbortError.
    vt.ready.catch((error) => { if (error.name !== 'AbortError') throw error; });
    vt.skipTransition();
  };
  const flag = (value) => {
    try {
      if (value === undefined) {
        const on = sessionStorage.getItem('${ATLAS_FLAG_KEY}') === '1';
        sessionStorage.removeItem('${ATLAS_FLAG_KEY}');
        return on;
      }
      sessionStorage.setItem('${ATLAS_FLAG_KEY}', value ? '1' : '0');
    } catch {}
    return false;
  };
  addEventListener('pageswap', (event) => {
    const vt = event.viewTransition;
    if (!vt) return;
    if (paused()) return skip(vt);
    const entry = event.activation && event.activation.entry;
    const to = entry && entry.url ? new URL(entry.url) : null;
    const map = atlas();
    const share = !!to && to.origin === location.origin && !to.hash && onScreen(map);
    flag(share);
    if (share) map.style.viewTransitionName = '${ATLAS_TRANSITION_NAME}';
  });
  addEventListener('pagereveal', (event) => {
    const vt = event.viewTransition;
    const map = atlas();
    if (map) map.style.viewTransitionName = '';
    if (!vt) return;
    if (paused()) return skip(vt);
    if (flag() && !location.hash && onScreen(map)) {
      // The map arrives with the transition: skip its entry score (atlas.css).
      document.documentElement.setAttribute('data-atlas-arrived', '');
      map.style.viewTransitionName = '${ATLAS_TRANSITION_NAME}';
      vt.finished.finally(() => { map.style.viewTransitionName = ''; });
    }
  });
})();`;
