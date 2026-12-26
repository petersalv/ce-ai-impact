import { afterEach, describe, expect, it, vi } from 'vitest';
import { MOTION_STATE_SCRIPT, setMotionPaused } from '../src/lib/motion-state';

const KEY = 'ce-ai-impact:motion-paused';

/** A tiny fake page: an <html> element, local storage and window events. */
function fakePage({ reduced = false, stored }: { reduced?: boolean; stored?: string } = {}) {
  const attrs = new Map<string, string>();
  const root = {
    getAttribute: (name: string) => attrs.get(name) ?? null,
    setAttribute: (name: string, value: string) => void attrs.set(name, value),
    removeAttribute: (name: string) => void attrs.delete(name),
  };
  const local = new Map<string, string>(stored === undefined ? [] : [[KEY, stored]]);
  const localStorage = {
    getItem: (k: string) => local.get(k) ?? null,
    setItem: (k: string, v: string) => void local.set(k, v),
  };
  const events: unknown[] = [];
  const matchMedia = () => ({ matches: reduced });
  return { attrs, root, local, localStorage, events, matchMedia };
}

describe('motion state on arrival', () => {
  it('applies a stored pause or reduced motion before the first paint', () => {
    for (const [options, expected] of [
      [{}, null],
      [{ stored: 'false' }, null],
      [{ stored: 'true' }, 'paused'],
      [{ reduced: true }, 'paused'],
    ] as const) {
      const page = fakePage(options);
      new Function('matchMedia', 'localStorage', 'document', MOTION_STATE_SCRIPT)(
        page.matchMedia,
        page.localStorage,
        { documentElement: page.root },
      );
      expect(page.attrs.get('data-motion') ?? null).toBe(expected);
    }
  });

  it('never throws when storage is blocked', () => {
    const page = fakePage();
    const blocked = {
      getItem: () => {
        throw new Error('SecurityError');
      },
    };
    expect(() =>
      new Function('matchMedia', 'localStorage', 'document', MOTION_STATE_SCRIPT)(
        page.matchMedia,
        blocked,
        { documentElement: page.root },
      ),
    ).not.toThrow();
  });
});

describe('setMotionPaused', () => {
  afterEach(() => vi.unstubAllGlobals());

  const stub = (page: ReturnType<typeof fakePage>) => {
    vi.stubGlobal('document', { documentElement: page.root });
    vi.stubGlobal('window', {
      localStorage: page.localStorage,
      dispatchEvent: (event: Event) => page.events.push(event),
    });
    vi.stubGlobal(
      'CustomEvent',
      class {
        constructor(
          public type: string,
          public init: unknown,
        ) {}
      },
    );
  };

  it('tells the islands only when the state really changes', () => {
    const page = fakePage();
    stub(page);
    page.root.setAttribute('data-motion', 'paused');
    setMotionPaused(true);
    expect(page.events).toHaveLength(0);
    setMotionPaused(false);
    expect(page.events).toHaveLength(1);
    expect(page.attrs.has('data-motion')).toBe(false);
  });

  it('stores only a reader’s own choice', () => {
    const page = fakePage();
    stub(page);
    setMotionPaused(true);
    expect(page.local.has(KEY)).toBe(false);
    setMotionPaused(false, { persist: true });
    expect(page.local.get(KEY)).toBe('false');
  });
});
