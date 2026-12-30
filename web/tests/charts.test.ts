import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { lastChange, sitemapMedia } from '../integrations/discovery.mjs';
import { WEB_ROOT } from '../scripts/build-data.ts';
import { AUTHOR_PROFILE } from '../src/content/author.ts';
import {
  CHARTS_PUBLISHED,
  SCORE_BANDS,
  chartJobs,
  exposedOccupations,
  getShareCharts,
  testedOccupations,
} from '../src/content/charts.ts';
import { cushionRows } from '../src/content/stress-test.ts';
import { exerciseFor } from '../src/lib/fixed.ts';
import { buildLlmsFullText } from '../src/lib/llms-full.ts';
import { buildLlmsText } from '../src/lib/llms.ts';
import { EDITION_DISPLAY_DATE } from '../src/lib/site.ts';
import { chartSchema, serialiseJsonLd } from '../src/lib/structured-data.ts';
import { getEuSummary, getEuTerritory, getMemberStatesByName } from '../src/lib/territories.ts';

const site = new URL('https://example.org');
const charts = getShareCharts();
const drawn = JSON.parse(
  fs.readFileSync(path.join(WEB_ROOT, 'docs/brand/charts/data.json'), 'utf8'),
) as {
  edition: string;
  bins: Record<string, number>;
  net: Record<string, number>;
  jobs: [code: number, people: number][];
  education: { people: number; base: number; stress: number }[];
  countries: Record<string, number>;
  sectors: Record<string, number>;
  cases: number[];
  core: number;
};

/** Width and height in the header of a GIF or a WebP, or in the frame header of a baseline JPEG. */
function imageSize(file: string): [number, number] {
  const bytes = fs.readFileSync(file);
  if (file.endsWith('.gif')) return [bytes.readUInt16LE(6), bytes.readUInt16LE(8)];
  if (file.endsWith('.webp')) return [bytes.readUInt16LE(26), bytes.readUInt16LE(28)];
  for (let i = 2; i < bytes.length; i += 2 + bytes.readUInt16BE(i + 2))
    if (bytes[i + 1] === 0xc0) return [bytes.readUInt16BE(i + 7), bytes.readUInt16BE(i + 5)];
  throw new Error(`No size in ${file}`);
}

