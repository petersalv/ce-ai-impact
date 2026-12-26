import { contextAnchors, type ContextId } from './context';
import { buildContextFigures } from './context-evidence';
/**
 * EvidencePanel catalog builder, URL deep-link helpers, and cell formatters.
 * 100% British English, zero Node-only imports, zero banned simulation keys.
 */

import {
  buildCsvFilename,
  findBannedSimulationKeys,
  type CsvCellValue,
  type CsvColumnDef,
  type CsvColumnFormat,
  type CsvDataset,
} from './csv-export';
import {
  formatCompactCount,
  formatCount,
  formatOrdinal,
  formatPercent,
  formatShareTieNote,
  formatSignedPp,
  placeName,
  possessiveName,
} from './format';
import type {
  EuSummary,
  MethodDocumentRef,
  OccupationsCatalog,
  OfficialSourceModule,
  SourcesCatalog,
  TerritoryBundle,
  TerritoryCaveat,
} from './types';

export type EvidenceFigureId =
  | 'opening-economy'
  | 'industry-mix'
  | 'task-scores'
  | 'occupation-scores'
  | 'national-share'
  | 'dual-rank'
  | 'eu-contribution'
  | 'sectoral-gap'
  | ContextId;

export type EvidenceDetailTab = 'overview' | 'calculation' | 'parameters' | 'sources';

export type EvidenceDataNature = 'Observed' | 'Model estimate' | 'Forecast';

export const EVIDENCE_FIGURE_IDS: readonly EvidenceFigureId[] = [
  'opening-economy',
  'industry-mix',
  'task-scores',
  'occupation-scores',
  'national-share',
  'dual-rank',
  'eu-contribution',
  'sectoral-gap',
  ...Object.keys(contextAnchors) as ContextId[],
] as const;

export const EVIDENCE_DETAIL_TABS: readonly EvidenceDetailTab[] = [
  'overview',
  'calculation',
  'parameters',
  'sources',
] as const;

export const SNAPSHOT_DISPLAY_DATE = '22 December 2026';

export const PERSISTENT_NON_PREDICTION_LIMIT =
  'Technical exposure is an estimate. It does not predict job losses.';

export const LIVE_SOURCE_NOTICE =
  'Live statistical agency tables may have updated since the archived 22 December 2026 snapshot.';

export const ROUNDING_DISPLAY_NOTE = 'Figures are rounded for display.';

const ALLOWED_REPORT_ANCHORS = new Set<string>([
  'opening',
  'key-findings',
  'businesses','business-size','occupation-tasks','occupation-formula','coverage','employee-share','exposed-mix',
  'across-europe-map','across-europe-ranks','across-europe-gap',
  'people-tasks',
  'exposure',
  'across-europe',
  'pay-protection','support','public-accounts',
  'households-finances',
  'context',
  'closing','conclusion','impact','workless','flows','borrowing','arrears','industry-comparison',
  'territories','occupation-location','occupation-finder','occupational-mix','sector-comparison','business-comparison',
  'baseline','stress','difference','notes',
]);

export interface EvidenceFormulaRow {
  label: string;
  value: string;
  rawValue?: string;
  note?: string;
}

export interface EvidenceParameterItem {
  name: string;
  value: string;
  rationale: string;
}

export interface EvidenceSourceLink {
  agency: string;
  label: string;
  url: string;
  datasetCode?: string;
  updatedOrEdition?: string;
  external: boolean;
}

export interface EvidenceMethodRef {
  id: string;
  title: string;
  archivedPath: string;
  projectAnchor: string;
  sha256Short: string;
}

export interface EvidenceFigure {
  id: EvidenceFigureId;
  title: string;
  shortTitle: string;
  territoryGeo: string;
  territorySlug: string;
  territoryName: string;
  primaryKpi: string;
  primaryUnit: string;
  dataNature: EvidenceDataNature;
  defaultAnchor: string;
  snapshotDate: string;
  snapshotIso: string;
  overview: {
    question: string;
    summary: string;
    scope: string;
    population: string;
    period: string;
    limit: string;
    caveats: Array<{ label: string; detail: string }>;
  };
  calculation: {
    tabLabel: 'Calculation' | 'Definition';
    formulaWords: string;
    substitution: string;
    aggregationRule: string;
    roundingNote: string;
    versionNote: string;
    components: EvidenceFormulaRow[];
    tieNote: string | null;
  };
  /** Strictly null for pure observed figures (opening-economy) so Parameters tab hides gracefully. */
  parameters: {
    intro: string;
    items: EvidenceParameterItem[];
    estimatedScope: string;
    excludedScope: string;
    sensitivitySummary: string | null;
  } | null;
  sources: {
    tableCaption: string;
    officialLinks: EvidenceSourceLink[];
    methodRefs: EvidenceMethodRef[];
    archivedDatasetRefs: string[];
    citation: string;
    liveSourceNotice: string;
    csvDataset: CsvDataset;
  };
}

export interface EvidenceCatalog {
  territoryGeo: string;
  territorySlug: string;
  territoryName: string;
  snapshotDate: string;
  snapshotIso: string;
  figures: Record<EvidenceFigureId, EvidenceFigure>;
}

export interface ParsedEvidenceUrl {
  figure: EvidenceFigureId | null;
  detail: EvidenceDetailTab;
  anchor: string | null;
  hadForeignParams: boolean;
}

export function isEvidenceFigureId(raw: string | null | undefined): raw is EvidenceFigureId {
  if (!raw) return false;
  return (EVIDENCE_FIGURE_IDS as readonly string[]).includes(raw);
}

export function isEvidenceDetailTab(raw: string | null | undefined): raw is EvidenceDetailTab {
  if (!raw) return false;
  return (EVIDENCE_DETAIL_TABS as readonly string[]).includes(raw);
}

export function getDefaultAnchorForFigure(figure: EvidenceFigureId): string {
  if (Object.hasOwn(contextAnchors,figure)) return contextAnchors[figure as ContextId];
  if (figure === 'industry-mix' || figure === 'task-scores') return '#people-tasks';
  if (figure === 'occupation-scores') return '#exposure';
  if (figure === 'opening-economy') {
    return '#opening';
  }
  return '#across-europe';
}

function sanitizeAnchor(hash: string | null | undefined): string | null {
  if (!hash) return null;
  const cleaned = hash.trim().replace(/^#/, '').toLowerCase();
  if (!cleaned || !ALLOWED_REPORT_ANCHORS.has(cleaned)) {
    return null;
  }
  return `#${cleaned}`;
}

/**
 * Pure URL parser for EvidencePanel deep links.
 * Accepts `/report/es/?figure=national-share&detail=calculation#across-europe` (and `#exposure` alias).
 * Safely ignores invalid or foreign query parameters (e.g. tracking tokens or unknown filters).
 */
export function parseEvidenceUrl(search: string, hash = ''): ParsedEvidenceUrl {
  const params = new URLSearchParams(search);
  let hadForeignParams = false;

  for (const [key,value] of params) {
    if (key === 'view' && value === '2' && (hash === '#business-comparison' || hash === '#sector-comparison')) continue;
    if (key === 'occupation' && /^\d{4}$/.test(value) && hash === '#occupation-finder') continue;
    if (key !== 'figure' && key !== 'detail') {
      hadForeignParams = true;
    }
  }

  const rawFigure = params.get('figure')?.trim().toLowerCase() ?? null;
  const rawDetail = params.get('detail')?.trim().toLowerCase() ?? null;

  const figure = isEvidenceFigureId(rawFigure) ? rawFigure : null;
  const detail: EvidenceDetailTab = isEvidenceDetailTab(rawDetail) ? rawDetail : 'overview';
  const anchor = sanitizeAnchor(hash);

  if (rawFigure !== null && figure === null) {
    hadForeignParams = true;
  }
  if (rawDetail !== null && !isEvidenceDetailTab(rawDetail)) {
    hadForeignParams = true;
  }

  return {
    figure,
    detail,
    anchor,
    hadForeignParams,
  };
}

/**
 * Builds a clean canonical URL for an EvidencePanel state without leaking foreign parameters.
 */
export function buildEvidenceUrl(
  pathname: string,
  figure: EvidenceFigureId | null,
  detail: EvidenceDetailTab = 'overview',
  hash?: string | null,
): string {
  const cleanPath = pathname || '/';
  const safeHash = sanitizeAnchor(hash) ?? (figure ? getDefaultAnchorForFigure(figure) : '');

  if (!figure) {
    return `${cleanPath}${safeHash}`;
  }

  const effectiveDetail: EvidenceDetailTab =
    ['opening-economy','benefit-coverage','benefit-spending','housing-arrears','housing-loans'].includes(figure) && detail === 'parameters' ? 'overview' : detail;

  const params = new URLSearchParams();
  params.set('figure', figure);
  params.set('detail', effectiveDetail);

  return `${cleanPath}?${params.toString()}${safeHash}`;
}

/**
 * Formats a typed CsvCellValue for British English HTML table rendering inside EvidencePanel
 * and its no-JS `<noscript>` fallback, preserving null ("Not available") distinctly from 0.
 */
export function formatCsvCellForDisplay(
  value: CsvCellValue,
  displayFormat: CsvColumnFormat = 'text',
): string {
  if (value === null || value === undefined) {
    return 'Not available';
  }
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      return 'Not available';
    }
    switch (displayFormat) {
      case 'int':
        return formatCount(value, 0);
      case 'dec2':
        return formatCount(value, 2);
      case 'dec3':
        return formatCount(value, 3);
      case 'pct2':
        return formatPercent(value, 2);
      case 'pct3':
        return formatPercent(value, 3);
      case 'signedPp2':
        return formatSignedPp(value, 2);
      case 'signedPp3':
        return formatSignedPp(value, 3);
      default:
        return formatCount(value, 2);
    }
  }
  if (typeof value === 'boolean') {
    return value ? 'Yes' : 'No';
  }
  if (value === 'EU27_2020') return 'EU-27';
  return value === '' ? '—' : value;
}

