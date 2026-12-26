import { describe, expect, it } from 'vitest';
import {
  PERSISTENT_EXPOSURE_DISCLAIMER,
  SECTORAL_GAP_NON_CAUSAL_NOTE,
  TASK_VS_HOURS_DISCLAIMER,
  buildPayGateFallbackCopy,
  buildReportScript,
  countMainReadingWords,
  extractMainReadingText,
  formatNetworkErrorFallback,
  type ReportScript,
} from '../src/content/report-script';
import {
  getAllTerritories,
  getEuSummary,
  getOccupationsCatalog,
  getSourcesCatalog,
  getTerritoryBySlug,
} from '../src/lib/territories';
import type { TerritoryBundle } from '../src/lib/types';

function collectAllStrings(value: unknown, trail: string[] = []): Array<{ path: string; text: string }> {
  if (typeof value === 'string') {
    return [{ path: trail.join('.'), text: value }];
  }
  if (Array.isArray(value)) {
    return value.flatMap((item, idx) => collectAllStrings(item, [...trail, `[${idx}]`]));
  }
  if (value && typeof value === 'object') {
    return Object.entries(value as Record<string, unknown>).flatMap(([key, val]) =>
      collectAllStrings(val, [...trail, key]),
    );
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

const FORBIDDEN_SIMULATION_AND_PREDICTION_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  { label: 'dismissals', regex: /\bdismissals?\b/i },
  { label: 'layoffs', regex: /\blay-?offs?\b/i },
  { label: 'job destruction', regex: /\bjob\s+destruction\b|\bdestroy(?:s|ed|ing)?\s+jobs?\b/i },
  { label: 'jobs doomed', regex: /\bjobs?\s+doomed\b/i },
  { label: 'AI will cause', regex: /\bAI\s+will\s+cause\b/i },
  { label: 'will lose/disappear jobs', regex: /\bwill\s+(?:lose|disappear|eliminate)\b/i },
  { label: 'predicts job losses', regex: /(?<!\bnot\s)\bpredicts?\s+job\s+loss(?:es)?\b/i },
  { label: 'stress-test shock', regex: /\bstress[\s-]test\b|\bshock\b/i },
  { label: 'simulated job losses', regex: /\bsimulated[\s_]job[\s_]losses\b/i },
  { label: 'additional unemployed', regex: /\badditional[\s_]unemployed\b/i },
  { label: 'revenue lost', regex: /\brevenue[\s_]lost\b/i },
  { label: 'npl_2027_pct', regex: /\bnpl_2027_pct\b/i },
  { label: 'household_income_loss', regex: /\bhousehold_income_loss\b/i },
];

const BAD_TOKEN_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  { label: 'undefined', regex: /\bundefined\b/ },
  { label: 'NaN', regex: /\bNaN\b/ },
  { label: 'null', regex: /\bnull\b/ },
  { label: 'uninterpolated placeholder', regex: /\{[^}]*\}/ },
];

