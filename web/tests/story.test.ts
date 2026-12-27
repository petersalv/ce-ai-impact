import { describe, expect, it } from 'vitest';
import {
  compareSectors,
  fieldCount,
  scoreLayout,
} from '../src/lib/story';
import {
  getAllTerritories,
  getOccupationsCatalog,
  getTerritoryBySlug,
  getEuSummary,
  getSourcesCatalog,
} from '../src/lib/territories';
import { buildReportScript } from '../src/content/report-script';
import { activitiesDataset } from '../src/lib/activities';
import { buildEvidenceCatalog } from '../src/lib/evidence';

const territories = getAllTerritories();
const spain = getTerritoryBySlug('es')!;
const catalogue = getOccupationsCatalog();

describe('From businesses to high-exposure employees', () => {
  it('shows the five largest sectors by each measure in every report, checked against the raw counts', () => {
    expect(territories).toHaveLength(28);
    for (const t of territories) {
      const { firms, people } = compareSectors(t);
      const largest = (key: 'enterprises' | 'peopleEmployed') =>
        t.businesses.sections
          .filter((r) => r[key] !== null)
          .sort((a, b) => b[key]! - a[key]!)
          .slice(0, 5)
          .map((r) => r.nace);
      expect(firms.map((r) => r.nace), t.name).toEqual(largest('enterprises'));
      expect(people.map((r) => r.nace), t.name).toEqual(largest('peopleEmployed'));
      // Sectors without a count of people are too small, all together, to be among the five.
      const known = t.businesses.sections.reduce((sum, r) => sum + (r.peopleEmployed ?? 0), 0);
      expect(t.opening.peopleEmployed2024 - known, t.name).toBeLessThan(people[4]!.peopleEmployed!);
    }
  });
  it('opens 01 with a claim that holds in every report', () => {
    const leads: Record<string, string> = { CY: 'I', EL: 'I', LU: 'K', MT: 'N', NL: 'Q' };
    for (const t of territories) {
      const { highlight, firmRank, peopleRank, people } = compareSectors(t);
      expect(highlight.nace, t.name).toBe(leads[t.geo] ?? 'C');
      const firm = (100 * highlight.enterprises!) / t.opening.enterprises2024;
      const share = (100 * highlight.peopleEmployed!) / t.opening.peopleEmployed2024;
      // The claim needs a gap that whole per cents still show, and a place on the chart.
      expect(share / firm, t.name).toBeGreaterThan(1.5);
      expect(peopleRank, t.name).toBeLessThan(firmRank);
      expect(people, t.name).toContain(highlight);
      const { claim, claimBody } = buildReportScript(t, getEuSummary(), getSourcesCatalog(), catalogue).segments
        .businesses;
      expect(claim).toBe('We count people, not firms.');
      expect(claimBody, t.name).toContain(`only ${Math.round(firm)}% of firms, but `);
      expect(claimBody, t.name).toContain(` for ${Math.round(share)}% of people employed.`);
      const missing = t.exposure.bySector.some((r) => r.missing && r.nace === highlight.nace);
      expect(missing, t.name).toBe(t.geo === 'PT');
      expect(claimBody.includes('leaves this sector out'), t.name).toBe(missing);
    }
    const body = (slug: string) =>
      buildReportScript(getTerritoryBySlug(slug)!, getEuSummary(), getSourcesCatalog(), catalogue).segments.businesses
        .claimBody;
    expect(body('eu-27')).toBe(
      'Manufacturing is only 6% of firms, but it accounts for 18% of people employed.',
    );
    expect(body('nl')).toMatch(/^Health and social work is only 11% of firms, but it accounts for /);
    expect(body('el')).toMatch(/^Accommodation and food services are only 12% of firms, but they account for /);
    expect(body('mt')).toMatch(/^Administrative services are only /);
  });
  it('explains paid and covered employees with statements that hold in every report', () => {
    for (const t of territories) {
      const { peopleEmployed2024, officialEmployees2024, includedEmployees, excludedSectors } = t.opening;
      // "Most people employed are paid employees."
      expect(officialEmployees2024 / peopleEmployed2024, t.name).toBeGreaterThan(0.6);
      // "Our estimate covers every paid employee counted here", but for rounding in the source.
      const gap = Math.abs(officialEmployees2024 - includedEmployees);
      if (excludedSectors) expect(gap, t.name).toBeGreaterThan(1);
      else expect(gap, t.name).toBeLessThanOrEqual(1);
    }
  });
  it('offers every NACE level as a file, with verified counts for J62 in Spain', () => {
    const { rows, columns } = activitiesDataset(spain, getSourcesCatalog());
    expect(rows).toHaveLength(spain.businesses.detail.length);
    expect(columns.every((c) => c.key in rows[0]!)).toBe(true);
    for (const r of spain.businesses.sections)
      expect(rows.some((row) => row.nace === r.nace)).toBe(true);
    expect(rows.find((r) => r.nace === 'J62')).toMatchObject({
      enterprises: 46951,
      people_employed: 460833,
    });
  });
  it('reconstructs both example scores and lists the tasks that reach the cut first', () => {
    for (const [i, score, reached] of [
      [0, 65.5766964286, 7],
      [1, 62.007890625, 6],
    ] as const) {
      const d = catalogue.illustrativeOccupations[i]!;
      expect(d.components.reduce((s, c) => s + c.weight, 0)).toBe(100);
      expect(d.components.reduce((s, c) => s + (c.score * c.weight) / 100, 0)).toBeCloseTo(score, 7);
      const scores = d.tasks.map((t) => t.centralScore100);
      expect(scores).toEqual([...scores].sort((a, b) => b - a));
      expect(d.tasks.map((t) => t.passesThreshold)).toEqual(d.tasks.map((_, n) => n < reached));
      expect(d.tasks.every((t) => t.passesThreshold === t.centralScore100 >= 50)).toBe(true);
    }
  });
  it('backs the choice of examples and the note beside the exposure share', () => {
    const eu = territories.find((t) => t.isEu)!;
    const largest = [...eu.exposure.byOccupation]
      .sort((a, b) => b.exposedEmployees - a.exposedEmployees)
      .slice(0, 2);
    expect(largest.map((r) => r.isco)).toEqual(
      catalogue.illustrativeOccupations.map((d) => d.code),
    );
    const below = catalogue.unitGroups.filter((g) => !g.isHighExposure && g.exposedTasks);
    expect(below.length).toBeGreaterThan(100);
  });
  it('places each scored group once and keeps inherited and unscored occupations distinct', () => {
    const { dots } = scoreLayout(catalogue.unitGroups);
    expect(new Set(dots.map((g) => g.code)).size).toBe(433);
    expect(dots.filter((g) => g.iscoType === 'inherited')).toHaveLength(6);
    expect(dots.filter((g) => g.score > 60)).toHaveLength(32);
    expect(dots.every((g) => g.isHighExposure === g.score > 60)).toBe(true);
    expect(dots.every((g) => Math.abs(g.x / 3.4 - g.score) < 1e-8)).toBe(true);
  });
  it('backs the reason given for the line at 60: the high band and seven in ten tasks', () => {
    const scored = catalogue.unitGroups.filter((g) => g.exposureScore2027 !== null);
    const above = scored.filter((g) => g.isHighExposure);
    expect(catalogue.thresholdStrictAbove).toBe(60);
    expect(above).toHaveLength(32);
    expect(above.every((g) => g.band === 'High')).toBe(true);
    expect(scored.filter((g) => g.band === 'High')).toHaveLength(32);
    for (const g of above) {
      expect(g.exposedTasks! / g.totalTasks!, `${g.code} ${g.name}`).toBeGreaterThanOrEqual(0.7);
      expect(g.taskCoveragePct!, g.code).toBeCloseTo((100 * g.exposedTasks!) / g.totalTasks!, 6);
    }
  });
  it('paints rounded shares without changing the source denominator', () => {
    expect(fieldCount(spain.exposure.exposureSharePct)).toBe(1065);
    expect(fieldCount(getEuSummary().headline.exposureSharePct)).toBe(1131);
    for (const t of territories) {
      const e = t.exposure;
      expect(fieldCount(e.exposureSharePct)).toBe(
        Math.round((10000 * e.exposedEmployees) / e.includedEmployees),
      );
      expect(e.officialEmployees2024 - e.coverageGapEmployees).toBe(e.includedEmployees);
    }
  });
  it('exports complete source rows and leaves missing counts blank', () => {
    const figures = buildEvidenceCatalog(
      spain,
      getEuSummary(),
      getSourcesCatalog(),
      catalogue,
    ).figures;
    expect(figures['task-scores'].sources.csvDataset.rows).toHaveLength(16);
    expect(figures['occupation-scores'].sources.csvDataset.rows).toHaveLength(436);
    const pt = buildEvidenceCatalog(
      getTerritoryBySlug('pt')!,
      getEuSummary(),
      getSourcesCatalog(),
      catalogue,
    );
    expect(
      pt.figures['sectoral-gap'].sources.csvDataset.rows.find((r) => r.nace === 'C')?.exposed_share,
    ).toBeNull();
  });
});
