import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { BANNED_SIMULATION_KEYS, WEB_ROOT, parseSemicolonCsv } from '../scripts/build-data.ts';
import {
  BANNED_SIMULATION_COLUMNS,
  assertNoBannedColumns,
  buildCsvFilename,
  escapeCsvField,
  findBannedSimulationKeys,
  serializeCsv,
  type CsvDataset,
} from '../src/lib/csv-export.ts';
import {
  EVIDENCE_FIGURE_IDS,
  buildEvidenceCatalog,
  buildEvidenceUrl,
  formatCsvCellForDisplay,
  parseEvidenceUrl,
} from '../src/lib/evidence.ts';
import {
  getAllTerritories,
  getEuSummary,
  getOccupationsCatalog,
  getSourcesCatalog,
  getTerritoryBySlug,
} from '../src/lib/territories.ts';

function collectStrings(value: unknown, trail: string[] = []): Array<{ path: string; text: string }> {
  if (typeof value === 'string') {
    return [{ path: trail.join('.'), text: value }];
  }
  if (Array.isArray(value)) {
    return value.flatMap((item, idx) => collectStrings(item, [...trail, `[${idx}]`]));
  }
  if (value && typeof value === 'object') {
    return Object.entries(value as Record<string, unknown>).flatMap(([k, v]) => {
      // Skip external URLs & archived filenames when checking British English prose
      if (k === 'url' || k === 'archivedPath' || k === 'filename' || k === 'sha256Short') {
        return [];
      }
      return collectStrings(v, [...trail, k]);
    });
  }
  return [];
}

const US_SPELLING_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  { label: 'labor', regex: /\blabors?\b/i },
  { label: 'modeled/modeling', regex: /\bmodel(?:ed|ing)\b/i },
  { label: 'center/centers', regex: /\bcenters?\b/i },
  { label: 'program/programs', regex: /\bprograms?\b/i },
  { label: 'analyze/analyzing', regex: /\banalyz(?:e|ed|es|ing)\b/i },
  { label: 'organization/organizations', regex: /\borganizations?\b/i },
  { label: 'color/colors', regex: /\bcolors?\b/i },
  { label: 'favor/favors', regex: /\bfavors?\b/i },
  { label: 'defense', regex: /\bdefense\b/i },
];

const FORBIDDEN_COPY_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  { label: 'internal UI instructions', regex: /interactive sliders|hypothetical job-loss scenarios|non-editable/i },
  { label: 'dismissals', regex: /\bdismissals?\b/i },
  { label: 'layoffs', regex: /\blay-?offs?\b/i },
  { label: 'job destruction', regex: /\bjob\s+destruction\b|\bdestroy(?:s|ed|ing)?\s+jobs?\b/i },
  { label: 'jobs doomed', regex: /\bjobs?\s+doomed\b/i },
  { label: 'AI will cause', regex: /\bAI\s+will\s+cause\b/i },
  { label: 'stress-test', regex: /\bstress[\s-]test\b/i },
];

