/**
 * llms.txt (https://llmstxt.org): a plain-text map of the site for AI
 * assistants and other tools. Google Search does not use it; other services
 * may. Every figure comes from the same data as the pages.
 */
import { getShareCharts } from '../content/charts';
import { SITE_LICENCE, type SiteLicence } from '../content/licence';
import { PREPRINT } from '../content/preprint';
import { EXPOSURE_CSV_PATH } from './exposure-by-country';
import { formatCount } from './format';
import {
  EDITION_DISPLAY_DATE,
  HOME_DESCRIPTION,
  PROJECT_SECTIONS,
  SITE_NAME,
  buildReportDescription,
  resolveSiteUrl,
} from './site';
import type { EuSummary, TerritoryBundle } from './types';

/** The title, summary and reading guide shared by llms.txt and llms-full.txt. */
export function buildLlmsIntro(
  euSummary: EuSummary,
  licence: SiteLicence | null = SITE_LICENCE,
): string[] {
  const { centralCase, headline } = euSummary;
  return [
    `# ${SITE_NAME}`,
    '',
    `> ${HOME_DESCRIPTION} Technical exposure is an estimate. It does not predict job losses.`,
    '',
    `Edition of ${EDITION_DISPLAY_DATE}. Every figure on the site opens the calculation, the rows and the official sources behind it.`,
    '',
    ...(licence
      ? [
          `Text and figures are published under ${licence.name} (${licence.url}). Cite ${SITE_NAME} with a link to the page.`,
          '',
        ]
      : []),
    'How to read the figures:',
    `- The universe is ${formatCount(headline.includedEmployees)} employees in the business economy of the 27 EU member states in 2024, counted where they work.`,
    `- Each occupation (ISCO-08 unit group) gets an exposure score from 0 to 100. It is highly exposed when its score is above ${centralCase.thresholdStrictAbove}.`,
    `- The central case assumes AI capability rises by ${centralCase.advancePct}% by 2027. A task counts when its score reaches ${centralCase.taskCut}.`,
    '- The national rate is the share of covered employees who work in highly exposed occupations.',
    '- The score combines how many of an occupation’s tasks AI could technically perform with how AI is used in that work today. It is not a probability of losing a job and not a forecast.',
  ];
}

export function buildLlmsText(
  euSummary: EuSummary,
  eu: TerritoryBundle,
  memberStates: readonly TerritoryBundle[],
  site: URL | undefined,
): string {
  const url = (path: string): string => resolveSiteUrl(path, site);
  const lines = [
    ...buildLlmsIntro(euSummary),
    '',
    '## The Report',
    '',
    `- [EU-27](${url(`/report/${eu.slug}/`)}): ${buildReportDescription(eu)}`,
    ...memberStates.map(
      (t) => `- [${t.name}](${url(`/report/${t.slug}/`)}): ${buildReportDescription(t)}`,
    ),
    '',
    '## The Project',
    '',
    ...PROJECT_SECTIONS.map((s) => `- [${s.title}](${url(s.path)}): ${s.description}`),
    '',
    '## Charts to share',
    '',
    ...getShareCharts().map((c) => `- [${c.title}](${url(c.path)}): ${c.finding} ${c.limits[0]}`),
    '',
    '## Optional',
    '',
    `- [Methods](${url('/project/under-the-hood/#methods')}): the nine archived methods, with the figures that use each one.`,
    `- [Sources](${url('/project/data-and-sources/#index')}): every official source with its code, years and exact query.`,
    `- [Preprint on Zenodo](${PREPRINT.url}): “${PREPRINT.title}”. Not peer reviewed.`,
    `- [Results by country (CSV)](${url(EXPOSURE_CSV_PATH)}): covered and highly exposed employees, share, rank and range for the EU-27 and its 27 countries.`,
    `- [Full text](${url('/llms-full.txt')}): the main reading of all 28 reports and the eight charts with their figures, in one Markdown file.`,
    '',
  ];
  return lines.join('\n');
}
