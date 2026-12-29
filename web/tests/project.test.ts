import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { WEB_ROOT } from '../scripts/build-data.ts';
import { METHOD_ENTRIES, getMethodUsage, getSourceRegistry } from '../src/content/project.ts';
import { findSourceRecordId } from '../src/content/project-sources.ts';
import { SOCIAL_CARDS_EDITION, getAllSocialCards } from '../src/content/social-cards.ts';
import { sanitiseReadingContext } from '../src/islands/reading-context.ts';
import { EVIDENCE_FIGURE_IDS, buildEvidenceCatalog } from '../src/lib/evidence.ts';
import { formatPercent } from '../src/lib/format.ts';
import { buildLlmsText } from '../src/lib/llms.ts';
import { normaliseSearchText, splitLastWord } from '../src/lib/search-text.ts';
import {
  EDITION_DISPLAY_DATE,
  PROJECT_SECTIONS,
  buildPageTitle,
  buildReportDescription,
  buildReportTitle,
  resolveSiteUrl,
} from '../src/lib/site.ts';
import { breadcrumbSchema, reportSchema, serialiseJsonLd } from '../src/lib/structured-data.ts';
import {
  getAllReportSlugs,
  getAllTerritories,
  getEuSummary,
  getOccupationsCatalog,
  getSourcesCatalog,
} from '../src/lib/territories.ts';

const SLUGS = getAllReportSlugs();

describe('Reading context', () => {
  it('rebuilds a same-site report URL and keeps only the figure, detail and chapter', () => {
    expect(
      sanitiseReadingContext(
        { slug: 'es', search: '?figure=national-share&detail=sources&x=1', hash: '#exposure' },
        SLUGS,
      ),
    ).toEqual({
      slug: 'es',
      href: '/report/es/?figure=national-share&detail=sources#exposure',
    });
    expect(sanitiseReadingContext({ slug: 'eu-27', search: '', hash: '' }, SLUGS)?.href).toBe(
      '/report/eu-27/',
    );
  });

  it('rejects unknown slugs, other sites and unsafe values', () => {
    expect(sanitiseReadingContext(null, SLUGS)).toBeNull();
    expect(sanitiseReadingContext('es', SLUGS)).toBeNull();
    expect(sanitiseReadingContext({ slug: 'zz' }, SLUGS)).toBeNull();
    expect(sanitiseReadingContext({ slug: '//evil.example' }, SLUGS)).toBeNull();
    expect(sanitiseReadingContext({ slug: 'ES' }, SLUGS)).toBeNull();
    const unsafe = sanitiseReadingContext(
      { slug: 'fr', search: '?figure=<script>&detail=javascript:alert(1)', hash: '#"><img>' },
      SLUGS,
    );
    expect(unsafe?.href).toBe('/report/fr/');
  });
});

describe('Titles and share descriptions', () => {
  const territories = getAllTerritories();

  it('gives every report its own title and a short description that states the limit', () => {
    const titles = territories.map(buildReportTitle);
    expect(new Set(titles).size).toBe(territories.length);
    expect(titles).toContain('AI exposure of jobs in the EU-27 · AI & Work in Europe');
    for (const territory of territories) {
      const description = buildReportDescription(territory);
      expect(description.length, territory.slug).toBeLessThanOrEqual(170);
      expect(description).toContain('not a forecast of job losses');
      expect(description).not.toMatch(/\b(will lose|at risk of losing|destroy)/i);
    }
  });

  it('names the site once, at the end', () => {
    expect(buildPageTitle('Overview', 'The Project')).toBe(
      'Overview · The Project · AI & Work in Europe',
    );
    expect(buildPageTitle('AI & Work in Europe')).toBe('AI & Work in Europe');
  });

  it('keeps paths root-relative until a domain is configured', () => {
    expect(resolveSiteUrl('/project/', undefined)).toBe('/project/');
    expect(resolveSiteUrl('/project/', new URL('https://example.org'))).toBe(
      'https://example.org/project/',
    );
  });
});