describe('EvidencePanel Catalog — All 8 Canonical Figures & Territory Edge Cases', () => {
  const euSummary = getEuSummary();
  const sources = getSourcesCatalog();
  const occupations = getOccupationsCatalog();

  it('generates all 16 canonical figures for Spain with exact unrounded values, and omitted Parameters on opening-economy', () => {
    const spain = getTerritoryBySlug('es')!;
    const catalog = buildEvidenceCatalog(spain, euSummary, sources, occupations);

    expect(Object.keys(catalog.figures)).toEqual([...EVIDENCE_FIGURE_IDS]);
    expect(catalog.snapshotDate).toBe('22 December 2026');

    // 1. opening-economy (pure observed -> Definition tab & parameters: null)
    const opening = catalog.figures['opening-economy'];
    expect(opening.dataNature).toBe('Observed');
    expect(opening.calculation.tabLabel).toBe('Definition');
    expect(opening.parameters).toBeNull();
    expect(opening.calculation.substitution).toContain('3,516,793');
    expect(opening.calculation.substitution).toContain('16,246,767');
    expect(opening.calculation.substitution).toContain('13,869,115');
    expect(opening.sources.csvDataset.rows).toHaveLength(17);

    // 2. national-share (exact unrounded Spain figures)
    const share = catalog.figures['national-share'];
    expect(share.dataNature).toBe('Model estimate');
    expect(share.primaryKpi).toBe('10.65%');
    expect(share.calculation.tabLabel).toBe('Calculation');
    expect(share.parameters).not.toBeNull();
    expect(share.calculation.substitution).toContain('1,477,525.75');
    expect(share.calculation.substitution).toContain('13,869,115');
    expect(share.calculation.substitution).toContain('10.653353%');
    expect(share.calculation.substitution).toContain('−0.656811 pp');
    expect(share.calculation.tieNote).toBeNull();
    expect(share.sources.csvDataset.rows).toHaveLength(32);
    expect(share.sources.citation).toBe(
      'AI & Work in Europe — Spain, National employee exposure share, 22 December 2026 snapshot',
    );
    expect(share.parameters!.items.map((p) => p.value).join(' ')).toContain('+7.5%');
    expect(share.parameters!.items.map((p) => p.value).join(' ')).toContain('≥ 50');
    expect(share.parameters!.items.map((p) => p.value).join(' ')).toContain('> 60');
    expect(share.parameters!.items.map((p) => p.value).join(' ')).toContain('32 of 436');

    // 3. dual-rank (14th share / 4th count)
    const dual = catalog.figures['dual-rank'];
    expect(dual.primaryKpi).toBe('14th by share · 4th by count');
    expect(dual.sources.csvDataset.rows).toHaveLength(28); // EU-27 benchmark + 27 member states
    const benchmark = dual.sources.csvDataset.rows[0]!.geo;
    expect(benchmark).toBe('EU27_2020');
    expect(formatCsvCellForDisplay(benchmark)).toBe('EU-27');
    expect(dual.sources.csvDataset.rows[0]!.share_rank).toBeNull();

    // 4. eu-contribution (9.45%, identical rank order to count rank)
    const contrib = catalog.figures['eu-contribution'];
    expect(contrib.primaryKpi).toBe('9.45%');
    expect(contrib.calculation.substitution).toContain('1,477,525.75');
    expect(contrib.calculation.substitution).toContain('15,629,742.96');
    expect(contrib.calculation.substitution).toContain('9.453295%');
    expect(contrib.sources.csvDataset.rows).toHaveLength(27);

    // 5. sectoral-gap (Spain arithmetic top-3 sumandos + non-causal note)
    const gap = catalog.figures['sectoral-gap'];
    expect(gap.primaryKpi).toBe('−0.66 pp');
    expect(gap.overview.limit.toLowerCase()).toContain('purely arithmetic');
    expect(gap.overview.limit.toLowerCase()).toContain('does not establish causation');
    expect(gap.calculation.substitution).toContain('C (−0.463 pp)');
    expect(gap.calculation.substitution).toContain('J (−0.432 pp)');
    expect(gap.calculation.substitution).toContain('N (+0.262 pp)');
    expect(gap.sources.csvDataset.rows).toHaveLength(17);
  });

  it('generates exact EU-27 benchmark figures (15,629,742.96 / 138,192,008 = 11.31%, top-3 52.79%)', () => {
    const eu = getTerritoryBySlug('eu-27')!;
    const catalog = buildEvidenceCatalog(eu, euSummary, sources, occupations);

    const share = catalog.figures['national-share'];
    expect(share.primaryKpi).toBe('11.31%');
    expect(share.calculation.substitution).toContain('15,629,742.96');
    expect(share.calculation.substitution).toContain('138,192,008');
    expect(share.calculation.substitution).toContain('11.310164%');
    expect(share.overview.caveats.map((c) => c.detail).join(' ')).toContain('Ireland (B, D)');
    const details = share.overview.caveats.map((c) => c.detail).join(' ');
    for (const text of ['Portugal (B, C)', '724,630 below', '16,170 below', 'Germany (1 above)', 'Czechia (1 above)', '740,798 employees']) {
      expect(details).toContain(text);
    }

    const contrib = catalog.figures['eu-contribution'];
    expect(contrib.primaryKpi).toBe('52.79% top 3');
    expect(contrib.overview.summary).toContain('52.79%');
  });

  it('handles PT, IE, LU, EL, CY, HR, LV, EE, and NL mandatory methodological caveats & null preservation', () => {
    // PT (missing B, C) & IE (missing B, D)
    for (const [slug, missingSections, missingCodes] of [
      ['pt', 'Portugal (B, C)', ['B', 'C']],
      ['ie', 'Ireland (B, D)', ['B', 'D']],
    ] as const) {
      const bundle = getTerritoryBySlug(slug)!;
      const catalog = buildEvidenceCatalog(bundle, euSummary, sources, occupations);
      const gap = catalog.figures['sectoral-gap'];
      expect(gap.primaryKpi).toBe('Partial coverage');
      expect(gap.overview.caveats.map(c => c.detail).join(' ')).toContain(missingSections);
      expect(gap.overview.summary).toContain(bundle.opening.excludedSectors);
      expect(gap.overview.summary).toContain('cannot break down the gap');
      expect(gap.overview.summary).toContain('do not treat them as zero');

      for (const code of missingCodes) {
        const row = gap.sources.csvDataset.rows.find((r) => r.nace === code)!;
        expect(row.included_employees).toBeNull();
        expect(row.exposed_employees).toBeNull();
        expect(row.contribution_pp).toBeNull();
        expect(formatCsvCellForDisplay(row.contribution_pp, 'signedPp3')).toBe('Not available');
      }
    }

    // LU cross-border workplace vs residence
    const lu = getTerritoryBySlug('lu')!;
    const luCatalog = buildEvidenceCatalog(lu, euSummary, sources, occupations);
    expect(luCatalog.figures['dual-rank'].primaryKpi).toBe('1st by share · 24th by count');
    const luCavText = luCatalog.figures['national-share'].overview.caveats
      .map((c) => `${c.label} ${c.detail}`)
      .join(' ')
      .toLowerCase();
    expect(luCavText).toContain('cross-border');
    expect(luCavText).toContain('workplace');
    expect(luCavText).toContain('residence');

    // LV identical 23rd / 23rd rank
    const lv = getTerritoryBySlug('lv')!;
    const lvCatalog = buildEvidenceCatalog(lv, euSummary, sources, occupations);
    expect(lvCatalog.figures['dual-rank'].primaryKpi).toBe('23rd by share · 23rd by count');
    expect(lvCatalog.figures['dual-rank'].overview.summary.toLowerCase()).toContain(
      'same rank under both measures',
    );

    // Two countries that show the same rate. None do in this edition, so Croatia is moved next to Spain.
    const hr = getTerritoryBySlug('hr')!;
    const spainRate = getTerritoryBySlug('es')!.acrossEurope.exposureSharePct;
    const tied = {
      ...hr,
      acrossEurope: {
        ...hr.acrossEurope,
        exposureSharePct: spainRate - 0.001,
        shareTiePeers: [{ geo: 'ES', name: 'Spain', exposureSharePct: spainRate, shareRank: 14 }],
      },
    };
    const tieNote = buildEvidenceCatalog(tied, euSummary, sources, occupations).figures[
      'national-share'
    ].calculation.tieNote;
    expect(tieNote).toContain('10.652%');
    expect(tieNote).toContain('10.653%');
    expect(tieNote).toContain('Spain');

    // EL, CY, LV ISCO 5244 caveat & Eurostat EL code
    for (const slug of ['el', 'cy', 'lv'] as const) {
      const bundle = getTerritoryBySlug(slug)!;
      const catalog = buildEvidenceCatalog(bundle, euSummary, sources, occupations);
      const cavText = catalog.figures['national-share'].overview.caveats
        .map((c) => `${c.label} ${c.detail}`)
        .join(' ');
      expect(cavText).toContain('5244');
      if (slug === 'el') {
        expect(catalog.territoryGeo).toBe('EL');
      }
    }

    // Under 0.10 pp from the EU. No country is in this edition, so two are moved there.
    for (const slug of ['dk', 'nl'] as const) {
      const base = getTerritoryBySlug(slug)!;
      const bundle = { ...base, acrossEurope: { ...base.acrossEurope, isNearEuBenchmark: true } };
      const catalog = buildEvidenceCatalog(bundle, euSummary, sources, occupations);
      expect(catalog.figures['national-share'].overview.summary).toContain('close to the EU share');
    }
  });
});

