/**
 * Editorial Script & Parametric Territory Binding Module — AI & Work in Europe
 *
 * Strictly British English (labour, modelled, centre, programme).
 * Binds 100% to verified typed payloads generated from read-only English/ data.
 * Main reading flow across all 9 narrative segments stays reviewed for clarity
 * for EU-27, Spain, and every other EU member state.
 */

import {
  formatCompactCount,
  formatCount,
  formatEur,
  formatEurCompactFromMeur,
  formatSignedPercent,
  formatCoveragePercent,
  formatOrdinal,
  formatPercent,
  formatShareTieNote,
  formatSignedPp,
  formatNetworkErrorFallback,
  placeName,
  possessiveName,
} from '../lib/format';
import { buildSectorBalance, type SectorBalanceSide } from '../lib/ch04';
import { compareSectors, sectorPhrase } from '../lib/story';
import type {
  EuSummary,
  OccupationsCatalog,
  PayGateResult,
  SourcesCatalog,
  SurfacePolarity,
  TerritoryBundle,
} from '../lib/types';

export const PERSISTENT_EXPOSURE_DISCLAIMER =
  'Technical exposure is an estimate. It does not predict job losses.';

export const TASK_VS_HOURS_DISCLAIMER =
  'This is a count of tasks, not hours. The same task can take minutes in one job and most of the day in another.';

export const SECTORAL_GAP_NON_CAUSAL_NOTE = 'The figures cannot tell us why the gap exists.';

export type DataNatureBadge = 'Observed' | 'Model estimate' | 'Forecast';

export interface KeyFindingItem {
  id: 'exposed-count' | 'exposure-share' | 'european-contrast';
  value: string;
  label: string;
  periodTag: string;
  targetAnchor: string;
  dataNature: DataNatureBadge;
}

export interface ReportSegmentBase {
  id: string;
  indexLabel: string;
  title: string;
  surface: SurfacePolarity;
}

export interface OpeningSegment extends ReportSegmentBase {
  id: 'opening';
  eyebrow: string;
  headline: string;
  summary: string;
  sourceLine: string;
  ctaLabel: string;
  transition: string;
  metrics: {
    enterprises: { compact: string; full: string; label: string };
    peopleEmployed: { compact: string; full: string; label: string };
    officialEmployees: { compact: string; full: string; label: string };
  };
}

export interface KeyFindingsSegment extends ReportSegmentBase {
  id: 'key-findings';
  headline: string;
  coverageGapNote: string | null;
  items: [KeyFindingItem, KeyFindingItem, KeyFindingItem];
  rankCoverageNote: string | null;
  transition: string;
}

export interface BusinessesSegment extends ReportSegmentBase {
  id: 'businesses';
  /** Opening claim in two lines, in whole per cent. The chart below it gives two decimals. */
  claim: [firms: string, people: string];
  claimBody: string;
  headline: string;
  unitChangeAnnouncement: string;
  stepLabels: {
    enterprises: string;
    peopleEmployed: string;
    allSectorsAction: string;
  };
  body: string;
  caveatNotes: string[];
  transition: string;
}

export interface PeopleAndTasksSegment extends ReportSegmentBase {
  id: 'people-tasks';
  question: string;
  headline: string;
  illustrativeLabel: string;
  body: string;
  taskVsHoursDisclaimer: string;
  transition: string;
}

export interface ExposureSegment extends ReportSegmentBase {
  id: 'exposure';
  question: string;
  headline: string;
  modelTag: string;
  body: string;
  coverageGapNote: string | null;
  persistentDisclaimer: string;
  caveatNotes: string[];
  transition: string;
}

export interface AcrossEuropeSegment extends ReportSegmentBase {
  id: 'across-europe';
  question: string;
  headline: string;
  body: string;
  contribution: string;
  sectoralGapNote: string;
  rankCoverageNote: string | null;
  sameRankLabel: string | null;
  tieNote: string | null;
  caveatNotes: string[];
  transition: string;
}

export interface PayAndProtectionSegment extends ReportSegmentBase {
  id: 'pay-protection';
  question: string;
  headline: string;
  unitChangeAnnouncement: string;
  payGateStatus: PayGateResult['status'];
  body: string;
  safetyNetDivider: string;
  safetyNetContext: string;
  payBasisNote: string;
  /** Mean gross pay to read beside the exposed figure; null when pay is not split. */
  averagePayNote: string | null;
  /** Says why the story turns from counting people to their pay. */
  payLead: string | null;
  supportNote: string;
  spendingDetail: string;
  caveatNotes: string[];
  transition: string;
}

export interface HouseholdsAndFinancesSegment extends ReportSegmentBase {
  id: 'households-finances';
  question: string;
  headline: string;
  forecastHeading: string;
  publicFinancesNote: string;
  surveyNote: string;
  residenceNote: string | null;
  homeLoanNote: string | null;
  accountsQuestion: string;
  accountsBody: string;
  accountsUnitNote: string;
  transition: string;
}

