import { describe, expect, it } from 'vitest';
import { isKeepAliveLoop, parkIdleKeepAlive } from '../src/lib/frame-idle';

describe('idle frame gate', () => {
  it('recognises only an empty self-requeuing loop', () => {
    const minified = new Function('Ai', 'return function a(){return Ai&&requestAnimationFrame(a)}')(
      1,
    );
    const source = new Function(
      '_enabled',
      'return function _rafBugFix() {\n  return _enabled && requestAnimationFrame(_rafBugFix);\n}',
    )(1);
    expect(isKeepAliveLoop(minified)).toBe(true);
    expect(isKeepAliveLoop(source)).toBe(true);
    expect(isKeepAliveLoop(() => undefined)).toBe(false);
    expect(
      isKeepAliveLoop(function tick() {
        draw();
        return requestAnimationFrame(tick);
      }),
    ).toBe(false);
    expect(isKeepAliveLoop('function a(){return b&&requestAnimationFrame(a)}')).toBe(false);
  });

  it('parks the loop when the page is still and restarts it on activity', () => {
    let now = 0;
    const queued: unknown[] = [];
    const listeners = new Map<string, () => void>();
    const win = {
      performance: { now: () => now },
      requestAnimationFrame: (cb: unknown) => queued.push(cb),
      addEventListener: (type: string, fn: () => void) => listeners.set(type, fn),
    };
    parkIdleKeepAlive(win as unknown as Window);
    const loop = new Function('on', 'return function a(){return on&&requestAnimationFrame(a)}')(1);
    const work = () => undefined;
    win.requestAnimationFrame(loop);
    expect(queued).toHaveLength(1);
    now = 2000;
    expect(win.requestAnimationFrame(loop)).toBe(0);
    win.requestAnimationFrame(work);
    expect(queued).toEqual([loop, work]);
    listeners.get('scroll')!();
    expect(queued).toEqual([loop, work, loop]);
    for (const type of ['wheel', 'touchstart', 'pointerdown', 'keydown', 'resize']) {
      expect(listeners.has(type)).toBe(true);
    }
  });
});

function draw() {}
