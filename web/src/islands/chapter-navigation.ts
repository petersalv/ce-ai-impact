/** The visible chapter owns both the header and the territory links.
 * A fragment identifies the original landing point, not the current scroll position. */
function chapterLinks() {
  return Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-chapter-label]'));
}

export function activeChapter(links = chapterLinks()) {
  const marker = window.innerHeight * 0.35;
  let active = links[0];
  for (const link of links) {
    const section = document.getElementById(link.hash.slice(1));
    if (section && section.getBoundingClientRect().top <= marker) active = link;
  }
  return active;
}

export function initChapterNavigation(): void {
  const menu = document.querySelector<HTMLDetailsElement>('.report-chapters-menu');
  const summary = menu?.querySelector('summary');
  const number = menu?.querySelector('[data-chapter-number-display]');
  const name = menu?.querySelector('[data-chapter-name-display]');
  if (!menu || !summary || !number || !name) return;

  const links = chapterLinks();
  let current: HTMLAnchorElement | undefined;
  let pending = false;
  const refresh = () => {
    pending = false;
    const link = activeChapter(links);
    if (!link || link === current) return;
    current = link;
    const label = link.dataset.chapterLabel ?? '';
    // The ring holds the short mark (00, 03, §); the capsule names the chapter.
    number.textContent = link.dataset.chapterShort ?? link.dataset.chapterNumber ?? '';
    name.textContent = label;
    for (const entry of links) {
      if (entry.hash === link.hash) entry.setAttribute('aria-current', 'location');
      else entry.removeAttribute('aria-current');
    }
  };
  function schedule() {
    if (pending) return;
    pending = true;
    window.requestAnimationFrame(refresh);
  }
  refresh();
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  window.addEventListener('pageshow', schedule);
  document.fonts.ready.then(schedule);
  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element) || !menu.open) return;
    if (!menu.contains(event.target) || event.target.closest('a')) menu.open = false;
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menu.open) {
      menu.open = false;
      summary.focus({ preventScroll: true });
    }
  });
}
