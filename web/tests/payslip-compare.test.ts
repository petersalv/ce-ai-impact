import { describe, expect, it } from 'vitest';
import { payslip } from '../src/lib/context';
import { buildEvidenceCatalog } from '../src/lib/evidence';
import { formatEur } from '../src/lib/format';
import {
  getEuSummary,
  getEuTerritory,
  getMemberStates,
  getOccupationsCatalog,
  getSourcesCatalog,
} from '../src/lib/territories';

describe('Pay behind Chapter 06 and its note', () => {
  it('has a reconciled EU-27 split to compare every member state with', () => {
    const eu = payslip(getEuTerritory());
    expect(eu).not.toBeNull();
    expect(eu!.parts[0]!.share).toBeCloseTo(71.18, 1);
    for (const t of getMemberStates()) {
      const pay = payslip(t);
      expect(pay, t.slug).not.toBeNull();
      const total = pay!.parts.reduce((sum, part) => sum + part.share, 0);
      expect(total, t.slug).toBeCloseTo(100, 6);
    }
  });

  it('sets gross pay beside the average for all employees, on the same 2025 euros', () => {
    const states = getMemberStates();
    const gate = getEuTerritory().payAndProtection.payGate;
    const total = states.reduce((n, t) => n + t.exposure.includedEmployees, 0);
    const pooled = states.reduce(
      (n, t) =>
        n + t.payAndProtection.payGate.referenceMeanWage2025Eur! * t.exposure.includedEmployees,
      0,
    );
    expect(gate.referenceMeanWage2025Eur).toBeCloseTo(pooled / total, 6);
    // The comparison itself lives in Note 8, with the split of gross pay.
    for (const t of [getEuTerritory(), ...states]) {
      const { components } = buildEvidenceCatalog(
        t,
        getEuSummary(),
        getSourcesCatalog(),
        getOccupationsCatalog(),
      ).figures['annual-pay'].calculation;
      const text = JSON.stringify(components);
      for (const label of ['Annual gross pay', 'Income tax', 'Employee contributions', 'Employer contributions', 'Average gross pay, all'])
        expect(text, t.slug).toContain(label);
      expect(text).toContain(formatEur(t.payAndProtection.payGate.referenceMeanWage2025Eur, 2));
    }
  });
});
