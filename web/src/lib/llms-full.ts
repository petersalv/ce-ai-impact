/**
 * llms-full.txt (https://llmstxt.org): the main reading of every report in one
 * Markdown file, for AI assistants that read a site in one pass. It repeats the
 * report script word for word, so it says nothing the pages do not say.
 * The interactive parts (evidence panels, charts, search) stay on
 * the pages, which every report links to.
 */
import { SECTORAL_GAP_NON_CAUSAL_NOTE, type ReportScript } from '../content/report-script';
import { payslip } from './context';
import { formatEur } from './format';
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
  const pay = payslip(territory);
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
      s.businesses.claim.join(' '),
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
      s.payAndProtection.title,
      s.payAndProtection.question,
      s.payAndProtection.headline,
      ...(s.payAndProtection.payLead ? [s.payAndProtection.payLead] : []),
      s.payAndProtection.body,
      s.payAndProtection.safetyNetContext,
      s.payAndProtection.payBasisNote,
      pay &&
        s.payAndProtection.averagePayNote &&
        `Gross pay in highly exposed occupations averages ${formatEur(pay.gross)} a year, in 2025 euros. ${s.payAndProtection.averagePayNote}`,
      s.payAndProtection.supportNote,
      ...s.payAndProtection.caveatNotes,
    ),
    ...chapter(
      s.householdsAndFinances.title,
      s.householdsAndFinances.question,
      s.householdsAndFinances.headline,
      s.householdsAndFinances.surveyNote,
      s.householdsAndFinances.homeLoanNote,
      s.householdsAndFinances.residenceNote,
      s.householdsAndFinances.accountsQuestion,
      s.householdsAndFinances.accountsBody,
      s.householdsAndFinances.publicFinancesNote,
      s.householdsAndFinances.accountsUnitNote,
    ),
    `### ${s.closing.title}`,
    '',
    s.closing.headline,
    '',
    ...s.closing.takeaways.map((line) => `- ${line}`),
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
    `This file holds the main reading of all ${reports.length} reports, word for word. Each report page also opens the calculation and the official sources behind every figure. A shorter map of the site is at ${resolveSiteUrl('/llms.txt', site)}.`,
    '',
    ...reports.flatMap((report) => buildReportMarkdown(report, site)),
  ];
  return lines.join('\n');
}
