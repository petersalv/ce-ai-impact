/**
 * The Data & Sources archive. Each record describes one official
 * source in plain English. Exact queries and related figures are collected
 * from the evidence catalogue, so every figure's source link lands on a record.
 */
import {
  buildEvidenceUrl,
  getDefaultAnchorForFigure,
  type EvidenceCatalog,
  type EvidenceFigureId,
} from '../lib/evidence';
import { normaliseSearchText } from '../lib/search-text';
import type { SourcesCatalog } from '../lib/types';

export type SourceTopic =
  | 'businesses'
  | 'occupations'
  | 'models'
  | 'pay-support'
  | 'housing-finances'
  | 'stress-test'
  | 'maps';

export const SOURCE_TOPICS: ReadonlyArray<{ id: SourceTopic; title: string; intro: string }> = [
  {
    id: 'businesses',
    title: 'Businesses and employment',
    intro:
      'Counts of enterprises, people employed and employees, and the occupational mix inside each business section.',
  },
  {
    id: 'occupations',
    title: 'Occupations and tasks',
    intro:
      'Task descriptions and the evidence that turns each occupation’s tasks into an exposure score.',
  },
  {
    id: 'models',
    title: 'Inputs to the workforce model',
    intro:
      'Surveys and classifications that refine the occupational mix. No figure links to them directly.',
  },
  {
    id: 'pay-support',
    title: 'Pay, tax and support',
    intro: 'Earnings, tax and contributions, and the surveys and accounts behind Chapter 05.',
  },
  {
    id: 'housing-finances',
    title: 'Housing and public finances',
    intro: 'Household arrears, housing loans and the government forecasts behind Chapter 06.',
  },
  {
    id: 'stress-test',
    title: 'The 2027 stress test',
    intro:
      'Series that only the exercise in section 07 needs. It also uses the pay, support and public finance sources above.',
  },
  {
    id: 'maps',
    title: 'Maps',
    intro: 'The country boundaries drawn on the maps.',
  },
];

export const FIGURE_LABELS: Record<EvidenceFigureId, string> = {
  'one-year': 'One year without wages',
  'opening-economy': 'Business economy totals',
  'task-scores': 'The tasks of office clerks and developers',
  'occupation-scores': 'Exposure by occupation',
  'national-share': 'Share of employees in highly exposed occupations',
  'dual-rank': 'Ranking by rate and by count',
  'eu-contribution': 'Contribution to the EU total',
  'sectoral-gap': 'Gap with the EU by business sector',
  'annual-pay': 'Annual pay',
  'benefit-coverage': 'Receiving support',
  'benefit-spending': 'Unemployment benefits',
  'housing-arrears': 'Late rent or mortgage payments',
  'housing-loans': 'Homes with a loan',
  'public-finances': 'Public finances',
};

const CHAPTER_BY_ANCHOR: Record<string, string> = {
  '#opening': 'Overview',
  '#people-tasks': 'Chapter 02',
  '#exposure': 'Chapter 03',
  '#across-europe': 'Chapter 04',
  '#pay-protection': 'Chapter 05',
  '#support': 'Chapter 05',
  '#households-finances': 'Chapter 06',
  '#public-accounts': 'Chapter 06',
};

export interface SourceLink {
  label: string;
  url: string;
}

export interface FigureLink {
  id: EvidenceFigureId;
  label: string;
  chapter: string;
  href: string;
}

interface SourceDefinition {
  id: string;
  organisation: string;
  title: string;
  codes: string[];
  years: string;
  topic: SourceTopic;
  usedFor: string;
  notes: string[];
  methods: string[];
  /** Any figure link whose URL contains one of these strings belongs here. */
  urlIncludes?: string[];
  /** Archived queries that no figure links to directly. */
  queries?: SourceLink[];
  /** Report places that use the source without an evidence panel. */
  reportLinks?: SourceLink[];
  updated?: string;
  /** Left out when the publisher's general terms in ORGANISATION_LICENCES apply. */
  licence?: SourceLink;
}

export interface SourceRecord extends Omit<
  SourceDefinition,
  'urlIncludes' | 'queries' | 'reportLinks'
