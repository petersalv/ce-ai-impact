import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { SECURITY_TXT_LIFETIME_DAYS, buildSecurityTxt } from '../integrations/security-txt.mjs';
import { WEB_ROOT } from '../scripts/build-data.ts';
import { buildReportScript } from '../src/content/report-script.ts';
import { serializeCsv } from '../src/lib/csv-export.ts';
import { EXPOSURE_CSV_PATH, exposureByCountryDataset } from '../src/lib/exposure-by-country.ts';
import { buildLlmsFullText } from '../src/lib/llms-full.ts';
import { buildLlmsIntro, buildLlmsText } from '../src/lib/llms.ts';
import { DATASET_NAME, datasetSchema, reportSchema } from '../src/lib/structured-data.ts';
import {
  getAllTerritories,
  getEuSummary,
  getEuTerritory,
  getMemberStatesByName,
  getOccupationsCatalog,
  getSourcesCatalog,
} from '../src/lib/territories.ts';

const site = new URL('https://example.org');
const licence = { name: 'Test licence', url: 'https://example.org/licence/' };

describe('Search and AI discovery files', () => {
  const summary = getEuSummary();
  const reports = [getEuTerritory(), ...getMemberStatesByName()].map((territory) => ({
    territory,
    script: buildReportScript(territory, summary, getSourcesCatalog(), getOccupationsCatalog()),
  }));

  it('repeats the main reading of all 28 reports in llms-full.txt', () => {
    const text = buildLlmsFullText(summary, reports, site);
    expect(reports).toHaveLength(28);
    expect(text.startsWith('# AI & Work in Europe\n\n> ')).toBe(true);
    expect(text).toContain('A shorter map of the site is at https://example.org/llms.txt.');
    for (const { territory, script } of reports) {
      expect(text).toContain(`Report: https://example.org/report/${territory.slug}/`);
      expect(text).toContain(script.segments.exposure.body);
      for (const line of script.segments.closing.takeaways) expect(text).toContain(`- ${line}`);
    }
    // One heading per report, then the charts to share.
    expect(text.match(/^## /gm)).toHaveLength(29);
    expect(text.match(/It does not predict job losses\./g)!.length).toBeGreaterThan(28);
    expect(text).not.toMatch(/undefined|NaN|null|\[object/);
  });

  it('points llms.txt to the full text', () => {
    const territories = getAllTerritories();
    const text = buildLlmsText(
      summary,
      territories.find((t) => t.isEu)!,
      territories.filter((t) => !t.isEu),
      site,
    );
    expect(text).toContain('(https://example.org/llms-full.txt)');
  });

  it('links each report to the dataset and adds a licence only once one is chosen', () => {
    const spain = getAllTerritories().find((t) => t.slug === 'es')!;
    const node = reportSchema(spain, 'Headline', site, null, undefined, null);
    expect(node.isBasedOn).toEqual({
      '@type': 'CreativeWork',
      name: DATASET_NAME,
      url: 'https://example.org/project/data-and-sources/',
    });
    expect(node).not.toHaveProperty('license');
    const dataset = datasetSchema('Text.', [], site, null, null);
    expect(dataset.name).toBe(DATASET_NAME);
    expect(dataset).not.toHaveProperty('license');

    const licensed = reportSchema(spain, 'Headline', site, null, undefined, licence);
    expect(licensed.license).toBe(licence.url);
    expect(datasetSchema('Text.', [], site, null, licence).license).toBe(licence.url);
  });

  it('offers the results of the EU-27 and its 27 countries as one CSV', () => {
    const territories = [getEuTerritory(), ...getMemberStatesByName()];
    const dataset = exposureByCountryDataset(territories, summary, getSourcesCatalog());
    expect(dataset.rows).toHaveLength(28);
    const [eu, ...countries] = dataset.rows;
    const sum = (key: string) => countries.reduce((total, row) => total + Number(row[key]), 0);
    expect(Math.abs(sum('exposed_employees') - Number(eu!.exposed_employees))).toBeLessThan(28);
    expect(sum('eu_contribution_pct')).toBeCloseTo(100, 0);
    for (const [i, t] of territories.entries()) {
      expect(dataset.rows[i]!.exposure_share_pct).toBe(Number(t.exposure.exposureSharePct.toFixed(2)));
    }
    expect(serializeCsv(dataset)).toContain('not a forecast of job losses');
    expect(datasetSchema('Text.', [], site, null).distribution).toEqual([
      expect.objectContaining({ contentUrl: `https://example.org${EXPOSURE_CSV_PATH}` }),
    ]);
    expect(buildLlmsText(summary, territories[0]!, territories.slice(1), site)).toContain(EXPOSURE_CSV_PATH);
  });

  it('names the paper on Zenodo as a preprint, never as peer-reviewed work', () => {
    const territories = [getEuTerritory(), ...getMemberStatesByName()];
    expect(datasetSchema('Text.', [], site, null).citation).toEqual(
      expect.objectContaining({
        url: 'https://doi.org/10.5281/zenodo.25650962',
        creativeWorkStatus: 'Preprint, not peer reviewed',
      }),
    );
    expect(buildLlmsText(summary, territories[0]!, territories.slice(1), site)).toMatch(
      /\[Preprint on Zenodo\]\(https:\/\/doi\.org\/10\.5281\/zenodo\.25650962\): .* Not peer reviewed\./,
    );
  });

  it('describes the study as the only dataset, as Google requires', () => {
    const spain = getAllTerritories().find((t) => t.slug === 'es')!;
    const sources = [{ title: 'Source', organisation: 'Eurostat', url: 'https://example.org/source/' }];
    const datasets = (node: unknown) => JSON.stringify(node).match(/"@type":"Dataset"/g) ?? [];
    expect(datasets(reportSchema(spain, 'Headline', site, null))).toHaveLength(0);
    expect(datasets(datasetSchema('Text.', sources, site, null))).toHaveLength(1);
  });

  it('publishes the text and figures under the CC BY 4.0 the author chose', () => {
    const ccBy = 'https://creativecommons.org/licenses/by/4.0/';
    const spain = getAllTerritories().find((t) => t.slug === 'es')!;
    expect(reportSchema(spain, 'Headline', site, null).license).toBe(ccBy);
    expect(datasetSchema('Text.', [], site, null).license).toBe(ccBy);
    const intro = buildLlmsIntro(summary).join('\n');
    expect(intro).toContain(`Text and figures are published under CC BY 4.0 (${ccBy}).`);
    expect(buildLlmsIntro(summary, null).join('\n')).not.toContain('CC BY');
  });

  it('writes a security.txt that expires within a year of the build', () => {
    const now = new Date('2026-12-20T23:30:00Z');
    const text = buildSecurityTxt({ email: 'someone@example.org', site, now });
    expect(text).toBe(
      [
        'Contact: mailto:someone@example.org',
        'Expires: 2027-12-19T00:00:00.000Z',
        'Preferred-Languages: en, es',
        'Canonical: https://example.org/.well-known/security.txt',
        '',
      ].join('\n'),
    );
    expect(SECURITY_TXT_LIFETIME_DAYS).toBeLessThan(365);
    const local = buildSecurityTxt({ email: 'someone@example.org', site: undefined, now });
    expect(local).not.toContain('Canonical');
  });

  it('redirects to the trailing slash and caches the hashed assets for a year on Vercel', () => {
    const config = JSON.parse(fs.readFileSync(path.join(WEB_ROOT, 'vercel.json'), 'utf8'));
    expect(config.trailingSlash).toBe(true);
    const rule = (source: string) =>
      config.headers.find((h: { source: string }) => h.source === source)?.headers;
    expect(rule('/_astro/(.*)')).toEqual([
      { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
    ]);
    // Only the site itself may show its pages in a frame.
    expect(rule('/(.*)')).toContainEqual({ key: 'X-Frame-Options', value: 'SAMEORIGIN' });
  });
});
