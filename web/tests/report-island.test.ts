import { describe, expect, it } from 'vitest';
import { nextIslandState, type IslandInput } from '../src/islands/report-island';

const base: IslandInput = {
  y: 2000,
  lastY: 2000,
  dt: 16,
  travel: 0,
  scrollHeight: 20000,
  viewportHeight: 800,
  held: false,
  state: 'full',
};

/** Feed a run of scroll positions, 16 ms apart, and return the last state. */
function run(positions: number[], start: Partial<IslandInput> = {}) {
  let input: IslandInput = { ...base, ...start, lastY: positions[0] ?? 0 };
  let out = { state: input.state, travel: input.travel };
  for (const y of positions.slice(1)) {
    out = nextIslandState({ ...input, y });
    input = { ...input, lastY: y, travel: out.travel, state: out.state };
  }
  return out.state;
}

describe('the floating island', () => {
  it('folds once the reader has scrolled down a little way', () => {
    expect(run([2000, 2010, 2020, 2030])).toBe('full');
    expect(run([2000, 2020, 2040, 2060])).toBe('mini');
  });

  it('ignores small corrections upwards', () => {
    expect(run([2000, 1990, 1980, 1975], { state: 'mini' })).toBe('mini');
  });

  it('opens on a fast flick or a long, slow move up', () => {
    expect(run([2000, 1970], { state: 'mini' })).toBe('full'); // 30 px in 16 ms
    expect(run([2000, 1990, 1980, 1970, 1960, 1950, 1940, 1930, 1920], { state: 'mini' })).toBe(
      'full',
    );
  });

  it('starts counting again when the direction changes', () => {
    expect(run([2000, 1970, 1975, 1985, 1995], { state: 'full' })).toBe('full');
  });

  it('stays open near the top, at the end and while held', () => {
    expect(run([100, 130, 139])).toBe('full');
    expect(run([19100, 19150, 19200])).toBe('full');
    expect(run([2000, 2100, 2200], { held: true })).toBe('full');
  });
});