> {
  licence: SourceLink;
  queries: SourceLink[];
  figures: FigureLink[];
  reportLinks: SourceLink[];
  searchText: string;
}

/** Archived URL for a source-module key, or a build error if the archive changed. */
function archived(
  sources: SourcesCatalog,
  moduleId: string,
  key: string,
  label: string,
): SourceLink {
  const url = sources.sourceModules.find((m) => m.id === moduleId)?.urls[key];
  if (!url) throw new Error(`Missing archived source URL ${moduleId}:${key}`);
  return { label, url };
}

const STRESS_TEST: SourceLink[] = [
  { label: '2027 stress test in Chapter 07', url: '/report/eu-27/#impact' },
];

function definitions(sources: SourcesCatalog): SourceDefinition[] {
  return [
    {
      id: 'eurostat-sbs',
      organisation: 'Eurostat',
      title: 'Structural business statistics by activity',
      codes: ['sbs_ovw_act', 'ENT_NR', 'EMP_NR', 'SAL_NR', 'WAGE_MEUR'],
      years: '2024',
      topic: 'businesses',
      usedFor:
        'Counts enterprises, people employed, employees and wages in each business section. Its employee totals are the base of every exposure rate.',
      notes: [
        'Covers the market business economy under NACE Rev. 2. Agriculture, public administration and membership organisations are outside its scope.',
        'Ireland has no employee figures for sections B and D, and Portugal none for B and C. Both countries and the EU total leave these sections out.',
        'Published section rows can add up to less than the official total when cells are confidential or missing.',
      ],
      methods: ['employment', 'vulnerability'],
      urlIncludes: ['/sbs_ovw_act?'],
      updated: 'Employees and wages: Eurostat update of 30 September 2026',
    },
    {
      id: 'eurostat-lfs-activity-occupation',
      organisation: 'Eurostat',
      title: 'Labour Force Survey: employment by activity and occupation',
      codes: ['lfsa_eisn2'],
      years: '2024',
      topic: 'businesses',
      usedFor:
        'Gives each country’s mix of broad occupations within each business section, the starting point of the workforce model.',
      notes: [
        'The survey counts residents and includes public employment. The model adjusts its shares to the business sections covered.',
      ],
      methods: ['workforce'],
      queries: [
        archived(
          sources,
          'workforce',
          '/cruce24.json/url',
          'LFS 2024 · employment by activity and occupation',
        ),
      ],
    },
    {
      id: 'ilo-nask-task-scores',
      organisation: 'ILO and NASK',
      title: 'Generative AI exposure scores for ISCO-08 tasks (Gmyrek et al., 2025)',
      codes: ['ISCO-08'],
      years: '2025',
      topic: 'occupations',
      usedFor:
        'Supplies 3,265 task descriptions and scores for 427 occupations. They set the task mean and the task coverage in each exposure score.',
      notes: [
        'Of the 3,265 task scores, 3,219 are predicted and 46 reconciled.',
        'Every task carries equal weight, because the source has no data on time spent.',
      ],
      methods: ['occupations'],
      urlIncludes: ['pgmyrek/2025_GenAI_scores_ISCO08'],
      licence: {
        label: 'CC BY 4.0',
        url: 'https://github.com/pgmyrek/2025_GenAI_scores_ISCO08/blob/main/LICENSE',
      },
    },
    {
      id: 'ilo-isco',
      organisation: 'ILO',
      title: 'ISCO-08 occupation codes and titles',
      codes: ['ISCO-08'],
      years: 'Classification of 2008',
      topic: 'occupations',
      usedFor: 'Names and codes for the 436 occupation unit groups in the study.',
      notes: ['The three armed forces groups have no exposure score.'],
      methods: ['occupations'],
      urlIncludes: ['ilostat-files/Documents/isco.csv'],
    },
    {
      id: 'microsoft-applicability',
      organisation: 'Microsoft Research',
      title: 'Working with AI: occupational applicability scores',
      codes: ['ai_applicability_scores'],
      years: '2024 conversations',
      topic: 'occupations',
      usedFor:
        'Measures how often AI help applied to each occupation’s work in 2024 Copilot conversations. It carries 15% of the score.',
      notes: [
        'Matched to ISCO-08 through an O*NET crosswalk. Rescaling to the ILO scale keeps the order of occupations but changes the distances between them.',
      ],
      methods: ['occupations'],
      urlIncludes: ['microsoft/working-with-ai'],
      licence: {
        label: 'CC BY 4.0',
        url: 'https://github.com/microsoft/working-with-ai#license',
      },
    },
    {
      id: 'anthropic-economic-index',
      organisation: 'Anthropic',
      title: 'Anthropic Economic Index',
      codes: ['ai_autonomy_mean'],
      years: 'October 2026',
      topic: 'occupations',
      usedFor:
        'Observed autonomy in conversations and API use. The October 2026 values carry 20% of the score.',
      notes: [
        'Usage is global and may differ from European usage. Privacy rules and sparse observations leave gaps.',
        'The archived edition records the job exposure file below. It does not record a separate link for the autonomy series.',
      ],
      methods: ['occupations'],
      queries: [
        archived(sources, 'exposure', '/claude.csv/url', 'Economic Index · job exposure file'),
      ],
      reportLinks: [
        {
          label: 'Exposure by occupation',
          url: buildEvidenceUrl('/report/eu-27/', 'occupation-scores', 'calculation'),
        },
      ],
      licence: {
        label: 'CC BY',
        url: 'https://huggingface.co/datasets/Anthropic/EconomicIndex#license',
      },
    },
    {
      id: 'esco-onet',
      organisation: 'European Commission',
      title: 'ESCO occupations and the ESCO to O*NET crosswalk',
      codes: ['ESCO 1.1.0', 'O*NET'],
      years: '2023 crosswalk',
      topic: 'models',
      usedFor:
        'Links European occupations to the US O*NET codes used by the Microsoft and Anthropic measures.',
      notes: [
        'The review kept 273 exact and 86 close group matches. Close matches are used only when no exact match exists.',
        'This publication uses the ESCO classification of the European Commission.',
      ],
      methods: ['occupations'],
      queries: [
        archived(sources, 'exposure', '/esco.csv/url', 'ESCO to O*NET crosswalk · CSV'),
        archived(sources, 'exposure', '/esco_11.json/url', 'ESCO 1.1.0 occupations · API'),
      ],
      licence: {
        label: 'Free reuse with acknowledgement',
        url: 'https://esco.ec.europa.eu/en/about-esco/faq',
      },
    },
    {
      id: 'eurostat-lfs-occupation',
      organisation: 'Eurostat',
      title: 'Labour Force Survey: employment by occupation',
      codes: ['lfsa_egai2d'],
      years: '2024',
      topic: 'models',
      usedFor:
        'National totals of 40 civilian two-digit occupation groups, which the detailed mix has to match.',
      notes: ['Counts everyone in work. ILO ratios convert it to employees.'],
      methods: ['workforce'],
      queries: [
        archived(sources, 'workforce', '/ocu24.json/url', 'LFS 2024 · employment by occupation'),
      ],
    },
    {
      id: 'ilostat-occupation-activity',
      organisation: 'ILO',
      title: 'ILOSTAT: employment by occupation and economic activity',
      codes: ['EMP_TEMP_SEX_OCU_EC2_NB_A', 'EMP_TEMP_SEX_OCU_EST_NB_A'],
      years: '2023 to 2024',
      topic: 'models',
      usedFor:
        'Adds detail by economic division, and for small establishments in Austria, Poland and Slovakia.',
      notes: [
        'One survey per country, the latest year available. Observations flagged as unreliable count half.',
        'Surveys can overlap with Eurostat data.',
      ],
      methods: ['workforce'],
      queries: [
        archived(
          sources,
          'workforce',
          '/ilo2.gz/url',
          'Employment by occupation and activity · CSV',
        ),
        archived(
          sources,
          'workforce',
          '/ilosize.gz/url',
          'Employment by occupation and establishment size · CSV',
        ),
      ],
    },
    {
      id: 'ilostat-employees',
      organisation: 'ILO',
      title: 'ILOSTAT: employees and employment by occupation',
      codes: [
        'EES_TEES_SEX_OC2_NB_A',
        'EMP_TEMP_SEX_OC2_NB_A',
        'EES_TEES_ECO_OCU_NB_A',
        'EMP_TEMP_ECO_OCU_NB_A',
      ],
      years: '2024 (2023 for Slovakia)',
      topic: 'models',
      usedFor:
        'Share of the people in each occupation group who are employees. It turns Eurostat’s totals for everyone in work into employees.',
      notes: ['Malta has no detailed series, so it takes the average ratio of the countries that do.'],
      methods: ['workforce'],
      queries: [
        archived(sources, 'workforce', '/ilo_asalariados.csv/url', 'ILOSTAT · bulk download'),
      ],
    },
    {
      id: 'ons-aps',
      organisation: 'Office for National Statistics (UK)',
      title: 'Annual Population Survey: occupation by industry',
      codes: ['SOC 2020', 'SIC 2007'],
      years: 'July 2023 to June 2024',
      topic: 'models',
      usedFor:
        'Provides detailed occupations within detailed industries, which no EU source publishes. Where samples are small, the detail is shrunk towards the wider industry pattern.',
      notes: [
        'UK occupation codes are converted to ISCO-08 with job-title frequencies, which can differ from employment shares.',
      ],
      methods: ['workforce'],
      queries: [
        archived(
          sources,
          'workforce',
          '/uk24.xlsx/url',
          'Occupation by industry, July 2023 to June 2024 · XLSX',
        ),
        archived(
          sources,
          'workforce',
          '/ons.xlsx/url',
          'Occupation by industry, 2011 to 2025 · XLSX',
        ),
        archived(sources, 'workforce', '/onsisco.xlsx/url', 'SOC 2020 coding index · XLSX'),
      ],
      licence: {
        label: 'Crown copyright · Open Government Licence v3',
        url: 'https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/',
      },
    },
    {
      id: 'eurostat-size',
      organisation: 'Eurostat',
      title: 'Business size classes and earnings by size',
      codes: ['sbs_sc_ovw', 'earn_ses22_03'],
      years: '2022 and 2024',
      topic: 'models',
      usedFor:
        'Gives the occupational mix for each enterprise size band. The bands are calibrated back to the all-size mix.',
      notes: [
        'The earnings survey counts employees from one person. Business statistics also cover businesses with no employees.',
      ],
      methods: ['workforce'],
      queries: [
        archived(sources, 'workforce', '/tam24.json/url', 'SBS 2024 by size class'),
        archived(sources, 'workforce', '/ses03.json/url', 'SES 2022 employees by size'),
      ],
    },
    {
      id: 'eurostat-ses-occupation',
      organisation: 'Eurostat',
      title: 'Structure of Earnings Survey: annual earnings by occupation',
      codes: ['earn_ses22_28'],
      years: '2022',
      topic: 'pay-support',
      usedFor: 'Shows how each broad occupation’s pay compares with the national mean.',
      notes: [
        'Covers firms with ten or more employees. The same ratios are applied to smaller employers.',
      ],
      methods: ['revenue'],
      urlIncludes: ['/earn_ses22_28?'],
      updated: 'Eurostat update of 9 February 2026',
    },
    {
      id: 'eurostat-net-earnings',
      organisation: 'Eurostat',
      title: 'Net earnings, tax and social contributions',
      codes: ['earn_nt_net'],
      years: '2024 and 2025',
      topic: 'pay-support',
      usedFor:
        'Updates pay to 2025 and splits it into take-home pay, income tax and employee contributions.',
      notes: [
        'Uses six earnings examples for a single person without children. Pay below the lowest example is left out.',
      ],
      methods: ['revenue'],
      urlIncludes: ['/earn_nt_net?'],
      updated: 'Eurostat update of 10 November 2026',
    },
    {
      id: 'eurostat-lfs-benefits',
      organisation: 'Eurostat',
      title: 'Labour Force Survey: unemployed people receiving benefits or assistance',
      codes: ['lfsa_ugadra'],
      years: '2025',
      topic: 'pay-support',
      usedFor: 'The share of people unemployed for under a year who say they receive support.',
      notes: ['The survey covers a different group from the employees in the study.'],
      methods: ['budget'],
      urlIncludes: ['/lfsa_ugadra?'],
      updated: 'Eurostat update of 10 December 2026',
    },
    {
      id: 'eurostat-lfs-education',
      organisation: 'Eurostat',
      title: 'Labour Force Survey: education level by labour status',
      codes: ['edat_lfs_9902'],
      years: '2025',
      topic: 'pay-support',
      usedFor: 'Splits employed and unemployed residents aged 15–\u206074 by level of education.',
      notes: ['Counts residents, while the business statistics count workplaces.'],
      methods: ['budget'],
      urlIncludes: ['/edat_lfs_9902?'],
      reportLinks: STRESS_TEST,
      updated: 'Eurostat update of 10 December 2026',
    },
    {
      id: 'eurostat-social-protection',
      organisation: 'Eurostat',
      title: 'Social protection expenditure and benefit recipients',
      codes: ['spr_exp_fun', 'CASH_P_UNE_FULL', 'spr_ubr_ben'],
      years: '2024',
      topic: 'pay-support',
      usedFor:
        'Periodic cash spending on full unemployment, and average recipients where reported.',
      notes: [
        'Only ten countries report comparable average numbers of recipients.',
        'Spending excludes training, lump sums and benefits in kind.',
      ],
      methods: ['budget'],
      urlIncludes: ['/spr_exp_fun?', '/spr_ubr_ben?'],
      updated: 'Spending: Eurostat update of 15 December 2026',
    },
    {
      id: 'eurostat-unemployment',
      organisation: 'Eurostat',
      title: 'Unemployment by sex and age',
      codes: ['une_rt_a'],
      years: '2010 to 2025',
      topic: 'pay-support',
      usedFor: 'Average unemployment, used to express benefit spending per unemployed person.',
      notes: [
        'The stress test also uses the yearly rates since 2010 to estimate the link with late housing payments.',
      ],
      methods: ['budget', 'mortgages'],
      urlIncludes: ['/une_rt_a?'],
      queries: [
        archived(sources, 'mortgage', '/series/paro.json', 'Unemployment rate, yearly since 2010'),
      ],
      updated: 'Eurostat update of 10 December 2026',
    },
    {
      id: 'eurostat-silc-arrears',
      organisation: 'Eurostat',
      title: 'EU-SILC: arrears on mortgage or rent payments',
      codes: ['ilc_mdes06'],
      years: '2010 to 2025',
      topic: 'housing-finances',
      usedFor:
        'People in households that paid rent or a mortgage late over twelve months because money was short.',
      notes: [
        'Includes rent as well as mortgages. It does not follow the employees in the study.',
        'Chapter 06 shows 2025. The stress test uses 405 yearly changes in 27 countries since 2010.',
      ],
      methods: ['mortgages'],
      urlIncludes: ['/ilc_mdes06?'],
      queries: [
        archived(sources, 'mortgage', '/series/retrasos.json', 'Arrears, yearly since 2010'),
      ],
    },
    {
      id: 'eurostat-silc-tenure',
      organisation: 'Eurostat',
      title: 'EU-SILC: people by housing tenure',
      codes: ['ilc_lvho02'],
      years: 'Latest year, from 2024',
      topic: 'housing-finances',
      usedFor: 'People in a home owned with a loan, in Chapter 06 and three conclusions.',
      notes: ['Counts everyone in the household. It does not say who pays the loan.'],
      methods: ['mortgages'],
      urlIncludes: ['/ilc_lvho02?'],
      queries: [archived(sources, 'mortgage', '/series/tenencia.json', 'Housing tenure')],
    },
    {
      id: 'ecb-bsi',
      organisation: 'European Central Bank',
      title: 'Bank balance sheet items: loans to households for house purchase',
      codes: ['BSI', 'A22'],
      years: 'June 2026',
      topic: 'housing-finances',
      usedFor: 'Outstanding housing loans at the end of June 2026.',
      notes: ['Counts loans, not people. It cannot be matched to the household survey.'],
      methods: ['mortgages'],
      urlIncludes: ['data-api.ecb.europa.eu/service/data/BSI'],
    },
    {
      id: 'eba-risk-dashboard',
      organisation: 'European Banking Authority',
      title: 'Risk Dashboard, Q2 2026: mortgage annex',
      codes: ['Non-performing household mortgages'],
      years: 'Q2 2026',
      topic: 'housing-finances',
      usedFor: 'The non-performing share of household mortgage balances in the bank sample.',
      notes: [
        'Transcribed to one decimal place. The archive does not keep the original PDF, and there is no comparable EU figure.',
      ],
      methods: ['mortgages'],
      urlIncludes: ['eba.europa.eu'],
    },
    {
      id: 'ameco',
      organisation: 'European Commission',
      title: 'AMECO, autumn 2026 forecast',
      codes: ['UDGG', 'UVGD', 'UBLG', 'NUTN', 'ZUTN', 'PVGD'],
      years: '2027 forecast',
      topic: 'housing-finances',
      usedFor: 'Forecast government debt, GDP, the government balance and unemployment for 2027.',
      notes: [
        'Forecasts describe the wider economy. They do not measure the effects of AI.',
        'The published unemployment rate is rounded to one decimal place.',
        'The stress test starts from these forecasts and uses the GDP deflator (PVGD) to express amounts in 2027 prices.',
      ],
      methods: ['incomedebt', 'unemployment'],
      urlIncludes: ['db_indicators/ameco/'],
      updated: 'Autumn 2026 forecast files of 24 and 27 November 2026',
      licence: {
        label: 'CC BY 4.0',
        url: 'https://commission.europa.eu/legal-notice_en',
      },
    },
    {
      id: 'eurostat-lfs-education-occupation',
      organisation: 'Eurostat',
      title: 'Labour Force Survey: education level by occupation',
      codes: ['lfsa_egised'],
      years: '2025',
      topic: 'stress-test',
      usedFor:
        'Splits the people out of work by level of education, using each broad occupation’s mix.',
      notes: ['The qualifications of the employees in the exercise are estimated, not observed.'],
      methods: ['budget'],
      queries: [
        archived(
          sources,
          'budget',
          '/urls/lfsa_egised.json',
          'Employment by education and occupation',
        ),
      ],
      reportLinks: STRESS_TEST,
    },
    {
      id: 'eurostat-net-benefits',
      organisation: 'Eurostat',
      title: 'Net social protection benefits',
      codes: ['spr_net_func', 'NSP_PC_GSP'],
      years: '2023',
      topic: 'stress-test',
      usedFor: 'Turns gross unemployment benefits into the amount households keep after tax.',
      notes: [
        'The ratio covers all unemployment benefits, a wider group than the cash benefits counted.',
      ],
      methods: ['incomedebt'],
      queries: [
        archived(sources, 'income-debt', 'spr_net_func.json', 'Gross and net benefits by function'),
      ],
      reportLinks: STRESS_TEST,
      updated: 'Eurostat update of 17 December 2026',
    },
    {
      id: 'ecb-supervisory',
      organisation: 'European Central Bank',
      title: 'Supervisory banking statistics: non-performing housing loans',
      codes: ['SUP', 'I7006'],
      years: 'Q2 2020 to Q2 2026',
      topic: 'stress-test',
      usedFor: 'The bank series behind the estimated link between unemployment and unpaid loans.',
      notes: [
        'Gives 420 yearly changes in 21 countries. The other six use the coefficient estimated from them.',
        'The bank sample differs from the EBA sample.',
      ],
      methods: ['mortgages'],
      queries: [archived(sources, 'mortgage', '/series/sup.csv', 'Supervisory statistics, I7006')],
      reportLinks: STRESS_TEST,
    },
    {
      id: 'eurostat-unemployment-quarterly',
      organisation: 'Eurostat',
      title: 'Quarterly unemployment by sex and age',
      codes: ['une_rt_q'],
      years: 'Q2 2020 to Q2 2026',
      topic: 'stress-test',
      usedFor: 'Seasonally adjusted unemployment, matched quarter by quarter to the bank series.',
      notes: [],
      methods: ['mortgages'],
      queries: [
        archived(sources, 'mortgage', '/series/trimestral.json', 'Quarterly unemployment rate'),
      ],
      reportLinks: STRESS_TEST,
    },
    {
      id: 'natural-earth',
      organisation: 'Natural Earth',
      title: 'Admin 0 countries, 1:50m',
      codes: ['ne_50m_admin_0_countries'],
      years: 'Current release',
      topic: 'maps',
      usedFor:
        'The simplified country boundaries on every map, in a Lambert azimuthal equal-area projection.',
      notes: [
        'The map shows Europe for orientation. Statistical coverage follows the data sources. Greece uses the Eurostat code EL.',
      ],
      methods: ['vulnerability'],
      queries: [
        {
          label: '1:50m admin 0 countries',
          url: 'https://www.naturalearthdata.com/downloads/50m-cultural-vectors/50m-admin-0-countries-2/',
        },
      ],
      reportLinks: [
        { label: 'Opening map', url: '/report/eu-27/#opening' },
        { label: 'Map of Europe in Chapter 04', url: '/report/eu-27/#across-europe-map' },
      ],
      licence: {
        label: 'Public domain',
        url: 'https://www.naturalearthdata.com/about/terms-of-use/',
      },
    },
  ];
}