function formatSixDecimals(value: number): string {
  return new Intl.NumberFormat('en-GB', {
    minimumFractionDigits: 6,
    maximumFractionDigits: 6,
  }).format(value);
}

function formatSignedSixDecimals(value: number): string {
  if (value === 0) {
    return `${formatSixDecimals(0)} pp`;
  }
  const sign = value > 0 ? '+' : '−';
  return `${sign}${formatSixDecimals(Math.abs(value))} pp`;
}

function buildCitation(territoryName: string, figureTitle: string): string {
  return `AI & Work in Europe — ${territoryName}, ${figureTitle}, ${SNAPSHOT_DISPLAY_DATE} snapshot`;
}

function pickMethodRefs(sources: SourcesCatalog, ids: readonly string[]): EvidenceMethodRef[] {
  const byId = new Map<string, MethodDocumentRef>(sources.methods.map((m) => [m.id, m]));
  const refs: EvidenceMethodRef[] = [];
  for (const id of ids) {
    const doc = byId.get(id);
    if (!doc) continue;
    refs.push({
      id: doc.id,
      title: doc.title,
      archivedPath: doc.relativePath,
      projectAnchor: `/project/under-the-hood/#method-${doc.id}`,
      sha256Short: doc.sha256.slice(0, 12),
    });
  }
  return refs;
}

function findModule(sources: SourcesCatalog, id: string): OfficialSourceModule | undefined {
  return sources.sourceModules.find((m) => m.id === id);
}

function appendGeoQuery(baseUrl: string, geo: string): string {
  if (!baseUrl.includes('eurostat/api/')) {
    return baseUrl;
  }
  if (baseUrl.includes('geo=')) {
    return baseUrl;
  }
  const sep = baseUrl.includes('?') ? '&' : '?';
  return `${baseUrl}${sep}geo=${encodeURIComponent(geo)}`;
}

function buildTieNoteForTerritory(territory: TerritoryBundle): string | null {
  const peer = territory.acrossEurope.shareTiePeers[0];
  if (!peer || territory.acrossEurope.shareRank === null) {
    return null;
  }
  return formatShareTieNote(
    territory.name,
    territory.acrossEurope.exposureSharePct,
    territory.acrossEurope.shareRank,
    peer.name,
    peer.exposureSharePct,
    peer.shareRank,
  );
}

function collectRelevantCaveats(
  territory: TerritoryBundle,
  allowedCodes: readonly TerritoryCaveat['code'][],
  extra: Array<{ label: string; detail: string }> = [],
): Array<{ label: string; detail: string }> {
  const allowed = new Set<string>(allowedCodes);
  const items: Array<{ label: string; detail: string }> = territory.caveats
    .filter((c) => allowed.has(c.code))
    .map((c) => ({ label: c.label, detail: c.detail }));

  for (const item of extra) {
    if (!items.some((existing) => existing.label === item.label)) {
      items.push(item);
    }
  }
  return items;
}

function buildCentralModelParameters(
  territory: TerritoryBundle,
  euSummary: EuSummary,
  occupations: OccupationsCatalog,
  extraItems: EvidenceParameterItem[] = [],
): NonNullable<EvidenceFigure['parameters']> {
  const { advancePct, taskCut, thresholdStrictAbove, highExposureOccupationCount } =
    euSummary.centralCase;
  const { totalUnitGroups, directScored, inheritedScored, unscoredArmedForces } =
    occupations.counts;
  const sens = territory.exposure.sensitivitySharePct;
  const sensEmp = territory.exposure.sensitivityEmployees;

  return {
    intro:
      'Fixed central technical assumptions for the 22 December 2026 archived edition (Workforce v2.2, Exposure v4.1).',
    items: [
      {
        name: 'Assumed technical advance (2027)',
        value: `+${advancePct}%`,
        rationale:
          'Central task-capability increment applied uniformly across scored task distributions before evaluating occupation thresholds.',
      },
      {
        name: 'Task exposure threshold',
        value: `≥ ${taskCut} / 100`,
        rationale:
          'Minimum task score required for an individual occupation task to count towards task coverage.',
      },
      {
        name: 'Occupation exposure threshold',
        value: `Strictly > ${thresholdStrictAbove} / 100`,
        rationale:
          'Evaluated at full unrounded precision before display rounding to select highly exposed ISCO-08 unit groups.',
      },
      {
        name: 'Selected ISCO-08 unit groups',
        value: `${highExposureOccupationCount} of ${totalUnitGroups} groups`,
        rationale: `Evaluated across ${directScored} directly scored groups, ${inheritedScored} inherited-score groups, and ${unscoredArmedForces} unscored armed forces groups.`,
      },
      {
        name: 'Business economy denominator scope',
        value: '2024 Eurostat SBS · 17 NACE Rev. 2 sections (B–N, P–S)',
        rationale:
          'Official 2024 employees (SAL_NR) across available sections. Occupational shares use UK 4-digit benchmark structure reconciled to national industry totals.',
      },
      ...extraItems,
    ],
    estimatedScope:
      'Share and headcount of covered 2024 business employees working in the 32 ISCO-08 unit groups scoring strictly above 60 under central 2027 technical assumptions.',
    excludedScope:
      'Public administration (NACE O), agriculture (A), confidential or missing 2024 SBS sections (Ireland B, D; Portugal B, C), and working proprietors outside employee counts.',
    sensitivitySummary: `Fixed 9-case methodological sensitivity range (0% / +7.5% / +15% advance × task cut 45 / 50 / 55): ${formatPercent(sens.min, 2)} to ${formatPercent(sens.max, 2)} (${formatCompactCount(sensEmp.min)} to ${formatCompactCount(sensEmp.max)} employees).`,
  };
}

function coverageDetail(territory: TerritoryBundle): string {
  const { coverageGapEmployees: gap, officialEmployees2024, excludedSectors } = territory.opening;
  if (gap === 0) return 'The sector total matches the official 2024 employee count.';
  const total = `The sector total is ${formatCount(Math.abs(gap))} ${gap > 0 ? 'below' : 'above'} the official 2024 count of ${formatCount(officialEmployees2024)} employees.`;
  // The partial-coverage caveat lives here, in the denominator, rather than in
  // the Key findings summary.
  if (!excludedSectors) return total;
  const where = territory.isEu
    ? excludedSectors.split(', ').join(' and for ')
    : `${excludedSectors} in ${placeName(territory.name)}`;
  return `${total} Partial coverage: counts for ${where} are confidential or unavailable, so they are left out, not counted as zero.`;
}

