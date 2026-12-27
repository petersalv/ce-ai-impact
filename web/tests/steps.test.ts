import { describe, expect, it } from 'vitest';
import { between, stepPosition } from '../src/lib/steps';

describe('Scroll steps', () => {
  it('holds each step still at its centre and ends exactly on the last one', () => {
    for (const count of [2, 3, 4]) {
      for (let i = 0; i < count; i += 1)
        expect(stepPosition((i + 0.5) / count, count)).toBeCloseTo(i, 9);
      expect(stepPosition(0, count)).toBe(0);
      expect(stepPosition(1, count)).toBe(count - 1);
    }
    expect(stepPosition(0.7, 1)).toBe(0);
  });
  it('only moves forward as the reader does, so it reverses the same way', () => {
    const path = Array.from({ length: 201 }, (_, i) => stepPosition(i / 200, 4));
    expect(path).toEqual([...path].sort((a, b) => a - b));
  });
  it('reads the value between two stops', () => {
    expect(between([10, 20, 40], 0)).toBe(10);
    expect(between([10, 20, 40], 1.5)).toBe(30);
    expect(between([10, 20, 40], 2)).toBe(40);
  });
});