export function figureLink(id: EvidenceFigureId): FigureLink {
  const anchor = getDefaultAnchorForFigure(id);
  return {
    id,
    label: FIGURE_LABELS[id],
    chapter: CHAPTER_BY_ANCHOR[anchor] ?? 'The report',
    href: buildEvidenceUrl('/report/eu-27/', id, 'sources'),
  };
}

/** Which record does a figure's source link belong to? */
export function findSourceRecordId(url: string, sources: SourcesCatalog): string | null {
  const match = definitions(sources).find((d) => d.urlIncludes?.some((part) => url.includes(part)));
  return match?.id ?? null;
}

/** Short names readers type for the publishers, so "ECB" finds the European Central Bank. */
const ORGANISATION_ALIASES: Record<string, string> = {
  'European Banking Authority': 'EBA',
  'European Central Bank': 'ECB',
  'European Commission': 'EC',
  ILO: 'International Labour Organization ILOSTAT',
  'ILO and NASK': 'International Labour Organization',
  'Office for National Statistics (UK)': 'ONS United Kingdom',
};

/** The publishers' terms of reuse, checked on their own pages on 22 December 2026. */
const ORGANISATION_LICENCES: Record<string, SourceLink> = {
  Eurostat: {
    label: 'Reuse authorised with credit',
    url: 'https://ec.europa.eu/eurostat/help/copyright-notice',
  },
  'European Banking Authority': {
    label: 'Reproduction authorised with credit',
    url: 'https://www.eba.europa.eu/legal-notice',
  },
  'European Central Bank': {
    label: 'Free use with credit',
    url: 'https://www.ecb.europa.eu/services/using-our-site/disclaimer/html/index.en.html',
  },
  ILO: { label: 'CC BY 4.0', url: 'https://www.ilo.org/rights-and-permissions' },
};