function buildOpeningEconomyFigure(
  territory: TerritoryBundle,
  sources: SourcesCatalog,
): EvidenceFigure {
  const figTitle = 'Business economy overview';
  const workforceMod = findModule(sources, 'workforce');
  const revenueMod = findModule(sources, 'revenue');

  const entUrl = appendGeoQuery(
    workforceMod?.urls['/empresas2024.json/url'] ??
      'https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/sbs_ovw_act?indic_sbs=ENT_NR&time=2024',
    territory.geo,
  );
  const empUrl = appendGeoQuery(
    workforceMod?.urls['/sbs24oc.json/url'] ??
      'https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/sbs_ovw_act?indic_sbs=EMP_NR&time=2024',
    territory.geo,
  );
  const salUrl = appendGeoQuery(
    revenueMod?.urls['/sal2024.json/url'] ??
      'https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/sbs_ovw_act?time=2024&indic_sbs=SAL_NR',
    territory.geo,
  );

  const caveats = collectRelevantCaveats(
    territory,
    ['missing_sections', 'cross_border_workplace'],
  );

  const csvColumns: CsvColumnDef[] = [
    { key: 'geo', label: 'Territory code', forceString: true, align: 'left', displayFormat: 'code' },
    { key: 'nace', label: 'NACE code', forceString: true, align: 'left', displayFormat: 'code' },
    { key: 'activity', label: 'Business activity (NACE Rev. 2)', align: 'left', displayFormat: 'text' },
    { key: 'enterprises', label: 'Enterprises (2024)', align: 'right', displayFormat: 'int' },
    { key: 'people_employed', label: 'People employed (2024)', align: 'right', displayFormat: 'int' },
    {
      key: 'included_employees',
      label: 'Included employees (2024)',
      align: 'right',
      displayFormat: 'int',
    },
    { key: 'firmShare', label: 'Enterprise share (%)', displayFormat: 'pct2' },
    { key: 'peopleShare', label: 'People employed share (%)', displayFormat: 'pct2' },
    { key: 'meanSize', label: 'People per enterprise', displayFormat: 'dec2' },
    { key: 'coverage_flag', label: 'Coverage flag', forceString: true, align: 'left', displayFormat: 'text' },
  ];

  const csvRows: Array<Record<string, CsvCellValue>> = territory.businesses.sections.map((sec) => {
    const flags: string[] = [];
    if (sec.missing) flags.push('Missing employee count');
    if (sec.enterprisesFlag) flags.push(`ENT:${sec.enterprisesFlag}`);
    if (sec.peopleFlag) flags.push(`EMP:${sec.peopleFlag}`);
    return {
      geo: territory.geo,
      nace: sec.nace,
      activity: sec.activity,
      enterprises: sec.enterprises,
      people_employed: sec.peopleEmployed,
      firmShare: sec.shareOfEnterprisesPct, peopleShare: sec.shareOfPeopleEmployedPct, meanSize: sec.impliedMeanSize,
      included_employees: sec.includedEmployees,
      coverage_flag: flags.length > 0 ? flags.join(', ') : null,
    };
  });

  const csvDataset: CsvDataset = {
    filename: buildCsvFilename(territory.slug, 'opening-economy', sources.snapshotDate),
    title: `${territory.name} — ${figTitle}`,
    territoryGeo: territory.geo,
    territoryName: territory.name,
    snapshotDate: sources.snapshotDate,
    source: 'Eurostat Structural Business Statistics (sbs_ovw_act, 2024)',
    unit: 'Enterprises and persons (headcount)',
    caveats: caveats.map((c) => `${c.label}: ${c.detail}`),
    columns: csvColumns,
    rows: csvRows,
  };

  return {
    id: 'opening-economy',
    title: figTitle,
    shortTitle: 'Business economy',
    territoryGeo: territory.geo,
    territorySlug: territory.slug,
    territoryName: territory.name,
    primaryKpi: `${formatCompactCount(territory.opening.enterprises2024)} enterprises`,
    primaryUnit: 'Enterprises, people employed and employees (2024)',
    dataNature: 'Observed',
    defaultAnchor: '#opening',
    snapshotDate: SNAPSHOT_DISPLAY_DATE,
    snapshotIso: sources.snapshotDate,
    overview: {
      question: 'How big is the observed business economy in 2024?',
      summary: `Eurostat Structural Business Statistics record ${formatCount(territory.opening.enterprises2024)} active enterprises, ${formatCount(territory.opening.peopleEmployed2024)} people employed (including working proprietors) and ${formatCount(territory.opening.officialEmployees2024)} official employees in ${placeName(territory.name)} in 2024.`,
      scope: `${territory.opening.sectionsIncluded} NACE Rev. 2 business economy sections (B–N, P–S).`,
      population: 'Observed enterprises, people employed and paid employees in business sectors.',
      period: 'Reference year 2024 · Archived snapshot 22 December 2026',
      limit:
        'Observed business-register counts only. Excludes agriculture (A), public administration (O) and household employers (T); people employed include working proprietors whereas exposure rates use paid employees.',
      caveats,
    },
    calculation: {
      tabLabel: 'Definition',
      formulaWords:
        'For each sector, divide its enterprise or employment count by the corresponding 2024 Eurostat SBS total. Mean size divides people employed by enterprises in that sector. A few large employers can raise the mean above the median. Included employees equal the sum of paid employees (SAL_NR) across NACE Rev. 2 sections with available observations.',
      substitution: `Enterprises = ${formatCount(territory.opening.enterprises2024)} · People employed = ${formatCount(territory.opening.peopleEmployed2024)} · Official employees = ${formatCount(territory.opening.officialEmployees2024)} · Included employees = ${formatCount(territory.opening.includedEmployees)}`,
      aggregationRule:
        'Official territory totals come from the published SBS business-economy total row; section rows are listed at NACE Rev. 2 section level without double-counting parent and child divisions.',
      roundingNote: ROUNDING_DISPLAY_NOTE,
      versionNote: 'Observed Eurostat SBS 2024 (NACE Rev. 2) · Snapshot 22 December 2026',
      components: [
        {
          label: 'Active enterprises (ENT_NR)',
          value: formatCount(territory.opening.enterprises2024),
          note: `Compact display: ${formatCompactCount(territory.opening.enterprises2024)}`,
        },
        {
          label: 'People employed (EMP_NR)',
          value: formatCount(territory.opening.peopleEmployed2024),
          note: 'Includes working proprietors and unpaid family workers',
        },
        {
          label: 'Official employees (SAL_NR)',
          value: formatCount(territory.opening.officialEmployees2024),
          note: 'Paid employees across the official 2024 SBS business economy',
        },
        {
          label: 'Included employees across available sections',
          value: formatCount(territory.opening.includedEmployees),
          note: coverageDetail(territory),
        },
      ],
      tieNote: null,
    },
    // Pure observed figure: omit Parameters tab completely
    parameters: null,
    sources: {
      tableCaption: `2024 Eurostat SBS business economy sections for ${placeName(territory.name)} (17 NACE Rev. 2 sections)`,
      officialLinks: [
        {
          agency: 'Eurostat',
          label: 'SBS 2024 — Active enterprises (ENT_NR)',
          url: entUrl,
          datasetCode: 'sbs_ovw_act',
          updatedOrEdition: '2024 · NACE Rev. 2',
          external: true,
        },
        {
          agency: 'Eurostat',
          label: 'SBS 2024 — People employed (EMP_NR)',
          url: empUrl,
          datasetCode: 'sbs_ovw_act',
          updatedOrEdition: '2024 · NACE Rev. 2',
          external: true,
        },
        {
          agency: 'Eurostat',
          label: 'SBS 2024 — Paid employees (SAL_NR)',
          url: salUrl,
          datasetCode: 'sbs_ovw_act',
          updatedOrEdition: revenueMod?.dates['/sal2024.json/actualizado']?.slice(0, 10) ?? '2026-09-30',
          external: true,
        },
      ],
      methodRefs: pickMethodRefs(sources, ['employment']),
      archivedDatasetRefs: [
        'English/data/enterprises-2024.csv',
        'English/data/revenue-sections.csv',
      ],
      citation: buildCitation(territory.name, figTitle),
      liveSourceNotice: LIVE_SOURCE_NOTICE,
      csvDataset,
    },
  };
}

