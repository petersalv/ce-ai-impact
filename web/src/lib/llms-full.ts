/**
 * llms-full.txt (https://llmstxt.org): the main reading of every report and the charts
 * to share in one Markdown file, for AI assistants that read a site in one pass. It repeats the
 * scripts of the pages word for word, so it says nothing the pages do not say.
 * The interactive parts (evidence panels, drawings, search) stay on
 * the pages, which every report links to.
 */
import { getShareCharts, type ShareChart } from '../content/charts';
import { SECTORAL_GAP_NON_CAUSAL_NOTE, type ReportScript } from '../content/report-script';
import { stressTest } from '../content/stress-test';
import { formatEur, formatPercent as pct } from './format';
import { buildLlmsIntro } from './llms';
import { buildReportDescription, resolveSiteUrl } from './site';
import type { EuSummary, TerritoryBundle } from './types';

export interface LlmsFullReport {
  territory: TerritoryBundle;
  script: ReportScript;
}

function paragraphs(...parts: ReadonlyArray<string | null | undefined>): string[] {
  return parts.flatMap((part) => (part ? [part, ''] : []));
}

function chapter(title: string, ...parts: ReadonlyArray<string | null | undefined>): string[] {
  return [`### ${title}`, '', ...paragraphs(...parts)];
}

export function buildReportMarkdown(report: LlmsFullReport, site: URL | undefined): string[] {
  const { territory, script } = report;
  const s = script.segments;
  const name = territory.isEu ? 'EU-27' : territory.name;
  const year = stressTest(territory);
  const { x } = year;
  return [
    `## ${name}`,
    '',
    `Report: ${resolveSiteUrl(`/report/${territory.slug}/`, site)}`,
    '',
    `> ${buildReportDescription(territory)}`,
    '',
    ...chapter(s.opening.title, s.opening.headline, s.opening.summary, s.opening.sourceLine),
    `### ${s.keyFindings.title}`,
    '',
    ...s.keyFindings.items.map((item) => `- ${item.value}: ${item.label} (${item.periodTag})`),
    '',
    ...paragraphs(s.keyFindings.coverageGapNote, s.keyFindings.rankCoverageNote),
    ...chapter(
      s.businesses.title,
      s.businesses.claim,
      s.businesses.claimBody,
      s.businesses.headline,
      s.businesses.body,
      ...s.businesses.caveatNotes,
    ),
    ...chapter(
      s.peopleAndTasks.title,
      s.peopleAndTasks.question,
      s.peopleAndTasks.headline,
      s.peopleAndTasks.body,
      s.peopleAndTasks.taskVsHoursDisclaimer,
    ),
    ...chapter(
      s.exposure.title,
      s.exposure.question,
      s.exposure.headline,
      s.exposure.body,
      s.exposure.coverageGapNote,
      s.exposure.persistentDisclaimer,
      ...s.exposure.caveatNotes,
    ),
    ...chapter(
      s.acrossEurope.title,
      s.acrossEurope.question,
      s.acrossEurope.headline,
      s.acrossEurope.body,
      s.acrossEurope.contribution,
      s.acrossEurope.rankCoverageNote,
      // The page's own note also describes the bars, which this file has not got.
      SECTORAL_GAP_NON_CAUSAL_NOTE,
      ...s.acrossEurope.caveatNotes,
    ),
    ...chapter(
      year.jobs.title,
      year.jobs.claim,
      s.acrossEurope.transition,
      year.jobs.premise,
      year.jobs.limit,
      year.jobs.unemploymentClaim,
      `Forecast ${pct(x.rate[0])}, stress test ${pct(x.rate[1])}. ${year.people.unemployed} people out of work in the 2027 forecast, plus ${year.people.exposed} in the stress test.`,
      year.jobs.scopeNote,
      year.jobs.educationClaim,
      ...year.jobs.groups.map((g) => `${g.label}: ${pct(g.base)} to ${pct(g.stress)}.`),
      year.jobs.educationNote,
    ),
    ...chapter(
      s.households.title,
      year.households.claim,
      s.households.pay,
      ...s.households.payCaveats,
      ...year.households.ledger.map((row) => `${row.label}: ${row.value}.`),
      year.households.note,
      `${year.households.cushionBody} ${name}: ${formatEur(year.households.spending)}. ${year.households.cushionNote}`,
      `${year.households.arrearsClaim} From ${pct(x.arrears[0])} to ${pct(x.arrears[1])} of people. ${year.households.arrearsNote}`,
      year.households.arrearsCaution,
      s.households.support,
      s.households.spending,
      s.households.arrears,
      s.households.arrearsBasis,
      s.households.homeLoan,
      s.households.residence,
    ),
    ...chapter(
      year.government.title,
      year.government.claim,
      `Tax and contributions lost: ${year.government.receipts}. Gross benefits paid: ${year.government.benefits}.`,
      year.government.overlap,
      year.government.gdp,
      year.government.deficitClaim,
      year.government.surplusNote,
      `Public debt: ${pct(x.debt[0])} to ${pct(x.debt[1])} of GDP. ${year.government.basis}`,
      year.government.gdpShare,
      year.government.benefitTax,
    ),
    `### ${s.closing.title}`,
    '',
    s.closing.headline,
    '',
    ...s.closing.takeaways.map((line) => `- ${line}`),
    '',
  ];
}

/** One chart as text: what it shows, its figures and where its files are. */
export function buildChartMarkdown(chart: ShareChart, site: URL | undefined): string[] {
  const url = (path: string): string => resolveSiteUrl(path, site);
  const row = (cells: readonly string[]) => `| ${cells.join(' | ')} |`;
  return [
    `### ${chart.title}`,
    '',
    `Page: ${url(chart.path)}`,
    `GIF: ${url(chart.gif)}`,
    `Video: ${url(chart.video)}`,
    '',
    ...paragraphs(chart.finding, ...chart.explanation, ...chart.limits),
    `${chart.table.caption}:`,
    '',
    row(chart.table.columns),
    row(chart.table.columns.map(() => '---')),
    ...chart.table.rows.map(row),
    '',
    `Source: ${chart.sources}.`,
    '',
  ];
}

export function buildLlmsFullText(
  euSummary: EuSummary,
  reports: readonly LlmsFullReport[],
  site: URL | undefined,
): string {
  const lines = [
    ...buildLlmsIntro(euSummary),
    '',
    `This file holds the main reading of all ${reports.length} reports, word for word, and then the eight charts to share with their figures. Each report page also opens the calculation and the official sources behind every figure. A shorter map of the site is at ${resolveSiteUrl('/llms.txt', site)}.`,
    '',
    ...reports.flatMap((report) => buildReportMarkdown(report, site)),
    '## Charts to share',
    '',
    ...getShareCharts().flatMap((chart) => buildChartMarkdown(chart, site)),
  ];
  return lines.join('\n');
}
