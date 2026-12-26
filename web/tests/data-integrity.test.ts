import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { describe, expect, it } from 'vitest';
import {
  BANNED_SIMULATION_KEYS,
  CONSUMED_ENGLISH_FILES,
  ENGLISH_ROOT,
  GENERATED_DIR,
  MAX_TERRITORY_GZ_BYTES,
  SHARED_GENERATED_DIR,
  TERRITORIES_GENERATED_DIR,
  buildVerifiedData,
  findBannedKeys,
  parseSemicolonCsv,
  parseSha256Sums,
  sha256File,
} from '../scripts/build-data.ts';
import type {
  AtlasGeometry,
  OccupationsCatalog,
  SourcesCatalog,
  TerritoryBundle,
} from '../src/lib/types.ts';

describe('English/ source integrity & SHA-256 verification (all 41 consumed files)', () => {
  it('matches exact SHA-256 digests in English/SHA256SUMS.txt for every consumed file', () => {
    const sums = parseSha256Sums(path.join(ENGLISH_ROOT, 'SHA256SUMS.txt'));
    expect(CONSUMED_ENGLISH_FILES.length).toBe(41);
    for (const entry of CONSUMED_ENGLISH_FILES) {
      const expected = sums.get(entry.relativePath);
      expect(expected, `Missing SHA256SUMS entry for ${entry.relativePath}`).toBeDefined();
      const actual = sha256File(path.join(ENGLISH_ROOT, entry.relativePath));
      expect(actual, `SHA-256 mismatch for ${entry.relativePath}`).toBe(expected);
    }
  });

  it('matches exact CSV row counts pinned in English/checks.json for all consumed CSVs', () => {
    const checks = JSON.parse(
      fs.readFileSync(path.join(ENGLISH_ROOT, 'checks.json'), 'utf8'),
    ) as { rows: Record<string, number> };

    for (const entry of CONSUMED_ENGLISH_FILES) {
      if (!entry.checksKey) continue;
      const raw = fs.readFileSync(path.join(ENGLISH_ROOT, entry.relativePath), 'utf8');
      const rows = parseSemicolonCsv(raw);
      expect(rows.length, `Row count mismatch for ${entry.relativePath}`).toBe(
        checks.rows[entry.checksKey],
      );
    }
  });

  it('preserves UTF-8 BOM, quoted semicolons, string codes with leading zeroes, and blank (null) vs zero fidelity', () => {
    const sample =
      '\uFEFFcode;geo;activity;count;note\r\n0110;EL;"Trade; vehicle repair";0;\r\n0210;EU27_2020;Services;;missing\n';
    const parsed = parseSemicolonCsv(sample);
    expect(parsed).toEqual([
      { code: '0110', geo: 'EL', activity: 'Trade; vehicle repair', count: '0', note: null },
      { code: '0210', geo: 'EU27_2020', activity: 'Services', count: null, note: 'missing' },
    ]);

    const iscoRaw = fs.readFileSync(path.join(ENGLISH_ROOT, 'data/exposure-isco.csv'), 'utf8');
    const iscoRows = parseSemicolonCsv(iscoRaw, [
      'code',
      'scenario',
      'exposure_2027_100',
      'exposed_tasks',
    ]);
    const armedForces = iscoRows.find((r) => r.code === '0110' && r.scenario === 'Central');
    const legislators = iscoRows.find((r) => r.code === '1111' && r.scenario === 'Central');
    expect(armedForces?.code).toBe('0110');
    expect(armedForces?.exposure_2027_100).toBeNull();
    expect(armedForces?.exposed_tasks).toBeNull();
    expect(legislators?.exposed_tasks).toBe('0');
  });
});

