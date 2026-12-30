/**
 * Site-wide names, edition facts and page metadata.
 * Pure functions only, so tests can check every route's title and description.
 */
import { formatPercent, placeName } from './format';
import type { TerritoryBundle } from './types';

/** Site name. */
export const SITE_NAME = 'AI & Work in Europe';

export const HOME_DESCRIPTION =
  'A study of businesses, occupations and tasks across the 27 member states of the European Union, with the evidence behind every figure.';

export const EDITION_DISPLAY_DATE = '22 December 2026';
export const EDITION_ISO_DATE = '2026-12-22';

export const SOCIAL_IMAGE = {
  path: '/social/ai-work-europe.png',
  width: 1200,
  height: 630,
  alt: 'An engraved map of the European Union with the question “How exposed is Europe’s workforce to AI?”',
} as const;

/** Browser theme colours match the two surfaces. */
export const THEME_COLOURS = { ink: '#091d2b', paper: '#f8f7f2' } as const;

export type ProjectSectionId = 'overview' | 'under-the-hood' | 'data-and-sources' | 'charts';

export interface ProjectSection {
  id: ProjectSectionId;
  /** Shown on the island's ring and in the section menu. */
  number: string;
  title: string;
  path: string;
  summary: string;
  description: string;
}

/**
 * The main page, read in one go, the two reference pages that every evidence note links to and
 * the charts to share. Each chart also has a page of its own (`content/charts.ts`).
 */
export const PROJECT_SECTIONS: readonly ProjectSection[] = [
  {
    id: 'overview',
    number: '01',
    title: 'Overview',
    path: '/project/',
    summary: 'Why the study exists, its data, its models, its sources and its author.',
    description:
      'How the study was built: why it matters, how much data it uses, how each section of the report is calculated, where the data come from and who made it.',
  },
  {
    id: 'under-the-hood',
    number: 'A',
    title: 'Under the Hood',
    path: '/project/under-the-hood/',
    summary: 'Every method in full, with formulas, checks, limits and a worked example.',
    description:
      'How the estimate is built: from business employment to occupations and tasks, the scoring formula, the checks run on every build and the limits of the method.',
  },
  {
    id: 'data-and-sources',
    number: 'B',
    title: 'Data & Sources',
    path: '/project/data-and-sources/',
    summary: 'Every official source, the exact query and the figures that use it.',
    description:
      'Search the official sources behind the report by organisation, topic, year or code, with exact queries, archived files and the figures that use them.',
  },
  {
    id: 'charts',
    number: 'C',
    title: 'Charts to share',
    path: '/project/charts/',
    summary: 'The main findings in eight animated charts, ready to download and post.',
    description:
      'Eight animated charts on AI and work in the European Union, free to download and share as GIF or video, each with its figures, its limits and its sources.',
  },
] as const;

/** The five blocks of the main page, in reading order. Ids are anchors on `/project/`. */
export const PROJECT_BLOCKS = [
  { id: 'why', number: '01', title: 'Why it matters' },
  { id: 'data', number: '02', title: 'Data in numbers' },
  { id: 'models', number: '03', title: 'Models' },
  { id: 'sources', number: '04', title: 'Sources' },
  { id: 'about-me', number: '05', title: 'About me' },
] as const;

export function getProjectSection(id: ProjectSectionId): ProjectSection {
  const section = PROJECT_SECTIONS.find((item) => item.id === id);
  if (!section) throw new Error(`Unknown project section: ${id}`);
  return section;
}

/** "Part · Part · AI & Work in Europe", without repeating the site name. */
export function buildPageTitle(...parts: string[]): string {
  return [...parts.filter((part) => part && part !== SITE_NAME), SITE_NAME].join(' · ');
}

/** Says what the page is about in the words people search for, before the site name. */
export function buildReportTitle(territory: TerritoryBundle): string {
  const place = territory.isEu ? 'the EU-27' : placeName(territory.name);
  return buildPageTitle(`AI exposure of jobs in ${place}`);
}

/**
 * Share previews carry the headline figure with its limit, so a quoted
 * description never reads as a forecast.
 */
export function buildReportDescription(territory: TerritoryBundle): string {
  const share = formatPercent(territory.exposure.exposureSharePct, 2);
  const place = territory.isEu ? 'the EU' : placeName(territory.name);
  return `An estimated ${share} of covered employees in ${place} work in occupations highly exposed to AI. This is technical exposure, not a forecast of job losses.`;
}

/** Absolute URL when the domain is configured, root-relative path until then. */
export function resolveSiteUrl(path: string, site: URL | undefined): string {
  return site ? new URL(path, site).href : path;
}
