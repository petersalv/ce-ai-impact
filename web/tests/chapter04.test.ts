import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { WEB_ROOT } from '../scripts/build-data.ts';
import {
  CH04_DIVERGING_LEGEND,
  COMPACT_SLOPE,
  SLOPEGRAPH_VIEWBOX,
  atlasAnchor,
  buildCompactSlopeWires,
  buildFoldModel,
  fitAtlas,
  buildEuSectorShares,
  buildSectorBalance,
  buildSlopegraphModel,
  spreadLabels,
  classifyCh04Band,
  formatDualRankSummary,
} from '../src/lib/ch04.ts';
import {
  getAtlasGeometry,
  getAllTerritories,
  getEuSummary,
  getTerritoryBySlug,
} from '../src/lib/territories.ts';

describe('Chapter 04 · Diverging Choropleth Band Classification', () => {
  it('applies exact upper-inclusive cuts (-1.5, -0.5, +0.5, +1.5 pp vs EU-27)', () => {
    expect(CH04_DIVERGING_LEGEND).toHaveLength(5);
    expect(classifyCh04Band(-3.08)).toBe('far-below');
    expect(classifyCh04Band(-1.5)).toBe('far-below');
    expect(classifyCh04Band(-1.49)).toBe('below');
    expect(classifyCh04Band(-0.5)).toBe('below');
    expect(classifyCh04Band(-0.43)).toBe('near-eu');
    expect(classifyCh04Band(0)).toBe('near-eu');
    expect(classifyCh04Band(0.5)).toBe('near-eu');
    expect(classifyCh04Band(0.51)).toBe('above');
    expect(classifyCh04Band(1.5)).toBe('above');
    expect(classifyCh04Band(1.51)).toBe('far-above');
  });
});

describe('Chapter 04 · 27-Country Dual-Rank Slopegraph (04B & 04C)', () => {
  const euSummary = getEuSummary();

  it('generates 27 valid cubic Bezier wires with identical Count and EU Contribution vertical order', () => {
    const model = buildSlopegraphModel(euSummary, 'ES');

    expect(model.viewBox).toBe(SLOPEGRAPH_VIEWBOX);
    expect(model.wires).toHaveLength(27);
    expect(model.hasIdenticalCountAndContributionOrder).toBe(true);
    expect(model.topThreeCodes).toEqual(['DE', 'FR', 'IT']);
    expect(model.topThreeContributionPct.toFixed(2)).toBe('52.79');

    // Active wire (Spain) is painted last on top
    expect(model.wires[26]!.geo).toBe('ES');
    expect(model.wires[26]!.isActive).toBe(true);

    // Spain 14th share / 4th count, Croatia 15th share, Latvia 23rd/23rd horizontal wire
    const es = model.wires.find((w) => w.geo === 'ES')!;
    const hr = model.wires.find((w) => w.geo === 'HR')!;
    const lv = model.wires.find((w) => w.geo === 'LV')!;
    const el = model.wires.find((w) => w.geo === 'EL')!;

    expect(es.shareRank).toBe(14);
    expect(es.countRank).toBe(4);
    expect(es.contributionRank).toBe(4);
    expect(hr.shareRank).toBe(15);
    expect(lv.shareRank).toBe(23);
    expect(lv.countRank).toBe(23);
    expect(lv.yLeft).toBe(lv.yRight);
    expect(formatDualRankSummary(lv)).toContain('Same rank under both measures');
    expect(el.geo).toBe('EL');
    expect(model.wires.find((w) => w.geo === 'GR')).toBeUndefined();

    for (const wire of model.wires) {
      for (const label of [wire.leftLabel, wire.rightCountLabel, wire.rightShareLabel]) {
        expect(label).toContain(wire.name);
      }
      expect(wire.pathD).toMatch(/^M\d+/);
      expect(wire.pathD).toContain('C');
      expect(wire.countRank).toBe(wire.contributionRank);
    }
  });
});

