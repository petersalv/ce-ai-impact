/**
 * The count of the four totals that open Chapter 01. No
 * other figure in the report counts up.
 */

export interface CountUp {
  /** The figure as published: the page always starts and ends with this text. */
  final: string;
  /**
   * The figure at a fraction (0–1) of its count, in the published unit and
   * decimals. `pad` holds the digits not reached yet: kept in place but
   * unseen, they stop the unit from moving while the number grows.
   */
  at: (fraction: number) => { pad: string; text: string };
}

/** Reads a published total ("33.98m", "842.5k", "9,214"); null when it is not a figure. */
export function countUp(final: string): CountUp | null {
  const match = /^(\d[\d,]*(?:\.(\d+))?)([a-z]*)$/.exec(final);
  if (!match) return null;
  const value = Number(match[1]!.replaceAll(',', ''));
  const decimals = match[2]?.length ?? 0;
  const unit = match[3]!;
  const format = new Intl.NumberFormat('en-GB', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return {
    final,
    at: (fraction) => {
      if (fraction >= 1) return { pad: '', text: final };
      const text = format.format(value * Math.max(0, fraction)) + unit;
      return { pad: final.slice(0, Math.max(0, final.length - text.length)), text };
    },
  };
}
