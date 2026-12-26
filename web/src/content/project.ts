/**
 * Shared data for The Project pages: the EU evidence catalogue, which figures
 * use each method, and the method list that the local search indexes.
 */
import { buildEvidenceCatalog, type EvidenceCatalog, type EvidenceFigureId } from '../lib/evidence';
import {
  getEuSummary,
  getEuTerritory,
  getOccupationsCatalog,
  getSourcesCatalog,
} from '../lib/territories';
import { normaliseSearchText } from '../lib/search-text';
import {
  buildSourceRegistry,
  figureLink,
  type FigureLink,
  type SourceRecord,
} from './project-sources';

export interface MethodEntry {
  id: string;
  title: string;
  summary: string;
}

/** Under the Hood articles, in reading order. Ids match `/project/under-the-hood/#method-<id>`. */
export const METHOD_ENTRIES: readonly MethodEntry[] = [
  {
    id: 'employment',
    title: 'Counting businesses and employees',
    summary: 'Enterprises, people employed and employees in the business economy.',
  },
  {
    id: 'workforce',
    title: 'Estimating the occupational mix',
    summary: 'How surveys and industry patterns give each section its occupations.',
  },
  {
    id: 'occupations',
    title: 'Scoring the tasks in an occupation',
    summary: 'Task scores, applicability and autonomy combined into one score.',
  },
  {
    id: 'vulnerability',
    title: 'Calculating the national exposure rate',
    summary: 'Employees above the threshold divided by covered employees.',
  },
  {
    id: 'revenue',
    title: 'From wages to take-home pay',
    summary: 'Gross pay, tax and contributions for highly exposed occupations.',
  },
  {
    id: 'budget',
    title: 'Who receives support?',
    summary: 'Benefit receipt, education and spending on unemployment benefits.',
  },
  {
    id: 'mortgages',
    title: 'People and loans',
    summary: 'Housing arrears, housing loans and non-performing mortgages.',
  },
  {
    id: 'incomedebt',
    title: 'Debt and the annual balance',
    summary: 'Forecast government debt and balance as shares of GDP.',
  },
  {
    id: 'unemployment',
    title: 'Reading the unemployment rate',
    summary: 'How the forecast rate and the implied labour force fit together.',
  },
] as const;

let cachedCatalog: EvidenceCatalog | null = null;

export function getEuEvidenceCatalog(): EvidenceCatalog {
  cachedCatalog ??= buildEvidenceCatalog(
    getEuTerritory(),
    getEuSummary(),
    getSourcesCatalog(),
    getOccupationsCatalog(),
  );
  return cachedCatalog;
}

/** Figures whose evidence cites each method, for "Used in the report" lists. */
export function getMethodUsage(catalog = getEuEvidenceCatalog()): Record<string, FigureLink[]> {
  const usage: Record<string, FigureLink[]> = {};
  for (const figure of Object.values(catalog.figures)) {
    for (const ref of figure.sources.methodRefs) {
      (usage[ref.id] ??= []).push(figureLink(figure.id as EvidenceFigureId));
    }
  }
  return usage;
}

export function getMethodTitles(): Record<string, string> {
  return Object.fromEntries(METHOD_ENTRIES.map((entry) => [entry.id, entry.title]));
}

export function getSourceRegistry(): SourceRecord[] {
  return buildSourceRegistry(getEuEvidenceCatalog(), getSourcesCatalog(), getMethodTitles());
}

export function methodSearchText(entry: MethodEntry): string {
  return normaliseSearchText(`${entry.title} ${entry.summary} method`);
}
