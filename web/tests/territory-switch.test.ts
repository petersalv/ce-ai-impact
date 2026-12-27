import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cancelTerritorySwitch, switchTerritory } from '../src/islands/territory-switch.ts';

// The next report is checked before the page is left.
describe('Safe country switch', () => {
  let assign: ReturnType<typeof vi.fn>;
  let online: boolean;

  beforeEach(() => {
    assign = vi.fn();
    online = true;
    vi.stubGlobal('window', {
      location: { href: 'https://example.test/report/es/#exposure', assign },
      setTimeout,
      clearTimeout,
    });
    vi.stubGlobal('navigator', {
      get onLine() {
        return online;
      },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('opens the next report once it answers, keeping the reading step', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200 });
    vi.stubGlobal('fetch', fetchMock);
    const onFailure = vi.fn();
    await switchTerritory('/report/lu/#exposure', onFailure);
    expect(fetchMock).toHaveBeenCalledWith(
      '/report/lu/',
      expect.objectContaining({ method: 'HEAD' }),
    );
    expect(assign).toHaveBeenCalledWith('https://example.test/report/lu/#exposure');
    expect(onFailure).not.toHaveBeenCalled();
  });

  it('stays on the current report and offers a retry when the connection drops', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    let retry: (() => void) | null = null;
    await switchTerritory('/report/lu/', (again) => {
      retry = again;
    });
    expect(assign).not.toHaveBeenCalled();
    expect(retry).toBeTypeOf('function');
  });

  it('ignores a queued response after the picker is dismissed', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal('fetch', fetchMock);
    const failure = vi.fn();
    const check = switchTerritory('/report/fr/', failure);
    cancelTerritorySwitch();
    await check;
    expect(fetchMock.mock.calls[0]![1].signal.aborted).toBe(true);
    expect(assign).not.toHaveBeenCalled();
    expect(failure).not.toHaveBeenCalled();
  });

  it('fails at once when the device is offline, and treats a missing page as a failure', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: false, status: 404 });
    vi.stubGlobal('fetch', fetchMock);
    online = false;
    const offline = vi.fn();
    await switchTerritory('/report/lu/', offline);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(offline).toHaveBeenCalledOnce();
    online = true;
    const missing = vi.fn();
    await switchTerritory('/report/xx/', missing);
    expect(missing).toHaveBeenCalledOnce();
    expect(assign).not.toHaveBeenCalled();
  });

  it('lets the last choice win and stays silent about the one it replaced', async () => {
    let releaseSpain: (value: { ok: boolean; status: number }) => void = () => undefined;
    const fetchMock = vi.fn((path: string, init: { signal: AbortSignal }) =>
      path === '/report/es/'
        ? new Promise((resolve, reject) => {
            releaseSpain = resolve;
            init.signal.addEventListener('abort', () => reject(new DOMException('Aborted')));
          })
        : Promise.resolve({ ok: true, status: 200 }),
    );
    vi.stubGlobal('fetch', fetchMock);
    const spainFailure = vi.fn();
    const first = switchTerritory('/report/es/', spainFailure);
    const second = switchTerritory('/report/lu/', vi.fn());
    releaseSpain({ ok: true, status: 200 });
    await Promise.all([first, second]);
    expect(assign).toHaveBeenCalledTimes(1);
    expect(assign).toHaveBeenCalledWith('https://example.test/report/lu/');
    expect(spainFailure).not.toHaveBeenCalled();
  });
});
