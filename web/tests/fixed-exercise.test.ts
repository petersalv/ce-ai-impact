import { describe, expect, it } from 'vitest';
import { getAllTerritories } from '../src/lib/territories';
import { exerciseFor, fixedRows, finalMetrics } from '../src/lib/fixed';
import { fixedExercise, reconcile } from '../scripts/fixed-exercise';

const territories = getAllTerritories();
const results = territories.map(exerciseFor);
describe('The one-year exercise', () => {
  it('uses the original denominators, missing values and units in every edition', () => {
    expect(results).toHaveLength(28);
    results.forEach((x, i) => {
      expect(x.geo).toBe(territories[i]!.geo);
      expect(x.added).toBeCloseTo(territories[i]!.exposure.exposedEmployees, 5);
      for (const side of [0, 1])
        expect((x.unemployed[side]! / x.force) * 100).toBeCloseTo(x.rate[side]!, 6);
      expect(x.groups).toHaveLength(4);
      expect(x.groups[3]).toMatchObject({ base: null, stress: null });
      expect(x.range[0]).toBeLessThan(0);
      expect(x.range[2]).toBeGreaterThan(0);
      expect(x.net - x.netSupport).toBeCloseTo(x.loss, 5);
      expect(x.revenue + x.benefits).toBeCloseTo(x.borrowing, 5);
      for (const metric of finalMetrics(x))
        expect(metric.values[1]! - metric.values[0]!).toBeCloseTo(metric.values[2]!, 5);
      const rows = fixedRows(x);
      expect(new Set(rows.map((r) => r.measure)).size).toEqual(rows.length);
      expect(rows.filter((r) => r.value === null)).toHaveLength(territories[i]!.isEu ? 1 : 0);
      expect(rows.find((r) => r.measure === 'Unemployment · change')).toMatchObject({
        unit: 'pp',
        value: x.rate[2],
      });
    });
    expect(results.filter((x) => x.housingBeyond)).toHaveLength(13);
    expect(results.filter((x) => x.bankBeyond === null)).toHaveLength(1);
    expect(
      results
        .filter((x) => x.deficit[2]! < x.debt[2]! - 0.00001)
        .map((x) => x.geo)
        .sort(),
    ).toEqual(['CY', 'DK', 'EL', 'IE']);
  });
  it('retains the difference before rounding both EU and Spanish endpoints', () => {
    const display = (slug: string) => {
      const x = exerciseFor(territories.find((t) => t.slug === slug)!);
      return [
        ...x.rate,
        ...x.deficit.slice(0, 2),
        ...x.debt.slice(0, 2),
        ...x.arrears.slice(0, 2),
        x.loss / 1000,
        x.borrowing / 1000,
      ]
        .map((v) => v.toFixed(2))
        .join(' ');
    };
    expect(display('eu-27')).toBe('6.15 13.15 7.00 3.70 6.31 84.74 87.36 3.00 3.99 229.99 534.18');
    expect(display('es')).toBe('9.60 15.38 5.78 2.22 3.96 97.94 99.68 5.20 6.02 27.06 32.76');
  });
  it('gives the pay behind the jobs as a share of fixed GDP in every edition', () => {
    const eu = results.find((x) => x.geo === 'EU27_2020')!;
    const members = results.filter((x) => x !== eu);
    for (const x of results) {
      expect(x.employer).toBeGreaterThan(0);
      expect(x.payShare).toBeCloseTo(((x.gross + x.employer) / x.gdp) * 100, 10);
      expect(
        fixedRows(x).find((r) => r.measure === 'Gross wages and employer contributions / GDP'),
      ).toMatchObject({ unit: '%', value: x.payShare });
    }
    for (const key of ['gross', 'employer', 'gdp', 'excluded'] as const)
      expect(members.reduce((sum, x) => sum + x[key], 0)).toBeCloseTo(eu[key], 3);
    // Employees without comparable pay are left out of the numerator in these three countries.
    expect(
      members
        .filter((x) => x.excluded > 0)
        .map((x) => x.geo)
        .sort(),
    ).toEqual(['CY', 'EL', 'LV']);
  });
  it('rejects mixed territories, missing rows and non-finite arithmetic', () => {
    expect(() => exerciseFor({ ...territories[0]!, slug: territories[1]!.slug })).toThrow(
      /territory mismatch/,
    );
    expect(() => fixedExercise(territories, () => [])).toThrow(/coverage/);
    expect(() => reconcile(NaN, 1, 'test')).toThrow(/mismatch/);
    expect(() => reconcile(1, 1.01, 'test')).toThrow(/mismatch/);
  });
});