describe('CSV Export — UTF-8 BOM, Semicolon Delimiter, String Codes, Null vs 0, Caveats & Anti-Simulation Guard', () => {
  it('exports RFC-4180 semicolon UTF-8 CSV preserving leading zeroes, null blanks vs 0, and caveats', () => {
    const sampleDataset: CsvDataset = {
      filename: buildCsvFilename('el', 'national-share', '2026-12-22'),
      title: 'Greece — National employee exposure share',
      territoryGeo: 'EL',
      territoryName: 'Greece',
      snapshotDate: '2026-12-22',
      source: 'Eurostat SBS 2024',
      unit: 'Employees',
      caveats: ['ISCO 5244: remains in exposure count; excluded from 2025 pay valuation'],
      columns: [
        { key: 'geo', label: 'Territory code', forceString: true },
        { key: 'isco', label: 'ISCO-08 code', forceString: true },
        { key: 'activity', label: 'Activity' },
        { key: 'count', label: 'Count' },
        { key: 'missing_val', label: 'Optional value' },
      ],
      rows: [
        {
          geo: 'EL',
          isco: '0110',
          activity: 'Trade; "retail" & repair',
          count: 0,
          missing_val: null,
        },
        {
          geo: 'EL',
          isco: '2512',
          activity: 'Software developers',
          count: 1234.56,
          missing_val: 0,
        },
      ],
    };

    expect(sampleDataset.filename).toBe('ai-work-europe-el-national-share-2026-12-22.csv');

    const csv = serializeCsv(sampleDataset, { includeBom: true });
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(escapeCsvField(null)).toBe('');
    expect(escapeCsvField(0)).toBe('0');
    expect(escapeCsvField('0110', true)).toBe('0110');

    const parsed = parseSemicolonCsv(csv);
    expect(parsed).toHaveLength(2);
    expect(parsed[0]!['Territory code']).toBe('EL');
    expect(parsed[0]!['ISCO-08 code']).toBe('0110');
    expect(parsed[0]!['Activity']).toBe('Trade; "retail" & repair');
    expect(parsed[0]!['Count']).toBe('0');
    expect(parsed[0]!['Optional value']).toBeNull();
    expect(parsed[0]!['Caveats']).toContain('ISCO 5244');
    expect(parsed[0]!['Snapshot date']).toBe('2026-12-22');
    expect(parsed[1]!['Optional value']).toBe('0');
  });

  it('rejects every single one of the 47 banned simulation columns at runtime', () => {
    expect(BANNED_SIMULATION_COLUMNS).toHaveLength(47);
    expect(new Set(BANNED_SIMULATION_COLUMNS)).toEqual(new Set(BANNED_SIMULATION_KEYS));

    for (const bannedKey of BANNED_SIMULATION_COLUMNS) {
      expect(() => assertNoBannedColumns([{ key: bannedKey, label: 'Metric' }])).toThrow(
        /Banned simulation column/,
      );
      expect(() =>
        assertNoBannedColumns([{ key: 'safe', label: 'Safe' }], [{ safe: 1, [bannedKey]: 42 }]),
      ).toThrow(/Banned simulation key/);
    }
  });
});

