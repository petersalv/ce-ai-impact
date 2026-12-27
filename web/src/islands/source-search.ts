/**
 * Local search for Data & Sources. Filters the records already in
 * the page, without reordering or animating them while the reader types.
 * Without JavaScript the search box stays hidden and every record is listed.
 */
import { normaliseSearchText } from '../lib/search-text';

const ANNOUNCE_DELAY_MS = 400;

export function initSourceSearch(): void {
  const root = document.querySelector<HTMLElement>('[data-source-search]');
  const input = root?.querySelector<HTMLInputElement>('input[type="search"]');
  const clear = root?.querySelector<HTMLButtonElement>('[data-source-clear]');
  const status = root?.querySelector<HTMLElement>('[data-source-status]');
  const empty = document.querySelector<HTMLElement>('[data-source-empty]');
  const emptyTerm = empty?.querySelector<HTMLElement>('[data-source-empty-term]');
  if (!root || !input || !clear || !status || !empty || !emptyTerm) return;

  const items = Array.from(document.querySelectorAll<HTMLElement>('[data-search-item]')).map(
    (el) => ({
      el,
      kind: el.dataset.searchKind ?? 'source',
      text: el.dataset.searchText ?? '',
    }),
  );
  const groups = Array.from(document.querySelectorAll<HTMLElement>('[data-search-group]'));
  const { sources, methods } = status.dataset;
  let announceTimer = 0;

  const apply = (raw: string, announce: boolean): void => {
    const terms = normaliseSearchText(raw).split(' ').filter(Boolean);
    const shown = { source: 0, method: 0 };
    for (const item of items) {
      const match = terms.every((term) => item.text.includes(term));
      item.el.hidden = !match;
      if (match && (item.kind === 'source' || item.kind === 'method')) shown[item.kind] += 1;
    }
    for (const group of groups) {
      group.hidden = !group.querySelector('[data-search-item]:not([hidden])');
    }
    const any = shown.source + shown.method > 0;
    clear.hidden = terms.length === 0;
    empty.hidden = any || terms.length === 0;
    emptyTerm.textContent = raw.trim();

    const message =
      terms.length === 0
        ? `${sources} and ${methods}.`
        : `${shown.source} of ${sources} and ${shown.method} of ${methods} match.`;
    window.clearTimeout(announceTimer);
    if (announce) {
      announceTimer = window.setTimeout(() => (status.textContent = message), ANNOUNCE_DELAY_MS);
    } else {
      status.textContent = message;
    }

    const url = new URL(window.location.href);
    // Keep shared links useful when the filter hides the former destination.
    if (document.getElementById(url.hash.slice(1))?.closest('[hidden]')) url.hash = 'search';
    if (terms.length) url.searchParams.set('q', raw.trim());
    else url.searchParams.delete('q');
    window.history.replaceState(window.history.state, '', url);
  };

  root.hidden = false;
  const restore = () => {
    input.value = (new URLSearchParams(location.search).get('q') ?? '').slice(0, 80);
    apply(input.value, false);
  };
  restore();
  window.addEventListener('popstate', restore);

  input.addEventListener('input', () => apply(input.value, true));
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && input.value) {
      event.preventDefault();
      input.value = '';
      apply('', true);
    }
  });
  clear.addEventListener('click', () => {
    input.value = '';
    apply('', true);
    input.focus();
  });
}