function buildWorkFigure(
  id: 'industry-mix' | 'task-scores' | 'occupation-scores',
  t: TerritoryBundle,
  eu: EuSummary,
  s: SourcesCatalog,
  o: OccupationsCatalog,
): EvidenceFigure {
  const industry = id === 'industry-mix',
    tasks = id === 'task-scores';
  const jobs = o.illustrativeOccupations,
    mix = t.peopleAndTasks;
  const title = industry
    ? 'Occupations in information and communication'
    : tasks
      ? 'Task scores of two occupations'
      : 'Technical exposure by occupation';
  const population = industry
    ? 'Paid employees in NACE J'
    : tasks
      ? 'Eight equally weighted tasks per occupation'
      : 'ISCO-08 unit groups';
  const formula = industry
    ? 'Multiply each occupation’s modelled share by the number of employees in the sector. The three largest groups are selected from the full distribution.'
    : tasks
      ? 'Apply the technical advance to each task score, capped at 100. Count scores at or above the task cut. Each task carries the same weight.'
      : 'With all inputs present, the score combines mean task exposure (30%), applicability (15%), task coverage (35%) and autonomy (20%). Missing lab weights move to the task mean.';
  const summary = industry
    ? `In ${placeName(t.name)}, ${formatPercent(mix.sectorUnclassified)} of this sector’s workforce cannot be assigned to a four-digit occupation.`
    : tasks
      ? `${jobs.map((d) => `${d.name}: ${d.exposedTasks} of ${d.totalTasks} tasks reach ${o.centralTaskCut}.`).join(' ')} These proportions measure listed tasks, irrespective of how much time they take.`
      : `${o.counts.highExposureCentral} occupations score strictly above ${o.thresholdStrictAbove}. The same scores apply in every country.`;
  const substitution = industry
    ? `${formatCount(mix.spotlightSectorEmployees)} employees × ${formatPercent(mix.sectorMix[0]!.share, 3)} in ${mix.sectorMix[0]!.name}`
    : tasks
      ? jobs
          .map(
            (d) =>
              `${d.name}: ${d.exposedTasks} ÷ ${d.totalTasks} × 100 = ${formatPercent(d.taskCoveragePct)}. The combined occupation score is ${formatCount(d.exposureScore2027, 2)}.`,
          )
          .join(' ')
      : `${o.counts.directScored} direct + ${o.counts.inheritedScored} inherited scores. ${o.counts.unscoredArmedForces} groups have no score.`;
  const archived = industry
    ? ['data/workforce-2024.zip', 'data/revenue-sections.csv']
    : tasks
      ? ['Occupations.html', 'data/exposure-isco.csv']
      : ['data/exposure-isco.csv'];
  const col = (
    key: string,
    label: string,
    displayFormat: CsvColumnFormat = 'text',
  ): CsvColumnDef => ({ key, label, displayFormat, forceString: displayFormat === 'code' });
  const columns = industry
    ? [
        col('code', 'ISCO-08', 'code'),
        col('name', 'Occupation'),
        col('share', 'Sector share (%)', 'pct3'),
      ]
    : tasks
      ? [
          col('code', 'ISCO-08', 'code'),
          col('occupation', 'Occupation'),
          col('index', 'Task', 'int'),
          col('description', 'Task description'),
          col('base', 'Base score', 'dec2'),
          col('score', 'Adjusted score', 'dec2'),
          col('result', 'Threshold'),
          col('source', 'Evidence'),
        ]
      : [
          col('code', 'ISCO-08', 'code'),
          col('name', 'Occupation'),
          col('score', 'Score out of 100', 'dec2'),
          col('source', 'Evidence'),
        ];
  const rows: CsvDataset['rows'] = industry
    ? [
        ...mix.sectorMix.map(({ code, name, share }) => ({ code, name, share })),
        { code: null, name: 'Unclassified', share: mix.sectorUnclassified },
      ]
    : tasks
      ? jobs.flatMap((d) =>
          d.tasks.map((r) => ({
            code: d.code,
            occupation: d.name,
            index: r.index,
            description: r.description,
            base: r.baseScore100,
            score: r.centralScore100,
            result: r.passesThreshold ? 'Reached' : 'Below',
            source: r.sourceTag,
          })),
        )
      : o.unitGroups.map((g) => ({
          code: g.code,
          name: g.name,
          score: g.exposureScore2027,
          source: g.iscoType,
        }));
  const refs = industry ? ['workforce', 'employment'] : ['occupations'];
  const links: EvidenceSourceLink[] = industry
    ? [
        {
          agency: 'Eurostat',
          label: 'Employment by economic activity and occupation',
          url: appendGeoQuery(findModule(s, 'workforce')!.urls['/cruce24.json/url']!, t.geo),
          external: true,
        },
      ]
    : [
        {
          agency: 'ILO and NASK',
          label: 'Generative AI task scores',
          url: 'https://github.com/pgmyrek/2025_GenAI_scores_ISCO08',
          external: true,
        },
        {
          agency: 'ILO',
          label: 'Occupation codes',
          url: findModule(s, 'exposure')!.urls['/ciuo.csv/url']!,
          external: true,
        },
      ];
  return {
    id,
    title,
    shortTitle: title,
    territoryGeo: t.geo,
    territorySlug: t.slug,
    territoryName: t.name,
    primaryKpi: industry
      ? formatCount(mix.spotlightSectorEmployees)
      : tasks
        ? jobs.map((d) => `${d.exposedTasks} / ${d.totalTasks}`).join(' · ')
        : String(o.counts.highExposureCentral),
    primaryUnit: industry
      ? population
      : tasks
        ? 'Listed tasks reaching the cut'
        : 'Groups above the threshold',
    dataNature: 'Model estimate',
    defaultAnchor: getDefaultAnchorForFigure(id),
    snapshotDate: SNAPSHOT_DISPLAY_DATE,
    snapshotIso: s.snapshotDate,
    overview: {
      question: industry
        ? 'Who works in this sector?'
        : tasks
          ? 'Which tasks reach the cut?'
          : 'Which occupations meet the threshold?',
      summary,
      scope: industry
        ? 'One activity, all enterprise sizes, including unclassified employees.'
        : 'Common occupational catalogue across all 27 countries.',
      population,
      period: industry ? '2024 employment' : '2027 technical assumptions',
      limit: PERSISTENT_NON_PREDICTION_LIMIT,
      caveats: [],
    },
    calculation: {
      tabLabel: 'Calculation',
      formulaWords: formula,
      substitution,
      aggregationRule: industry
        ? 'Other occupations combine all identified groups outside the top three. Unclassified employees remain separate.'
        : 'Counts refer to occupations or tasks. They carry no employment weights.',
      roundingNote: ROUNDING_DISPLAY_NOTE,
      versionNote: industry ? 'Workforce 2.2' : 'Exposure 4.1',
      components: tasks
        ? jobs.flatMap((d) =>
            d.components.map((c) => ({
              label: `${d.name} · ${c.label}`,
              value: c.score + ' × ' + c.weight + '%',
              rawValue: String((c.score * c.weight) / 100),
              note: 'Contribution in points',
            })),
          )
        : [],
      tieNote: null,
    },
    parameters: industry
      ? {
          intro: 'Occupational shares are estimated for the industry as a whole.',
          items: [
            {
              name: 'Industry',
              value: 'NACE J · All sizes',
              rationale: 'Each enterprise is counted in one size view.',
            },
          ],
          estimatedScope: 'Survey-based occupational mix applied to employees.',
          excludedScope: 'No allocation of unclassified employees to unit groups.',
          sensitivitySummary: null,
        }
      : buildCentralModelParameters(t, eu, o),
    sources: {
      tableCaption: title,
      officialLinks: links,
      methodRefs: pickMethodRefs(s, refs),
      archivedDatasetRefs: archived,
      citation: buildCitation(t.name, title),
      liveSourceNotice: LIVE_SOURCE_NOTICE,
      csvDataset: {
        filename: buildCsvFilename(t.slug, id, s.snapshotDate),
        title,
        territoryGeo: t.geo,
        territoryName: t.name,
        snapshotDate: s.snapshotDate,
        source: archived.join(', '),
        unit: population,
        caveats: [],
        columns,
        rows,
      },
    },
  };
}

