import { describe, expect, it } from 'vitest';
import {
  HEADLINES,
  benefitSpending,
  clericalShare,
  conclusionFor,
  lossShare,
  occupation,
  payGap,
  sector,
  tertiaryShare,
} from '../src/content/conclusions';
import { arrival, arrivalWindow } from '../src/lib/arrival';
import { exerciseFor } from '../src/lib/fixed';
import { getAtlasGeometry, getAllTerritories, getMemberStates } from '../src/lib/territories';

const states = getMemberStates();
const bySlug = (slug: string) => getAllTerritories().find((t) => t.slug === slug)!;
/** Slugs from the highest value to the lowest. */
const ranked = (value: (t: (typeof states)[number]) => number) =>
  [...states].sort((a, b) => value(b) - value(a)).map((t) => t.slug);

describe('conclusions', () => {
  it('reads every figure from the data', () => {
    const values = (slug: string) => conclusionFor(bySlug(slug)).reasons.map((r) => r.value);
    expect(values('es')).toEqual(['78.09%', '9.60%', '2.22%']);
    expect(values('eu-27')).toEqual(['70.03%', '13.15%', '46.29%']);
  });

  it('makes only comparisons the data support', () => {
    type T = (typeof states)[number];
    const year = (pick: (x: ReturnType<typeof exerciseFor>) => number) => (t: T) =>
      pick(exerciseFor(t));
    const part = (nace: string) => (t: T) => sector(t, nace).shareOfExposedPct;
    const survey = {
      support: (t: T) => t.payAndProtection.shortTermBenefitCoveragePct2025!,
      arrears: (t: T) => t.householdsAndFinances.housingArrearsPct2025!,
      loan: (t: T) => t.householdsAndFinances.ownersWithLoanPct!,
    };
    const rate = (t: T) => t.exposure.exposureSharePct;
    const software = (t: T) => occupation(t, '2512');
    const debt = year((x) => x.debt[0]);
    const unemployed = year((x) => x.rate[0]);
    const unemploymentRise = year((x) => x.rate[2]);
    const loss = year(lossShare);
    // Edition, measure and its place: from the top, or from the bottom when negative.
    const claims: [string, (t: T) => number, number][] = [
      ['at', (t) => sector(t, 'K').sectorExposureRatePct ?? 0, 2],
      ['at', survey.support, 2],
      ['be', part('Q'), 1],
      ['hr', payGap, 1],
      ['hr', part('M'), 1],
      ['hr', survey.arrears, -1],
      ['cy', rate, 2],
      ['cz', part('C'), 1],
      ['cz', year((x) => x.rate[1]), -1],
      ['dk', part('K'), 3],
      ['dk', debt, -1],
      ['ee', software, 3],
      ['ee', loss, 5],
      ['ee', debt, -2],
      ['fi', software, 1],
      ['fi', clericalShare, -3],
      ['fi', unemployed, 1],
      ['fi', survey.support, 3],
      ['fr', (t) => t.exposure.exposedEmployees, 2],
      ['fr', payGap, -1],
      ['fr', debt, 3],
      ['de', (t) => t.exposure.exposedEmployees, 1],
      ['de', year((x) => x.borrowing), 1],
      ['el', clericalShare, 2],
      ['el', survey.arrears, 1],
      ['ie', survey.arrears, 2],
      ['it', clericalShare, 1],
      ['it', software, -1],
      ['it', debt, 1],
      ['lv', rate, -5],
      ['lt', rate, -1],
      ['lt', year(tertiaryShare), 1],
      ['lt', survey.support, 4],
      ['lu', part('K'), 1],
      ['mt', rate, 3],
      ['mt', part('R'), 1],
      ['nl', survey.loan, 1],
      ['pl', (t) => t.exposure.exposedEmployees, 5],
      ['pl', year((x) => x.deficit[0]), 1],
      ['pl', year((x) => x.rate[1]), -2],
      ['ro', part('J'), 4],
      ['ro', rate, -2],
      ['ro', survey.support, -1],
      ['ro', unemploymentRise, -1],
      ['sk', unemploymentRise, -5],
      ['es', unemployed, 2],
      ['se', survey.loan, 2],
    ];
    for (const [i, [slug, value, place]] of claims.entries())
      expect(ranked(value).at(place > 0 ? place - 1 : place), `claim ${i} · ${slug}`).toBe(slug);
  });

  it('describes the starting point and the outcome of each edition as they are', () => {
    const eu = bySlug('eu-27');
    const x = (slug: string) => exerciseFor(bySlug(slug));
    const top = <R extends { exposedEmployees: number }>(rows: R[]) =>
      [...rows].sort((a, b) => b.exposedEmployees - a.exposedEmployees)[0]!;
    const count = (slug: string) => bySlug(slug).exposure.exposedEmployees;
    expect(count('de')).toBeGreaterThan(count('fr') + count('it'));
    for (const slug of ['cy', 'ie']) {
      expect(bySlug(slug).householdsAndFinances.forecastPublicBalancePctGdp2027).toBeGreaterThan(0);
      expect(x(slug).deficit[1]).toBe(0);
    }
    expect(x('mt').rate[1] / x('mt').rate[0]).toBeGreaterThan(3);
    expect(x('si').rate[1] / x('si').rate[0]).toBeGreaterThan(2);
    expect(x('si').rate[0]).toBeLessThan(x('eu-27').rate[0]);
    for (const slug of ['bg', 'mt'])
      expect(ranked((t) => exerciseFor(t).rate[0]).slice(-4)).toContain(slug);
    expect(
      sector(bySlug('lv'), 'J').shareOfExposedPct / sector(eu, 'J').shareOfExposedPct,
    ).toBeGreaterThan(2);
    expect(payGap(bySlug('lv'))).toBeGreaterThan(5);
    for (const nace of ['J', 'G', 'K', 'N', 'M']) {
      const share = sector(bySlug('nl'), nace).shareOfExposedPct;
      expect(share).toBeGreaterThan(13);
      expect(share).toBeLessThan(18);
    }
    expect(bySlug('si').exposure.exposureSharePct).toBeLessThan(eu.exposure.exposureSharePct);
    const occupations = (slug: string) =>
      [...bySlug(slug).exposure.byOccupation]
        .sort((a, b) => b.exposedEmployees - a.exposedEmployees)
        .slice(0, 2)
        .map((o) => o.isco);
    expect(occupations('es')).toEqual(['4110', '4225']);
    expect(occupations('dk')).toEqual(['4110', '2512']);
    expect(top(bySlug('el').exposure.bySector).nace).toBe('G');
    expect(top(bySlug('hu').exposure.bySector).nace).toBe('J');
    for (const slug of ['sk', 'si', 'pl'])
      expect(top(bySlug(slug).exposure.bySector).nace).toBe('G');
    // Czech manufacturing: the exposed jobs there are not on the production line.
    expect(bySlug('cz').exposure.byOccupation.every((o) => /^[2-5]/.test(o.isco))).toBe(true);
  });

  it('names benefit spending as an average and never as what a person would receive', () => {
    for (const t of getAllTerritories()) {
      const share = `${benefitSpending(exerciseFor(t)).toFixed(2)}%`;
      const { headline, reasons } = conclusionFor(t);
      expect(headline, t.slug).not.toMatch(/protection|safety net/i);
      for (const { value, text } of reasons) {
        expect(text, t.slug).not.toMatch(/replace|In Germany|In Romania/);
        if (value === share || text.includes(share))
          expect(text, t.slug).toMatch(/benefit spending per unemployed person/i);
      }
    }
  });

  it('counts benefit spending as relief only at or above the EU figure', () => {
    const eu = exerciseFor(bySlug('eu-27'));
    for (const t of getAllTerritories()) {
      const softer = conclusionFor(t).reasons[2];
      if (/benefit spending/i.test(softer.text))
        expect(benefitSpending(exerciseFor(t)), t.slug).toBeGreaterThanOrEqual(benefitSpending(eu));
      for (const { text } of conclusionFor(t).reasons)
        expect(text, t.slug).not.toMatch(/debt ratio.*(largest|smallest) rise/);
    }
    for (const slug of ['es', 'pt'])
      expect(exerciseFor(bySlug(slug)).deficit[0]).toBeLessThan(eu.deficit[0]);
    for (const slug of ['be', 'it'])
      expect(bySlug(slug).householdsAndFinances.housingArrearsPct2025!).toBeLessThan(
        bySlug('eu-27').householdsAndFinances.housingArrearsPct2025!,
      );
  });

  it('places Cyprus among the largest household losses without naming a first place', () => {
    expect(ranked((t) => lossShare(exerciseFor(t))).slice(0, 3)).toContain('cy');
    expect(HEADLINES.cy).not.toMatch(/the most/);
  });

  it('holds that higher-paid jobs carry more tax and contributions in every country', () => {
    for (const t of states) {
      const pay = [...t.payAndProtection.payInputs].sort((a, b) => a.gross - b.gross);
      const paid = pay.map((p) => p.tax + p.contributions);
      expect(paid, t.slug).toEqual([...paid].sort((a, b) => a - b));
    }
  });

  it('closes every edition conditionally, with three other editions to go on to', () => {
    const doors = new Map<string, number>();
    for (const t of getAllTerritories()) {
      const { headline, reasons, elsewhere } = conclusionFor(t);
      expect(new Set(elsewhere).size).toBe(3);
      for (const slug of elsewhere) {
        expect(slug).not.toBe(t.slug);
        expect(HEADLINES[slug]).toBeTruthy();
        doors.set(slug, (doors.get(slug) ?? 0) + 1);
      }
      for (const text of [headline, ...reasons.flatMap((r) => [r.value, r.text])]) {
        expect(text).not.toMatch(/\bwill\b|[Cc]ause|undefined|NaN|null|—/);
      }
    }
    expect(Object.keys(HEADLINES)).toHaveLength(28);
    expect(doors.size).toBe(28);
  });

  it('ends the growth inside every country, with no sea on screen', () => {
    const land = getAtlasGeometry().memberStates;
    for (const path of Object.values(land)) {
      const shape = arrival([path], path);
      for (const [w, h] of [
        [390, 664],
        [1440, 900],
      ] as const) {
        const [x, y, width, height] = arrivalWindow(shape, w, h, 1);
        expect(x + width / 2).toBeCloseTo(shape.x, 5);
        expect(y + height / 2).toBeCloseTo(shape.y, 5);
        expect(Math.hypot(width, height) / 2).toBeLessThan(shape.r);
      }
    }
  });
});
