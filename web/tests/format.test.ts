import { describe, expect, it } from 'vitest';
import {
  formatCompactCount,
  formatCount,
  formatEur,
  formatEurCompactFromMeur,
  formatExact,
  formatNullable,
  formatOrdinal,
  formatPercent,
  formatShareTieNote,
  formatSignedPp,
  normalizeGeoSlug,
  placeName,
  possessiveName,
} from '../src/lib/format.ts';

describe('British English formatting & null-vs-zero fidelity', () => {
  it('distinguishes null/undefined from real zero cleanly', () => {
    expect(formatCount(0)).toBe('0');
    expect(formatCount(null)).toBe('Not available');
    expect(formatCount(undefined)).toBe('Not available');
    expect(formatPercent(0)).toBe('0.00%');
    expect(formatPercent(null)).toBe('Not available');
    expect(formatSignedPp(0)).toBe('0.00 pp');
    expect(formatSignedPp(null)).toBe('Not available');
    expect(formatNullable(0, (n) => `${n}`, '—')).toBe('0');
    expect(formatNullable(null, (n) => `${n}`, '—')).toBe('—');
  });

  it('formats counts, compact counts, percentages, signed pp, and ordinals in en-GB', () => {
    expect(formatCount(138_192_008)).toBe('138,192,008');
    expect(formatCount(15_629_742.96, 2)).toBe('15,629,742.96');
    expect(formatCompactCount(15_629_742.96)).toBe('15.63m');
    expect(formatCompactCount(1_366_761.69)).toBe('1.37m');
    expect(formatCompactCount(59_068.35)).toBe('59.1k');
    expect(formatPercent(11.3101641627)).toBe('11.31%');
    expect(formatPercent(10.6533527937, 3)).toBe('10.653%');
    expect(formatEur(37_249.98)).toBe('€37,250');
    expect(formatEur(-520)).toBe('−€520');
    expect(formatEur(null)).toBe('Not available');
    expect(formatEurCompactFromMeur(521_588)).toBe('€521.59bn');
    expect(formatEurCompactFromMeur(185.26)).toBe('€185.3m');
    expect(formatSignedPp(4.9923)).toBe('+4.99 pp');
    expect(formatSignedPp(-0.43059)).toBe('−0.43 pp');

    expect(formatOrdinal(1)).toBe('1st');
    expect(formatOrdinal(2)).toBe('2nd');
    expect(formatOrdinal(3)).toBe('3rd');
    expect(formatOrdinal(4)).toBe('4th');
    expect(formatOrdinal(11)).toBe('11th');
    expect(formatOrdinal(12)).toBe('12th');
    expect(formatOrdinal(13)).toBe('13th');
    expect(formatOrdinal(15)).toBe('15th');
    expect(formatOrdinal(21)).toBe('21st');
    expect(formatOrdinal(22)).toBe('22nd');
    expect(formatOrdinal(23)).toBe('23rd');
    expect(formatOrdinal(24)).toBe('24th');
    expect(formatOrdinal(null)).toBe('Not available');
  });

  it('normalises Eurostat Greece code (gr -> el) and EU-27 aliases', () => {
    expect(normalizeGeoSlug('GR')).toBe('el');
    expect(normalizeGeoSlug('gr')).toBe('el');
    expect(normalizeGeoSlug('EL')).toBe('el');
    expect(normalizeGeoSlug('EU27_2020')).toBe('eu-27');
    expect(normalizeGeoSlug('eu27')).toBe('eu-27');
    expect(normalizeGeoSlug('ES')).toBe('es');
  });

  it('formats 2-decimal rank-tie explanations cleanly (two countries at 9.85%)', () => {
    const tie = formatShareTieNote('Spain', 9.854714, 15, 'Croatia', 9.850771, 16);
    expect(tie).toContain('9.855%');
    expect(tie).toContain('15th');
    expect(tie).toContain('9.851%');
    expect(tie).toContain('16th');
    expect(tie).toContain('9.85%');

    const nonTie = formatShareTieNote('Spain', 9.854714, 15, 'Sweden', 10.028504, 14);
    expect(nonTie).toBeNull();
  });

  it('gives the Netherlands its article and possessive inside sentences', () => {
    expect(placeName('Spain')).toBe('Spain');
    expect(placeName('Netherlands')).toBe('the Netherlands');
    expect(placeName('Netherlands', true)).toBe('The Netherlands');
    expect(possessiveName('Spain')).toBe('Spain’s');
    expect(possessiveName('Netherlands')).toBe('the Netherlands’');
    expect(possessiveName('Netherlands', true)).toBe('The Netherlands’');
  });

  it('shows exact calculation inputs without float noise and with a true minus sign', () => {
    expect(formatExact(554901.3300000001)).toBe('554,901.33');
    expect(formatExact(4808620.689655173)).toBe('4,808,620.689655');
    expect(formatExact(-19780.26)).toBe('−19,780.26');
    expect(formatExact(0)).toBe('0');
    expect(formatExact(null)).toBe('Not available');
  });
});