describe('reconciliation across all 28 territories & shared catalogs', () => {
  const built = buildVerifiedData();

  it('passes exact 27-country sums, EU-27 headline, Spain figures, and Eurostat EL for Greece', () => {
    const { territories, euSummary, manifest } = built;
    const eu = territories.find((t) => t.geo === 'EU27_2020');
    const members = territories.filter((t) => !t.isEu);
    const spain = territories.find((t) => t.geo === 'ES');
    const greece = territories.find((t) => t.geo === 'EL');

    expect(eu).toBeDefined();
    expect(members).toHaveLength(27);
    expect(greece?.slug).toBe('el');
    expect(territories.find((t) => t.geo === 'GR')).toBeUndefined();

    const sumIncluded = members.reduce((acc, m) => acc + m.opening.includedEmployees, 0);
    const sumExposed = members.reduce((acc, m) => acc + m.exposure.exposedEmployees, 0);
    const sumContrib = members.reduce((acc, m) => acc + m.acrossEurope.euContributionPct, 0);

    expect(sumIncluded).toBe(138_192_008);
    expect(eu?.opening.includedEmployees).toBe(138_192_008);
    expect(Math.abs(sumExposed - 15_629_742.964485087)).toBeLessThan(0.01);
    expect(Math.abs((eu?.exposure.exposedEmployees ?? 0) - sumExposed)).toBeLessThan(0.01);
    expect(eu?.exposure.exposureSharePct.toFixed(2)).toBe('11.31');
    expect(Math.abs(sumContrib - 100)).toBeLessThan(1e-6);

    expect(spain?.exposure.exposureSharePct.toFixed(2)).toBe('10.65');
    expect(Math.abs((spain?.exposure.exposedEmployees ?? 0) - 1_477_525.7503172336)).toBeLessThan(
      0.01,
    );
    expect(spain?.acrossEurope.shareRank).toBe(14);
    expect(spain?.acrossEurope.countRank).toBe(4);

    expect(euSummary.memberStateRankings).toHaveLength(27);
    expect(euSummary.headline.topThreeCodes).toEqual(['DE', 'FR', 'IT']);
    expect(euSummary.headline.topThreeContributionPct.toFixed(2)).toBe('52.79');
    expect(manifest.denylistVerifiedClean).toBe(true);
  });

  it('passes Ch. 01 businesses, Ch. 02 ISCO 2512 tasks, Ch. 03 breakdowns, and Ch. 04 sectoral gap across all 28 territories', () => {
    const { territories, occupationsCatalog } = built;
    const eu = territories.find((t) => t.geo === 'EU27_2020')!;
    const spain = territories.find((t) => t.geo === 'ES')!;
    const portugal = territories.find((t) => t.geo === 'PT')!;
    const ireland = territories.find((t) => t.geo === 'IE')!;
    const latvia = territories.find((t) => t.geo === 'LV')!;

    // Ch. 01 EU Manufacturing 6.42% enterprises -> 18.21% people employed; PT missing B/C, IE missing B/D
    const euMfg = eu.businesses.sections.find((s) => s.nace === 'C')!;
    expect(euMfg.shareOfEnterprisesPct?.toFixed(2)).toBe('6.42');
    expect(euMfg.shareOfPeopleEmployedPct?.toFixed(2)).toBe('18.21');
    expect(portugal.opening.missingSections).toBe('Portugal (B, C)');
    expect(portugal.businesses.sections.find((s) => s.nace === 'C')?.missing).toBe(true);
    // The employee series is missing in C. Both firm and people counts exist in SBS.
    expect(portugal.businesses.spotlightNaceCodes).toContain('C');
    const ptManufacturing = portugal.businesses.sections.find(s => s.nace === 'C')!;
    expect(ptManufacturing.includedEmployees).toBeNull();
    expect(ptManufacturing.peopleEmployed).toBeGreaterThan(0);
    expect(ptManufacturing.enterprises).toBeGreaterThan(0);
    expect(ireland.opening.missingSections).toBe('Ireland (B, D)');

    // Ch. 02 occupations catalog: 436 ISCO (427 direct + 6 inherited + 3 unscored) & 8 grounded tasks for each Ch. 02 example
    expect(occupationsCatalog.counts.totalUnitGroups).toBe(436);
    expect(occupationsCatalog.counts.directScored).toBe(427);
    expect(occupationsCatalog.counts.inheritedScored).toBe(6);
    expect(occupationsCatalog.counts.unscoredArmedForces).toBe(3);
    expect(occupationsCatalog.counts.highExposureCentral).toBe(32);
    expect(
      occupationsCatalog.illustrativeOccupations.map((d) => [
        d.code,
        d.tasks.length,
        d.tasks.filter((t) => t.passesThreshold).length,
        d.exposureScore2027.toFixed(2),
      ]),
    ).toEqual([
      ['4110', 8, 7, '65.58'],
      ['2512', 8, 6, '62.01'],
    ]);

    // Across ALL 28 territories
    for (const t of territories) {
      expect(t.businesses.sections).toHaveLength(17);
      expect(t.exposure.sensitivityCases).toHaveLength(9);

      const occSum = t.exposure.byOccupation.reduce((acc, o) => acc + o.exposedEmployees, 0);
      expect(Math.abs(occSum - t.exposure.exposedEmployees)).toBeLessThan(0.05);

      const secIncSum = t.exposure.bySector.reduce((acc, s) => acc + (s.includedEmployees ?? 0), 0);
      const secExpSum = t.exposure.bySector.reduce((acc, s) => acc + s.exposedEmployees, 0);
      expect(Math.abs(secIncSum - t.opening.includedEmployees)).toBeLessThan(0.5);
      expect(Math.abs(secExpSum - t.exposure.exposedEmployees)).toBeLessThan(0.05);

      if (!t.isEu) {
        const decomp = t.acrossEurope.sectoralGapDecomposition;
        expect(decomp.topThree).toHaveLength(3);
        expect(Math.abs(decomp.netGapPp - t.acrossEurope.euGapPp)).toBeLessThan(1e-6);
      }
    }

    // Spain Ch. 04D top 3 sectoral gap exact match (Mfg -0.46, ICT -0.43, Admin +0.26, net -0.66)
    const esTop3 = spain.acrossEurope.sectoralGapDecomposition.topThree;
    expect(esTop3.map((x) => x.nace)).toEqual(['C', 'J', 'N']);
    expect(esTop3[0]!.contributionPp.toFixed(2)).toBe('-0.46');
    expect(esTop3[1]!.contributionPp.toFixed(2)).toBe('-0.43');
    expect(esTop3[2]!.contributionPp.toFixed(2)).toBe('0.26');
    expect(spain.acrossEurope.sectoralGapDecomposition.netGapPp.toFixed(2)).toBe('-0.66');

    // Edge-case flags: LV 23rd/23rd. No two countries tie at two decimals and none is within 0.10 pp of the EU.
    for (const t of territories) {
      expect(t.acrossEurope.shareTiePeers, t.geo).toEqual([]);
      expect(t.acrossEurope.isNearEuBenchmark, t.geo).toBe(false);
    }
    expect(latvia.acrossEurope.isSameShareAndCountRank).toBe(true);
    expect(latvia.acrossEurope.shareRank).toBe(23);
    expect(latvia.acrossEurope.countRank).toBe(23);
  });

  it('passes Ch. 05 Pay Reconciliation Gate and Ch. 06 observed/baseline-only contracts', () => {
    const { territories } = built;
    const eu = territories.find((t) => t.geo === 'EU27_2020')!;
    const spain = territories.find((t) => t.geo === 'ES')!;
    const members = territories.filter((t) => !t.isEu);

    let sumExcluded = 0;
    for (const t of territories) {
      const gate = t.payAndProtection.payGate;
      expect(gate.status).toBe('reconciled_2025_valued');
      expect(gate.priceYear).toBe(2025);
      expect(gate.perValuedWorker2025Eur).not.toBeNull();
      const pw = gate.perValuedWorker2025Eur!;
      expect(
        Math.abs(pw.gross - (pw.netTakeHome + pw.incomeTax + pw.employeeContributions)),
      ).toBeLessThan(1e-6);
      if (!t.isEu) {
        sumExcluded += gate.excludedUnvaluedEmployees;
      }
    }

    // ISCO 5244 exclusion in EL, CY, LV summing to 5,702.17
    expect(Math.abs(sumExcluded - 5_702.1747121)).toBeLessThan(0.05);
    expect(eu.payAndProtection.payGate.excludedIscoCodes).toEqual(['5244']);
    expect(spain.payAndProtection.payGate.hasUnvaluedExclusion).toBe(false);

    // Ch. 05C & 05D: 38% EU / 37% ES short-term benefit coverage + exactly 10 countries in 2024 recipient set
    expect(eu.payAndProtection.shortTermBenefitCoveragePct2025).toBe(38);
    expect(spain.payAndProtection.shortTermBenefitCoveragePct2025).toBe(37);
    expect(
      members.filter((m) => m.payAndProtection.beneficiaries2024.availableInTenCountrySet),
    ).toHaveLength(10);

    // Ch. 06: EU-27 EBA null (no fabricated EU average), EU-SILC arrears, AMECO 2027 baselines
    expect(eu.householdsAndFinances.ebaMortgageNplBaselinePct).toBeNull();
    expect(eu.householdsAndFinances.housingArrearsPct2025).toBe(3);
    expect(spain.householdsAndFinances.housingArrearsPct2025).toBe(5.2);
    expect(eu.householdsAndFinances.forecastGrossDebtPctGdp2027?.toFixed(2)).toBe('84.74');
    expect(eu.householdsAndFinances.forecastPublicBalancePctGdp2027?.toFixed(2)).toBe('-3.70');
  });
});

