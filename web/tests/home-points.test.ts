import { describe, expect, it } from 'vitest';
import { buildHomePoints, isInside } from '../src/lib/home-points';
import { getEuSummary } from '../src/lib/territories';

describe('the 10,000 points of Home', () => {
  const { warm, ice } = buildHomePoints();

  it('lights 1,131 of 10,000 points, the EU share', () => {
    expect(warm.length + ice.length).toBe(10_000);
    expect(warm.length).toBe(1_131);
  });

  it('gives every country its share of both, to the nearest points', () => {
    const states = getEuSummary().memberStateRankings;
    const included = states.reduce((sum, s) => sum + s.includedEmployees, 0);
    for (const s of states) {
      const lit = warm.filter((p) => p.geo === s.geo).length;
      const all = lit + ice.filter((p) => p.geo === s.geo).length;
      expect(Math.abs(all - (10_000 * s.includedEmployees) / included)).toBeLessThan(1);
      expect(Math.abs(lit - (10_000 * s.exposedEmployees) / included)).toBeLessThan(1);
    }
  });

  it('knows the inside of an outline from its holes and surroundings', () => {
    const square = (a: number, b: number): [number, number][] => [
      [a, a],
      [b, a],
      [b, b],
      [a, b],
    ];
    const ring = [square(0, 10), square(4, 6).reverse()];
    expect(isInside(ring, 2, 2)).toBe(true);
    expect(isInside(ring, 5, 5)).toBe(false);
    expect(isInside(ring, 12, 5)).toBe(false);
  });

  it('comes out the same on every build', () => {
    expect(buildHomePoints().ice[0]).toEqual(ice[0]);
  });
});
