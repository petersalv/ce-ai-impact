/** Pointer users can check the territory before leaving the current report.
 * Keyboard and no-script users can follow the same links directly.
 *
 * Picking a country on the map: the background recedes
 * 8 px, the country's outline gains contrast (`.preview`) and a single ring
 * appears around it. Reduced or paused motion keeps the ring and drops the
 * pulse and the recede (atlas.css). Cancel or Escape restores the map. */
export function initAtlasChoice(): void {
  const panel = document.querySelector<HTMLElement>('[data-map-choice]');
  const confirm = panel?.querySelector<HTMLAnchorElement>('[data-map-confirm]');
  const cancel = panel?.querySelector<HTMLButtonElement>('[data-map-cancel]');
  if (!panel || !confirm || !cancel) return;
  const stage = document.querySelector<HTMLElement>('[data-atlas-stage]');
  const ring = document.querySelector<SVGGElement>('[data-map-ring]');

  const showRing = (link: SVGAElement): void => {
    if (!ring) return;
    const [cx, cy, r] = (link.dataset.ring ?? '').split(' ').map(Number);
    ring.classList.remove('is-on');
    if (![cx, cy, r].every((n) => Number.isFinite(n))) return;
    for (const circle of ring.querySelectorAll('circle')) {
      circle.setAttribute('cx', String(cx));
      circle.setAttribute('cy', String(cy));
      circle.setAttribute('r', String(r));
    }
    // Restart the single pulse when a reader picks a second country.
    void ring.getBoundingClientRect();
    ring.classList.add('is-on');
  };

  let origin: SVGAElement | null = null;
  const clear = () => {
    panel.hidden = true;
    origin?.classList.remove('preview');
    ring?.classList.remove('is-on');
    stage?.classList.remove('is-choosing');
    origin?.focus({ preventScroll: true });
    origin = null;
  };
  document.querySelectorAll<SVGAElement>('[data-map-country]').forEach((link) => {
    link.addEventListener('click', (e) => {
      if (!e.detail || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      e.preventDefault();
      origin?.classList.remove('preview');
      origin = link;
      link.classList.add('preview');
      stage?.classList.add('is-choosing');
      showRing(link);
      confirm.href = link.href.baseVal;
      confirm.textContent = 'Read ' + link.dataset.mapCountry;
      panel.hidden = false;
      confirm.focus({ preventScroll: true });
      if (panel.getBoundingClientRect().bottom > innerHeight) {
        panel.scrollIntoView({ block: 'nearest', behavior: 'instant' });
      }
    });
  });
  cancel.addEventListener('click', clear);
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !panel.hidden && panel.contains(document.activeElement)) clear();
  });
}