export function buildSourceRegistry(
  catalog: EvidenceCatalog,
  sources: SourcesCatalog,
  methodTitles: Record<string, string>,
): SourceRecord[] {
  return definitions(sources).map((definition) => {
    const { urlIncludes = [], queries = [], reportLinks = [], ...rest } = definition;
    const licence = rest.licence ?? ORGANISATION_LICENCES[rest.organisation];
    if (!licence) throw new Error(`No terms of reuse for source ${rest.id}`);
    const found: SourceLink[] = [];
    const figureIds: EvidenceFigureId[] = [];
    for (const figure of Object.values(catalog.figures)) {
      for (const link of figure.sources.officialLinks) {
        if (!urlIncludes.some((part) => link.url.includes(part))) continue;
        if (!found.some((q) => q.url === link.url))
          found.push({ label: link.label, url: link.url });
        if (!figureIds.includes(figure.id)) figureIds.push(figure.id);
      }
    }
    const figures = figureIds.map(figureLink);
    const searchText = normaliseSearchText(
      [
        rest.organisation,
        ORGANISATION_ALIASES[rest.organisation] ?? '',
        rest.title,
        rest.codes.join(' '),
        rest.years,
        SOURCE_TOPICS.find((t) => t.id === rest.topic)?.title ?? '',
        rest.usedFor,
        figures.map((f) => f.label).join(' '),
        rest.methods.map((m) => methodTitles[m] ?? '').join(' '),
      ].join(' '),
    );
    return { ...rest, licence, queries: [...found, ...queries], figures, reportLinks, searchText };
  });
}