export interface ClosingSegment extends ReportSegmentBase {
  id: 'closing';
  headline: string;
  takeaways: [string, string, string];
  actions: [string, string, string, string];
  editionNote: string;
}

export interface EvidencePanelUiLabels {
  openCalculated: string;
  openObserved: string;
  tabs: {
    overview: string;
    calculation: string;
    definition: string;
    parameters: string;
    dataAndSources: string;
  };
  actions: {
    backToStory: string;
    viewInputs: string;
    readFullMethod: string;
    downloadCsv: string;
    openOriginalSource: string;
    copyCitation: string;
    linkCopied: string;
    expandSheet: string;
    closePanel: string;
  };
  dataNature: Record<'observed' | 'modelEstimate' | 'forecast', DataNatureBadge>;
  roundingNote: string;
  liveSourceNotice: string;
}

export interface ReportUiCopy {
  skipToReport: string;
  territoryAnnouncement: string;
  networkErrorFallback: string;
  motionToggle: {
    pause: string;
    resume: string;
  };
  mapConfirmAction: string;
  viewAllCountries: string;
  resetToEu: string;
  evidencePanel: EvidencePanelUiLabels;
}

export interface ReportScript {
  geo: string;
  slug: string;
  territoryName: string;
  isEu: boolean;
  snapshotDate: string;
  methodCount: number;
  sourceModuleCount: number;
  segments: {
    opening: OpeningSegment;
    keyFindings: KeyFindingsSegment;
    businesses: BusinessesSegment;
    peopleAndTasks: PeopleAndTasksSegment;
    exposure: ExposureSegment;
    acrossEurope: AcrossEuropeSegment;
    payAndProtection: PayAndProtectionSegment;
    householdsAndFinances: HouseholdsAndFinancesSegment;
    closing: ClosingSegment;
  };
  ui: ReportUiCopy;
}

function shortNaceName(section: { nace: string; activity: string }): string {
  switch (section.nace) {
    case 'G':
      return 'Wholesale and retail trade';
    case 'I':
      return 'Accommodation and food services';
    case 'N':
      return 'Administrative and support services';
    case 'M':
      return 'Professional, scientific and technical services';
    case 'Q':
      return 'Human health and social work';
    case 'D':
      return 'Electricity, gas and steam supply';
    case 'E':
      return 'Water supply and waste management';
    default:
      return section.activity;
  }
}

export { formatNetworkErrorFallback };

export function buildPayGateFallbackCopy(territory: TerritoryBundle): string {
  const { payGate } = territory.payAndProtection;
  if (
    payGate.status === 'reference_only' &&
    payGate.referenceMeanWage2025Eur !== null
  ) {
    return `We cannot yet split pay in ${placeName(territory.name)} into take-home pay, tax and contributions. The published average annual wage for ${payGate.priceYear} is ${formatEur(payGate.referenceMeanWage2025Eur)}.`;
  }
  return `We cannot yet split pay in ${placeName(territory.name)} into take-home pay, tax and contributions. This chapter starts with support for people out of work.`;
}

function buildKeyFindingsContrastItem(
  territory: TerritoryBundle,
  euSummary: EuSummary,
): KeyFindingItem {
  if (territory.isEu) {
    return {
      id: 'european-contrast',
      value: formatPercent(euSummary.headline.topThreeContributionPct, 2),
      label: 'Germany, France and Italy account for just over half of the EU total.',
      periodTag: 'Share of EU-27 exposed employees',
      targetAnchor: '#across-europe',
      dataNature: 'Model estimate',
    };
  }

  const { shareRank, countRank, euContributionPct, isSameShareAndCountRank, isNearEuBenchmark } =
    territory.acrossEurope;
  const shareOrd = formatOrdinal(shareRank);
  const countOrd = formatOrdinal(countRank);

  if (territory.geo === 'DE') {
    return {
      id: 'european-contrast',
      value: formatPercent(euContributionPct, 2),
      label: `Germany accounts for ${formatPercent(euContributionPct, 2)} of the EU’s exposed employees (${countOrd} by count, ${shareOrd} by share).`,
      periodTag: 'Share of EU-27 exposed employees',
      targetAnchor: '#across-europe',
      dataNature: 'Model estimate',
    };
  }

  if (isSameShareAndCountRank) {
    return {
      id: 'european-contrast',
      value: `${shareOrd} · ${countOrd}`,
      label: `${placeName(territory.name, true)} holds the same rank under both measures: ${shareOrd} by share and ${countOrd} by count.`,
      periodTag: '27 member states · unrounded ranks',
      targetAnchor: '#across-europe',
      dataNature: 'Model estimate',
    };
  }

  const rankGap =
    shareRank !== null && countRank !== null ? Math.abs(shareRank - countRank) : 0;

  if (rankGap >= 5) {
    return {
      id: 'european-contrast',
      value: `${countOrd} by count · ${shareOrd} by share`,
      label: `${placeName(territory.name, true)} ranks ${shareOrd} by exposure rate and ${countOrd} by number of exposed employees.`,
      periodTag: '27 member states · unrounded ranks',
      targetAnchor: '#across-europe',
      dataNature: 'Model estimate',
    };
  }

  if (isNearEuBenchmark) {
    return {
      id: 'european-contrast',
      value: formatSignedPp(territory.acrossEurope.euGapPp, 2),
      label: `${placeName(territory.name, true)} sits close to the EU share (${shareOrd} by share, ${countOrd} by count).`,
      periodTag: `Compared with EU-27 (${formatPercent(euSummary.headline.exposureSharePct)})`,
      targetAnchor: '#across-europe',
      dataNature: 'Model estimate',
    };
  }

  return {
    id: 'european-contrast',
    value: formatSignedPp(territory.acrossEurope.euGapPp, 2),
    label: `${placeName(territory.name, true)} ranks ${shareOrd} by share and ${countOrd} by count, representing ${formatPercent(euContributionPct, 2)} of the EU total.`,
    periodTag: `Compared with EU-27 (${formatPercent(euSummary.headline.exposureSharePct)})`,
    targetAnchor: '#across-europe',
    dataNature: 'Model estimate',
  };
}