function buildNationalShareFigure(
  territory: TerritoryBundle,
  euSummary: EuSummary,
  sources: SourcesCatalog,
  occupations: OccupationsCatalog,
): EvidenceFigure {
  const figTitle = territory.isEu
    ? 'EU-27 employee exposure share'
    : 'National employee exposure share';

  const exposed = territory.exposure.exposedEmployees;
  const included = territory.exposure.includedEmployees;
  const sharePct = territory.exposure.exposureSharePct;
  const euSharePct = euSummary.headline.exposureSharePct;
  const gapPp = territory.acrossEurope.euGapPp;
  const tieNote = buildTieNoteForTerritory(territory);

  const extraCaveats: Array<{ label: string; detail: string }> = [];
  if (territory.acrossEurope.isNearEuBenchmark) {
    extraCaveats.push({
      label: 'Close to EU-27 share',
      detail: `${placeName(territory.name, true)} sits close to the EU share (${formatPercent(sharePct, 3)} versus EU-27 ${formatPercent(euSharePct, 3)}; exact difference ${formatSignedSixDecimals(gapPp)}).`,
    });
  }
  if (territory.payAndProtection.payGate.hasUnvaluedExclusion) {
    extraCaveats.push({
      label: 'ISCO 5244 included in exposure counts',
      detail: `${formatCount(territory.payAndProtection.payGate.excludedUnvaluedEmployees, 2)} contact centre salespersons (ISCO 5244) remain fully counted in this exposure share and are only excluded from 2025 tax-bracket pay valuation.`,
    });
  }

  const caveats = collectRelevantCaveats(
    territory,
    [
      'missing_sections',
      'cross_border_workplace',
      'share_tie_2dp',
      'near_eu_benchmark',
      'unvalued_isco_5244',
    ],
    extraCaveats,
  );

  const revenueMod = findModule(sources, 'revenue');
  const exposureMod = findModule(sources, 'exposure');

  const salUrl = appendGeoQuery(
    revenueMod?.urls['/sal2024.json/url'] ??
      'https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/sbs_ovw_act?time=2024&indic_sbs=SAL_NR',
    territory.geo,
  );

  const gapDescription = territory.isEu
    ? 'This is the EU-27 aggregate benchmark, computed as the ratio of 27-country sums.'
    : territory.acrossEurope.isNearEuBenchmark
      ? `${placeName(territory.name, true)} sits close to the EU share (${formatSignedPp(gapPp, 3)} exact versus EU-27 ${formatPercent(euSharePct, 2)}).`
      : `${placeName(territory.name, true)} sits ${formatSignedPp(gapPp, 2)} versus the EU-27 share of ${formatPercent(euSharePct, 2)}.`;

  const substitution = territory.isEu
    ? `100 × ${formatCount(exposed, 2)} / ${formatCount(included, 0)} = ${formatSixDecimals(sharePct)}% (displayed ${formatPercent(sharePct, 2)})`
    : `100 × ${formatCount(exposed, 2)} / ${formatCount(included, 0)} = ${formatSixDecimals(sharePct)}% (displayed ${formatPercent(sharePct, 2)}) · Gap vs EU-27: ${formatSixDecimals(sharePct)}% − ${formatSixDecimals(euSharePct)}% = ${formatSignedSixDecimals(gapPp)} (displayed ${formatSignedPp(gapPp, 2)})`;

  const topOccs = territory.exposure.byOccupation.slice(0, 6);
  const topOccSum = topOccs.reduce((acc, row) => acc + row.exposedEmployees, 0);
  const remainingOccSum = exposed - topOccSum;

  const components: EvidenceFormulaRow[] = [
    {
      label: 'Estimated exposed employees (numerator)',
      value: formatCount(exposed, 2),
      rawValue: formatSixDecimals(exposed),
      note: `Sum across all ${euSummary.centralCase.highExposureOccupationCount} ISCO-08 groups scoring > ${euSummary.centralCase.thresholdStrictAbove}`,
    },
    {
      label: 'Covered business employees (denominator)',
      value: formatCount(included, 0),
      note: coverageDetail(territory),
    },
    {
      label: 'Unrounded exposure share',
      value: `${formatSixDecimals(sharePct)}%`,
      note: `Displayed as ${formatPercent(sharePct, 2)} (${formatPercent(sharePct, 3)} at 3 decimals)`,
    },
    {
      label: 'EU-27 reference share',
      value: `${formatSixDecimals(euSharePct)}%`,
      note: `EU-27: ${formatCount(euSummary.headline.exposedEmployees, 2)} / ${formatCount(euSummary.headline.includedEmployees, 0)} (${formatPercent(euSharePct, 2)})`,
    },
    ...(!territory.isEu
      ? [
          {
            label: 'Unrounded gap versus EU-27',
            value: formatSignedSixDecimals(gapPp),
            note: `Displayed as ${formatSignedPp(gapPp, 2)}`,
          },
        ]
      : []),
    ...topOccs.map((occ) => ({
      label: `ISCO ${occ.isco} · ${occ.name}`,
      value: formatCount(occ.exposedEmployees, 2),
      note: `${formatPercent(occ.shareOfExposedPct, 2)} of exposed · ${formatPercent(occ.shareOfIncludedPct, 2)} of covered employees`,
    })),
    {
      label: `Remaining ${territory.exposure.byOccupation.length - topOccs.length} selected ISCO-08 groups`,
      value: formatCount(remainingOccSum, 2),
      note: 'All 32 selected groups sum exactly to the unrounded numerator',
    },
  ];

  const csvColumns: CsvColumnDef[] = [
    { key: 'geo', label: 'Territory code', forceString: true, align: 'left', displayFormat: 'code' },
    { key: 'isco', label: 'ISCO-08 code', forceString: true, align: 'left', displayFormat: 'code' },
    { key: 'occupation', label: 'Occupation unit group', align: 'left', displayFormat: 'text' },
    {
      key: 'exposed_employees',
      label: 'Exposed employees',
      align: 'right',
      displayFormat: 'dec2',
    },
    {
      key: 'share_of_exposed_pct',
      label: 'Share of exposed (%)',
      align: 'right',
      displayFormat: 'pct2',
    },
    {
      key: 'share_of_included_pct',
      label: 'Share of covered employees (%)',
      align: 'right',
      displayFormat: 'pct3',
    },
  ];

  const csvRows: Array<Record<string, CsvCellValue>> = territory.exposure.byOccupation.map(
    (occ) => ({
      geo: territory.geo,
      isco: occ.isco,
      occupation: occ.name,
      exposed_employees: occ.exposedEmployees,
      share_of_exposed_pct: occ.shareOfExposedPct,
      share_of_included_pct: occ.shareOfIncludedPct,
    }),
  );

  const csvDataset: CsvDataset = {
    filename: buildCsvFilename(territory.slug, 'national-share', sources.snapshotDate),
    title: `${territory.name} — ${figTitle}`,
    territoryGeo: territory.geo,
    territoryName: territory.name,
    snapshotDate: sources.snapshotDate,
    source: 'AI & Work in Europe (Workforce v2.2, Exposure v4.1, Eurostat SBS 2024)',
    unit: 'Employees and percentage of covered business employees',
    caveats: caveats.map((c) => `${c.label}: ${c.detail}`),
    columns: csvColumns,
    rows: csvRows,
  };

  return {
    id: 'national-share',
    title: figTitle,
    shortTitle: 'National share',
    territoryGeo: territory.geo,
    territorySlug: territory.slug,
    territoryName: territory.name,
    primaryKpi: formatPercent(sharePct, 2),
    primaryUnit: 'Share of covered business employees (%)',
    dataNature: 'Model estimate',
    defaultAnchor: '#across-europe',
    snapshotDate: SNAPSHOT_DISPLAY_DATE,
    snapshotIso: sources.snapshotDate,
    overview: {
      question: 'What share of covered business employees work in highly exposed occupations?',
      summary: `An estimated ${formatCount(exposed)} of the ${formatCount(included)} covered employees in ${placeName(territory.name)} work in occupations scoring strictly above 60. ${gapDescription}`,
      scope: `${territory.opening.sectionsIncluded} NACE Rev. 2 sections (${formatPercent(territory.exposure.classifiedPct, 2)} classified to 4-digit ISCO-08; unclassified employees remain in the denominator).`,
      population: '2024 Eurostat SBS paid employees in covered business sectors.',
      period: '2024 employment · 2027 technical assumptions · Snapshot 22 December 2026',
      limit: PERSISTENT_NON_PREDICTION_LIMIT,
      caveats,
    },
    calculation: {
      tabLabel: 'Calculation',
      formulaWords:
        'Sum estimated employees across the 32 ISCO-08 unit groups scoring strictly above 60, divide by covered business employees across available NACE sections, and multiply by 100.',
      substitution,
      aggregationRule: territory.isEu
        ? 'We divide the total number of exposed employees across the 27 member states by their combined covered workforce. Larger workforces carry more weight.'
        : 'All 32 occupation weights are summed once per territory–ISCO pair at full floating-point precision before dividing by national covered employees.',
      roundingNote: ROUNDING_DISPLAY_NOTE,
      versionNote: 'Workforce v2.2 · Exposure v4.1 · Central case (+7.5%, task cut 50, > 60)',
      components,
      tieNote,
    },
    parameters: buildCentralModelParameters(territory, euSummary, occupations),
    sources: {
      tableCaption: `32 highly exposed ISCO-08 unit groups contributing to ${possessiveName(territory.name)} ${formatPercent(sharePct, 2)} share`,
      officialLinks: [
        {
          agency: 'Eurostat',
          label: 'SBS 2024 — Paid employees by NACE activity (SAL_NR)',
          url: salUrl,
          datasetCode: 'sbs_ovw_act',
          updatedOrEdition: revenueMod?.dates['/sal2024.json/actualizado']?.slice(0, 10) ?? '2026-09-30',
          external: true,
        },
        {
          agency: 'ILO / NASK',
          label: 'Generative AI exposure scores for ISCO-08 (Gmyrek et al., 2025)',
          url:
            exposureMod?.urls['/oit.xlsx/url'] ??
            'https://raw.githubusercontent.com/pgmyrek/2025_GenAI_scores_ISCO08/main/Final_Scores_ISCO08_Gmyrek_et_al_2025.xlsx',
          datasetCode: 'ISCO-08 task scores',
          updatedOrEdition: '2025',
          external: true,
        },
        {
          agency: 'Microsoft Research',
          label: 'Working with AI — Occupational applicability scores',
          url:
            exposureMod?.urls['/ms.csv/url'] ??
            'https://raw.githubusercontent.com/microsoft/working-with-ai/main/ai_applicability_scores.csv',
          datasetCode: 'ai_applicability_scores',
          external: true,
        },
      ],
      methodRefs: pickMethodRefs(sources, ['vulnerability', 'occupations', 'workforce']),
      archivedDatasetRefs: [
        'English/data/vulnerability-central.csv',
        'English/data/scenario-groups.csv',
        'English/data/scenario-weights.csv',
        'English/data/revenue-sections.csv',
      ],
      citation: buildCitation(territory.name, figTitle),
      liveSourceNotice: LIVE_SOURCE_NOTICE,
      csvDataset,
    },
  };
}

