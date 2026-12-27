import { describe, expect, it } from 'vitest';
import { ATLAS_FLAG_KEY, PAGE_TRANSITION_SCRIPT, PAUSE_KEY } from '../src/lib/page-transitions';

type Listener = (event: unknown) => void;

/** Runs the inline head script against a tiny fake page. */
function page({
  reduced = false,
  paused = false,
  atlasTop = 100,
  hash = '',
  session = new Map<string, string>(),
}: {
  reduced?: boolean;
  paused?: boolean;
  atlasTop?: number | null;
  hash?: string;
  session?: Map<string, string>;
}) {
  const listeners = new Map<string, Listener>();
  const atlas =
    atlasTop === null
      ? null
      : {
          style: { viewTransitionName: '' },
          getBoundingClientRect: () => ({ width: 300, top: atlasTop, bottom: atlasTop + 300 }),
        };
  const store = (map: Map<string, string>) => ({
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
  });
  const local = new Map<string, string>(paused ? [[PAUSE_KEY, 'true']] : []);
  const root = new Map<string, string>();
  const run = new Function(
    'addEventListener',
    'matchMedia',
    'localStorage',
    'sessionStorage',
    'document',
    'location',
    'innerHeight',
    PAGE_TRANSITION_SCRIPT,
  );
  run(
    (type: string, fn: Listener) => listeners.set(type, fn),
    () => ({ matches: reduced }),
    store(local),
    store(session),
    {
      querySelector: () => atlas,
      documentElement: { setAttribute: (k: string, v: string) => void root.set(k, v) },
    },
    { origin: 'https://site.test', hash },
    800,
  );
  const transition = () => {
    const vt = {
      skipped: false,
      ready: Promise.resolve(),
      skipTransition() {
        vt.skipped = true;
      },
      finished: Promise.resolve(),
    };
    return vt;
  };
  return { listeners, atlas, session, transition, root };
}

describe('cross-document page transitions', () => {
  it('shares the atlas between two pages that both show it at the top', () => {
    const old = page({});
    const vt = old.transition();
    old.listeners.get('pageswap')!({
      viewTransition: vt,
      activation: { entry: { url: 'https://site.test/report/pt/' } },
    });
    expect(old.atlas!.style.viewTransitionName).toBe('atlas');
    expect(old.session.get(ATLAS_FLAG_KEY)).toBe('1');

    const next = page({ session: old.session });
    next.listeners.get('pagereveal')!({ viewTransition: next.transition() });
    expect(next.atlas!.style.viewTransitionName).toBe('atlas');
    expect(next.session.has(ATLAS_FLAG_KEY)).toBe(false);
    // The map arrives with the transition, so its entry score does not replay.
    expect(next.root.has('data-atlas-arrived')).toBe(true);
  });

  it('keeps the plain cross-fade for deep links and an off-screen map', () => {
    const deep = page({});
    deep.listeners.get('pageswap')!({
      viewTransition: deep.transition(),
      activation: { entry: { url: 'https://site.test/report/pt/#exposure' } },
    });
    expect(deep.atlas!.style.viewTransitionName).toBe('');

    const scrolled = page({ atlasTop: -900 });
    scrolled.listeners.get('pageswap')!({
      viewTransition: scrolled.transition(),
      activation: { entry: { url: 'https://site.test/project/' } },
    });
    expect(scrolled.atlas!.style.viewTransitionName).toBe('');
    expect(scrolled.session.get(ATLAS_FLAG_KEY)).toBe('0');

    const landing = page({ hash: '#exposure', session: new Map([[ATLAS_FLAG_KEY, '1']]) });
    landing.listeners.get('pagereveal')!({ viewTransition: landing.transition() });
    expect(landing.atlas!.style.viewTransitionName).toBe('');
    expect(landing.root.has('data-atlas-arrived')).toBe(false);
  });

  it('skips the transition when motion is paused or reduced', () => {
    for (const options of [{ paused: true }, { reduced: true }]) {
      const p = page(options);
      const swap = p.transition();
      p.listeners.get('pageswap')!({
        viewTransition: swap,
        activation: { entry: { url: 'https://site.test/' } },
      });
      expect(swap.skipped).toBe(true);
      const reveal = p.transition();
      p.listeners.get('pagereveal')!({ viewTransition: reveal });
      expect(reveal.skipped).toBe(true);
      expect(p.atlas!.style.viewTransitionName).toBe('');
      expect(p.root.has('data-atlas-arrived')).toBe(false);
    }
  });
});