describe('Chapter 04 · Sectors behind the gap (04D)', () => {
  it('splits every complete national gap into the same two sides', () => {
    for (const territory of getAllTerritories()) {
      const balance = buildSectorBalance(territory);
      if (territory.isEu || territory.opening.missingSections) {
        expect(balance).toBeNull();
        continue;
      }
      const { above, below, netPp, axisMax } = balance!;
      expect(Math.abs(above.totalPp + below.totalPp - netPp)).toBeLessThan(1e-6);
      expect(Math.abs(netPp - territory.acrossEurope.euGapPp)).toBeLessThan(1e-6);
      expect(Math.max(above.totalPp, -below.totalPp)).toBeLessThanOrEqual(axisMax);
      for (const side of [above, below]) {
        // Finland has a single sector above the EU and Estonia two: then there is no "other" part.
        expect(side.parts[0]!.isOther).toBe(false);
        expect(side.parts.map((part) => part.isOther)).toEqual(
          [false, false, true].slice(0, side.parts.length),
        );
        const sum = side.parts.reduce((total, part) => total + part.valuePp, 0);
        expect(Math.abs(sum - side.totalPp)).toBeLessThan(1e-6);
        expect(Math.abs(side.parts[0]!.valuePp)).toBeGreaterThanOrEqual(
          Math.abs(side.parts[1]?.valuePp ?? 0),
        );
      }
    }
  });

  it('names the largest sectors on each side and says when they cancel out', () => {
    const austria = buildSectorBalance(getTerritoryBySlug('at')!)!;
    expect(austria.above.parts.map((part) => part.code)).toEqual(['K', 'C', 'OTHER']);
    expect(austria.below.parts.map((part) => part.code)).toEqual(['J', 'M', 'OTHER']);
    expect(austria.largelyCancels).toBe(true);

    const luxembourg = buildSectorBalance(getTerritoryBySlug('lu')!)!;
    expect(luxembourg.above.parts[0]!.code).toBe('K');
    expect(luxembourg.largelyCancels).toBe(false);
  });

  it('keeps the EU-27 shares summing to 100%', () => {
    const rows = buildEuSectorShares(getTerritoryBySlug('eu-27')!);
    expect(rows).toHaveLength(4);
    expect(Math.abs(rows.reduce((sum, row) => sum + row.value, 0) - 100)).toBeLessThan(1e-6);
    for (const row of rows) expect(row.barWidthPct).toBeCloseTo(row.value, 1);
  });
});