describe('Generated JSON outputs — denylist, shared assets, and <= 80 KB gz budget', () => {
  it('verifies shared Atlas geometry (27 EU paths incl. EL), Sources catalog, and Occupations catalog on disk', () => {
    const atlas = JSON.parse(
      fs.readFileSync(path.join(SHARED_GENERATED_DIR, 'atlas-geometry.json'), 'utf8'),
    ) as AtlasGeometry;
    const sources = JSON.parse(
      fs.readFileSync(path.join(SHARED_GENERATED_DIR, 'sources.json'), 'utf8'),
    ) as SourcesCatalog;
    const occs = JSON.parse(
      fs.readFileSync(path.join(SHARED_GENERATED_DIR, 'occupations.json'), 'utf8'),
    ) as OccupationsCatalog;

    expect(atlas.viewBox).toBe('0 0 560 524');
    expect(Object.keys(atlas.memberStates)).toHaveLength(27);
    expect(atlas.memberStates.EL).toBeTruthy();
    expect(atlas.memberStates.GR).toBeUndefined();
    expect(sources.methods).toHaveLength(10);
    expect(sources.sourceModules).toHaveLength(7);
    expect(occs.unitGroups).toHaveLength(436);
  });

  it('guarantees zero banned simulation keys across EVERY generated JSON file and enforces <= 80 KB gz per territory', () => {
    const territoryFiles = fs
      .readdirSync(TERRITORIES_GENERATED_DIR)
      .filter((f) => f.endsWith('.json'));
    expect(territoryFiles).toHaveLength(28);

    const allJsonPaths = [
      path.join(GENERATED_DIR, 'eu-summary.json'),
      path.join(GENERATED_DIR, 'manifest.json'),
      path.join(SHARED_GENERATED_DIR, 'occupations.json'),
      path.join(SHARED_GENERATED_DIR, 'sources.json'),
      path.join(SHARED_GENERATED_DIR, 'atlas-geometry.json'),
      ...territoryFiles.map((f) => path.join(TERRITORIES_GENERATED_DIR, f)),
    ];

    for (const fullPath of allJsonPaths) {
      const rawBuf = fs.readFileSync(fullPath);
      const rawText = rawBuf.toString('utf8');
      const parsed = JSON.parse(rawText) as unknown;

      const hits = findBannedKeys(parsed, path.basename(fullPath));
      expect(hits, `Banned simulation keys found in ${fullPath}`).toEqual([]);

      for (const banned of BANNED_SIMULATION_KEYS) {
        expect(rawText.includes(`"${banned}"`), `Raw key "${banned}" leaked in ${fullPath}`).toBe(
          false,
        );
      }

      if (fullPath.startsWith(TERRITORIES_GENERATED_DIR)) {
        const gzBytes = zlib.gzipSync(rawBuf, { level: 9 }).length;
        expect(
          gzBytes,
          `${path.basename(fullPath)} gzipped size ${gzBytes} B exceeds 80 KB cap`,
        ).toBeLessThanOrEqual(MAX_TERRITORY_GZ_BYTES);
        const bundle = parsed as TerritoryBundle;
        expect(bundle.slug).toBe(path.basename(fullPath, '.json'));
      }
    }
  });
});
