/**
 * Volumes and calculation models for The Project's main page. The report says
 * what the study finds; this page only carries counts, parameters and formulas,
 * so no exposure rate, ranking or stress-test result belongs here. The one
 * deliberate exception is `exposureRange()`: how far the EU rate moves.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  getAllTerritories,
  getDataManifest,
  getEuSummary,
  getOccupationsCatalog,
} from '../lib/territories';
import { formatCount as count, formatExact as exact, formatPercent } from '../lib/format';

/**
 * Counted once from the 28 territory files in `English/data/workforce-2024.zip`.
 * The audit's own total (154,204,960) is rows × 442 columns, so it also counts
 * the blank cells; only filled cells are estimates. The fingerprint ties the
 * count to that archive: a new archive must be counted again.
 */
export const WORKFORCE_2024 = {
  sha256: 'e845a5586aceb15565baa6856d58ec9eb6efa2ee9d39c9f21d51d33958a99a0c',
  territories: 28,
  activities: 890,
  sizeViews: 14,
  categories: 442,
  estimatedShares: 49_593_130,
} as const;

export function projectVolumes() {
  const { headline, iscoCoverage, memberStateRankings } = getEuSummary();
  const archive = JSON.parse(readFileSync(resolve('../English/checks.json'), 'utf8')).archives[
    '2024'
  ] as { rows: number; shares: number; english_sha256: string };
  const w = WORKFORCE_2024;
  const profiles = w.territories * w.activities * w.sizeViews;
  if (
    archive.english_sha256 !== w.sha256 ||
    archive.rows !== profiles ||
    archive.shares !== profiles * w.categories ||
    getAllTerritories().length !== w.territories
  ) {
    throw new Error('The 2024 workforce archive changed: count its filled shares again');
  }
  const tasks = getOccupationsCatalog().unitGroups.reduce(
    (sum, group) => sum + (group.iscoType === 'direct' ? (group.totalTasks ?? 0) : 0),
    0,
  );
  return {
    shares: w.estimatedShares,
    profiles,
    tasks,
    occupations: iscoCoverage.directScored + iscoCoverage.inheritedScored,
    activities: w.activities,
    countries: memberStateRankings.length,
    enterprises: headline.enterprises2024,
    employees: headline.includedEmployees,
    verifiedFiles: getDataManifest().verifiedFiles.length,
  };
}

/** The EU rate under every pair of assumptions: one row per advance, one column per task score. */
export function exposureRange() {
  const { centralCase, sensitivityBounds: bounds } = getEuSummary();
  const percent = (value: number) => formatPercent(value, 2);
  const values = (key: 'advancePct' | 'taskCut') =>
    [...new Set(bounds.cases.map((c) => c[key]))].sort((a, b) => a - b);
  const rate = (advance: number, cut: number) => {
    const found = bounds.cases.find((c) => c.advancePct === advance && c.taskCut === cut);
    if (!found) throw new Error(`No sensitivity case for +${advance}% and ${cut}`);
    return percent(found.exposureSharePct);
  };
  const { advancePct: advance, taskCut: cut } = centralCase;
  const advances = values('advancePct');
  const cuts = values('taskCut');
  const highest = advances.at(-1)!;
  return {
    advance: exact(advance),
    cut: count(cut),
    highestAdvance: exact(highest),
    threshold: count(centralCase.thresholdStrictAbove),
    cases: count(bounds.cases.length),
    central: percent(bounds.centralSharePct),
    min: percent(bounds.minSharePct),
    max: percent(bounds.maxSharePct),
    noProgress: rate(0, cut),
    mostProgress: rate(highest, cut),
    cuts: cuts.map((c) => count(c)),
    rows: advances.map((a) => ({
      label: a === 0 ? 'None' : `+${exact(a)}%`,
      cells: cuts.map((c) => ({ rate: rate(a, c), central: a === advance && c === cut })),
    })),
  };
}

export interface ReportModel {
  /** Number and title of the section, as printed in the report. */
  number: string;
  title: string;
  anchor: string;
  nature: string;
  idea: string;
  formulas: string[];
  note?: string;
  /** Under the Hood articles, by method id. */
  methods: string[];
  /** Another section of Under the Hood, before the method links. */
  walkthrough?: { label: string; anchor: string };
}