describe('URL Deep-Link Parsing & Building', () => {
  it('retains the selected view and occupation only at the matching destination', () => {
    for(const hash of ['#business-comparison','#sector-comparison']){
      expect(parseEvidenceUrl('?view=2',hash)).toMatchObject({anchor:hash,hadForeignParams:false});
      expect(parseEvidenceUrl('?view=3',hash).hadForeignParams).toBe(true);
    }
    expect(parseEvidenceUrl('?occupation=2512','#occupation-finder').hadForeignParams).toBe(false);
    expect(parseEvidenceUrl('?occupation=2512','#closing').hadForeignParams).toBe(true);
    expect(parseEvidenceUrl('?occupation=free','#occupation-finder').hadForeignParams).toBe(true);
  });

  it('parses valid figure, detail, and #exposure / #across-europe anchors while flagging and stripping foreign params', () => {
    const clean = parseEvidenceUrl('?figure=national-share&detail=calculation', '#exposure');
    expect(clean).toEqual({
      figure: 'national-share',
      detail: 'calculation',
      anchor: '#exposure',
      hadForeignParams: false,
    });

    const dirty = parseEvidenceUrl(
      '?figure=dual-rank&detail=sources&utm_source=x&fbclid=123&adoption_pct=50&token=secret',
      '#across-europe',
    );
    expect(dirty).toEqual({
      figure: 'dual-rank',
      detail: 'sources',
      anchor: '#across-europe',
      hadForeignParams: true,
    });

    const invalid = parseEvidenceUrl('?figure=stress-test&detail=sliders', '#unknown-hash');
    expect(invalid).toEqual({
      figure: null,
      detail: 'overview',
      anchor: null,
      hadForeignParams: true,
    });
  });

  it('builds canonical clean URLs without foreign parameters and prevents parameters tab on opening-economy', () => {
    expect(buildEvidenceUrl('/report/es/', 'national-share', 'calculation', '#exposure')).toBe(
      '/report/es/?figure=national-share&detail=calculation#exposure',
    );
    expect(buildEvidenceUrl('/report/es/', 'opening-economy', 'parameters', '#opening')).toBe(
      '/report/es/?figure=opening-economy&detail=overview#opening',
    );
    expect(buildEvidenceUrl('/report/es/', null, 'overview', '#across-europe')).toBe(
      '/report/es/#across-europe',
    );
  });
});

