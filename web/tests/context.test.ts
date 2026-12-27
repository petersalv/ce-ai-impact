import { describe, it, expect } from 'vitest';
import {
  getAllTerritories,
  getEuSummary,
  getOccupationsCatalog,
  getSourcesCatalog,
  getTerritoryBySlug,
} from '../src/lib/territories';
import { comparisons, contextAnchors, payslip } from '../src/lib/context';
import { buildEvidenceCatalog, buildEvidenceUrl, parseEvidenceUrl } from '../src/lib/evidence';
import { serializeCsv } from '../src/lib/csv-export';
import { buildReportScript } from '../src/content/report-script';
import type { TerritoryBundle } from '../src/lib/types';

const all = getAllTerritories();
const eu = getEuSummary();
const sources = getSourcesCatalog();
const occupations = getOccupationsCatalog();
const figures = (t: TerritoryBundle) => buildEvidenceCatalog(t, eu, sources, occupations).figures;
const spain = getTerritoryBySlug('es')!;
const union = getTerritoryBySlug('eu-27')!;

describe('Pay, support and public accounts', () => {
  it('carries the same exposed workforce from the sector chart to the pay step', () => {
    const gap = figures(union)['sectoral-gap'];
    expect(
      gap.sources.csvDataset.rows.reduce((sum, r) => sum + Number(r.exposed_share), 0),
    ).toBeCloseTo(100, 8);
    expect(gap.primaryUnit).toContain('share of exposed employees');
    for (const slug of ['pt', 'ie']) {
      const t = getTerritoryBySlug(slug)!;
      expect(
        figures(t)['sectoral-gap'].sources.csvDataset.rows.every((r) => r.contribution_pp === null),
      ).toBe(true);
    }
  });
  it('rebuilds every payslip from downloadable group weights and keeps employer costs outside gross', () => {
    for (const t of all) {
      const p = payslip(t)!;
      const g = t.payAndProtection.payGate;
      const inputs = figures(t)['annual-pay'].sources.csvDataset;
      const base = inputs.rows.reduce((s, r) => s + Number(r.employees), 0);
      expect(base + g.excludedUnvaluedEmployees).toBeCloseTo(t.exposure.exposedEmployees, 2);
      for (const [key, value] of Object.entries({
        gross: p.gross,
        tax: p.incomeTax,
        contributions: p.employeeContributions,
        employer: p.employerContributionsOutsideGross,
      })) {
        expect(
          inputs.rows.reduce((s, r) => s + Number(r[key]) * Number(r.employees), 0) / base,
        ).toBeCloseTo(value, 6);
      }
      expect(p.parts.reduce((s, r) => s + r.share, 0)).toBeCloseTo(100, 9);
      expect(p.parts.every((r) => r.share >= 0)).toBe(true);
      expect(serializeCsv(inputs).includes('5244)')).toBe(g.hasUnvaluedExclusion);
      if (t.opening.missingSections)
        expect(serializeCsv(inputs)).toContain(t.opening.missingSections);
    }
  });
  it('avoids a pay promise and any payroll rows when reconciliation is unavailable', () => {
    for (const status of ['deferred_to_protection', 'reference_only'] as const) {
      const t = structuredClone(spain);
      t.payAndProtection.payGate.status = status;
      expect(payslip(t)).toBeNull();
      expect(
        buildReportScript(t, eu, sources, occupations).segments.acrossEurope.transition,
      ).not.toContain('take home');
      expect(figures(t)['annual-pay'].sources.csvDataset.rows[0]).not.toHaveProperty('gross');
    }
  });
  it('uses the 2025 employed survey, with separate totals and national sums for Europe', () => {
    expect(spain.payAndProtection.education.find((r) => r.level === 'TOTAL')?.thousands).toBe(
      22202.9,
    );
    expect(union.payAndProtection.education).toHaveLength(108);
  });
  it('keeps recipient denominators separate and omits unavailable amounts', () => {
    let available = 0;
    for (const t of all) {
      const p = t.payAndProtection,
        b = p.beneficiaries2024;
      expect((1e6 * p.expenditureMeur2024!) / p.unemployed2024).toBeCloseTo(
        p.eurosPerUnemployed2024!,
        6,
      );
      const rows = figures(t)['benefit-spending'].sources.csvDataset.rows;
      expect(rows.some((r) => r.measure === 'Per recipient')).toBe(b.availableInTenCountrySet);
      if (b.availableInTenCountrySet) {
        available++;
        expect((1e6 * p.expenditureMeur2024!) / b.averageRecipients!).toBeCloseTo(
          b.eurosPerRecipient!,
          6,
        );
      }
    }
    expect(available).toBe(10);
  });
  it('keeps the common scale, optional EU mark, survey flags and home loans', () => {
    expect(comparisons(spain, eu, 'benefit').rows.map((r) => r.label)).toEqual(['37%', '38%']);
    expect(comparisons(spain, eu, 'arrears').rows.map((r) => r.label)).toEqual(['5.2%', '3.0%']);
    expect(comparisons(union, eu, 'benefit').rows).toHaveLength(1);
    expect(figures(spain)['benefit-coverage'].sources.csvDataset.rows[0]?.flag).toBe('d');
    expect(figures(spain)['housing-loans'].sources.csvDataset.rows[0]?.value).toBe(28.1);
    const t = structuredClone(spain);
    t.householdsAndFinances.housingArrearsPct2025 = null;
    expect(comparisons(t, eu, 'arrears').rows[0]?.position).toBeNull();
    t.householdsAndFinances.housingArrearsPct2025 = 0;
    expect(comparisons(t, eu, 'arrears').rows[0]?.position).toBe(0);
  });
  it('reconciles forecast amounts before division and separates official and reconstructed rates', () => {
    const h = union.householdsAndFinances;
    for (const key of ['debtMeur', 'gdpMeur', 'balanceMeur'] as const) {
      expect(
        all.filter((t) => !t.isEu).reduce((s, t) => s + t.householdsAndFinances[key], 0),
      ).toBeCloseTo(h[key], 4);
    }
    expect(h.labour.officialRate).toBe(6.2);
    expect(h.labour.reconstructedRate).toBeCloseTo(6.15198, 5);
    for (const t of all) {
      const x = t.householdsAndFinances;
      expect((100 * x.debtMeur) / x.gdpMeur).toBeCloseTo(x.forecastGrossDebtPctGdp2027!, 7);
      expect((100 * x.balanceMeur) / x.gdpMeur).toBeCloseTo(x.forecastPublicBalancePctGdp2027!, 7);
      expect((100 * x.labour.unemployed) / x.labour.labourForce).toBeCloseTo(
        x.labour.reconstructedRate,
        7,
      );
    }
  });
  it('links each figure to its reading step, method and official sources', () => {
    const f = figures(spain);
    for (const id of Object.keys(contextAnchors) as (keyof typeof contextAnchors)[]) {
      const url = new URL(buildEvidenceUrl('/report/es/', id, 'sources'), 'https://example.test');
      expect(parseEvidenceUrl(url.search, url.hash).anchor).toBe(contextAnchors[id]);
      expect(f[id].sources.methodRefs.length).toBeGreaterThan(0);
      expect(f[id].sources.officialLinks.every((r) => r.url.startsWith('https://'))).toBe(true);
      if (!f[id].parameters)
        expect(buildEvidenceUrl('/report/es/', id, 'parameters')).toContain('detail=overview');
    }
  });
});
