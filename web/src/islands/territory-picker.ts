import { matchesTerritoryQuery, normalizeSearchQuery } from '../lib/territory-search';
import { activeChapter } from './chapter-navigation';
import { isPlainClick, switchTerritory } from './territory-switch';

/**
 * Accessible TerritoryPicker sheet/modal controller (report routes ONLY).
 * Handles open/close, Escape key, backdrop dismiss, focus return, live filtering,
 * and semantic section anchor preservation on country switch.
 * Country links check the next report first and keep the current one open
 * if the connection drops. From the search box, Enter opens the first
 * match and the arrow keys move through the visible list.
 */
export function initTerritoryPicker(): () => void {
  if (typeof document === 'undefined') {
    return () => undefined;
  }

  const triggers = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-picker-open]'));
  const backdrop = document.querySelector<HTMLDialogElement>('[data-picker-backdrop]');
  const closeBtn = document.querySelector<HTMLButtonElement>('[data-picker-close]');
  const input = document.querySelector<HTMLInputElement>('[data-picker-input]');
  const countEl = document.querySelector<HTMLElement>('[data-picker-count]');
  const emptyEl = document.querySelector<HTMLElement>('[data-picker-empty]');
  const items = Array.from(document.querySelectorAll<HTMLLIElement>('[data-picker-item]'));
  const resetLink = backdrop?.querySelector<HTMLAnchorElement>('.picker-reset') ?? null;
  const errorEl = backdrop?.querySelector<HTMLElement>('[data-picker-error]') ?? null;
  const errorText = errorEl?.querySelector<HTMLElement>('[data-picker-error-text]') ?? null;
  const retryBtn = errorEl?.querySelector<HTMLButtonElement>('[data-picker-retry]') ?? null;

  if (!backdrop || triggers.length === 0) {
    return () => undefined;
  }

  let lastTrigger: HTMLButtonElement | null = null;
  let retrySwitch: (() => void) | null = null;

  const visibleLinks = (): HTMLAnchorElement[] =>
    items
      .filter((li) => !li.hidden)
      .map((li) => li.querySelector<HTMLAnchorElement>('a[href]'))
      .filter((a): a is HTMLAnchorElement => a !== null);

  const clearError = (): void => {
    retrySwitch = null;
    if (errorEl) errorEl.hidden = true;
    backdrop?.querySelectorAll('[aria-busy]').forEach((el) => el.removeAttribute('aria-busy'));
  };

  const goTo = (link: HTMLAnchorElement): void => {
    clearError();
    link.setAttribute('aria-busy', 'true');
    void switchTerritory(link.href, (retry) => {
      link.removeAttribute('aria-busy');
      retrySwitch = retry;
      if (errorEl && errorText) {
        errorEl.hidden = false;
        errorText.textContent =
          link.dataset.errorMessage ?? "We couldn't load that report. Try again.";
        retryBtn?.focus();
      }
    });
  };

  const onLinkClick = (event: MouseEvent): void => {
    const link = (event.target as Element | null)?.closest<HTMLAnchorElement>(
      'a[href^="/report/"]',
    );
    if (!link || !isPlainClick(event)) return;
    event.preventDefault();
    goTo(link);
  };

  const onRetry = (): void => {
    const retry = retrySwitch;
    clearError();
    retry?.();
  };

  const onInputKeyDown = (event: KeyboardEvent): void => {
    const first = visibleLinks()[0];
    if (!first) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      goTo(first);
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      first.focus();
    }
  };

  const onListKeyDown = (event: KeyboardEvent): void => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    const links = visibleLinks();
    const index = links.indexOf(document.activeElement as HTMLAnchorElement);
    if (index === -1) return;
    event.preventDefault();
    const next = event.key === 'ArrowDown' ? links[index + 1] : links[index - 1];
    if (next) next.focus();
    else if (event.key === 'ArrowUp') input?.focus();
  };
  const list = backdrop?.querySelector<HTMLElement>('[data-picker-list]') ?? null;

  const syncAnchorLinks = (): void => {
    const chapter = activeChapter();
    const marker = innerHeight * 0.35;
    const steps = document.querySelectorAll<HTMLElement>(
      '[data-chapter-frame], [data-story-step], #occupation-finder, #occupational-mix, #industry-comparison, #workless, #flows, #borrowing, #arrears, #conclusion, #notes',
    );
    const step = Array.from(steps).reverse().find(el => el.id && el.offsetHeight && el.getBoundingClientRect().top<=marker);
    let hash = step ? '#'+step.id : chapter?.hash;
    let query = '';
    for (const host of document.querySelectorAll<HTMLElement>('[data-comparison]')) {
      const rect=host.getBoundingClientRect();
      if (rect.top>marker || rect.bottom<marker) continue;
      hash='#'+host.id;
      if(host.dataset.side==='1') query='?view=2';
    }
    const choice=document.querySelector<HTMLSelectElement>('#occupation-choice')?.value;
    if(hash==='#occupation-finder' && choice) query='?occupation='+encodeURIComponent(choice);
    const suffix = !lastTrigger?.hasAttribute('data-picker-restart') && hash && hash !== '#opening' ? query+hash : '';
    for (const li of items) {
      const link = li.querySelector<HTMLAnchorElement>('a[href]');
      if (!link) continue;
      const basePath = link.getAttribute('href')?.split(/[?#]/)[0] ?? '';
      if (basePath) {
        link.setAttribute('href', `${basePath}${suffix}`);
      }
    }
    if (resetLink) {
      const basePath = resetLink.getAttribute('href')?.split(/[?#]/)[0] ?? '/report/eu-27/';
      resetLink.setAttribute('href', `${basePath}${suffix}`);
    }
  };

  const updateFilter = (): void => {
    const raw = input?.value ?? '';
    const norm = normalizeSearchQuery(raw);
    let visible = 0;

    for (const li of items) {
      const tokens = (li.dataset.search ?? '').split('|');
      const matches = matchesTerritoryQuery(tokens, li.dataset.geo ?? '', norm);
      li.hidden = !matches;
      if (matches) visible += 1;
    }

    if (countEl) {
      countEl.textContent =
        visible === 1 ? 'Showing 1 territory' : `Showing ${visible} territories`;
    }
    if (emptyEl) {
      emptyEl.hidden = visible > 0;
    }
  };

  const openPicker = (trigger: HTMLButtonElement): void => {
    lastTrigger = trigger;
    clearError();
    syncAnchorLinks();
    backdrop.showModal();
    triggers.forEach((t) => t.setAttribute('aria-expanded', 'true'));
    if (input) {
      input.value = '';
      updateFilter();
      input.focus();
    }
  };

  const closePicker = (): void => {
    if (!backdrop.open) return;
    backdrop.close();
    triggers.forEach((t) => t.setAttribute('aria-expanded', 'false'));
    lastTrigger?.focus({ preventScroll: true });
  };

  const onCancel = (event: Event): void => {
    event.preventDefault();
    closePicker();
  };

  const onBackdropClick = (event: MouseEvent): void => {
    if (event.target === backdrop) {
      closePicker();
    }
  };

  const triggerHandlers = triggers.map((btn) => {
    const handler = (): void => openPicker(btn);
    btn.addEventListener('click', handler);
    return { btn, handler };
  });

  const onInput = (): void => {
    clearError();
    updateFilter();
  };

  closeBtn?.addEventListener('click', closePicker);
  input?.addEventListener('input', onInput);
  input?.addEventListener('keydown', onInputKeyDown);
  list?.addEventListener('keydown', onListKeyDown);
  retryBtn?.addEventListener('click', onRetry);
  backdrop.addEventListener('click', onLinkClick);
  backdrop.addEventListener('click', onBackdropClick);
  backdrop.addEventListener('cancel', onCancel);

  return () => {
    for (const { btn, handler } of triggerHandlers) {
      btn.removeEventListener('click', handler);
    }
    closeBtn?.removeEventListener('click', closePicker);
    input?.removeEventListener('input', onInput);
    input?.removeEventListener('keydown', onInputKeyDown);
    list?.removeEventListener('keydown', onListKeyDown);
    retryBtn?.removeEventListener('click', onRetry);
    backdrop.removeEventListener('click', onLinkClick);
    backdrop.removeEventListener('click', onBackdropClick);
    backdrop.removeEventListener('cancel', onCancel);
  };
}
