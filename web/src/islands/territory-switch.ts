/**
 * Safe country switch.
 *
 * Before leaving the page, check that the next report answers. If the
 * connection drops, the reader keeps the report they were reading, with a
 * message and a way to try again. A newer choice cancels an older check, so
 * the last intention wins and two territories never mix.
 */
const CHECK_TIMEOUT_MS = 8000;

let pending: AbortController | null = null;

export type SwitchFailureHandler = (retry: () => void) => void;

/** A dismissed picker no longer owns a navigation, even if the response is already queued. */
export function cancelTerritorySwitch(): void {
  pending?.abort();
  pending = null;
}

export async function switchTerritory(
  href: string,
  onFailure: SwitchFailureHandler,
): Promise<void> {
  cancelTerritorySwitch();
  const controller = new AbortController();
  pending = controller;
  const timer = window.setTimeout(() => controller.abort(), CHECK_TIMEOUT_MS);
  try {
    if (!navigator.onLine) throw new Error('offline');
    const target = new URL(href, window.location.href);
    const response = await fetch(target.pathname, {
      method: 'HEAD',
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    if (pending === controller) window.location.assign(target.href);
  } catch {
    // A newer choice replaced this one: say nothing about the older request.
    if (pending !== controller) return;
    pending = null;
    onFailure(() => void switchTerritory(href, onFailure));
  } finally {
    window.clearTimeout(timer);
    if (pending === controller) pending = null;
  }
}

/** Plain left clicks only: new-tab and download gestures keep the browser default. */
export function isPlainClick(event: MouseEvent): boolean {
  return (
    !event.defaultPrevented &&
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  );
}