export function reportModels(): ReportModel[] {
  const { centralCase: c, sensitivityBounds } = getEuSummary();
  return [
    {
      number: '01',
      title: 'The workforce',
      anchor: 'businesses',
      nature: 'Observed',
      idea: 'Compares each sector’s share of firms with its share of people.',
      formulas: [
        'Sector share = sector count ÷ business economy total',
        'Average size = people employed ÷ enterprises',
      ],
      methods: ['employment'],
    },
    {
      number: '02',
      title: 'People & tasks',
      anchor: 'people-tasks',
      nature: 'Estimate',
      idea: 'Estimates which occupations each sector employs, then scores the tasks they involve.',
      formulas: [
        'Employees in an occupation = sector employees × estimated occupational share',
        'Occupation score = 30% mean task score + 15% applicability + 35% task coverage + 20% autonomy',
      ],
      note: 'The occupational mix blends the EU Labour Force Survey, ILOSTAT and detailed UK survey data. Iterative proportional fitting matches it to each sector’s totals. It also matches each country’s employees in every two-digit occupation group, as published by Eurostat. If applicability or autonomy is missing, its weight moves to the mean task score.',
      methods: ['workforce', 'occupations'],
    },
    {
      number: '03',
      title: 'Exposure',
      anchor: 'exposure',
      nature: 'Estimate',
      idea: 'Adds up the employees in every occupation above a fixed threshold.',
      formulas: [
        `A task counts when its score, raised by ${exact(c.advancePct)}%, reaches ${count(c.taskCut)} out of 100`,
        `An occupation is highly exposed when its score is above ${count(c.thresholdStrictAbove)}`,
        'Exposure rate = employees in those occupations ÷ employees covered',
      ],
      note: `The study repeats the calculation for ${count(sensitivityBounds.cases.length)} combinations of technical progress and task threshold. It gives none of them a probability. The results are below this list.`,
      methods: ['occupations', 'vulnerability'],
    },
    {
      number: '04',
      title: 'Across Europe',
      anchor: 'across-europe',
      nature: 'Estimate',
      idea: 'Ranks the countries before rounding and splits each gap with the EU by sector.',
      formulas: [
        'Share of the EU total = country’s exposed employees ÷ EU exposed employees',
        'Sector’s part of the gap = its exposed employees as a % of all employees covered in the country − the same % for the EU',
      ],
      note: 'The parts add up to the whole gap. They do not explain why it exists. Ireland and Portugal each lack data for two sectors, so their gaps are not split.',
      methods: ['vulnerability'],
    },
    {
      number: '05',
      title: 'Jobs',
      anchor: 'impact',
      nature: 'Fixed hypothesis',
      idea: 'Adds a year without work for every highly exposed employee to the official 2027 forecast.',
      formulas: [
        'Unemployment rate = (forecast unemployed + exposed employees) ÷ fixed labour force',
      ],
      note: 'The exercise has no assigned probability. The split by education is estimated.',
      methods: ['unemployment', 'budget'],
      walkthrough: { label: 'The stress test, step by step', anchor: 'stress-test' },
    },
    {
      number: '06',
      title: 'Households',
      anchor: 'households-finances',
      nature: 'Fixed hypothesis, estimate and observed',
      idea: 'Sets the take-home pay lost in that year against average spending on unemployment benefits.',
      formulas: [
        'Gross pay = take-home pay + income tax + employee contributions',
        'Household loss = lost take-home pay − net benefits',
      ],
      note: 'Average wages by sector are adjusted for each broad occupation and updated to 2025. Tax is interpolated between six Eurostat earnings examples for a single person without children. The share receiving benefits, late payments and mortgages come straight from surveys. A regression estimates the effect on late housing payments. Another, on bank loans, is shown only in the data for Note 14. They use 405 yearly changes in 27 countries and 420 in 21 countries, with country and period fixed effects. They show past associations and do not prove cause.',
      methods: ['revenue', 'budget', 'mortgages'],
    },
    {
      number: '07',
      title: 'Government',
      anchor: 'public-accounts',
      nature: 'Fixed hypothesis and forecast',
      idea: 'Adds the lost tax and contributions to the benefits paid, and assumes borrowing covers them.',
      formulas: [
        'Government shortfall = lost income tax + lost employee and employer contributions + gross benefits',
        'Debt ratio = (forecast debt + shortfall) ÷ fixed GDP',
        'Pay behind these jobs, share of GDP = (gross wages + employer contributions) ÷ fixed GDP',
      ],
      note: 'The starting point is the European Commission’s 2027 forecast for debt and the public balance. Benefits count in both budgets, so the two losses are never added.',
      methods: ['incomedebt', 'budget'],
    },
    {
      number: '08',
      title: 'Figures & conclusion',
      anchor: 'closing',
      nature: 'Summary',
      idea: 'Puts the forecast, the stress test and the difference side by side. It adds no new model.',
      formulas: ['Change = stress test − forecast, before rounding'],
      methods: [],
    },
  ];
}
