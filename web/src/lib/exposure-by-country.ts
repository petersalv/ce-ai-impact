import type { CsvDataset } from './csv-export';
import { EDITION_DISPLAY_DATE, SITE_NAME } from './site';
import type { EuSummary, SourcesCatalog, TerritoryBundle } from './types';

/** The headline results in one file: the EU-27 and its 27 countries, offered on Data & Sources. */
export const EXPOSURE_CSV_PATH = '/data/ai-exposure-by-country.csv';

const round = (value: number, decimals = 0): number => Number(value.toFixed(decimals));

export function exposureByCountryDataset(
  territories: readonly TerritoryBundle[],
  euSummary: EuSummary,
  sources: SourcesCatalog,
): CsvDataset {
  const { centralCase } = euSummary;
  return {
    filename: 'ai-exposure-by-country.csv',
    title: 'AI exposure of employees by country',
    territoryGeo: 'EU27_2020',
    territoryName: 'EU-27 and member states',
    snapshotDate: sources.snapshotDate,
    source: `${SITE_NAME}, edition of ${EDITION_DISPLAY_DATE}, CC BY 4.0. Built from Eurostat statistics and published task-level research.`,
    unit: 'Employees rounded to whole persons, shares in % rounded to 2 decimals',
    caveats: [
      'Estimate of technical exposure, not a forecast of job losses',
      `Highly exposed means an occupation score above ${centralCase.thresholdStrictAbove}, with AI capability up ${centralCase.advancePct}% by 2027 and a task cut of ${centralCase.taskCut}`,
      'Lowest and highest shares come from nine fixed combinations of assumptions',
      'The EU-27 row already includes the 27 countries',
      'Ireland and Portugal have partial coverage: some mining, manufacturing and energy data are missing',
    ],
    columns: [
      { key: 'geo', label: 'Territory code', forceString: true },
      { key: 'territory', label: 'Territory' },
      { key: 'covered_employees', label: 'Covered employees (2024)' },
      { key: 'exposed_employees', label: 'Employees in highly exposed occupations' },
      { key: 'exposure_share_pct', label: 'Highly exposed share (%)' },
      { key: 'share_rank', label: 'Rank by share (of 27)' },
      { key: 'share_min_pct', label: 'Lowest share across assumptions (%)' },
      { key: 'share_max_pct', label: 'Highest share across assumptions (%)' },
      { key: 'eu_contribution_pct', label: 'Share of all highly exposed employees in the EU-27 (%)' },
    ],
    rows: territories.map((t) => ({
      geo: t.geo,
      territory: t.isEu ? 'EU-27' : t.name,
      covered_employees: round(t.exposure.includedEmployees),
      exposed_employees: round(t.exposure.exposedEmployees),
      exposure_share_pct: round(t.exposure.exposureSharePct, 2),
      share_rank: t.isEu ? null : t.acrossEurope.shareRank,
      share_min_pct: round(t.exposure.sensitivitySharePct.min, 2),
      share_max_pct: round(t.exposure.sensitivitySharePct.max, 2),
      eu_contribution_pct: t.isEu ? 100 : round(t.acrossEurope.euContributionPct, 2),
    })),
  };
}
