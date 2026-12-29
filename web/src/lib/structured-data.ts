/**
 * schema.org descriptions for search engines and AI assistants.
 * They repeat what each page already says in its text and never add facts:
 * no author, licence or publisher appears until the author has approved one
 * (the licence comes from `content/licence.ts`), and no author appears at all
 * while the author gives no name.
 */
import type { AuthorProfile } from '../content/author';
import { CHARTS_PATH, CHARTS_PUBLISHED, CHART_SIZE, type ShareChart } from '../content/charts';
import { SITE_LICENCE, type SiteLicence } from '../content/licence';
import { PREPRINT } from '../content/preprint';
import { EXPOSURE_CSV_PATH } from './exposure-by-country';
import {
  EDITION_DISPLAY_DATE,
  EDITION_ISO_DATE,
  SITE_NAME,
  SOCIAL_IMAGE,
  buildReportDescription,
  resolveSiteUrl,
} from './site';
import type { TerritoryBundle } from './types';

export type JsonLd = Record<string, unknown>;

const CONTEXT = 'https://schema.org';
const LANGUAGE = 'en-GB';
const DATASET_PATH = '/project/data-and-sources/';
export const DATASET_NAME = `AI exposure of employees in the EU business economy, edition of ${EDITION_DISPLAY_DATE}`;

function authorNode(author: AuthorProfile | null, site: URL | undefined): JsonLd | undefined {
  // A schema.org Person needs a name, and the site never invents one.
  return author?.name
    ? { '@type': 'Person', name: author.name, url: resolveSiteUrl('/project/#about-me', site) }
    : undefined;
}

function withoutEmpty(node: JsonLd): JsonLd {
  return Object.fromEntries(Object.entries(node).filter(([, value]) => value !== undefined));
}

export function websiteSchema(description: string, site: URL | undefined): JsonLd {
  return {
    '@context': CONTEXT,
    '@type': 'WebSite',
    name: SITE_NAME,
    url: resolveSiteUrl('/', site),
    inLanguage: LANGUAGE,
    description,
  };
}

export function breadcrumbSchema(
  items: ReadonlyArray<{ name: string; path: string }>,
  site: URL | undefined,
): JsonLd {
  return {
    '@context': CONTEXT,
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: resolveSiteUrl(item.path, site),
    })),
  };
}

export function reportSchema(
  territory: TerritoryBundle,
  headline: string,
  site: URL | undefined,
  author: AuthorProfile | null,
  imagePath: string = SOCIAL_IMAGE.path,
  licence: SiteLicence | null = SITE_LICENCE,
): JsonLd {
  const path = `/report/${territory.slug}/`;
  return withoutEmpty({
    '@context': CONTEXT,
    '@type': 'Report',
    headline,
    name: `${territory.isEu ? 'EU-27' : territory.name} · The Report`,
    description: buildReportDescription(territory),
    url: resolveSiteUrl(path, site),
    mainEntityOfPage: resolveSiteUrl(path, site),
    image: resolveSiteUrl(imagePath, site),
    inLanguage: LANGUAGE,
    datePublished: EDITION_ISO_DATE,
    dateModified: EDITION_ISO_DATE,
    isAccessibleForFree: true,
    about: ['Artificial intelligence', 'Labour market', 'Occupations'],
    spatialCoverage: { '@type': 'Place', name: territory.isEu ? 'European Union' : territory.name },
    isPartOf: { '@type': 'WebSite', name: SITE_NAME, url: resolveSiteUrl('/', site) },
    // The report's figures come from the study's dataset, described on Data and sources.
    // Not typed Dataset: Google reads every Dataset node as one to list and rejects it without a description.
    isBasedOn: { '@type': 'CreativeWork', name: DATASET_NAME, url: resolveSiteUrl(DATASET_PATH, site) },
    license: licence?.url,
    author: authorNode(author, site),
  });
}

export interface DatasetSource {
  title: string;
  organisation: string;
  url: string;
}