describe('Charts to share', () => {
  it('draws the figures of this edition', () => {
    const eu = getEuTerritory();
    const { exposure } = eu;
    const x = exerciseFor(eu);
    expect(drawn.edition).toBe(EDITION_DISPLAY_DATE);

    // 1 · 15.6 million, 1 in 9, 433 occupations, 6.7m without a score; one band is 4 points wide.
    const above = (from: number) =>
      Object.entries(drawn.bins).reduce((sum, [b, n]) => sum + (Number(b) >= from ? n : 0), 0);
    const bands = [1, 5, 10, 15].map((from, i, all) => above(from) - above(all[i + 1] ?? 99));
    expect(SCORE_BANDS.map((band) => band.employees)).toEqual(bands);
    expect(Math.abs(above(15) / exposure.exposedEmployees - 1)).toBeLessThan(0.0001);
    expect((exposure.exposedEmployees / 1e6).toFixed(1)).toBe('15.6');
    expect(Math.round(exposure.includedEmployees / exposure.exposedEmployees)).toBe(9);
    expect(((exposure.includedEmployees - above(0)) / 1e6).toFixed(1)).toBe('6.7');
    const { directScored, inheritedScored } = getEuSummary().iscoCoverage;
    expect(directScored + inheritedScored).toBe(433);

    // 2 · 32 occupations; three of them hold 32%, 10% and 9%, and 51% together.
    const jobs = exposedOccupations();
    const total = jobs.reduce((sum, job) => sum + job.people, 0);
    const share = (n: number) => Math.round((n / total) * 100);
    expect(Math.abs(total - exposure.exposedEmployees)).toBeLessThan(1);
    expect(drawn.jobs).toEqual(jobs.map((job) => [Number(job.code), Math.round(job.people)]));
    expect(jobs).toHaveLength(getEuSummary().centralCase.highExposureOccupationCount);
    expect(jobs).toHaveLength(32);
    expect(jobs.slice(0, 3).map((job) => [job.code, share(job.people)])).toEqual([
      ['4110', 32],
      ['2512', 10],
      ['4311', 9],
    ]);
    expect(share(jobs.slice(0, 3).reduce((sum, job) => sum + job.people, 0))).toBe(51);

    // 3 · 27 countries from 7% to 15%, and industries from 52% to 3%.
    const states = getMemberStatesByName();
    expect(drawn.countries).toEqual(
      Object.fromEntries(states.map((t) => [t.geo, t.exposure.exposureSharePct])),
    );
    expect(drawn.sectors).toEqual(
      Object.fromEntries(exposure.bySector.map((row) => [row.nace, row.sectorExposureRatePct])),
    );
    const shares = Object.values(drawn.countries);
    expect([Math.min(...shares), Math.max(...shares)].map(Math.round)).toEqual([7, 15]);
    expect([drawn.countries.LT, drawn.countries.LU]).toEqual([
      Math.min(...shares),
      Math.max(...shares),
    ]);
    expect([drawn.sectors.K, drawn.sectors.I].map((rate) => Math.round(rate!))).toEqual([52, 3]);
    expect(drawn.sectors.K).toBe(Math.max(...Object.values(drawn.sectors)));

    // 4 · Tasks lit on each row.
    expect(chartJobs().map((job) => `${job.exposed}/${job.total}`)).toEqual([
      '5/5',
      '7/8',
      '6/8',
      '7/10',
      '4/8',
      '2/5',
      '1/10',
      '0/8',
      '0/10',
    ]);

    // 5 · The nine tests, and 4.5 million in the 13 occupations that pass them all.
    expect(drawn.cases).toEqual(
      exposure.sensitivityCases.map((row) => Math.round(row.exposedEmployees)),
    );
    const always = testedOccupations().filter((row) => row.cases === 9);
    expect(always).toHaveLength(13);
    expect(always.slice(0, 4).map((row) => row.code)).toEqual(['4311', '4312', '2513', '4211']);
    expect(Math.round(always.reduce((sum, row) => sum + row.people, 0))).toBe(drawn.core);
    expect([drawn.core, Math.max(...drawn.cases)].map((n) => (n / 1e6).toFixed(1))).toEqual([
      '4.5',
      '26.3',
    ]);

    // 6 · The rates, the people behind them and the gap: 8 points, then 3.
    const groups = x.groups.filter((g) => g.base !== null);
    expect(drawn.education.map((g) => g.people)).toEqual(groups.map((g) => Math.round(g.people)));
    for (const rates of [groups, drawn.education])
      expect(rates.map((g) => [g.base!.toFixed(1), g.stress!.toFixed(1)])).toEqual([
        ['12.1', '15.2'],
        ['5.8', '13.2'],
        ['4.1', '12.2'],
      ]);
    expect((groups[0]!.base! - groups[2]!.base!).toFixed(0)).toBe('8');
    expect((groups[0]!.stress! - groups[2]!.stress!).toFixed(0)).toBe('3');

    // 7 · Every country's net benefits: one above half, 18 at €25 or less.
    const geo = new Map(getMemberStatesByName().map((t) => [t.slug, t.geo as string]));
    for (const row of cushionRows())
      expect(row.euros, row.name).toBeCloseTo(drawn.net[geo.get(row.slug) ?? 'EU']!, 6);
    const euros = cushionRows().filter((row) => row.slug !== 'eu-27');
    expect(euros.filter((row) => row.euros > 50).map((row) => row.slug)).toEqual(['de']);
    expect(euros.filter((row) => Math.round(row.euros) <= 25)).toHaveLength(18);

    // 8 · Billions of euros in the two budgets.
    const billions = [x.net, x.netSupport, x.loss, x.revenue, x.benefits, x.borrowing];
    expect(billions.map((v) => Math.round(v / 1000))).toEqual([428, 198, 230, 318, 216, 534]);
  });

  it('has its files, at the sizes that social networks accept', () => {
    expect(new Set(charts.map((c) => c.slug)).size).toBe(8);
    for (const chart of charts) {
      const file = (url: string) => path.join(WEB_ROOT, 'public', url);
      expect(imageSize(file(chart.gif))).toEqual([864, 1080]);
      expect(imageSize(file(chart.still))).toEqual([864, 1080]);
      expect(imageSize(file(chart.poster))).toEqual([864, 1080]);
      expect(imageSize(file(chart.shareImage))).toEqual([1200, 630]);
      expect(fs.statSync(file(chart.gif)).size).toBeLessThan(5_000_000);
      expect(fs.statSync(file(chart.video)).size).toBeLessThan(5_000_000);
      expect(fs.statSync(file(chart.shareImage)).size).toBeLessThan(200_000);
    }
  });

  it('states its limit and never reads as a forecast', () => {
    for (const chart of charts) {
      expect(chart.description.length, chart.slug).toBeLessThanOrEqual(200);
      expect(chart.limits[0]).toMatch(
        /It does not predict job losses\.|a stress test, not a forecast/,
      );
      const text = JSON.stringify(chart);
      expect(text).not.toMatch(/undefined|NaN|null|\bwill lose\b|destroy/);
      for (const row of chart.table.rows) expect(row).toHaveLength(chart.table.columns.length);
    }
  });

  it('describes each chart to search engines and AI assistants', () => {
    const [image, video] = chartSchema(charts[0]!, site, AUTHOR_PROFILE);
    expect(image).toMatchObject({
      '@type': 'ImageObject',
      contentUrl: 'https://example.org/charts/one-in-nine.gif',
      license: 'https://creativecommons.org/licenses/by/4.0/',
      creator: { '@type': 'Person' },
    });
    expect(video).toMatchObject({ '@type': 'VideoObject', duration: 'PT12S' });
    const html = `<script type="application/ld+json">${serialiseJsonLd([image!, video!])}</script>`;
    const media = sitemapMedia(html);
    expect(media).toContain('<image:loc>https://example.org/charts/one-in-nine.gif</image:loc>');
    expect(media).toContain('<video:duration>12</video:duration>');
    expect(lastChange(html, '2026-12-22')).toBe(CHARTS_PUBLISHED);
    expect(lastChange('<p>No structured data</p>', '2026-12-22')).toBe('2026-12-22');
    expect(sitemapMedia('<p>No structured data</p>')).toBe('');

    const summary = getEuSummary();
    const short = buildLlmsText(summary, getEuTerritory(), getMemberStatesByName(), site);
    const full = buildLlmsFullText(summary, [], site);
    for (const chart of charts) {
      expect(short).toContain(`(https://example.org${chart.path}): ${chart.finding}`);
      expect(full).toContain(`### ${chart.title}`);
      expect(full).toContain(`| ${chart.table.rows[0]!.join(' | ')} |`);
    }
  });
});
