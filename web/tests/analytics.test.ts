import { describe, expect, it } from 'vitest';
import {
  ANALYTICS_LOADER_SCRIPT,
  ANALYTICS_SCRIPT_SRC,
  analyticsEnabled,
} from '../src/lib/analytics';

describe('visit counter', () => {
  it('is off unless the build opts in with SITE_ANALYTICS=vercel', () => {
    expect(analyticsEnabled({})).toBe(false);
    expect(analyticsEnabled({ VERCEL_ENV: 'production' })).toBe(false);
    expect(analyticsEnabled({ SITE_ANALYTICS: 'true' })).toBe(false);
    expect(analyticsEnabled({ SITE_ANALYTICS: 'vercel' })).toBe(true);
  });

  it('adds the first-party script only after the page has loaded', () => {
    type Script = { src?: string; defer?: boolean };
    const listeners: Record<string, () => void> = {};
    const appended: Script[] = [];
    const page = {
      addEventListener: (type: string, fn: () => void) => void (listeners[type] = fn),
      setTimeout: (fn: () => void) => fn(),
      document: {
        createElement: (): Script => ({}),
        head: { appendChild: (el: Script) => void appended.push(el) },
      },
    };
    new Function('addEventListener', 'window', 'document', 'setTimeout', ANALYTICS_LOADER_SCRIPT)(
      page.addEventListener,
      page,
      page.document,
      page.setTimeout,
    );
    expect(appended).toHaveLength(0);
    listeners.load!();
    expect(appended).toEqual([{ src: ANALYTICS_SCRIPT_SRC, defer: true }]);
  });
});