/** Sets gross pay in exposed occupations against the average; under 1% counts as level. */
function comparePay(gross: number, mean: number): string {
  const gap = (gross / mean - 1) * 100;
  const place =
    Math.abs(gap) < 1
      ? 'about the same as'
      : `${formatPercent(Math.abs(gap))} ${gap > 0 ? 'above' : 'below'}`;
  return `Gross pay is ${place} the average for all covered employees, ${formatEur(mean)}.`;
}

function buildAcrossEuropeHeadline(
  territory: TerritoryBundle,
  euSummary: EuSummary,
): string {
  if (territory.isEu) {
    const aboveCount = euSummary.memberStateRankings.filter(
      (m) => m.exposureSharePct > euSummary.headline.exposureSharePct,
    ).length;
    return `${aboveCount} member states have exposure rates above the EU share of ${formatPercent(euSummary.headline.exposureSharePct)}.`;
  }

  const { shareRank, countRank, isSameShareAndCountRank } = territory.acrossEurope;
  const name = placeName(territory.name, true);
  if (isSameShareAndCountRank) {
    return `${name} holds the same rank under both measures (${formatOrdinal(shareRank)}).`;
  }
  if (shareRank === null || countRank === null) return 'The count also reflects workforce size.';
  const places = Math.abs(shareRank - countRank);
  return `${name} ranks ${places} ${places === 1 ? 'place' : 'places'} ${countRank < shareRank ? 'higher' : 'lower'} by count. Workforce size makes the difference.`;
}

/** Coverage limit shown beside each national rank. */
function buildRankCoverageNote(territory: TerritoryBundle): string | null {
  const list = territory.isEu ? null : territory.opening.excludedSectors;
  return list
    ? `Both ranks exclude ${list}.`
    : null;
}

function buildSectoralGapNote(territory: TerritoryBundle): string {
  if (territory.isEu) {
    const topThree = territory.exposure.bySector
      .map((s) => s.shareOfExposedPct)
      .sort((a, b) => b - a)
      .slice(0, 3)
      .reduce((sum, share) => sum + share, 0);
    return `Across the EU, three industries account for ${formatPercent(topThree)} of exposed employees. Trade alone accounts for the largest share.`;
  }
  const list = territory.opening.excludedSectors;
  if (list) {
    return `We cannot break down the gap by sector, because Eurostat publishes no employee figures for ${list}. We do not treat them as zero.`;
  }
  const balance = buildSectorBalance(territory)!;
  const lead = ({ id, parts }: SectorBalanceSide) => {
    const name = parts[0]!.label;
    return `${name.charAt(0).toLowerCase()}${name.slice(1)} is furthest ${id === 'above' ? 'above' : 'below'}`;
  };
  const above = balance.netPp > 0;
  const size = formatSignedPp(Math.abs(balance.netPp)).replace(/^\+| pp$/g, '');
  const verdict = balance.largelyCancels
    ? 'That small gap hides two sides that largely cancel out'
    : above
      ? 'The sectors above the EU outweigh those below it'
      : 'The sectors below the EU outweigh those above it';
  const [first, second] = above ? [balance.above, balance.below] : [balance.below, balance.above];
  return [
    `${possessiveName(territory.name, true)} rate is ${size} points ${above ? 'above' : 'below'} the EU’s.`,
    `${verdict}: ${lead(first)}, while ${lead(second)}.`,
    SECTORAL_GAP_NON_CAUSAL_NOTE,
  ].join(' ');
}

