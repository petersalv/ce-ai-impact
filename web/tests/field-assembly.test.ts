import { describe, expect, it } from 'vitest';
import { FIELD_MARKS, boundary, gridPoint } from '../src/islands/field-assembly.ts';
import { fieldCount } from '../src/lib/story.ts';

describe('03C · 10,000-mark field', () => {
  it('fills the grid column by column, like the band below it', () => {
    expect(FIELD_MARKS).toBe(10_000);
    expect(gridPoint(0)).toEqual({ x: 0.5, y: 0.5 });
    expect(gridPoint(99)).toEqual({ x: 0.5, y: 99.5 });
    expect(gridPoint(100)).toEqual({ x: 1.5, y: 0.5 });
    expect(gridPoint(9_999)).toEqual({ x: 99.5, y: 99.5 });
  });

  it('draws the EU line around exactly the first 1,131 marks', () => {
    const eu = fieldCount(11.31);
    expect(eu).toBe(1_131);
    expect(boundary(eu)).toEqual([
      { x: 12, y: 0 },
      { x: 12, y: 31 },
      { x: 11, y: 31 },
      { x: 11, y: 100 },
    ]);
    // Marks on either side of the line.
    const inside = gridPoint(eu - 1);
    const outside = gridPoint(eu);
    expect(inside).toEqual({ x: 11.5, y: 30.5 });
    expect(outside).toEqual({ x: 11.5, y: 31.5 });
  });

  it('uses a straight cut when the share fills whole columns', () => {
    expect(boundary(1_000)).toEqual([
      { x: 10, y: 0 },
      { x: 10, y: 100 },
    ]);
    expect(boundary(0)[0]!.x).toBe(0);
    expect(boundary(20_000)[0]!.x).toBe(100);
  });
});