function buildDualRankFigure(
  territory: TerritoryBundle,
  euSummary: EuSummary,
  sources: SourcesCatalog,
  occupations: OccupationsCatalog,
): EvidenceFigure {
  const figTitle = 'Dual European ranking (share rank vs count rank)';
  const { shareRank, countRank, exposureSharePct, euGapPp, isSameShareAndCountRank } =
    territory.acrossEurope;
  const tieNote = buildTieNoteForTerritory(territory);

  const aboveCount = euSummary.memberStateRankings.filter(
    (m) => m.exposureSharePct > euSummary.headline.exposureSharePct,
  ).length;

  const primaryKpi = territory.isEu
    ? `${aboveCount} above EU share`
    : `${formatOrdinal(shareRank)} by share · ${formatOrdinal(countRank)} by count`;

  const extraCaveats: Array<{ label: string; detail: string }> = [];
  if (isSameShareAndCountRank) {
    extraCaveats.push({
      label: 'Same rank under both measures',
      detail: `${placeName(territory.name, true)} ranks ${formatOrdinal(shareRank)} by exposure share and ${formatOrdinal(countRank)} by exposed employee count.`,
    });
  }
  if (territory.acrossEurope.isNearEuBenchmark) {
    extraCaveats.push({
      label: 'Close to EU-27 share',
      detail: `${placeName(territory.name, true)} sits close to the EU share (${formatSignedPp(euGapPp, 3)} exact).`,
    });
  }

  const caveats = collectRelevantCaveats(
    territory,
    [
      'missing_sections',
      'cross_border_workplace',
      'share_tie_2dp',
      'same_share_count_rank',
      'near_eu_benchmark',
    ],
    extraCaveats,
  );

  const sortedByShare = [...euSummary.memberStateRankings].sort(
    (a, b) => a.shareRank - b.shareRank,
  );
  const countLeader = sortedByShare.find((m) => m.countRank === 1)!;

  const summaryText = territory.isEu
    ? `Across the 27 EU member states, ${aboveCount} sit above the ${formatPercent(euSummary.headline.exposureSharePct, 2)} EU-27 share. Small service-heavy economies lead by exposure share, while the largest labour markets lead by exposed employee count.`
    : isSameShareAndCountRank
      ? `${placeName(territory.name, true)} holds the same rank under both measures: ${formatOrdinal(shareRank)} by exposure share (${formatPercent(exposureSharePct, 2)}) and ${formatOrdinal(countRank)} by exposed employee count (${formatCompactCount(territory.exposure.exposedEmployees)}).`
      : `${placeName(territory.name, true)} ranks ${formatOrdinal(shareRank)} of 27 by national exposure share (${formatPercent(exposureSharePct, 2)}) and ${formatOrdinal(countRank)} of 27 by exposed employee count (${formatCompactCount(territory.exposure.exposedEmployees)}).`;

  const substitution = territory.isEu
    ? `Share leader: Luxembourg (${formatPercent(sortedByShare[0]?.exposureSharePct, 2)}, 1st) · Share floor: Lithuania (${formatPercent(sortedByShare[sortedByShare.length - 1]?.exposureSharePct, 2)}, 27th) · EU-27 benchmark: ${formatPercent(euSummary.headline.exposureSharePct, 2)} (outside 1–27 ranking)`
    : `${territory.name} unrounded share = ${formatSixDecimals(exposureSharePct)}% → ${formatOrdinal(shareRank)} of 27 · Unrounded exposed employees = ${formatCount(territory.exposure.exposedEmployees, 2)} → ${formatOrdinal(countRank)} of 27`;

  const components: EvidenceFormulaRow[] = territory.isEu
    ? [
        {
          label: 'EU-27 reference share (not ranked)',
          value: formatPercent(euSummary.headline.exposureSharePct, 3),
          note: `${aboveCount} member states above benchmark, ${27 - aboveCount} below`,
        },
        {
          label: '1st by exposure share',
          value: `${sortedByShare[0]!.name} (${formatPercent(sortedByShare[0]!.exposureSharePct, 2)})`,
          note: `${formatOrdinal(sortedByShare[0]!.countRank)} by count (${formatCompactCount(sortedByShare[0]!.exposedEmployees)})`,
        },
        {
          label: '1st by exposed employee count',
          value: `${countLeader.name} (${formatCompactCount(countLeader.exposedEmployees)})`,
          note: `${formatOrdinal(countLeader.shareRank)} by exposure share (${formatPercent(countLeader.exposureSharePct, 2)}) · ${formatPercent(countLeader.euContributionPct, 2)} of EU total`,
        },
      ]
    : [
        {
          label: 'Exposure share rank (1–27)',
          value: formatOrdinal(shareRank),
          note: `Unrounded share: ${formatSixDecimals(exposureSharePct)}% (displayed ${formatPercent(exposureSharePct, 2)})`,
        },
        {
          label: 'Exposed employee count rank (1–27)',
          value: formatOrdinal(countRank),
          note: `Unrounded count: ${formatCount(territory.exposure.exposedEmployees, 2)} employees`,
        },
        {
          label: 'Rank shift (share rank − count rank)',
          value:
            shareRank !== null && countRank !== null
              ? shareRank === countRank
                ? '0 positions (same rank under both measures)'
                : `${shareRank - countRank > 0 ? '+' : '−'}${Math.abs(shareRank - countRank)} positions`
              : 'Not available',
          note: 'Positive shifts indicate larger national employee volume relative to rate rank',
        },
        {
          label: 'Gap versus EU-27 share',
          value: formatSignedSixDecimals(euGapPp),
          note: `EU-27 benchmark: ${formatPercent(euSummary.headline.exposureSharePct, 2)} (excluded from 1–27 ranking)`,
        },
      ];

  const csvColumns: CsvColumnDef[] = [
    { key: 'geo', label: 'Territory code', forceString: true, align: 'left', displayFormat: 'code' },
    { key: 'territory', label: 'Territory', align: 'left', displayFormat: 'text' },
    { key: 'share_rank', label: 'Share rank', align: 'right', displayFormat: 'int' },
    { key: 'exposure_share_pct', label: 'Exposure share (%)', align: 'right', displayFormat: 'pct3' },
    { key: 'count_rank', label: 'Count rank', align: 'right', displayFormat: 'int' },
    { key: 'exposed_employees', label: 'Exposed employees', align: 'right', displayFormat: 'dec2' },
    { key: 'eu_gap_pp', label: 'Gap vs EU-27 (pp)', align: 'right', displayFormat: 'signedPp2' },
    { key: 'coverage_flag', label: 'Coverage note', forceString: true, align: 'left', displayFormat: 'text' },
  ];

  const csvRows: Array<Record<string, CsvCellValue>> = [
    {
      geo: 'EU27_2020',
      territory: 'European Union (EU-27) [Benchmark]',
      share_rank: null,
      exposure_share_pct: euSummary.headline.exposureSharePct,
      count_rank: null,
      exposed_employees: euSummary.headline.exposedEmployees,
      eu_gap_pp: 0,
      coverage_flag: 'Benchmark (excluded from 1–27 ranking); inherits IE (B, D) and PT (B, C)',
    },
    ...sortedByShare.map((entry) => ({
      geo: entry.geo,
      territory: entry.name,
      share_rank: entry.shareRank,
      exposure_share_pct: entry.exposureSharePct,
      count_rank: entry.countRank,
      exposed_employees: entry.exposedEmployees,
      eu_gap_pp: entry.euGapPp,
      coverage_flag:
        entry.missingSections ??
        (entry.isSameShareAndCountRank ? 'Same rank under both measures' : null),
    })),
  ];

  const csvDataset: CsvDataset = {
    filename: buildCsvFilename(territory.slug, 'dual-rank', sources.snapshotDate),
    title: `${territory.name} — ${figTitle}`,
    territoryGeo: territory.geo,
    territoryName: territory.name,
    snapshotDate: sources.snapshotDate,
    source: 'AI & Work in Europe — vulnerability-central.csv (22 December 2026)',
    unit: 'Rank (1–27), percentage (%), employees, percentage points (pp)',
    caveats: caveats.map((c) => `${c.label}: ${c.detail}`),
    columns: csvColumns,
    rows: csvRows,
  };

  return {
    id: 'dual-rank',
    title: figTitle,
    shortTitle: 'Dual ranking',
    territoryGeo: territory.geo,
    territorySlug: territory.slug,
    territoryName: territory.name,
    primaryKpi,
    primaryUnit: 'Member-state ranks (1–27, unrounded)',
    dataNature: 'Model estimate',
    defaultAnchor: '#across-europe',
    snapshotDate: SNAPSHOT_DISPLAY_DATE,
    snapshotIso: sources.snapshotDate,
    overview: {
      question: 'Why does a country’s rank change between exposure rate and employee count?',
      summary: summaryText,
      scope: 'All 27 EU member states (Eurostat ISO-2 codes including EL for Greece); EU-27 shown as benchmark outside ranks 1–27.',
      population: '2024 SBS covered business employees across available NACE sections.',
      period: '2024 employment · 2027 technical assumptions · Snapshot 22 December 2026',
      limit: `${PERSISTENT_NON_PREDICTION_LIMIT} Do not sum the EU-27 benchmark row with individual member states.`,
      caveats,
    },
    calculation: {
      tabLabel: 'Calculation',
      formulaWords:
        'Sort the 27 member states in descending order using full unrounded exposure share (%) for share rank and full unrounded exposed employees for count rank. Exclude EU-27 from the 1–27 ranking.',
      substitution,
      aggregationRule:
        'Ranks use exact unrounded values, so two countries can show the same rounded share and hold different places. Countries with identical unrounded values would share rank.',
      roundingNote: ROUNDING_DISPLAY_NOTE,
      versionNote: 'Workforce v2.2 · Exposure v4.1 · vulnerability-central.csv',
      components,
      tieNote,
    },
    parameters: buildCentralModelParameters(territory, euSummary, occupations, [
      {
        name: 'Ranking protocol',
        value: '27 member states · Unrounded descending sort',
        rationale:
          'The ranking covers the 27 member states. The EU figure combines their employee counts.',
      },
    ]),
    sources: {
      tableCaption: 'All 27 EU member states plus EU-27 benchmark ordered by unrounded exposure share',
      officialLinks: [
        {
          agency: 'Eurostat',
          label: 'SBS 2024 — Paid employees across EU-27 member states (SAL_NR)',
          url: 'https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/sbs_ovw_act?time=2024&indic_sbs=SAL_NR',
          datasetCode: 'sbs_ovw_act',
          updatedOrEdition: '2024 · NACE Rev. 2',
          external: true,
        },
      ],
      methodRefs: pickMethodRefs(sources, ['vulnerability', 'workforce']),
      archivedDatasetRefs: ['English/data/vulnerability-central.csv'],
      citation: buildCitation(territory.name, figTitle),
      liveSourceNotice: LIVE_SOURCE_NOTICE,
      csvDataset,
    },
  };
}