export function buildReportScript(
  territory: TerritoryBundle,
  euSummary: EuSummary,
  sources: SourcesCatalog,
  occupations?: OccupationsCatalog,
): ReportScript {
  const euSharePct = euSummary.headline.exposureSharePct;
  const illustrativeScore = occupations?.illustrativeOccupations[0]?.exposureScore2027 ?? 65.5766964286;
  const illustrativeName = occupations?.illustrativeOccupations[0]?.name ?? 'General office clerks';
  const totalUnitGroups = euSummary.iscoCoverage.totalUnitGroups;
  const scoredGroups = euSummary.iscoCoverage.directScored + euSummary.iscoCoverage.inheritedScored;
  const highExposureCount = euSummary.centralCase.highExposureOccupationCount;

  // 0. Opening
  const openingHeadline = `AI & work in ${territory.isEu ? 'Europe' : placeName(territory.name)}`;

  const openingSummary = territory.isEu
    ? `Across the EU-27 business economy in 2024, Eurostat records ${formatCompactCount(territory.opening.enterprises2024)} enterprises, ${formatCompactCount(territory.opening.peopleEmployed2024)} people employed and ${formatCompactCount(territory.opening.officialEmployees2024)} employees.`
    : `Across ${possessiveName(territory.name)} business economy in 2024, Eurostat records ${formatCompactCount(territory.opening.enterprises2024)} enterprises, ${formatCompactCount(territory.opening.peopleEmployed2024)} people employed and ${formatCompactCount(territory.opening.officialEmployees2024)} employees.`;

  const opening: OpeningSegment = {
    id: 'opening',
    indexLabel: '00 · Overview',
    title: 'Overview',
    surface: 'ink',
    eyebrow: `${territory.isEu ? 'EU-27' : territory.name.toUpperCase()} · BUSINESS ECONOMY · 2024`,
    headline: openingHeadline,
    summary: openingSummary,
    sourceLine: 'Eurostat · Structural Business Statistics · 2024',
    ctaLabel: 'Start reading',
    transition: 'Where does AI exposure enter the picture?',
    metrics: {
      enterprises: {
        compact: formatCompactCount(territory.opening.enterprises2024),
        full: formatCount(territory.opening.enterprises2024),
        label: 'Enterprises',
      },
      peopleEmployed: {
        compact: formatCompactCount(territory.opening.peopleEmployed2024),
        full: formatCount(territory.opening.peopleEmployed2024),
        label: 'People employed',
      },
      officialEmployees: {
        compact: formatCompactCount(territory.opening.officialEmployees2024),
        full: formatCount(territory.opening.officialEmployees2024),
        label: 'Employees',
      },
    },
  };

  // 1. Key findings
  const rankCoverageNote = buildRankCoverageNote(territory);
  const { excludedSectors, coverageGapEmployees } = territory.opening;
  const coverageGapNote = !excludedSectors ? null : territory.isEu
    ? `Excludes ${excludedSectors}. Net shortfall of ${formatCount(coverageGapEmployees)} employees.`
    : `The estimate excludes ${formatCount(coverageGapEmployees)} employees in ${excludedSectors}.`;

  const keyFindings: KeyFindingsSegment = {
    id: 'key-findings',
    indexLabel: 'Key findings',
    title: 'Key findings',
    surface: 'paper',
    headline: territory.isEu ? 'AI exposure across the EU' : 'AI exposure in ' + placeName(territory.name),
    items: [
      {
        id: 'exposed-count',
        value: formatCompactCount(territory.exposure.exposedEmployees),
        label: 'Estimated employees in highly exposed occupations.',
        periodTag: '2024 employment · 2027 technical assumptions',
        targetAnchor: '#exposure',
        dataNature: 'Model estimate',
      },
      {
        id: 'exposure-share',
        value: formatPercent(territory.exposure.exposureSharePct, 2),
        label: territory.isEu
          ? 'Share of employees across covered business sectors.'
          : `Share of covered business employees in ${placeName(territory.name)}.`,
        periodTag: `${formatCompactCount(territory.exposure.includedEmployees)} covered employees`,
        targetAnchor: '#exposure',
        dataNature: 'Model estimate',
      },
      buildKeyFindingsContrastItem(territory, euSummary),
    ],
    rankCoverageNote,
    coverageGapNote,
    transition: `Which employees in ${territory.isEu ? 'Europe' : placeName(territory.name)} do we count?`,
  };

  // 2. Ch. 01 · Businesses
  // The sector that a count of firms understates most: manufacturing in the EU and 22 countries.
  const { highlight: lead } = compareSectors(territory);
  const businessesHeadline = `${shortNaceName(lead)} accounts for ${formatPercent(lead.firm, 2)} of businesses but ${formatPercent(lead.people, 2)} of people employed.`;
  const leadPlace = territory.isEu ? 'the EU' : placeName(territory.name);
  const leadMissing = territory.exposure.bySector.some((r) => r.missing && r.nace === lead.nace);

  const businessesCaveats = coverageGapNote ? [coverageGapNote] : [];

  const businesses: BusinessesSegment = {
    id: 'businesses',
    indexLabel: '01 · The workforce',
    title: 'The workforce',
    surface: 'paper',
    claim: [`${formatCount(lead.firm)}% of firms.`, `${formatCount(lead.people)}% of people employed.`],
    claimBody:
      `That is ${sectorPhrase(lead.nace)} in ${leadPlace}. ` +
      (leadMissing
        ? 'A corner shop and a car plant each count as one firm. That is why this report counts people. Our estimate still leaves this sector out, because Eurostat publishes no employee figures for it.'
        : 'A corner shop and a car plant each count as one firm. That is why this report counts people.'),
    headline: businessesHeadline,
    unitChangeAnnouncement: 'Unit change: from share of enterprises to share of people employed.',
    stepLabels: {
      enterprises: 'Share of enterprises',
      peopleEmployed: 'Share of people employed',
      allSectorsAction: 'View all sectors',
    },
    body: 'People employed include working proprietors. Implied mean size divides people employed by enterprises and does not represent the median firm.',
    caveatNotes: businessesCaveats,
    transition: 'Which tasks could AI help with?',
  };

  // 3. Ch. 02 · People & tasks
  const peopleAndTasks: PeopleAndTasksSegment = {
    id: 'people-tasks',
    indexLabel: '02 · People & tasks',
    title: 'People & tasks',
    surface: 'paper',
    question: 'Which tasks could AI help with?',
    headline: 'From employees to the tasks they perform',
    illustrativeLabel: 'Illustrative occupation',
    body: `As an illustrative example, the modelled score for ${illustrativeName.toLowerCase()} (ISCO 4110) is ${formatCount(illustrativeScore, 2)} out of 100.`,
    taskVsHoursDisclaimer: TASK_VS_HOURS_DISCLAIMER,
    transition: `We scored ${formatCount(scoredGroups)} occupations this way. How do they compare?`,
  };

  // 4. Ch. 03 · Exposure
  const exposureHeadline = territory.isEu
    ? 'About one in nine covered employees works in an occupation above the exposure threshold.'
    : `${formatPercent(territory.exposure.exposureSharePct, 2)} of covered employees in ${placeName(territory.name)} work in occupations above the exposure threshold.`;

  const exposureCaveats: string[] = [];
  if (territory.geo === 'LU') {
    exposureCaveats.push(
      'Workplace scope: Luxembourg’s figures include cross-border commuters and differ from resident labour counts.',
    );
  }

  const exposure: ExposureSegment = {
    id: 'exposure',
    indexLabel: '03 · Exposure',
    title: 'Exposure',
    surface: 'ink',
    question: 'How many employees work in highly exposed occupations?',
    headline: exposureHeadline,
    modelTag: 'Model estimate · technical assumptions',
    body: `Under the central case (+${euSummary.centralCase.advancePct}% technical advance, task cut ${euSummary.centralCase.taskCut}), ${highExposureCount} of ${totalUnitGroups} ISCO unit groups score strictly above ${euSummary.centralCase.thresholdStrictAbove}: ${formatCompactCount(territory.exposure.exposedEmployees)} of ${formatCompactCount(territory.exposure.includedEmployees)} covered employees (${formatPercent(territory.exposure.exposureSharePct, 2)}, with a range of ${formatPercent(territory.exposure.sensitivitySharePct.min, 2)} to ${formatPercent(territory.exposure.sensitivitySharePct.max, 2)}).`,
    coverageGapNote,
    persistentDisclaimer: PERSISTENT_EXPOSURE_DISCLAIMER,
    caveatNotes: exposureCaveats,
    transition: territory.isEu
      ? 'Where is exposure most common?'
      : `How does ${possessiveName(territory.name)} rate of ${formatPercent(territory.exposure.exposureSharePct)} compare across Europe?`,
  };

  // 5. Ch. 04 · Across Europe
  const firstTiePeer = territory.acrossEurope.shareTiePeers[0];
  const tieNote =
    firstTiePeer && territory.acrossEurope.shareRank !== null
      ? formatShareTieNote(
          territory.name,
          territory.acrossEurope.exposureSharePct,
          territory.acrossEurope.shareRank,
          firstTiePeer.name,
          firstTiePeer.exposureSharePct,
          firstTiePeer.shareRank,
        )
      : null;

  const sameRankLabel = territory.acrossEurope.isSameShareAndCountRank
    ? 'Same rank under both measures'
    : null;

  const nearEu = territory.acrossEurope.isNearEuBenchmark;
  const nationalRate = formatPercent(territory.acrossEurope.exposureSharePct);
  const acrossEuropeBody = territory.isEu
    ? 'A small workforce can have a high rate but few exposed employees.'
    : nearEu
      ? `${placeName(territory.name, true)} sits close to the EU share (${nationalRate} against ${formatPercent(euSharePct)}).`
      : `${possessiveName(territory.name, true)} rate is ${nationalRate}, against ${formatPercent(euSharePct)} across the EU (${formatSignedPp(territory.acrossEurope.euGapPp)}).`;

  const acrossEuropeCaveats: string[] = [];
  if (territory.geo === 'LU') {
    acrossEuropeCaveats.push(
      'Cross-border commuting lifts workplace-based employment relative to Luxembourg’s resident population.',
    );
  }


  const acrossEurope: AcrossEuropeSegment = {
    id: 'across-europe',
    indexLabel: '04 · Across Europe',
    title: 'Across Europe',
    surface: 'ink',
    question: 'How much does workforce size matter?',
    headline: buildAcrossEuropeHeadline(territory, euSummary),
    body: acrossEuropeBody,
    contribution: territory.isEu
      ? `Germany, France and Italy together account for ${formatPercent(euSummary.headline.topThreeContributionPct)} of the EU’s ${formatCompactCount(euSummary.headline.exposedEmployees)} exposed employees.`
      : `${placeName(territory.name, true)} accounts for ${formatPercent(territory.acrossEurope.euContributionPct)} of the EU total.`,
    sectoralGapNote: buildSectoralGapNote(territory),
    rankCoverageNote,
    sameRankLabel,
    tieNote,
    caveatNotes: acrossEuropeCaveats,
    transition:
      territory.payAndProtection.payGate.status === 'reconciled_2025_valued' &&
      territory.payAndProtection.payGate.perValuedWorker2025Eur
        ? 'Who depends on their pay?'
        : 'The rankings tell us about work. What support do people receive when they are out of work?',
  };

  // 6. Ch. 05 · Pay & protection
  const { payGate, shortTermBenefitCoveragePct2025: coverage } = territory.payAndProtection;
  const pay = payGate.status === 'reconciled_2025_valued' ? payGate.perValuedWorker2025Eur : null;
  const place = territory.isEu ? 'the EU' : placeName(territory.name);
  const support = territory.payAndProtection;
  const euBenefit = euSummary.context.benefit;
  const supportComparison = territory.isEu
    ? coverage !== null && coverage < 50 ? ', fewer than half' : ''
    : euBenefit === null ? ` in ${place}` : ` in ${place}, compared with ${formatCoveragePercent(euBenefit)} across the EU`;
  const payCaveats: string[] = [];
  if (pay && excludedSectors) {
    payCaveats.push(
      `Pay also excludes ${excludedSectors}.`,
    );
  }
  if (pay && payGate.hasUnvaluedExclusion) {
    payCaveats.push(
      `Exposure includes ${formatCount(payGate.excludedUnvaluedEmployees)} contact centre salespeople (ISCO 5244)${territory.isEu ? ' in Greece, Cyprus and Latvia' : ''}. Their pay falls below the tax tables, so we leave them out of the pay average.`,
    );
  }
  if (territory.geo === 'LU')
    payCaveats.push(
      'Workplace estimates include cross-border commuters. The surveys below cover residents.',
    );
  const hf = territory.householdsAndFinances;
  const payAndProtection: PayAndProtectionSegment = {
    id: 'pay-protection',
    indexLabel: '05 · Pay & protection',
    title: 'Pay & protection',
    surface: 'paper',
    question: 'Who receives support?',
    headline: pay ? 'From gross pay to take-home pay' : 'Support between jobs',
    unitChangeAnnouncement: pay
      ? 'Annual pay per employee · 2025 euros'
      : 'Labour market context',
    payGateStatus: payGate.status,
    body: pay
      ? `In highly exposed occupations, employees keep about ${formatEur((100 * pay.netTakeHome) / pay.gross)} of every €100 after tax and contributions.`
      : buildPayGateFallbackCopy(territory),
    safetyNetDivider: 'Labour market context',
    safetyNetContext:
      coverage === null
        ? `There is no comparable figure for ${place}.`
        : `Among people aged 15–\u206074 unemployed for under a year, ${formatCoveragePercent(coverage)} reported receiving benefits or assistance${supportComparison}.`,
    payBasisNote: 'Modelled average for highly exposed occupations.',
    // The Irish and Portuguese means come from national totals, which keep the
    // sections that the exposure estimate leaves out.
    averagePayNote:
      pay && payGate.referenceMeanWage2025Eur !== null
        ? !territory.isEu && excludedSectors
          ? `Average gross pay across all employees, including ${excludedSectors}, is ${formatEur(payGate.referenceMeanWage2025Eur)}.`
          : comparePay(pay.gross, payGate.referenceMeanWage2025Eur)
        : null,
    payLead: pay
      ? 'Households receive take-home pay. Governments collect tax and contributions. A year without those wages would affect both budgets.'
      : null,
    supportNote: `${pay ? 'If wages stopped, benefits could cushion the loss. ' : ''}The 2025 survey measures how many people received support. Chapter 07 looks at how much income benefits could replace.`,
    spendingDetail: `In 2024, spending on regular cash benefits for full unemployment totalled ${formatEurCompactFromMeur(support.expenditureMeur2024)}. That works out at ${formatEur(support.eurosPerUnemployed2024)} per unemployed person, including people who received nothing.`,
    caveatNotes: payCaveats,
    transition:
      hf.housingArrearsPct2025 === null
        ? 'What do the public accounts tell us?'
        : 'Who is already struggling to pay for housing?',
  };

  const householdsAndFinances: HouseholdsAndFinancesSegment = {
    id: 'households-finances',
    indexLabel: '06 · Households & public finances',
    title: 'Households & public finances',
    surface: 'paper',
    question: 'Late rent and mortgage payments.',
    headline:
      hf.housingArrearsPct2025 === null
        ? `No comparable housing figure is available for ${place}.`
        : `In 2025, ${formatPercent(hf.housingArrearsPct2025, 1)} of people in ${place} lived in households that fell behind on rent or mortgage payments for financial reasons.`,
    forecastHeading: 'European Commission forecast · 2027',
    publicFinancesNote: `Gross public debt ${formatPercent(hf.forecastGrossDebtPctGdp2027)} of GDP. Government balance ${formatSignedPercent(hf.forecastPublicBalancePctGdp2027)} of GDP.`,
    surveyNote:
      'This survey covers the wider population, including people in work. It asks about the previous 12 months.',
    residenceNote:
      territory.geo === 'LU'
        ? 'This survey counts residents. The workplace figures include cross-border commuters.'
        : null,
    homeLoanNote:
      hf.ownersWithLoanPct === null
        ? null
        : hf.ownersWithLoanPct < 10
          ? `Few people have a mortgage to pay when wages stop: ${formatPercent(hf.ownersWithLoanPct, 1)} lived in a home owned with a loan.`
          : `Mortgage payments continue when pay stops. ${formatPercent(hf.ownersWithLoanPct, 1)} of people lived in a home owned with a loan.`,
    accountsQuestion: 'Where would public finances start?',
    accountsBody:
      'If wages stopped, governments would collect less tax and spend more on benefits. The Commission’s 2027 forecast gives us a baseline for both debt and the annual balance.',
    accountsUnitNote: `Both figures are shares of gross domestic product (GDP).`,
    transition: `What does high exposure mean for the ${formatCompactCount(territory.exposure.exposedEmployees)} employees we counted?`,
  };

  const closingContextLine = territory.isEu
    ? `Germany, France and Italy account for ${formatPercent(euSummary.headline.topThreeContributionPct)} of those employees.`
    : `The rate is ${nearEu ? 'close to' : territory.acrossEurope.euGapPp > 0 ? 'above' : 'below'} the EU share. ${placeName(territory.name, true)} accounts for ${formatPercent(territory.acrossEurope.euContributionPct)} of exposed EU employees.`;

  const closing: ClosingSegment = {
    id: 'closing',
    indexLabel: 'In brief',
    title: 'In brief',
    surface: 'ink',
    headline: territory.isEu
      ? 'The EU-27 in three lines'
      : `${placeName(territory.name, true)} in three lines`,
    takeaways: [
      `An estimated ${formatCompactCount(territory.exposure.exposedEmployees)} of ${formatCompactCount(territory.exposure.includedEmployees)} covered employees work in highly exposed occupations.`,
      closingContextLine,
      'Exposure tells us which tasks AI could perform. It does not predict job losses.',
    ],
    actions: [
      territory.isEu ? 'Choose a country' : 'Read another country',
      territory.isEu ? 'Share EU-27 findings' : `Share ${possessiveName(territory.name)} findings`,
      'How the study works',
      'Back to top',
    ],
    editionNote: '22 December 2026 · Workforce 2.2 · Exposure 4.1',
  };

  const ui: ReportUiCopy = {
    skipToReport: 'Skip to the report',
    territoryAnnouncement: `Showing ${placeName(territory.name)}.`,
    networkErrorFallback: formatNetworkErrorFallback(territory.name),
    motionToggle: {
      pause: 'Pause motion',
      resume: 'Resume motion',
    },
    mapConfirmAction: territory.isEu ? 'Read EU-27' : `Read ${territory.name}`,
    viewAllCountries: 'View all 27 countries',
    resetToEu: 'Reset to EU-27',
    evidencePanel: {
      openCalculated: 'How we calculated this',
      openObserved: 'About this figure',
      tabs: {
        overview: 'Overview',
        calculation: 'Calculation',
        definition: 'Definition',
        parameters: 'Parameters',
        dataAndSources: 'Data & sources',
      },
      actions: {
        backToStory: 'Back to the story',
        viewInputs: 'View inputs',
        readFullMethod: 'Read full method',
        downloadCsv: 'Download CSV',
        openOriginalSource: 'Open original source',
        copyCitation: 'Copy citation',
        linkCopied: 'Link copied',
        expandSheet: 'Expand',
        closePanel: 'Close panel',
      },
      dataNature: {
        observed: 'Observed',
        modelEstimate: 'Model estimate',
        forecast: 'Forecast',
      },
      roundingNote: 'Figures are rounded for display.',
      liveSourceNotice:
        'Live agency tables may have updated since the archived 22 December 2026 snapshot.',
    },
  };

  return {
    geo: territory.geo,
    slug: territory.slug,
    territoryName: territory.name,
    isEu: territory.isEu,
    snapshotDate: euSummary.snapshotDate,
    methodCount: sources.methods.length,
    sourceModuleCount: sources.sourceModules.length,
    segments: {
      opening,
      keyFindings,
      businesses,
      peopleAndTasks,
      exposure,
      acrossEurope,
      payAndProtection,
      householdsAndFinances,
      closing,
    },
    ui,
  };
}