describe('Chapter 04 · Built sector balance', () => {
  it('draws each side as parts of 100, so bars under one point still fill their length', () => {
    const file = path.join(WEB_ROOT, 'dist', 'report', 'fr', 'index.html');
    if (!fs.existsSync(file)) return;
    const html = fs.readFileSync(file, 'utf8');
    const bars = [...html.matchAll(/class="balance-fill" style="--size:[^"]+">(.*?)<\/div>/gs)];
    const sums = bars
      .map((bar) => [...bar[1]!.matchAll(/--part:([\d.]+)/g)].map((m) => Number(m[1])))
      .filter((parts) => parts.length)
      .map((parts) => parts.reduce((total, part) => total + part, 0));
    expect(sums).toHaveLength(2);
    for (const sum of sums) expect(sum).toBeCloseTo(100, 1);
  });
});

describe('Built Static HTML checks', () => {
  it('confirms static HTML for EU-27 and Spain contains Ch. 04 27-row table, shared Atlas refs, Closing, and Evidence triggers/fallbacks', () => {
    const euHtmlPath = path.join(WEB_ROOT, 'dist', 'report', 'eu-27', 'index.html');
    const esHtmlPath = path.join(WEB_ROOT, 'dist', 'report', 'es', 'index.html');
    if (!fs.existsSync(euHtmlPath) || !fs.existsSync(esHtmlPath)) {
      return;
    }

    const euHtml = fs.readFileSync(euHtmlPath, 'utf8');
    const esHtml = fs.readFileSync(esHtmlPath, 'utf8');

    for (const html of [euHtml, esHtml]) {
      expect(html).toContain('id="across-europe"');
      expect(html).toContain('id="closing"');
      expect(html).toContain('/assets/atlas-europe.svg#geo-EL');
      expect(html).not.toContain('M238.7,322'); // Zero inline Natural Earth path duplication
      expect(html).toContain('data-evidence-trigger');
      expect(html).toContain('data-figure="national-share"');
      expect(html).toContain('data-figure="sectoral-gap"');
      expect(html).toContain('View 27-country ranking table');
    }

    expect(esHtml).toContain('10.65%');
    expect(esHtml).toContain('14th');
    expect(esHtml).toContain('4th');
    expect(esHtml).toContain('−0.46 pp');
    expect(euHtml).toContain('52.79%');
  });
});

describe('Chapter 04 · Map → dots → ranking', () => {
  const euSummary = getEuSummary();
  const atlas = getAtlasGeometry().memberStates;

  const insideAtlas = (path: string, [x, y]: [number, number]): boolean => {
    let inside = false;
    for (const ring of path.match(/M[^MZ]+Z?/g) ?? []) {
      const pts = ring
        .replace(/[MZ]/g, ' ')
        .trim()
        .split(/\s+/)
        .map((p) => p.split(',').map(Number) as [number, number]);
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i]!;
        const [xj, yj] = pts[j]!;
        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
      }
    }
    return inside;
  };

  it('starts every country from a dot inside its own land mass', () => {
    expect(Object.keys(atlas)).toHaveLength(27);
    for (const [geo, path] of Object.entries(atlas)) {
      expect(insideAtlas(path, atlasAnchor(path)), geo).toBe(true);
    }
  });

  it('fits the atlas into a chart box without distortion', () => {
    const fit = fitAtlas({ x: -40, y: 0, width: 560, height: 460 });
    const [x0, y0] = fit.point([0, 0]);
    const [x1, y1] = fit.point([560, 524]);
    expect(y0).toBe(0);
    expect(y1).toBe(460);
    expect(((x1 - x0) / (y1 - y0)).toFixed(3)).toBe((560 / 524).toFixed(3));
    expect(x0 - -40).toBeCloseTo(520 - x1, 1);
  });

  it('follows the selected country, or Germany, France and Italy on the EU route', () => {
    const es = buildSlopegraphModel(euSummary, 'ES');
    expect(es.wires.filter((w) => w.isFocus).map((w) => w.geo)).toEqual(['ES']);
    const eu = buildSlopegraphModel(euSummary, 'EU27_2020');
    const focus = eu.wires.filter((w) => w.isFocus).map((w) => w.geo);
    expect(focus.sort()).toEqual(['DE', 'FR', 'IT']);
    expect(eu.wires.slice(-3).every((w) => w.isFocus)).toBe(true);
  });

  it('keeps the compact layout on the same ranks as the wide one', () => {
    const model = buildSlopegraphModel(euSummary, 'LV');
    const compact = buildCompactSlopeWires(model);
    expect(compact).toHaveLength(27);
    const step = (COMPACT_SLOPE.yBottom - COMPACT_SLOPE.yTop) / 26;
    for (const w of compact) {
      expect(w.yLeft).toBeCloseTo(COMPACT_SLOPE.yTop + (w.shareRank - 1) * step, 1);
      expect(w.yRight).toBeCloseTo(COMPACT_SLOPE.yTop + (w.countRank - 1) * step, 1);
    }
    const lv = compact.find((w) => w.geo === 'LV')!;
    expect(lv.yLeft).toBe(lv.yRight);
  });

  it('spreads the compact labels of neighbouring ranks without changing their order', () => {
    expect(spreadLabels([100, 40, 160], 15, 27)).toEqual([100, 40, 160]);
    expect(spreadLabels([43.54, 30, 36.77], 15, 27)).toEqual([57, 27, 42]);
    expect(spreadLabels([100, 106], 15, 27)).toEqual([95.5, 110.5]);
  });
});

