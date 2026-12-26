import { describe, expect, it } from 'vitest';
import { countUp } from '../src/lib/count-up.ts';
import { formatCompactCount } from '../src/lib/format.ts';

describe('Chapter 01 · totals that count up', () => {
  it('keeps the published unit and decimals all the way', () => {
    const total = countUp('164.52m')!;
    expect(total.at(0)).toEqual({ pad: '16', text: '0.00m' });
    expect(total.at(0.5)).toEqual({ pad: '1', text: '82.26m' });
    expect(countUp('842.5k')!.at(0.1).text).toBe('84.3k');
    expect(countUp('9,214')!.at(0.05)).toEqual({ pad: '9,', text: '461' });
  });

  it('ends on the exact published text and never changes width', () => {
    for (const value of [33_980_123, 1_366_761, 842_512, 10_049, 9_214, 87]) {
      const final = formatCompactCount(value);
      const total = countUp(final)!;
      expect(total.at(1)).toEqual({ pad: '', text: final });
      for (let i = 0; i <= 50; i++) {
        const { pad, text } = total.at(i / 50);
        expect((pad + text).length).toBe(final.length);
      }
    }
  });

  it('leaves a missing figure alone', () => {
    expect(countUp(formatCompactCount(null))).toBeNull();
  });
});
