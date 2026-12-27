import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { conclusionFor } from '../src/content/conclusions';
import {
  THREADS,
  cushionPick,
  cushionRows,
  stressTest,
  unemploymentClaim,
} from '../src/content/stress-test';
import { clockDate } from '../src/islands/stress-scenes';
import { buildEvidenceCatalog } from '../src/lib/evidence';
import { CUSHION_MEASURE, exerciseFor } from '../src/lib/fixed';
import { formatEurCompactFromMeur as money, formatPercent as pct } from '../src/lib/format';
import {
  getAllTerritories,
  getEuSummary,
  getOccupationsCatalog,
  getSourcesCatalog,
} from '../src/lib/territories';

const all = getAllTerritories();
const bySlug = (slug: string) => all.find((t) => t.slug === slug)!;
const read = (file: string) => readFileSync(new URL(`../src/${file}`, import.meta.url), 'utf8');
const story = read('components/EconomicStory.astro');
const strings = (value: unknown): string[] =>
  typeof value === 'string'
    ? [value]
    : value && typeof value === 'object'
      ? Object.values(value).flatMap(strings)
      : [];

describe('Chapters 05 to 07: one year without pay', () => {
  it('prints the published amounts for the EU and Spain', () => {
    const eu = stressTest(bySlug('eu-27'));
    expect(eu.jobs.unemploymentClaim).toBe('Unemployment would more than double.');
    expect(eu.jobs.dots).toEqual({ before: 6, added: 7 });
    expect(eu.households.claim).toBe('Households would lose €229.99bn, even after benefits.');
    expect(eu.households.ledger.map((row) => row.value)).toEqual([
      '€428.22bn',
      '−€198.23bn',
      '€229.99bn',
    ]);
    expect(eu.government.claim).toBe('Governments would have to find €534.18bn.');
    expect([eu.government.receipts, eu.government.benefits]).toEqual(['€318.15bn', '€216.03bn']);
    expect(eu.government.deficitClaim).toBe('The deficit would reach 6.31% of GDP.');
    const es = stressTest(bySlug('es'));
    expect(es.households.claim).toContain('€27.06bn');
    expect(es.government.claim).toBe('The government would have to find €32.76bn.');
    expect(es.jobs.unemploymentClaim).toBe('Unemployment would rise by more than half.');
  });

  it('splits one year of labour cost into the two flows, with no gap and no overlap', () => {
    for (const t of all) {
      const x = exerciseFor(t);
      expect((x.net + x.revenue) / (x.gross + x.employer), t.slug).toBeCloseTo(1, 6);
      const { households, government } = stressTest(t);
      const { net, covered, other } = households.threads;
      expect(net + other, t.slug).toBe(THREADS);
      expect(net, t.slug).toBeGreaterThan(0);
      expect(other, t.slug).toBeGreaterThan(0);
      expect(net / THREADS, t.slug).toBeCloseTo(x.net / (x.net + x.revenue), 1);
      expect(covered / net, t.slug).toBeCloseTo(x.netSupport / x.net, 1);
      expect(government.threads.lost / THREADS, t.slug).toBeCloseTo(x.revenue / x.borrowing, 1);
    }
  });

  it('says when printed amounts miss their printed total', () => {
    const amount = (text: string) => {
      const value = Number(text.replace(/[^\d.]/g, ''));
      return text.endsWith('bn') ? value * 1000 : text.endsWith('k') ? value / 1000 : value;
    };
    const misses: string[] = [];
    for (const t of all) {
      const { households, government } = stressTest(t);
      const [pay, benefits, loss] = households.ledger.map((row) => amount(row.value));
      const off = money(pay! - benefits!) !== money(loss!);
      expect(households.note.includes('Rounding'), t.slug).toBe(off);
      const total = amount(government.receipts) + amount(government.benefits);
      const short = money(total) !== government.shortfall;
      expect(government.overlap.includes('Rounding'), t.slug).toBe(short);
      if (off) misses.push(t.slug);
    }
    expect(misses).toContain('at');
    expect(misses).not.toContain('eu-27');
  });

  it('colours as many dots as the two rounded rates', () => {
    for (const t of all) {
      const x = exerciseFor(t);
      const { before, added } = stressTest(t).jobs.dots;
      expect(before, t.slug).toBe(Math.round(x.rate[0]));
      expect(before + added, t.slug).toBe(Math.round(x.rate[1]));
      expect(added, t.slug).toBeGreaterThan(0);
    }
  });

  it('claims no more than the figures show, in every edition', () => {
    const claims = new Map<string, string[]>();
    for (const t of all) {
      const x = exerciseFor(t);
      const { jobs, households, government } = stressTest(t);
      const times = x.rate[1] / x.rate[0];
      claims.set(jobs.unemploymentClaim, [...(claims.get(jobs.unemploymentClaim) ?? []), t.slug]);
      if (jobs.unemploymentClaim.includes('triple')) expect(times).toBeGreaterThan(3);
      if (jobs.unemploymentClaim.includes('more than double')) expect(times).toBeGreaterThan(2);
      const rise = (g: (typeof jobs.groups)[number]) => g.stress - g.base;
      const top = [...jobs.groups].sort((a, b) => rise(b) - rise(a))[0]!;
      expect(jobs.educationClaim.startsWith('Graduates'), t.slug).toBe(top.key === 'Tertiary');
      if (top.key !== 'Tertiary')
        expect(jobs.educationClaim).toContain(top.key.toLowerCase() + ' education');
      // "More people would fall behind": the estimate rises everywhere.
      expect(x.arrears[1], t.slug).toBeGreaterThan(x.arrears[0]);
      expect(Boolean(households.arrearsCaution), t.slug).toBe(x.housingBeyond);
      const balance = t.householdsAndFinances.forecastPublicBalancePctGdp2027!;
      expect(government.surplusNote !== null, t.slug).toBe(balance > 0);
      if (government.surplusNote) {
        expect(government.surplusNote).toContain(pct(balance));
        expect(government.deficitClaim).toBe(
          x.deficit[1] > 0
            ? 'The public surplus would become a deficit.'
            : 'The public surplus would shrink.',
        );
      } else expect(government.deficitClaim).toContain(pct(x.deficit[1]));
      expect(households.claim).toContain(money(x.loss));
      expect(government.claim).toContain(money(x.borrowing));
    }
    expect(claims.get('Unemployment would more than triple.')!.sort()).toEqual([
      'cy',
      'de',
      'lu',
      'mt',
    ]);
    expect(claims.get('Unemployment would almost double.')!.sort()).toEqual([
      'ee',
      'el',
      'lv',
      'sk',
    ]);
    expect(claims.get('Unemployment would rise by almost half.')).toEqual(['fi']);
    expect(() => unemploymentClaim([10, 12, 2])).toThrow(/Review/);
  });

  it('sets the cushion against €100 in every country and names both ends', () => {
    const rows = cushionRows();
    expect(rows).toHaveLength(28);
    expect(rows.map((r) => r.euros)).toEqual(rows.map((r) => r.euros).sort((a, b) => b - a));
    expect([rows[0]!.slug, rows.at(-1)!.slug]).toEqual(['de', 'ro']);
    expect(rows.every((r) => r.euros > 0 && r.euros < 100)).toBe(true);
    for (const t of all) {
      const pick = cushionPick(t.slug).map((r) => r.slug);
      expect(pick, t.slug).toHaveLength(5);
      for (const slug of ['de', 'eu-27', 'ro', t.slug]) expect(pick).toContain(slug);
      // The note's data file holds every row of the comparison.
      const { rows: data } = buildEvidenceCatalog(
        t,
        getEuSummary(),
        getSourcesCatalog(),
        getOccupationsCatalog(),
      ).figures['one-year'].sources.csvDataset;
      expect(
        data.filter((r) => r.measure === CUSHION_MEASURE),
        t.slug,
      ).toHaveLength(28);
    }
    expect(story).toContain('households.cushionNote');
    expect(stressTest(bySlug('es')).households.cushionNote).toMatch(
      /^Not what one person would receive/,
    );
  });

  it('says in words what the sums leave out', () => {
    for (const t of all) {
      const { government, jobs, x } = stressTest(t);
      expect(government.gdpShare).toContain(pct(x.payShare, 1));
      expect(government.overlap).toContain('do not add');
      // Only Luxembourg's jobs include people outside its labour force.
      expect(jobs.scopeNote !== null).toBe(t.geo === 'LU');
    }
  });

  it('stays conditional and free of broken values', () => {
    for (const t of all)
      for (const text of strings(stressTest(t))) {
        expect(text, t.slug).not.toMatch(/\bwill\b|[Cc]auses?\b|undefined|NaN|null|—|\{|\blabor\b/);
      }
  });

  it('lands every conclusion link on a passage of the report', () => {
    for (const t of all)
      for (const { href, chapter } of conclusionFor(t).reasons) {
        // Chapters 03 and 04 build some ids; check-links.ts reads those in the built pages.
        if (/^0[567]/.test(chapter)) expect(story, t.slug).toContain(`id="${href.slice(1)}"`);
        expect(chapter).not.toMatch(/Pay & protection|public finances|stress test/);
      }
    // Links shared before the chapters were joined still land on their subject.
    for (const id of [
      'pay-protection',
      'support',
      'households-finances',
      'public-accounts',
      'impact',
      'workless',
      'flows',
      'borrowing',
      'arrears',
    ])
      expect(story).toContain(`id="${id}"`);
  });

  it('is complete without motion and never moves an amount', () => {
    const css = read('styles/context.css');
    for (const property of ['--year: 1', '--filled: 1', '--drawn: 1', '--covered: 1'])
      expect(css).toContain(property + ';');
    const scenes = read('islands/stress-scenes.ts');
    expect(scenes).toContain('scrub: true');
    expect(scenes).not.toMatch(/pin:|snap:|repeat:/);
    expect(scenes.match(/textContent = /g)).toHaveLength(2);
    const motion = read('lib/motion.ts');
    const block = motion.slice(motion.indexOf('if (!shouldAnimate) return;'));
    expect(block).toContain('const clearStress = stressScenes()');
    expect(block).toContain('clearStress()');
  });

  it('turns the clock through twelve months and stops on the last day', () => {
    expect(clockDate(0)).toBe('1 January 2027');
    expect(clockDate(0.5)).toBe('1 July 2027');
    expect(clockDate(0.999)).toBe('1 December 2027');
    expect(clockDate(1)).toBe('31 December 2027');
  });
});