export function datasetSchema(
  description: string,
  sources: readonly DatasetSource[],
  site: URL | undefined,
  author: AuthorProfile | null,
  licence: SiteLicence | null = SITE_LICENCE,
): JsonLd {
  return withoutEmpty({
    '@context': CONTEXT,
    '@type': 'Dataset',
    name: DATASET_NAME,
    description,
    url: resolveSiteUrl(DATASET_PATH, site),
    inLanguage: LANGUAGE,
    dateModified: EDITION_ISO_DATE,
    isAccessibleForFree: true,
    keywords: [
      'artificial intelligence',
      'AI exposure',
      'occupations',
      'ISCO-08',
      'NACE',
      'EU-27',
      'employment',
    ],
    temporalCoverage: '2024/2027',
    spatialCoverage: { '@type': 'Place', name: 'European Union' },
    variableMeasured: [
      'Share of covered employees in highly exposed occupations',
      'Exposure score by occupation, 0 to 100',
      'Employees by business section',
    ],
    distribution: [
      {
        '@type': 'DataDownload',
        name: 'AI exposure of employees by country',
        encodingFormat: 'text/csv',
        contentUrl: resolveSiteUrl(EXPOSURE_CSV_PATH, site),
      },
    ],
    // The sources are other publishers' work, so only this study's own dataset is typed Dataset.
    isBasedOn: sources.map((source) => ({
      '@type': 'CreativeWork',
      name: source.title,
      url: source.url,
      publisher: { '@type': 'Organization', name: source.organisation },
    })),
    citation: withoutEmpty({
      '@type': 'ScholarlyArticle',
      name: PREPRINT.title,
      url: PREPRINT.url,
      identifier: `doi:${PREPRINT.doi}`,
      datePublished: PREPRINT.datePublished,
      creativeWorkStatus: 'Preprint, not peer reviewed',
      author: authorNode(author, site),
    }),
    license: licence?.url,
    creator: authorNode(author, site),
  });
}

/**
 * One chart as an image and as a video, so both can be listed. `embedUrl` stays out: the video
 * file itself is what search engines read.
 */
export function chartSchema(
  chart: ShareChart,
  site: URL | undefined,
  author: AuthorProfile | null,
  licence: SiteLicence | null = SITE_LICENCE,
): JsonLd[] {
  const page = resolveSiteUrl(chart.path, site);
  const creator = authorNode(author, site);
  const shared = {
    name: chart.title,
    description: chart.alt,
    caption: chart.finding,
    ...CHART_SIZE,
    inLanguage: LANGUAGE,
    isAccessibleForFree: true,
    license: licence?.url,
    acquireLicensePage: licence ? page : undefined,
    creditText: SITE_NAME,
    creator,
    author: creator,
    spatialCoverage: { '@type': 'Place', name: 'European Union' },
    isBasedOn: { '@type': 'CreativeWork', name: DATASET_NAME, url: resolveSiteUrl(DATASET_PATH, site) },
    datePublished: CHARTS_PUBLISHED,
    mainEntityOfPage: page,
  };
  return [
    withoutEmpty({
      '@context': CONTEXT,
      '@type': 'ImageObject',
      ...shared,
      contentUrl: resolveSiteUrl(chart.gif, site),
      thumbnailUrl: resolveSiteUrl(chart.still, site),
      encodingFormat: 'image/gif',
      representativeOfPage: true,
    }),
    withoutEmpty({
      '@context': CONTEXT,
      '@type': 'VideoObject',
      ...shared,
      contentUrl: resolveSiteUrl(chart.video, site),
      thumbnailUrl: [chart.still, chart.shareImage].map((path) => resolveSiteUrl(path, site)),
      encodingFormat: 'video/mp4',
      uploadDate: `${CHARTS_PUBLISHED}T09:00:00+01:00`,
      duration: `PT${Math.round(chart.seconds)}S`,
    }),
  ];
}

export function chartListSchema(charts: readonly ShareChart[], site: URL | undefined): JsonLd {
  return {
    '@context': CONTEXT,
    '@type': 'ItemList',
    name: 'Charts to share',
    url: resolveSiteUrl(CHARTS_PATH, site),
    itemListElement: charts.map((chart, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: chart.title,
      url: resolveSiteUrl(chart.path, site),
    })),
  };
}

/** Safe inside a <script> element: no "</script>" or HTML comment can close it early. */
export function serialiseJsonLd(nodes: readonly JsonLd[]): string {
  const value = nodes.length === 1 ? nodes[0] : nodes;
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');
}