describe('All-28-Territories Evidence Payload Security, British English & Style Contracts', () => {
  const euSummary = getEuSummary();
  const sources = getSourcesCatalog();
  const occupations = getOccupationsCatalog();
  const allTerritories = getAllTerritories();

  it('confirms ZERO banned simulation keys across all 28 serialized Evidence payloads and all 448 CSV exports', () => {
    expect(allTerritories).toHaveLength(28);

    for (const territory of allTerritories) {
      const catalog = buildEvidenceCatalog(territory, euSummary, sources, occupations);
      const rawJson = JSON.stringify(catalog);
      const parsed = JSON.parse(rawJson) as unknown;

      const hits = findBannedSimulationKeys(parsed, territory.slug);
      expect(hits, `Banned keys in ${territory.slug} Evidence catalog`).toEqual([]);

      for (const banned of BANNED_SIMULATION_COLUMNS) {
        expect(
          rawJson.includes(`"${banned}"`),
          `Raw banned key "${banned}" leaked in ${territory.slug} Evidence JSON`,
        ).toBe(false);
      }

      for (const figId of EVIDENCE_FIGURE_IDS) {
        const csv = serializeCsv(catalog.figures[figId].sources.csvDataset);
        expect(csv.startsWith('\uFEFF')).toBe(true);
        expect(csv).toContain(';');
        expect(csv).not.toContain('EU27_2020');
      }
    }
  });

  it('enforces 100% British English and zero forbidden causal/simulation phrases across all 28 Evidence catalogs', () => {
    // Identical catalogue labels and task descriptions recur across all 28 pages.
    const checked = new Set<string>();
    for (const territory of allTerritories) {
      const catalog = buildEvidenceCatalog(territory, euSummary, sources, occupations);
      const strings = collectStrings(catalog);

      for (const { path: fieldPath, text } of strings) {
        if (checked.has(text)) continue;
        checked.add(text);
        for (const { label, regex } of US_SPELLING_PATTERNS) {
          expect(
            regex.test(text),
            `${territory.slug}.${fieldPath} contains US spelling "${label}": ${text}`,
          ).toBe(false);
        }
        for (const { label, regex } of FORBIDDEN_COPY_PATTERNS) {
          expect(
            regex.test(text),
            `${territory.slug}.${fieldPath} contains forbidden wording "${label}": ${text}`,
          ).toBe(false);
        }
      }
    }
  });

  it('upholds non-blurred backdrop, paper-only palette (zero #FFBD7A), and zero GSAP/D3 in evidence-panel island', () => {
    const css = fs.readFileSync(
      path.join(WEB_ROOT, 'src', 'styles', 'evidence-panel.css'),
      'utf8',
    );
    expect(css.toLowerCase()).not.toContain('backdrop-filter');
    expect(css.toLowerCase()).not.toContain('#ffbd7a');
    expect(css).not.toContain('--color-warm');

    const island = fs.readFileSync(
      path.join(WEB_ROOT, 'src', 'islands', 'evidence-panel.ts'),
      'utf8',
    );
    expect(island).not.toMatch(/from\s+['"]gsap/);
    expect(island).not.toMatch(/from\s+['"]d3-/);
  });
});