/**
 * Extracts the complete main reading flow across all 9 narrative segments,
 * including transitions, unit-change announcements, disclaimers, and territory caveats.
 */
export function extractMainReadingText(script: ReportScript): string {
  const s = script.segments;
  const parts: string[] = [
    s.opening.headline,
    s.opening.summary,
    s.opening.transition,

    s.keyFindings.headline,
    ...s.keyFindings.items.map((item) => `${item.value} ${item.label}`),
    ...(s.keyFindings.rankCoverageNote ? [s.keyFindings.rankCoverageNote] : []),
    s.keyFindings.transition,

    ...s.businesses.claim,
    s.businesses.claimBody,
    s.businesses.headline,
    s.businesses.unitChangeAnnouncement,
    s.businesses.body,
    ...s.businesses.caveatNotes,
    s.businesses.transition,

    s.peopleAndTasks.question,
    s.peopleAndTasks.headline,
    s.peopleAndTasks.body,
    s.peopleAndTasks.taskVsHoursDisclaimer,
    s.peopleAndTasks.transition,

    s.exposure.question,
    s.exposure.headline,
    s.exposure.body,
    ...(s.exposure.coverageGapNote ? [s.exposure.coverageGapNote] : []),
    s.exposure.persistentDisclaimer,
    ...s.exposure.caveatNotes,
    s.exposure.transition,

    s.acrossEurope.question,
    s.acrossEurope.headline,
    s.acrossEurope.body,
    s.acrossEurope.contribution,
    ...(s.acrossEurope.rankCoverageNote ? [s.acrossEurope.rankCoverageNote] : []),
    s.acrossEurope.sectoralGapNote,
    ...s.acrossEurope.caveatNotes,
    s.acrossEurope.transition,

    s.payAndProtection.question,
    s.payAndProtection.headline,
    s.payAndProtection.unitChangeAnnouncement,
    ...(s.payAndProtection.payLead ? [s.payAndProtection.payLead] : []),
    s.payAndProtection.body,
    s.payAndProtection.safetyNetContext,
    s.payAndProtection.payBasisNote,
    ...(s.payAndProtection.averagePayNote ? [s.payAndProtection.averagePayNote] : []),
    s.payAndProtection.supportNote,
    ...s.payAndProtection.caveatNotes,
    s.payAndProtection.transition,

    s.householdsAndFinances.question,
    s.householdsAndFinances.headline,
    s.householdsAndFinances.surveyNote,
    ...(s.householdsAndFinances.homeLoanNote ? [s.householdsAndFinances.homeLoanNote] : []),
    ...(s.householdsAndFinances.residenceNote ? [s.householdsAndFinances.residenceNote] : []),
    s.householdsAndFinances.accountsQuestion,
    s.householdsAndFinances.accountsBody,
    s.householdsAndFinances.publicFinancesNote,
    s.householdsAndFinances.accountsUnitNote,
    s.householdsAndFinances.transition,

    s.closing.headline,
    ...s.closing.takeaways,
  ];

  return parts.join(' ').replace(/\s+/g, ' ').trim();
}

/**
 * Counts words in the main reading flow across all 9 narrative segments.
 */
export function countMainReadingWords(script: ReportScript): number {
  const text = extractMainReadingText(script);
  if (!text) {
    return 0;
  }
  return text.split(/\s+/).filter((token) => /[A-Za-z0-9]/.test(token)).length;
}
