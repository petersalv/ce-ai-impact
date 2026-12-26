import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { payslip } from '../src/lib/context';
import { buildReportScript } from '../src/content/report-script';
import {
  getEuSummary,
  getEuTerritory,
  getMemberStates,
  getOccupationsCatalog,
  getSourcesCatalog,
} from '../src/lib/territories';

const read = (file: string) => readFileSync(new URL(`../src/${file}`, import.meta.url), 'utf8');

describe('Chapter 05 payslip compared with the EU', () => {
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
    const note = (slug: string) => {
      const t = [getEuTerritory(), ...states].find((x) => x.slug === slug)!;
      return buildReportScript(t, getEuSummary(), getSourcesCatalog(), getOccupationsCatalog())
        .segments.payAndProtection.averagePayNote;
    };
    expect(note('eu-27')).toBe(
      'Gross pay is about the same as the average for all covered employees, €36,674.',
    );
    expect(note('es')).toBe('Gross pay is 3.57% below the average for all covered employees, €30,192.');
    // National totals keep the sections whose employee counts are missing.
    expect(note('pt')).toBe(
      'Average gross pay across all employees, including mining and manufacturing, is €21,449.',
    );
    expect(note('ie')).toBe(
      'Average gross pay across all employees, including mining and energy supply, is €48,012.',
    );
    for (const t of states)
      expect(note(t.slug), t.slug).toMatch(
        /^(Gross pay is (about the same as|[\d.]+% (above|below)) the average for all covered employees,|Average gross pay across all employees, including .+, is) €[\d,]+\.$/,
      );
  });

  it('compares shares of gross, not euros, and only outside the EU report', () => {
    const story = read('components/ContextStory.astro');
    expect(story).toMatch(/euPay = pay && !t\.isEu \? payslip\(getEuTerritory\(\)\)/);
    expect(story).toContain('Take-home share of gross');
    expect(story).toContain('EU-27 {formatPercent(euPay.parts[0]!.share)}');
  });

  it('prints and compares with the scroll only while motion runs', () => {
    const motion = read('lib/motion.ts');
    const block = motion.slice(motion.indexOf('if (!shouldAnimate) return;'));
    expect(block).toContain('const clearReading = readingMotion()');
    expect(block).toContain('clearReading()');
    const scenes = read('islands/reading-scenes.ts');
    expect(scenes).toContain("many('[data-payslip]')");
    expect(scenes).toMatch(/scene\(\s*slip,/);
    expect(scenes).toContain("many('.pay-band > i', slip)");
    expect(scenes).toContain("many('.eu-mark', slip)");
    expect(motion).not.toContain("querySelectorAll('.pay-band')");
  });
});
