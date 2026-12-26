/**
 * Remembers where the reader was in a report for the rest of the visit
 * (sessionStorage only), so Home can reopen the same country and The Project
 * can offer "Return to the report".
 */
/** sessionStorage key for the last report position, read by Home and The Project. */
export const READING_CONTEXT_KEY = 'aiwe:last-report';

export interface ReadingContext {
  slug: string;
  href: string;
}

const SLUG_PATTERN = /^[a-z]{2}$|^eu-27$/;
const HASH_PATTERN = /^#[a-z0-9-]+$/;
const KEPT_PARAMS = ['figure', 'detail'] as const;

/** Rebuild a safe same-site report URL, or null if anything looks wrong. */
export function sanitiseReadingContext(
  raw: unknown,
  allowedSlugs: readonly string[],
): ReadingContext | null {
  if (!raw || typeof raw !== 'object') return null;
  const { slug, search, hash } = raw as Record<string, unknown>;
  if (typeof slug !== 'string' || !SLUG_PATTERN.test(slug) || !allowedSlugs.includes(slug)) {
    return null;
  }
  const params = new URLSearchParams(typeof search === 'string' ? search : '');
  const kept = new URLSearchParams();
  for (const key of KEPT_PARAMS) {
    const value = params.get(key);
    if (value && /^[a-z0-9-]+$/.test(value)) kept.set(key, value);
  }
  const query = kept.toString();
  const fragment = typeof hash === 'string' && HASH_PATTERN.test(hash) ? hash : '';
  return { slug, href: `/report/${slug}/${query ? `?${query}` : ''}${fragment}` };
}

export function readReadingContext(allowedSlugs: readonly string[]): ReadingContext | null {
  try {
    const stored = window.sessionStorage.getItem(READING_CONTEXT_KEY);
    return stored ? sanitiseReadingContext(JSON.parse(stored), allowedSlugs) : null;
  } catch {
    return null;
  }
}

/** Report pages: keep the latest chapter, open panel and tab. */
export function initReadingContext(): void {
  const slug = document.querySelector<HTMLElement>('[data-report-slug]')?.dataset.reportSlug;
  if (!slug) return;
  const save = (): void => {
    try {
      window.sessionStorage.setItem(
        READING_CONTEXT_KEY,
        JSON.stringify({ slug, search: window.location.search, hash: window.location.hash }),
      );
    } catch {
      // Storage can be unavailable in private modes. Reading carries on.
    }
  };
  save();
  window.addEventListener('pagehide', save);
  window.addEventListener('hashchange', save);
  window.addEventListener('popstate', save);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') save();
  });
}