describe('The Project', () => {
  it('has the main page, its two reference pages and the charts, in order, with unique paths', () => {
    expect(PROJECT_SECTIONS.map((s) => s.id)).toEqual([
      'overview',
      'under-the-hood',
      'data-and-sources',
      'charts',
    ]);
    expect(new Set(PROJECT_SECTIONS.map((s) => s.path)).size).toBe(4);
    for (const section of PROJECT_SECTIONS)
      expect(section.path).toMatch(/^\/project\/([a-z-]+\/)?$/);
  });

  it('points every method link in every report to an article on Under the Hood', () => {
    const methodIds = new Set(METHOD_ENTRIES.map((m) => m.id));
    const euSummary = getEuSummary();
    const sources = getSourcesCatalog();
    const occupations = getOccupationsCatalog();
    for (const territory of getAllTerritories()) {
      const catalog = buildEvidenceCatalog(territory, euSummary, sources, occupations);
      for (const figure of Object.values(catalog.figures)) {
        for (const ref of figure.sources.methodRefs) {
          const match = /^\/project\/under-the-hood\/#method-([a-z]+)$/.exec(ref.projectAnchor);
          expect(match, `${territory.slug} ${figure.id} ${ref.projectAnchor}`).not.toBeNull();
          expect(methodIds.has(match![1]!), ref.projectAnchor).toBe(true);
        }
      }
    }
  });

  it('files every official link of every report under a source record', () => {
    const euSummary = getEuSummary();
    const sources = getSourcesCatalog();
    const occupations = getOccupationsCatalog();
    const unmatched: string[] = [];
    for (const territory of getAllTerritories()) {
      const catalog = buildEvidenceCatalog(territory, euSummary, sources, occupations);
      for (const figure of Object.values(catalog.figures)) {
        for (const link of figure.sources.officialLinks) {
          if (!findSourceRecordId(link.url, sources))
            unmatched.push(`${territory.slug} ${figure.id} ${link.url}`);
        }
      }
    }
    expect(unmatched).toEqual([]);
  });

  it('gives every source record codes, years, an official query and a method', () => {
    const registry = getSourceRegistry();
    const methodIds = new Set(METHOD_ENTRIES.map((m) => m.id));
    expect(registry.length).toBeGreaterThanOrEqual(20);
    expect(new Set(registry.map((r) => r.id)).size).toBe(registry.length);
    for (const record of registry) {
      expect(record.title, record.id).not.toBe('');
      expect(record.organisation, record.id).not.toBe('');
      expect(record.codes.length, record.id).toBeGreaterThan(0);
      expect(record.years, record.id).not.toBe('');
      expect(record.queries.length, record.id).toBeGreaterThan(0);
      for (const query of record.queries) expect(query.url, record.id).toMatch(/^https:\/\//);
      expect(record.methods.length, record.id).toBeGreaterThan(0);
      for (const id of record.methods) expect(methodIds.has(id), `${record.id} ${id}`).toBe(true);
    }
  });

  it('lists the figures that use each method', () => {
    const usage = getMethodUsage();
    const figureIds = new Set<string>(EVIDENCE_FIGURE_IDS);
    for (const entry of METHOD_ENTRIES) {
      expect(usage[entry.id]?.length ?? 0, entry.id).toBeGreaterThan(0);
      for (const link of usage[entry.id] ?? []) {
        expect(figureIds.has(link.id)).toBe(true);
        expect(link.href).toMatch(/^\/report\/eu-27\/\?figure=[a-z-]+&detail=sources#[a-z-]+$/);
      }
    }
  });
});

describe('Search helpers', () => {
  it('finds publishers by their short names', () => {
    const registry = getSourceRegistry();
    const find = (term: string) =>
      registry.filter((r) => r.searchText.includes(term)).map((r) => r.id);
    expect(find('ecb')).toEqual(['ecb-bsi', 'ecb-supervisory']);
    expect(find('eba')).toEqual(['eba-risk-dashboard']);
    expect(find('ons')).toContain('ons-aps');
  });

  it('matches without accents or punctuation', () => {
    expect(normaliseSearchText('Österreich, Česko & Ελλάδα')).toBe('osterreich cesko ελλαδα');
    expect(normaliseSearchText('sbs_ovw_act')).toBe('sbs ovw act');
  });

  it('keeps the last word of a heading with its link marker', () => {
    expect(splitLastWord('Data and sources')).toEqual(['Data and ', 'sources']);
    expect(splitLastWord('Credits')).toEqual(['', 'Credits']);
  });
});

describe('Discovery: structured data and llms.txt', () => {
  const site = new URL('https://example.org');

  it('keeps structured data inside its script element', () => {
    const out = serialiseJsonLd([
      { '@context': 'https://schema.org', '@type': 'Thing', name: '</script><b>&' },
    ]);
    expect(out).not.toContain('</script>');
    expect(out).not.toContain('<');
    expect(JSON.parse(out).name).toBe('</script><b>&');
  });

  it('describes each report without inventing an author', () => {
    const spain = getAllTerritories().find((t) => t.slug === 'es')!;
    const node = reportSchema(spain, 'Headline', site, null);
    expect(node['@type']).toBe('Report');
    expect(node.url).toBe('https://example.org/report/es/');
    expect(node).not.toHaveProperty('author');
    expect(String(node.description)).toContain('not a forecast of job losses');
    const withAuthor = reportSchema(spain, 'Headline', site, {
      name: 'Test Author',
      bio: ['Text.'],
      contact: [],
      approvedOn: '2026-12-19',
    });
    expect(withAuthor.author).toEqual({
      '@type': 'Person',
      name: 'Test Author',
      url: 'https://example.org/project/#about-me',
    });
    const unnamed = reportSchema(spain, 'Headline', site, {
      bio: ['Text.'],
      contact: [],
      approvedOn: '2026-12-20',
    });
    expect(unnamed).not.toHaveProperty('author');
  });

  it('numbers breadcrumbs from one', () => {
    const node = breadcrumbSchema(
      [
        { name: 'Home', path: '/' },
        { name: 'The Project', path: '/project/' },
      ],
      site,
    );
    expect(node.itemListElement).toEqual([
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://example.org/' },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'The Project',
        item: 'https://example.org/project/',
      },
    ]);
  });

  it('lists all 28 reports and The Project’s pages in llms.txt', () => {
    const territories = getAllTerritories();
    const eu = territories.find((t) => t.isEu)!;
    const text = buildLlmsText(
      getEuSummary(),
      eu,
      territories.filter((t) => !t.isEu),
      site,
    );
    expect(text.startsWith('# AI & Work in Europe\n\n> ')).toBe(true);
    for (const t of territories) expect(text).toContain(`(https://example.org/report/${t.slug}/)`);
    for (const s of PROJECT_SECTIONS) expect(text).toContain(`(https://example.org${s.path})`);
    expect(text).toContain('It does not predict job losses.');
    expect(text).not.toMatch(/undefined|NaN|null/);
  });
});

describe('Share previews per report', () => {
  it('has a card for every report that prints the current figures', () => {
    const cards = getAllSocialCards();
    const eu = getEuSummary();
    expect(SOCIAL_CARDS_EDITION).toBe(EDITION_DISPLAY_DATE);
    for (const territory of getAllTerritories()) {
      const card = cards[territory.slug];
      expect(card, territory.slug).toBeDefined();
      expect(card!.share, `${territory.slug}: re-render docs/brand/render-report-cards.mjs`).toBe(
        formatPercent(territory.exposure.exposureSharePct, 2),
      );
      expect(card!.euShare).toBe(formatPercent(eu.headline.exposureSharePct, 2));
      expect(card!.alt).toContain('not a forecast of job losses');
      const file = path.join(WEB_ROOT, 'public', card!.image);
      expect(fs.existsSync(file), file).toBe(true);
      expect(fs.statSync(file).size).toBeLessThan(200_000);
    }
  });
});