function buildEuContributionFigure(
  territory: TerritoryBundle,
  euSummary: EuSummary,
  sources: SourcesCatalog,
  occupations: OccupationsCatalog,
): EvidenceFigure {
  const figTitle = 'Contribution to EU-27 exposed employees';
  const euTotalExposed = euSummary.headline.exposedEmployees;
  const terrExposed = territory.exposure.exposedEmployees;
  const contribPct = territory.acrossEurope.euContributionPct;
  const countRank = territory.acrossEurope.countRank;

  const sortedByCount = [...euSummary.memberStateRankings].sort(
    (a, b) => a.countRank - b.countRank,
  );
  const top3 = sortedByCount.slice(0, 3);
  const top3Pct = euSummary.headline.topThreeContributionPct;

  const caveats = collectRelevantCaveats(territory, [
    'missing_sections',
    'cross_border_workplace',
    'unvalued_isco_5244',
  ]);

  const summaryText = territory.isEu
    ? `Across the EU-27, an estimated ${formatCount(euTotalExposed, 2)} covered business employees work in highly exposed occupations. Germany (${formatPercent(top3[0]?.euContributionPct, 2)}), France (${formatPercent(top3[1]?.euContributionPct, 2)}) and Italy (${formatPercent(top3[2]?.euContributionPct, 2)}) account for ${formatPercent(top3Pct, 2)} of the EU total.`
    : `${placeName(territory.name, true)} accounts for ${formatPercent(contribPct, 2)} of all estimated exposed employees in the EU-27 (${formatCount(terrExposed, 2)} of ${formatCount(euTotalExposed, 2)}), ranking ${formatOrdinal(countRank)} of 27. Because every member state divides by the same EU-27 denominator, EU contribution shares the exact same 1–27 rank order as exposed employee count.`;

  const substitution = territory.isEu
    ? `Sum of 27 member states = ${formatCount(euTotalExposed, 2)} exposed employees = 100.000000% · Top 3 (${euSummary.headline.topThreeCodes.join(' + ')}) = ${formatSixDecimals(top3Pct)}% (displayed ${formatPercent(top3Pct, 2)})`
    : `100 × ${formatCount(terrExposed, 2)} / ${formatCount(euTotalExposed, 2)} = ${formatSixDecimals(contribPct)}% (displayed ${formatPercent(contribPct, 2)})`;

  const components: EvidenceFormulaRow[] = [
    {
      label: territory.isEu
        ? 'EU-27 exposed employees (27-country sum)'
        : `${territory.name} exposed employees (numerator)`,
      value: formatCount(terrExposed, 2),
      rawValue: formatSixDecimals(terrExposed),
      note: territory.isEu
        ? 'Exact reconciliation across all 27 EU member states'
        : `Count & contribution rank: ${formatOrdinal(countRank)} of 27`,
    },
    {
      label: 'EU-27 total exposed employees (common denominator)',
      value: formatCount(euTotalExposed, 2),
      rawValue: formatSixDecimals(euTotalExposed),
      note: 'Identical denominator for every member state — rank order never changes between count and EU share',
    },
    ...top3.map((entry) => ({
      label: `#${entry.countRank} ${entry.name} (${entry.geo})`,
      value: formatPercent(entry.euContributionPct, 2),
      note: `${formatCount(entry.exposedEmployees, 2)} exposed employees`,
    })),
    {
      label: 'Remaining 24 member states combined',
      value: formatPercent(100 - top3Pct, 2),
      note: `All 27 contributions sum to exactly 100.00%`,
    },
  ];

  const csvColumns: CsvColumnDef[] = [
    { key: 'geo', label: 'Territory code', forceString: true, align: 'left', displayFormat: 'code' },
    { key: 'territory', label: 'Territory', align: 'left', displayFormat: 'text' },
    { key: 'count_rank', label: 'Count & contribution rank', align: 'right', displayFormat: 'int' },
    { key: 'exposed_employees', label: 'Exposed employees', align: 'right', displayFormat: 'dec2' },
    {
      key: 'eu_contribution_pct',
      label: 'EU-27 contribution (%)',
      align: 'right',
      displayFormat: 'pct2',
    },
    { key: 'coverage_flag', label: 'Coverage note', forceString: true, align: 'left', displayFormat: 'text' },
  ];

  const csvRows: Array<Record<string, CsvCellValue>> = sortedByCount.map((entry) => ({
    geo: entry.geo,
    territory: entry.name,
    count_rank: entry.countRank,
    exposed_employees: entry.exposedEmployees,
    eu_contribution_pct: entry.euContributionPct,
    coverage_flag: entry.missingSections,
  }));

  const csvDataset: CsvDataset = {
    filename: buildCsvFilename(territory.slug, 'eu-contribution', sources.snapshotDate),
    title: `${territory.name} — ${figTitle}`,
    territoryGeo: territory.geo,
    territoryName: territory.name,
    snapshotDate: sources.snapshotDate,
    source: 'AI & Work in Europe — vulnerability-central.csv (22 December 2026)',
    unit: 'Employees and percentage of EU-27 exposed employees (%)',
    caveats: caveats.map((c) => `${c.label}: ${c.detail}`),
    columns: csvColumns,
    rows: csvRows,
  };

  return {
    id: 'eu-contribution',
    title: figTitle,
    shortTitle: 'EU contribution',
    territoryGeo: territory.geo,
    territorySlug: territory.slug,
    territoryName: territory.name,
    primaryKpi: territory.isEu ? `${formatPercent(top3Pct, 2)} top 3` : formatPercent(contribPct, 2),
    primaryUnit: 'Share of EU-27 exposed employees (%)',
    dataNature: 'Model estimate',
    defaultAnchor: '#across-europe',
    snapshotDate: SNAPSHOT_DISPLAY_DATE,
    snapshotIso: sources.snapshotDate,
    overview: {
      question: 'What share of all EU-27 exposed employees works in this territory?',
      summary: summaryText,
      scope: '27 EU member states summing to 100.00% of EU-27 estimated exposed business employees.',
      population: `Estimated exposed business employees (${formatCount(euTotalExposed, 2)} across the EU-27).`,
      period: '2024 employment · 2027 technical assumptions · Snapshot 22 December 2026',
      limit: `${PERSISTENT_NON_PREDICTION_LIMIT} Do not confuse EU contribution (share of the EU exposed workforce) with a country’s national exposure rate.`,
      caveats,
    },
    calculation: {
      tabLabel: 'Calculation',
      formulaWords:
        `Divide each member state’s estimated exposed employees by the EU-27 total of exposed employees (${formatCount(euTotalExposed, 2)}) and multiply by 100.`,
      substitution,
      aggregationRule:
        'Member-state shares sum to 100.000000% across the 27 EU countries (within 0.000001 pp). Count rank and EU contribution rank are mathematically identical.',
      roundingNote: ROUNDING_DISPLAY_NOTE,
      versionNote: 'Workforce v2.2 · Exposure v4.1 · vulnerability-central.csv',
      components,
      tieNote: null,
    },
    parameters: buildCentralModelParameters(territory, euSummary, occupations, [
      {
        name: 'Common EU-27 denominator',
        value: `${formatCount(euTotalExposed, 2)} exposed employees`,
        rationale:
          'Dividing all 27 national numerators by one shared EU-27 total guarantees an identical rank order between exposed headcount and EU contribution.',
      },
    ]),
    sources: {
      tableCaption: 'All 27 EU member states ranked by exposed employees and EU-27 contribution share',
      officialLinks: [
        {
          agency: 'Eurostat',
          label: 'SBS 2024 — Paid employees by country and NACE activity (SAL_NR)',
          url: 'https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/sbs_ovw_act?time=2024&indic_sbs=SAL_NR',
          datasetCode: 'sbs_ovw_act',
          updatedOrEdition: '2024 · NACE Rev. 2',
          external: true,
        },
      ],
      methodRefs: pickMethodRefs(sources, ['vulnerability']),
      archivedDatasetRefs: ['English/data/vulnerability-central.csv'],
      citation: buildCitation(territory.name, figTitle),
      liveSourceNotice: LIVE_SOURCE_NOTICE,
      csvDataset,
    },
  };
}