describe('Chapter 04 · Europe folds', () => {
  const euSummary = getEuSummary();

  it('lays the 27 EU contributions end to end in count order, summing to 100%', () => {
    const fold = buildFoldModel(euSummary, 'EU27_2020');
    expect(fold.ribbons).toHaveLength(27);
    expect(fold.ribbons.map((r) => r.countRank)).toEqual(
      Array.from({ length: 27 }, (_, i) => i + 1),
    );
    const last = fold.ribbons.at(-1)!;
    expect(last.startPct + last.pct).toBeCloseTo(100, 6);
    fold.ribbons.forEach((r, i) => {
      if (i) {
        const prev = fold.ribbons[i - 1]!;
        expect(r.startPct).toBeCloseTo(prev.startPct + prev.pct, 9);
      }
    });
    expect(fold.focus).toBeNull();
  });

  it('passes half of the EU total with Germany, France and Italy, at 52.79%', () => {
    const fold = buildFoldModel(euSummary, 'EU27_2020');
    expect(fold.ribbons.slice(0, 3).map((r) => r.geo)).toEqual(['DE', 'FR', 'IT']);
    expect(fold.ribbons.filter((r) => r.isTopThree).map((r) => r.geo)).toEqual(['DE', 'FR', 'IT']);
    expect(fold.ribbonsToHalf).toBe(3);
    const sum = fold.ribbons.slice(0, 3).reduce((acc, r) => acc + r.pct, 0);
    expect(fold.topThreeContributionPct).toBeCloseTo(sum, 9);
    expect(fold.topThreeContributionPct).toBeGreaterThan(50);
    expect(fold.topThreeContributionPct.toFixed(2)).toBe('52.79');
    expect(fold.otherContributionPct.toFixed(2)).toBe('47.21');
  });

  it('locates the selected country on the circumference', () => {
    for (const territory of getAllTerritories().filter((t) => !t.isEu)) {
      const fold = buildFoldModel(euSummary, territory.geo);
      expect(fold.focus?.geo).toBe(territory.geo);
      expect(fold.focus!.startPct + fold.focus!.pct).toBeLessThanOrEqual(100.000001);
      expect(fold.ribbons.filter((r) => r.isFocus)).toHaveLength(1);
    }
    const es = buildFoldModel(euSummary, 'ES');
    expect(es.focus?.countRank).toBe(4);
    expect(es.focus?.pct.toFixed(2)).toBe('9.45');
  });

  it('ships the full ring and its three accessible subtotals in the static HTML', () => {
    const esHtmlPath = path.join(WEB_ROOT, 'dist', 'report', 'es', 'index.html');
    if (!fs.existsSync(esHtmlPath)) return;
    const html = fs.readFileSync(esHtmlPath, 'utf8');
    expect(html).toContain('id="eu-concentration"');
    expect(html.match(/data-fold-ribbon="/g)).toHaveLength(27);
    expect(html).toContain('account for more than half of the EU’s exposed employees');
    expect(html).toMatch(/data-fold-ribbon="ES"[^>]*stroke-dasharray=/);
    expect(html.match(/data-fold-step="/g)).toHaveLength(3);
    expect(html).toContain('data-step="3"');
  });
});

describe('04C · Cumulative contributions', async () => {
  const { contributionFrame } = await import('../src/islands/ch04-fold');
  const eu = getEuSummary();
  const { steps } = buildFoldModel(eu, 'EU27_2020');
  const totals = steps.map((s) => s.share);
  it('uses the original unrounded counts, with the EU total as denominator', () => {
    expect(steps.map((s) => s.country.geo)).toEqual(['DE', 'FR', 'IT']);
    steps.forEach((step, i) => {
      const expected = eu.memberStateRankings
        .filter((r) => r.countRank <= i + 1)
        .reduce((sum, r) => sum + r.exposedEmployees, 0);
      expect(step.employees).toBeCloseTo(expected, 6);
      expect(step.share).toBeCloseTo((expected / eu.headline.exposedEmployees) * 100, 6);
    });
  });
  it('moves reversibly between exact stops without overshooting', () => {
    const frames = [0, 0.4, 1, 0.4, 0].map((p) => contributionFrame(p, totals));
    expect(frames.map((f) => f.step)).toEqual([1, 2, 3, 2, 1]);
    frames.forEach((f) => expect(f.extent).toBeCloseTo(totals[f.step - 1]!, 7));
    const sweep = Array.from({ length: 101 }, (_, i) => contributionFrame(i / 100, totals).extent);
    expect(sweep).toEqual([...sweep].sort((a, b) => a - b));
  });
});