describe('Editorial Script & Parametric Territory Bindings (All 28 Territories)', () => {
  const euSummary = getEuSummary();
  const sources = getSourcesCatalog();
  const occupations = getOccupationsCatalog();
  const allTerritories = getAllTerritories();
  const allScripts: ReportScript[] = allTerritories.map((territory) =>
    buildReportScript(territory, euSummary, sources, occupations),
  );

  it('builds scripts for all 28 territories (EU-27 + 27 member states)', () => {
    expect(allScripts).toHaveLength(28);
    expect(allScripts.some((s) => s.slug === 'eu-27')).toBe(true);
    expect(allScripts.some((s) => s.slug === 'es')).toBe(true);
    expect(allScripts.some((s) => s.slug === 'el')).toBe(true);
  });

  it('leads to chapter 01 by asking which employees the estimate covers', () => {
    const question = (slug: string) =>
      allScripts.find((s) => s.slug === slug)!.segments.keyFindings.transition;
    expect(question('eu-27')).toBe('Which employees in Europe do we count?');
    expect(question('es')).toBe('Which employees in Spain do we count?');
    expect(question('nl')).toBe('Which employees in the Netherlands do we count?');
  });

  it('preserves the substantive reading in all territories without a maximum word count', () => {
    for (const script of allScripts) {
      const words = countMainReadingWords(script);
      expect(words, `${script.geo} word count (${words}) must be >= 350`).toBeGreaterThanOrEqual(350);
      expect(Number.isFinite(words)).toBe(true);
    }
  });

  it('enforces 100% British English spelling across all 28 generated scripts and fallback copy', () => {
    for (const script of allScripts) {
      const strings = collectAllStrings(script);
      for (const { path, text } of strings) {
        for (const { label, regex } of US_SPELLING_PATTERNS) {
          expect(regex.test(text), `${script.geo}.${path} contains US spelling "${label}": ${text}`).toBe(
            false,
          );
        }
      }
      // Verify active British spellings appear in the reading flow
      const readingText = extractMainReadingText(script);
      expect(readingText).toContain('modelled');
      expect(script.segments.payAndProtection.safetyNetDivider).toContain('Labour');
    }
  });

  it('enforces strict anti-job-loss and anti-simulation wording across all 28 territories', () => {
    for (const script of allScripts) {
      const strings = collectAllStrings(script);
      for (const { path, text } of strings) {
        for (const { label, regex } of FORBIDDEN_SIMULATION_AND_PREDICTION_PATTERNS) {
          expect(
            regex.test(text),
            `${script.geo}.${path} contains forbidden predictive/simulation wording "${label}": ${text}`,
          ).toBe(false);
        }
      }
      // Required non-predictive disclaimers & unit-change announcements
      expect(script.segments.exposure.persistentDisclaimer).toBe(PERSISTENT_EXPOSURE_DISCLAIMER);
      expect(script.segments.peopleAndTasks.taskVsHoursDisclaimer).toBe(TASK_VS_HOURS_DISCLAIMER);
      expect(script.segments.businesses.unitChangeAnnouncement).toContain('Unit change:');
      expect(script.segments.payAndProtection.unitChangeAnnouncement).toContain('Annual pay per employee · 2025 euros');
    }
  });

  it('contains zero undefined, NaN, null, or uninterpolated {...} tokens across all 28 scripts', () => {
    for (const script of allScripts) {
      const strings = collectAllStrings(script);
      for (const { path, text } of strings) {
        for (const { label, regex } of BAD_TOKEN_PATTERNS) {
          expect(
            regex.test(text),
            `${script.geo}.${path} contains bad token "${label}": ${text}`,
          ).toBe(false);
        }
      }
    }
  });

  it('binds exact verified Spain figures, ranks, tie note, and caveats', () => {
    const spain = getTerritoryBySlug('es')!;
    const script = buildReportScript(spain, euSummary, sources, occupations);
    const fullText = extractMainReadingText(script);

    expect(fullText).toContain('3.52m');
    expect(fullText).toContain('16.25m');
    expect(fullText).toContain('13.87m');
    expect(fullText).toContain('10.65%');
    expect(fullText).toContain('1.48m');
    expect(fullText).toContain('14th');
    expect(fullText).toContain('4th');
    expect(fullText).toContain('9.45%');
    expect(fullText).toContain(SECTORAL_GAP_NON_CAUSAL_NOTE);
    expect(script.segments.acrossEurope.tieNote).toBeNull();
    expect(script.segments.payAndProtection.safetyNetContext).toContain('37%');
    expect(script.segments.householdsAndFinances.headline).toContain('5.2%');
    expect(script.segments.householdsAndFinances.homeLoanNote).toContain('28.1%');
    expect(script.ui.networkErrorFallback).toBe("We couldn't load Spain. Try again.");
    expect(formatNetworkErrorFallback('Spain')).toBe("We couldn't load Spain. Try again.");
  });

  it('binds exact verified EU-27 figures, top-3 share, ISCO 5244, and EBA null caveat', () => {
    const eu = getTerritoryBySlug('eu-27')!;
    const script = buildReportScript(eu, euSummary, sources, occupations);
    const fullText = extractMainReadingText(script);

    expect(fullText).toContain('33.98m');
    expect(fullText).toContain('164.52m');
    expect(fullText).toContain('138.93m');
    expect(fullText).toContain('15.63m');
    expect(fullText).toContain('11.31%');
    expect(fullText).toContain('52.79%');
    expect(fullText).toContain('38%');
    expect(fullText).toContain('3.0%');
    expect(fullText).toContain('84.74%');
    expect(fullText).toContain('−3.70%');
    expect(fullText).toContain('24.8% of people lived in a home owned with a loan');
    expect(fullText).toContain('ISCO 5244');
    expect(fullText).toContain('mining and energy supply in Ireland');
    expect(fullText).toContain('mining and manufacturing in Portugal');
    expect(fullText).toContain('740,798');
    expect(script.segments.closing.actions[0]).toBe('Choose a country');
  });

  it('handles every mandatory country edge case (PT, IE, LU, EL, CY, LV, HR, EE, NL)', () => {
    // Portugal & Ireland missing sections + deferred sectoral attribution
    for (const [slug, expectedMissing, employees] of [
      ['pt', 'mining and manufacturing', '724,630'],
      ['ie', 'mining and energy supply', '16,170'],
    ] as const) {
      const bundle = getTerritoryBySlug(slug)!;
      const script = buildReportScript(bundle, euSummary, sources, occupations);
      const text = extractMainReadingText(script);
      expect(text).toContain(expectedMissing);
      for (const section of [script.segments.keyFindings, script.segments.exposure]) {
        expect(section.coverageGapNote).toContain(expectedMissing);
        expect(section.coverageGapNote).toContain(employees);
      }
      expect(script.segments.acrossEurope.sectoralGapNote).toContain('cannot break down the gap');
      expect(script.segments.acrossEurope.sectoralGapNote).toContain('do not treat them as zero');
    }

    // Luxembourg workplace vs residence scope
    const lu = getTerritoryBySlug('lu')!;
    const luScript = buildReportScript(lu, euSummary, sources, occupations);
    const luText = extractMainReadingText(luScript);
    expect(luText).toContain('1st');
    expect(luText).toContain('24th');
    expect(luText.toLowerCase()).toContain('cross-border');
    expect(luText.toLowerCase()).toContain('workplace');
    expect(luText.toLowerCase()).toContain('resident');

    // Greece (EL), Cyprus (CY), Latvia (LV) ISCO 5244 unvalued worker caveat
    for (const slug of ['el', 'cy', 'lv'] as const) {
      const bundle = getTerritoryBySlug(slug)!;
      const script = buildReportScript(bundle, euSummary, sources, occupations);
      expect(script.segments.payAndProtection.caveatNotes.join(' ')).toContain('ISCO 5244');
      expect(script.segments.payAndProtection.caveatNotes.join(' ')).toContain('contact centre');
      expect(script.segments.payAndProtection.caveatNotes.join(' ')).toContain('leave them out of the pay average');
    }

    // Latvia 23rd / 23rd identical rank label
    const lv = getTerritoryBySlug('lv')!;
    const lvScript = buildReportScript(lv, euSummary, sources, occupations);
    expect(lvScript.segments.acrossEurope.sameRankLabel).toBe('Same rank under both measures');
    expect(lvScript.segments.acrossEurope.headline).toContain('23rd');
    expect(lvScript.segments.acrossEurope.headline.toLowerCase()).toContain('same rank under both measures');

    // Two countries that show the same rate. None do in this edition, so Croatia is moved next to Spain.
    const hr = getTerritoryBySlug('hr')!;
    const spainRate = getTerritoryBySlug('es')!.acrossEurope.exposureSharePct;
    const tied: TerritoryBundle = {
      ...hr,
      acrossEurope: {
        ...hr.acrossEurope,
        exposureSharePct: spainRate - 0.001,
        shareTiePeers: [{ geo: 'ES', name: 'Spain', exposureSharePct: spainRate, shareRank: 14 }],
      },
    };
    const tieNote = buildReportScript(tied, euSummary, sources, occupations).segments.acrossEurope
      .tieNote;
    expect(tieNote).toContain('10.652%');
    expect(tieNote).toContain('10.653%');
    expect(tieNote).toContain('Spain');

    // Under 0.10 pp from the EU. No country is in this edition, so the Netherlands is moved there.
    const base = getTerritoryBySlug('nl')!;
    const nl: TerritoryBundle = {
      ...base,
      acrossEurope: { ...base.acrossEurope, isNearEuBenchmark: true },
    };

    // The Netherlands takes an article in every sentence of the main reading.
    const nlText = extractMainReadingText(buildReportScript(nl, euSummary, sources, occupations));
    expect(nlText).toContain('The Netherlands sits close to the EU share');
    expect(nlText).toContain('the Netherlands’ business economy');
    expect(nlText).not.toMatch(/Netherlands’s|(?<![Tt]he )Netherlands/);

    // Partial sector coverage is stated beside both national ranks.
    const coverage = { ie: 'mining and energy supply', pt: 'mining and manufacturing' } as const;
    for (const [slug, sectors] of Object.entries(coverage)) {
      const s = buildReportScript(getTerritoryBySlug(slug)!, euSummary, sources, occupations);
      expect(s.segments.acrossEurope.rankCoverageNote).toContain(sectors);
      expect(s.segments.keyFindings.rankCoverageNote).toBe(s.segments.acrossEurope.rankCoverageNote);
    }
    for (const slug of ['es', 'eu-27']) {
      const s = buildReportScript(getTerritoryBySlug(slug)!, euSummary, sources, occupations);
      expect(s.segments.acrossEurope.rankCoverageNote).toBeNull();
    }
  });

  it('produces clean British English Ch. 05A pay-gate fallback copy for reference_only and deferred_to_protection', () => {
    const spain = getTerritoryBySlug('es')!;

    const refOnlyBundle: TerritoryBundle = {
      ...spain,
      payAndProtection: {
        ...spain.payAndProtection,
        payGate: {
          ...spain.payAndProtection.payGate,
          status: 'reference_only',
          perValuedWorker2025Eur: null,
        },
      },
    };
    const refScript = buildReportScript(refOnlyBundle, euSummary, sources, occupations);
    expect(refScript.segments.payAndProtection.payGateStatus).toBe('reference_only');
    expect(refScript.segments.payAndProtection.body).toContain('published average annual wage');
    expect(refScript.segments.payAndProtection.body).toContain('€30,192');
    expect(buildPayGateFallbackCopy(refOnlyBundle)).toBe(refScript.segments.payAndProtection.body);

    const deferredBundle: TerritoryBundle = {
      ...spain,
      payAndProtection: {
        ...spain.payAndProtection,
        payGate: {
          ...spain.payAndProtection.payGate,
          status: 'deferred_to_protection',
          perValuedWorker2025Eur: null,
        },
      },
    };
    const deferredScript = buildReportScript(deferredBundle, euSummary, sources, occupations);
    expect(deferredScript.segments.payAndProtection.payGateStatus).toBe('deferred_to_protection');
    expect(deferredScript.segments.payAndProtection.body).toContain('support for people out of work');
    expect(deferredScript.segments.payAndProtection.safetyNetContext).toContain('37%');

    for (const text of [refScript.segments.payAndProtection.body, deferredScript.segments.payAndProtection.body]) {
      for (const { regex } of US_SPELLING_PATTERNS) {
        expect(regex.test(text)).toBe(false);
      }
      for (const { regex } of FORBIDDEN_SIMULATION_AND_PREDICTION_PATTERNS) {
        expect(regex.test(text)).toBe(false);
      }
    }
  });

  it('exposes complete EvidencePanel labels and UI copy in British English', () => {
    const spain = getTerritoryBySlug('es')!;
    const script = buildReportScript(spain, euSummary, sources, occupations);

    expect(script.ui.evidencePanel.openCalculated).toBe('How we calculated this');
    expect(script.ui.evidencePanel.openObserved).toBe('About this figure');
    expect(script.ui.evidencePanel.tabs).toEqual({
      overview: 'Overview',
      calculation: 'Calculation',
      definition: 'Definition',
      parameters: 'Parameters',
      dataAndSources: 'Data & sources',
    });
    expect(script.ui.evidencePanel.actions.downloadCsv).toBe('Download CSV');
    expect(script.ui.evidencePanel.actions.linkCopied).toBe('Link copied');
  });
});