function buildSectoralGapFigure(
  territory: TerritoryBundle,
  euSummary: EuSummary,
  sources: SourcesCatalog,
  occupations: OccupationsCatalog,
): EvidenceFigure {
  const figTitle = territory.isEu
    ? 'Sectoral composition of EU-27 exposure'
    : 'Arithmetic sectoral gap versus EU-27';

  const decomp = territory.acrossEurope.sectoralGapDecomposition;
  const hasMissing = Boolean(territory.opening.missingSections) && !territory.isEu;
  const extraCaveats: Array<{ label: string; detail: string }> = [
    {
      label: 'Arithmetic identity, not causation',
      detail: 'This sectoral breakdown is purely arithmetic and does not establish causation.',
    },
  ];
  if (hasMissing) {
    extraCaveats.unshift({
      label: 'Why the breakdown is unavailable',
      detail: `The 2024 figures for ${placeName(territory.name)} lack employee counts for ${territory.opening.excludedSectors}. We leave those rows blank.`,
    });
  }

  const caveats = collectRelevantCaveats(
    territory,
    ['missing_sections', 'cross_border_workplace'],
    extraCaveats,
  );

  const euSectorsOrdered = [...territory.exposure.bySector].sort(
    (a, b) => b.exposedEmployees - a.exposedEmployees,
  );

  const primaryKpi = territory.isEu
    ? formatPercent(euSectorsOrdered[0]!.shareOfExposedPct)
    : hasMissing
      ? 'Partial coverage'
      : formatSignedPp(decomp.netGapPp, 2);

  const summaryText = territory.isEu
    ? `${euSectorsOrdered[0]!.activity} accounts for the largest share of exposed employees. Each employee in a highly exposed occupation counts once, in the industry where they work.`
    : hasMissing
      ? `${possessiveName(territory.name, true)} exposure rate differs from the EU share by ${formatSignedPp(decomp.netGapPp, 2)}. We cannot break down the gap by industry because counts for ${territory.opening.excludedSectors} are missing. We do not treat them as zero.`
      : `${possessiveName(territory.name, true)} ${formatSignedPp(decomp.netGapPp, 2)} gap to the EU-27 share decomposes arithmetically across 17 NACE Rev. 2 sections, led by ${decomp.topThree.map((s) => `${s.activity} (${formatSignedPp(s.contributionPp, 2)})`).join(', ')}.`;

  const substitution = territory.isEu
    ? `100 × ${formatCount(euSectorsOrdered[0]!.exposedEmployees, 2)} ÷ ${formatCount(territory.exposure.exposedEmployees, 2)} ≈ ${primaryKpi}`
    : hasMissing
      ? `Overall gap = ${formatSignedSixDecimals(decomp.netGapPp)} across available NACE sections (missing sections in ${territory.opening.missingSections} left blank, never zero)`
      : `${decomp.topThree.map((s) => `${s.nace} (${formatSignedPp(s.contributionPp, 3)})`).join(' + ')} + Other 14 sections (${formatSignedPp(decomp.otherSectorsPp, 3)}) = ${formatSignedSixDecimals(decomp.netGapPp)} (displayed ${formatSignedPp(decomp.netGapPp, 2)})`;

  const components: EvidenceFormulaRow[] = territory.isEu
    ? euSectorsOrdered.map((s) => ({
        label: s.activity,
        value: formatPercent(s.shareOfExposedPct),
        rawValue: String(s.shareOfExposedPct),
        note: formatCount(s.exposedEmployees, 2) + ' exposed employees',
      }))
    : hasMissing
      ? [{ label: 'Missing employee counts', value: territory.opening.missingSections! }]
      : [
          ...decomp.topThree.map((s) => ({
            label: s.activity,
            value: formatSignedPp(s.contributionPp, 3),
            rawValue: formatSignedSixDecimals(s.contributionPp),
            note: `${territory.name} ${formatPercent(s.territoryComponentPct, 2)} vs EU-27 ${formatPercent(s.euComponentPct, 2)}`,
          })),
          {
            label: 'Other 14 NACE sections combined',
            value: hasMissing ? 'Partial coverage' : formatSignedPp(decomp.otherSectorsPp, 3),
            note: 'Residual sum across the remaining NACE Rev. 2 sections',
          },
          {
            label: 'Net gap versus EU-27 (exact sum)',
            value: formatSignedSixDecimals(decomp.netGapPp),
            note: `Displayed as ${formatSignedPp(decomp.netGapPp, 2)} (reconciles to unrounded EU gap)`,
          },
        ];

  const bySectorMap = new Map(territory.exposure.bySector.map((s) => [s.nace, s]));

  const csvColumns: CsvColumnDef[] = [
    {
      key: 'geo',
      label: 'Territory code',
      forceString: true,
      align: 'left',
      displayFormat: 'code',
    },
    { key: 'nace', label: 'NACE code', forceString: true, align: 'left', displayFormat: 'code' },
    {
      key: 'activity',
      label: 'Business activity (NACE Rev. 2)',
      align: 'left',
      displayFormat: 'text',
    },
    {
      key: 'included_employees',
      label: 'Included employees',
      align: 'right',
      displayFormat: 'int',
    },
    {
      key: 'exposed_employees',
      label: 'Exposed employees',
      align: 'right',
      displayFormat: 'dec2',
    },
    {
      key: 'territory_component_pct',
      label: 'Territory component (% of covered)',
      align: 'right',
      displayFormat: 'pct3',
    },
    {
      key: 'eu_component_pct',
      label: 'EU-27 component (% of covered)',
      align: 'right',
      displayFormat: 'pct3',
    },
    {
      key: 'contribution_pp',
      label: 'Arithmetic gap contribution (pp)',
      align: 'right',
      displayFormat: 'signedPp3',
    },
    { key: 'exposed_share', label: 'Share of exposed employees (%)', displayFormat: 'pct3' },
    {
      key: 'coverage_flag',
      label: 'Coverage flag',
      forceString: true,
      align: 'left',
      displayFormat: 'text',
    },
  ];

  const csvRows: Array<Record<string, CsvCellValue>> = decomp.allSections.map((sec) => {
    const rawSec = bySectorMap.get(sec.nace);
    const isMissingSec = Boolean(rawSec?.missing);
    return {
      geo: territory.geo,
      nace: sec.nace,
      activity: sec.activity,
      included_employees: isMissingSec ? null : (rawSec?.includedEmployees ?? null),
      exposed_share: isMissingSec ? null : rawSec?.shareOfExposedPct,
      exposed_employees: isMissingSec ? null : (rawSec?.exposedEmployees ?? null),
      territory_component_pct: isMissingSec ? null : sec.territoryComponentPct,
      eu_component_pct: sec.euComponentPct,
      contribution_pp: hasMissing || territory.isEu ? null : sec.contributionPp,
      coverage_flag: isMissingSec ? 'Missing 2024 SBS employee count (not zero)' : null,
    };
  });

  const csvDataset: CsvDataset = {
    filename: buildCsvFilename(territory.slug, 'sectoral-gap', sources.snapshotDate),
    title: `${territory.name} — ${figTitle}`,
    territoryGeo: territory.geo,
    territoryName: territory.name,
    snapshotDate: sources.snapshotDate,
    source: 'AI & Work in Europe — revenue-sections.csv & scenario-weights.csv (22 December 2026)',
    unit: 'Employees, percentage of covered employees (%), percentage points (pp)',
    caveats: caveats.map((c) => `${c.label}: ${c.detail}`),
    columns: territory.isEu
      ? csvColumns.filter(
          (c) =>
            !['territory_component_pct', 'eu_component_pct', 'contribution_pp'].includes(c.key),
        )
      : csvColumns,
    rows: csvRows,
  };

  return {
    id: 'sectoral-gap',
    title: figTitle,
    shortTitle: 'Sectoral gap',
    territoryGeo: territory.geo,
    territorySlug: territory.slug,
    territoryName: territory.name,
    primaryKpi,
    primaryUnit: territory.isEu
      ? euSectorsOrdered[0]!.activity + ' · share of exposed employees'
      : 'Percentage points versus EU-27 (pp)',
    dataNature: 'Model estimate',
    defaultAnchor: '#across-europe',
    snapshotDate: SNAPSHOT_DISPLAY_DATE,
    snapshotIso: sources.snapshotDate,
    overview: {
      question: territory.isEu
        ? 'Where do the EU’s exposed employees work?'
        : 'Which business sectors account arithmetically for the gap to the EU-27 share?',
      summary: summaryText,
      scope: '17 NACE Rev. 2 business economy sections (B–N, P–S).',
      population: '2024 SBS covered business employees reconciled by NACE section.',
      period: '2024 employment · 2027 technical assumptions · Snapshot 22 December 2026',
      limit: `${PERSISTENT_NON_PREDICTION_LIMIT} This sectoral breakdown is purely arithmetic and does not establish causation.`,
      caveats,
    },
    calculation: {
      tabLabel: 'Calculation',
      formulaWords: territory.isEu
        ? 'Divide exposed employees in each sector by all exposed employees across the EU, then multiply by 100.'
        : hasMissing
          ? 'Compare overall rates only. Missing employee counts prevent a full comparison by sector.'
          : 'For each NACE section, subtract the EU-27 exposed employees of that section as a percentage of all EU-27 covered employees from the territory’s exposed employees in that section as a percentage of all national covered employees.',
      substitution,
      aggregationRule: territory.isEu
        ? 'The 17 sector shares sum to 100% before rounding.'
        : hasMissing
          ? 'No sector contributions are assigned.'
          : 'Summing the 17 NACE section contributions reproduces the exact unrounded national gap versus EU-27. Missing SBS sections are flagged as not available and never imputed as zero.',
      roundingNote: ROUNDING_DISPLAY_NOTE,
      versionNote: 'Workforce v2.2 · Exposure v4.1 · 17 NACE Rev. 2 sections',
      components,
      tieNote: null,
    },
    parameters: buildCentralModelParameters(
      territory,
      euSummary,
      occupations,
      territory.isEu || hasMissing
        ? []
        : [
            {
              name: 'Decomposition identity',
              value: '100 × (national_s / national_total − eu_s / eu_total)',
              rationale:
                'Exact additive identity separating national sectoral mix and occupation weights from EU-27 without causal inference.',
            },
          ],
    ),
    sources: {
      tableCaption: territory.isEu
        ? 'Share of exposed employees by sector · EU-27'
        : `All 17 NACE Rev. 2 sections for ${placeName(territory.name)} compared against EU-27`,
      officialLinks: [
        {
          agency: 'Eurostat',
          label: 'SBS 2024 — Paid employees by NACE Rev. 2 section (SAL_NR)',
          url: appendGeoQuery(
            'https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/sbs_ovw_act?time=2024&indic_sbs=SAL_NR',
            territory.geo,
          ),
          datasetCode: 'sbs_ovw_act',
          updatedOrEdition: '2024 · NACE Rev. 2',
          external: true,
        },
      ],
      methodRefs: pickMethodRefs(sources, ['vulnerability', 'workforce', 'employment']),
      archivedDatasetRefs: [
        'English/data/revenue-sections.csv',
        'English/data/scenario-weights.csv',
        'English/data/vulnerability-central.csv',
      ],
      citation: buildCitation(territory.name, figTitle),
      liveSourceNotice: LIVE_SOURCE_NOTICE,
      csvDataset,
    },
  };
}

/**
 * Pure, strongly-typed builder generating all canonical EvidencePanel figures
 * for any verified TerritoryBundle (EU-27 or any of the 27 EU member states).
 */
export function buildEvidenceCatalog(
  territory: TerritoryBundle,
  euSummary: EuSummary,
  sources: SourcesCatalog,
  occupations: OccupationsCatalog,
): EvidenceCatalog {
  const catalog: EvidenceCatalog = {
    territoryGeo: territory.geo,
    territorySlug: territory.slug,
    territoryName: territory.name,
    snapshotDate: SNAPSHOT_DISPLAY_DATE,
    snapshotIso: sources.snapshotDate,
    figures: {
      'opening-economy': buildOpeningEconomyFigure(territory, sources),
      'industry-mix': buildWorkFigure('industry-mix', territory, euSummary, sources, occupations),
      'task-scores': buildWorkFigure('task-scores', territory, euSummary, sources, occupations),
      'occupation-scores': buildWorkFigure(
        'occupation-scores',
        territory,
        euSummary,
        sources,
        occupations,
      ),
      'national-share': buildNationalShareFigure(territory, euSummary, sources, occupations),
      'dual-rank': buildDualRankFigure(territory, euSummary, sources, occupations),
      'eu-contribution': buildEuContributionFigure(territory, euSummary, sources, occupations),
      'sectoral-gap': buildSectoralGapFigure(territory, euSummary, sources, occupations),
      ...buildContextFigures(
        territory,
        euSummary,
        sources,
        pickMethodRefs,
        SNAPSHOT_DISPLAY_DATE,
        LIVE_SOURCE_NOTICE,
      ),
    },
  };

  const bannedHits = findBannedSimulationKeys(catalog, `evidenceCatalog(${territory.geo})`);
  if (bannedHits.length > 0) {
    throw new Error(`Banned simulation keys leaked into EvidenceCatalog: ${bannedHits.join(', ')}`);
  }

  return catalog;
}
