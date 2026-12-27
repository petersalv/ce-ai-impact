import { READING_CONTEXT_KEY } from './reading-context';

/** Use the same reading line for navigation, return links and viewport changes. */
export const readingLine = () => innerHeight * 0.35;

/** The visible chapter owns both the header and the territory links.
 * A fragment identifies the original landing point, not the current scroll position. */
function chapterLinks() {
  return Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-chapter-label]'));
}

export function activeChapter(links = chapterLinks()) {
  const marker = readingLine();
  let active = links[0];
  for (const link of links) {
    const section = document.getElementById(link.hash.slice(1));
    if (section && section.getBoundingClientRect().top <= marker) active = link;
  }
  return active;
}

export const readingSections =
  '[data-chapter-frame], [data-story-step], #occupation-finder, #occupational-mix, ' +
  '#industry-comparison, #conclusion, #country-rankings, #notes';

/** Resolve the part being read even when the last clicked fragment is far behind. */
export function readingStep() {
  const marker = readingLine();
  const steps = document.querySelectorAll<HTMLElement>(readingSections);
  const step = Array.from(steps)
    .reverse()
    .find((el) => {
      if (!el.id || !el.getClientRects().length) return false;
      const box = el.getBoundingClientRect();
      if (el.id === 'country-rankings' && (!el.hasAttribute('open') || box.bottom < marker))
        return false;
      return box.top <= marker;
    });
  let hash = step ? '#' + step.id : activeChapter()?.hash;
  let query = '';
  for (const host of document.querySelectorAll<HTMLElement>('[data-comparison]')) {
    const rect = host.getBoundingClientRect();
    if (rect.top > marker || rect.bottom < marker) continue;
    hash = '#' + host.id;
    if (host.dataset.side === '1') query = '?view=2';
  }
  // The held chart can put the finder just below the reading line. Only a
  // visible result represents a choice: the select also has a default value.
  const finder = document.getElementById('occupation-finder');
  if (finder?.querySelector('[data-finder-card]:not([hidden])')) {
    const box = finder.getBoundingClientRect();
    const choice = document.querySelector<HTMLSelectElement>('#occupation-choice')?.value;
    if (choice && box.top < innerHeight * 0.6 && box.bottom > marker) {
      hash = '#occupation-finder';
      query = '?occupation=' + encodeURIComponent(choice);
    }
  }
  return { hash: hash === '#opening' ? '' : hash, query };
}

/** A link to a passage inside a disclosure, or to the disclosure itself, opens it. */
function openTarget(hash: string): void {
  const id = decodeURIComponent(hash.slice(1));
  const target = document.getElementById(id);
  const disclosure = id === 'notes' ? target?.querySelector('details') : target?.closest('details');
  if (disclosure) disclosure.open = true;
}

export function initChapterNavigation(): void {
  openTarget(location.hash);
  window.addEventListener('hashchange', () => openTarget(location.hash));
  document.addEventListener('click', (event) => {
    const link =
      event.target instanceof Element && event.target.closest<HTMLAnchorElement>('a[href^="#"]');
    if (link) openTarget(link.hash);
  });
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

/** Report pages: keep the latest chapter, open panel and tab. */
export function initReadingContext(): void {
  const slug = document.querySelector<HTMLElement>('[data-report-slug]')?.dataset.reportSlug;
  if (!slug) return;
  const save = (): void => {
    try {
      const panel = new URLSearchParams(location.search).has('figure');
      const { hash, query } = panel
        ? { hash: location.hash, query: location.search }
        : readingStep();
      window.sessionStorage.setItem(
        READING_CONTEXT_KEY,
        JSON.stringify({ slug, search: query, hash }),
      );
    } catch {
      // Storage can be unavailable in private modes. Reading carries on.
    }
  };
  save();
  document.addEventListener(
    'click',
    (event) => {
      if (event.target instanceof Element && event.target.closest('a[href^="/project/"]')) save();
    },
    true,
  );
  window.addEventListener('pagehide', save);
  window.addEventListener('hashchange', save);
  window.addEventListener('popstate', save);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') save();
  });
}
