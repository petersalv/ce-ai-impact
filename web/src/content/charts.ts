/**
 * The eight animated charts of /project/charts/: their words, their figures as a table and
 * their files. Every figure comes from the study's data; docs/brand/charts/ draws the media,
 * and tests/charts.test.ts fails when a figure printed on them no longer matches.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { exerciseFor } from '../lib/fixed';
import {
  formatCompactCount as compact,
  formatCount as count,
  formatEur as eur,
  formatEurCompactFromMeur as money,
  formatPercent as pct,
} from '../lib/format';
import { getEuSummary, getEuTerritory, getMemberStatesByName } from '../lib/territories';
import { cushionRows } from './stress-test';

export const CHARTS_PATH = '/project/charts/';
export const CHART_SIZE = { width: 864, height: 1080 } as const;
/** The day the set of charts last went live on the domain. Set it again when they are published. */
export const CHARTS_PUBLISHED = '2026-12-30';

const EXPOSURE_LIMIT = 'Technical exposure is an estimate. It does not predict job losses.';
const STRESS_LIMIT =
  'This is a stress test, not a forecast. It supposes that every highly exposed job disappears for the whole of 2027 and that no new jobs appear.';

export interface ShareChart {
  slug: string;
  number: string;
  path: string;
  /** The question it answers in the story that the eight charts tell, in order. */
  question: string;
  /** Page heading, and the title search engines show. */
  title: string;
  /** Meta description, at most 200 characters. */
  description: string;
  /** What the picture shows, for readers who cannot see it. */
  alt: string;
  /** The message in one or two sentences. */
  finding: string;
  explanation: string[];
  limits: string[];
  table: { caption: string; columns: string[]; rows: string[][] };
  sources: string;
  /** Where the report tells the same story. */
  report: { href: string; label: string };
  gif: string;
  video: string;
  /** The frame with the message, for cards and search results. */
  still: string;
  /** The first frame, which asks the question, under the play button. */
  poster: string;
  shareImage: string;
  seconds: number;
}

/**
 * Employees by exposure score, added up from the estimated occupation mix of each country and
 * sector in the 2024 workforce archive (`docs/brand/charts/data.json` has the 4-point bands).
 * A new archive must be added up again: the test ties the bands to the published totals.
 */
export const SCORE_BANDS = [
  { label: '0 to 20', employees: 42_885_183 },
  { label: '20 to 40', employees: 45_881_929 },
  { label: '40 to 60', employees: 27_105_090 },
  { label: 'Above 60 (highly exposed)', employees: 15_629_377 },
] as const;

/** One table of the archive, as rows keyed by column. */
function archive(file: string): Record<string, string>[] {
  const [header, ...rows] = readFileSync(resolve('../English/data', file), 'utf8')
    .replace(/^\uFEFF/, '')
    .trim()
    .split(/\r?\n/)
    .map((line) => line.split(';'));
  return rows.map((row) => Object.fromEntries(header!.map((name, i) => [name, row[i]!])));
}

/** The highly exposed occupations with their employees, largest first, from the EU rows of the archive. */
export function exposedOccupations() {
  return archive('unemployment-occupations.csv')
    .filter((row) => row.geo === 'EU27_2020')
    .map((row) => ({ code: row.code!, people: Number(row.additional_unemployed) }))
    .sort((a, b) => b.people - a.people);
}

/**
 * The occupations of the nine cases (three rates of AI progress by three task cuts): in how many
 * of them each one is highly exposed, and its employees in the EU. Largest first.
 */
export function testedOccupations() {
  const cases = new Map<string, number>();
  for (const { isco } of archive('scenario-groups.csv'))
    cases.set(isco!, (cases.get(isco!) ?? 0) + 1);
  const people = new Map<string, number>();
  for (const row of archive('scenario-weights.csv'))
    people.set(row.isco!, (people.get(row.isco!) ?? 0) + Number(row.employees));
  return [...cases]
    .map(([code, count]) => ({ code, cases: count, people: people.get(code) ?? 0 }))
    .sort((a, b) => b.people - a.people);
}

/** The largest highly exposed occupations, as the chart and its table name them. */
const LARGEST_JOBS: Record<string, string> = {
  4110: 'General office clerks',
  2512: 'Software developers',
  4311: 'Accounting and bookkeeping clerks',
  4225: 'Enquiry clerks',
  4312: 'Statistical, finance and insurance clerks',
  4313: 'Payroll clerks',
  2412: 'Financial and investment advisers',
};

/** The nine occupations on the chart, by ISCO-08 unit group. */
export const CHART_JOBS = [
  ['4311', 'Bookkeeping clerk'],
  ['4110', 'Office clerk'],
  ['2512', 'Software developer'],
  ['2642', 'Journalist'],
  ['2411', 'Accountant'],
  ['5223', 'Shop assistant'],
  ['2611', 'Lawyer'],
  ['7411', 'Electrician'],
  ['2221', 'Nurse'],
] as const;

export function chartJobs() {
  return CHART_JOBS.map(([code, name]) => {
    const file = JSON.parse(
      readFileSync(resolve(`src/data/generated/shared/tasks/${code[0]}.json`), 'utf8'),
    ) as { groups: Record<string, [string, number][]> };
    const tasks = file.groups[code];
    if (!tasks) throw new Error(`No task list for ISCO ${code}`);
    return { code, name, total: tasks.length, exposed: tasks.filter(([, on]) => on === 1).length };
  });
}

type Draft = Omit<
  ShareChart,
  'number' | 'path' | 'gif' | 'video' | 'still' | 'poster' | 'shareImage' | 'report'
> & {
  report: [anchor: string, label: string];
};

let charts: ShareChart[] | undefined;

export function getShareCharts(): ShareChart[] {
  return (charts ??= drafts().map(({ report: [anchor, label], ...chart }, i) => ({
    ...chart,
    number: String(i + 1).padStart(2, '0'),
    path: `${CHARTS_PATH}${chart.slug}/`,
    report: { href: `/report/eu-27/#${anchor}`, label },
    gif: `/charts/${chart.slug}.gif`,
    video: `/charts/${chart.slug}.mp4`,
    still: `/charts/${chart.slug}.jpg`,
    poster: `/charts/${chart.slug}-start.webp`,
    shareImage: `/charts/${chart.slug}-share.jpg`,
  })));
}

function drafts(): Draft[] {
  const eu = getEuTerritory();
  const { exposure } = eu;
  const { centralCase, iscoCoverage } = getEuSummary();
  const scoredGroups = iscoCoverage.directScored + iscoCoverage.inheritedScored;
  const { min, max } = exposure.sensitivitySharePct;
  const covered = exposure.includedEmployees;
  const scored = SCORE_BANDS.reduce((sum, band) => sum + band.employees, 0);
  const occupations = exposedOccupations();
  const total = occupations.reduce((sum, job) => sum + job.people, 0);
  const topThree = occupations.slice(0, 3).reduce((sum, job) => sum + job.people, 0);
  const share = (people: number) => pct((people / total) * 100, 1);
  const largest = occupations.slice(0, Object.keys(LARGEST_JOBS).length).map((job) => {
    const name = LARGEST_JOBS[job.code];
    if (!name) throw new Error(`Name ISCO ${job.code} in LARGEST_JOBS`);
    return { ...job, name };
  });
  const listed = largest.reduce((sum, job) => sum + job.people, 0);
  const cushions = cushionRows();
  const quarter = cushions.filter((row) => row.slug !== 'eu-27' && Math.round(row.euros) <= 25);
  const cushion = (slug: string) => eur(cushions.find((row) => row.slug === slug)!.euros);
  const x = exerciseFor(eu);
  type Group = { name: string; base: number; stress: number };
  const education: Group[] = ['Low', 'Medium', 'Tertiary'].map((key) => {
    const group = x.groups.find((g) => g.label === key)!;
    return {
      name: key === 'Tertiary' ? 'Graduates (tertiary education)' : `${key} education`,
      base: group.base!,
      stress: group.stress!,
    };
  });
  const [low, medium, graduates] = education as [Group, Group, Group];
  const lead = [low.base - graduates.base, low.stress - graduates.stress].map(Math.round);
  const whole = (value: number) => `${Math.round(value)}%`;
  const industries = exposure.bySector
    .map((row) => ({ ...row, rate: row.sectorExposureRatePct! }))
    .sort((a, b) => b.rate - a.rate);
  const industry = (nace: string) => whole(industries.find((row) => row.nace === nace)!.rate);
  const countries = getMemberStatesByName().sort(
    (a, b) => a.exposure.exposureSharePct - b.exposure.exposureSharePct,
  );
  const [lowest, highest] = [countries[0]!, countries.at(-1)!];
  const worstRank = Math.max(...highest.exposure.sensitivityCases.map((row) => row.shareRank!));
  const tested = testedOccupations();
  const always = tested.filter((row) => row.cases === 9);
  const core = always.reduce((sum, row) => sum + row.people, 0);
  const clerkCases = tested.find((row) => row.code === '4110')!.cases;
  const cases = exposure.sensitivityEmployees;
  const jobs = chartJobs();
  const job = (name: string) => jobs.find((row) => row.name === name)!;
  const clerk = job('Office clerk');
  const nurse = job('Nurse');

  return [
    {
      slug: 'one-in-nine',
      question: 'How many people?',
      seconds: 12,
      title: '1 in 9 employees work in jobs highly exposed to AI',
      description: `About ${compact(exposure.exposedEmployees)} employees in EU businesses, 1 in 9, work in occupations highly exposed to AI. An animated chart to download and share. Not a forecast of job losses.`,
      alt: `Animated chart. Dots, each one 50,000 employees in EU businesses, sort themselves by the AI exposure score of their occupation, from 0 to 100. Those above 60 light up: 15.6 million people, 1 in 9.`,
      finding: `About ${compact(exposure.exposedEmployees)} employees in EU businesses work in occupations that score above ${centralCase.thresholdStrictAbove} out of 100 for AI exposure. That is ${pct(exposure.exposureSharePct)} of the ${compact(covered)} employees covered, or 1 in 9.`,
      explanation: [
        `The study scores ${count(scoredGroups)} occupations from 0 to 100. The score combines how many of their tasks AI could technically help with and how AI is used in that work today.`,
        'Most employees sit well below the line. The highly exposed group is still larger than the population of Belgium, which had about 11.9 million people on 1 January 2025.',
      ],
      limits: [
        EXPOSURE_LIMIT,
        `The share goes from ${pct(min)} to ${pct(max)} depending on two choices: how much AI improves by 2027 and the score a task needs to count.`,
        `The chart leaves out ${compact(covered - scored)} employees whose occupation is not known in enough detail to score.`,
      ],
      table: {
        caption: 'Employees in EU businesses by the AI exposure score of their occupation, 2024',
        columns: ['Exposure score', 'Employees', 'Share'],
        rows: [
          ...SCORE_BANDS.map(({ label, employees }) => [
            label,
            compact(employees),
            pct((employees / covered) * 100, 1),
          ]),
          ['No score', compact(covered - scored), pct(((covered - scored) / covered) * 100, 1)],
          ['Total', compact(covered), pct(100, 1)],
        ],
      },
      sources: 'Eurostat, ILO, Microsoft and Anthropic',
      report: ['exposure', 'Exposure to AI'],
    },
    {
      slug: 'three-jobs',
      question: 'Which jobs?',
      seconds: 12.6,
      title: 'Three jobs hold half of the employees highly exposed to AI',
      description: `General office clerks, software developers and bookkeeping clerks make up ${share(topThree)} of EU employees in occupations highly exposed to AI. An animated chart to share.`,
      alt: `Animated chart. Of 433 dots, one per occupation, 32 light up and swell to the number of people who work in them. Three hold 51% of the total: general office clerks 32%, software developers 10% and bookkeeping clerks 9%.`,
      finding: `Of the ${compact(total)} EU employees in highly exposed occupations, ${share(topThree)} do one of three jobs: general office clerk, software developer or bookkeeping clerk.`,
      explanation: [
        `The study scores ${count(scoredGroups)} occupations, and only ${centralCase.highExposureOccupationCount} are highly exposed. General office clerks alone are nearly 1 in 3 of the people in them.`,
        'Software developers come second. For each of them there are about three general office clerks.',
      ],
      limits: [
        EXPOSURE_LIMIT,
        'The number of employees in each occupation is a model estimate, built from official statistics for each country and sector.',
      ],
      table: {
        caption: 'EU employees in occupations highly exposed to AI, by occupation',
        columns: ['Occupation', 'Employees', 'Share'],
        rows: [
          ...largest.map((job) => [job.name, compact(job.people), share(job.people)]),
          [
            `The other ${centralCase.highExposureOccupationCount - largest.length}`,
            compact(total - listed),
            share(total - listed),
          ],
          ['Total', compact(total), pct(100, 1)],
        ],
      },
      sources: 'Eurostat, ILO, Microsoft and Anthropic',
      report: ['exposure', 'Exposure to AI'],
    },
    {
      slug: 'industry-gap',
      question: 'Which industries?',
      seconds: 12.8,
      title: 'Your industry says more about AI exposure than your country',
      description: `In finance, ${industry('K')} of EU employees work in occupations highly exposed to AI. In hotels and restaurants, ${industry('I')}. Countries only go from ${whole(lowest.exposure.exposureSharePct)} to ${whole(highest.exposure.exposureSharePct)}. A chart to share.`,
      alt: `Animated chart. The flags of the 27 EU countries sit between 7% and 15% of employees in highly exposed jobs. The scale zooms out and nine industries appear, from finance with 52% to hotels and restaurants with 3%.`,
      finding: `${industry('K')} of EU employees in finance and insurance work in highly exposed occupations, against ${industry('I')} in hotels and restaurants. The 27 countries go from ${whole(lowest.exposure.exposureSharePct)} in ${lowest.name} to ${whole(highest.exposure.exposureSharePct)} in ${highest.name}.`,
      explanation: [
        'Each industry needs its own mix of occupations. Banks and insurers employ many clerks, advisers and analysts. Hotels and restaurants employ mostly cooks, waiters and cleaners.',
        `The chart shows nine of the ${industries.length} industries covered. The table has them all.`,
      ],
      limits: [
        EXPOSURE_LIMIT,
        `The order of the countries depends on the assumptions. ${highest.name} comes first in the central case and falls to number ${worstRank} in one of the nine cases tested.`,
        'Education and health count only the part that belongs to the business economy.',
      ],
      table: {
        caption: 'Employees in occupations highly exposed to AI, by industry, EU-27',
        columns: ['Industry', 'Share'],
        rows: [
          ...industries.map((row) => [row.activity.replace(' (95 and 96)', ''), pct(row.rate, 1)]),
          ['All industries', pct(exposure.exposureSharePct, 1)],
        ],
      },
      sources: 'Eurostat, ILO, Microsoft and Anthropic',
      report: ['exposure', 'Exposure to AI'],
    },
    {
      slug: 'tasks-not-jobs',
      question: 'Which tasks?',
      seconds: 12.8,
      title: 'Which tasks could AI help with? Nine jobs compared',
      description: `AI could technically help with ${clerk.exposed} of an office clerk’s ${clerk.total} tasks and ${nurse.exposed === 0 ? 'none' : nurse.exposed} of a nurse’s ${nurse.total}. Nine occupations compared, task by task, in one animated chart.`,
      alt: `Animated chart. Each row is a job and each square one of its tasks. The tasks AI could technically help with light up: ${jobs.map((j) => `${j.name.toLowerCase()} ${j.exposed} of ${j.total}`).join(', ')}.`,
      finding: `AI could technically help with ${clerk.exposed} of the ${clerk.total} tasks of an office clerk, and with ${nurse.exposed === 0 ? 'none' : nurse.exposed} of the ${nurse.total} tasks of a nurse.`,
      explanation: [
        'A job is a bundle of tasks, so the study looks at them one by one. Each square in the chart is one task from the international description of the occupation.',
        `A square lights up when the task scores at least ${centralCase.taskCut} out of 100 for what AI could do by 2027. You can look up your own occupation in the report.`,
      ],
      limits: [
        EXPOSURE_LIMIT,
        'A lit square means that AI could help with the task. It does not mean that AI does it well, or that anyone uses it that way.',
      ],
      table: {
        caption: 'Tasks AI could technically help with, by occupation, 2027 case',
        columns: ['Occupation', 'ISCO-08', 'Tasks AI could help with', 'Tasks'],
        rows: jobs.map((j) => [j.name, j.code, count(j.exposed), count(j.total)]),
      },
      sources: 'ILO and NASK task scores, taken to 2027 by the study',
      report: ['occupation-finder', 'Look up your occupation'],
    },
    {
      slug: 'nine-tests',
      question: 'How sure are we?',
      seconds: 13.2,
      title: `${(core / 1e6).toFixed(1)} million employees are highly exposed in all nine tests`,
      description: `The study tests nine combinations of its two key assumptions. The total goes from ${compact(cases.min)} to ${compact(cases.max)} employees, and ${always.length} occupations stay highly exposed to AI in every test. A chart to share.`,
      alt: `Animated chart. A disc of dots, each one 50,000 employees, grows and shrinks through nine tests, from 4.5 to 26.3 million. At its centre, 4.5 million stay lit in all of them. They work in 13 occupations.`,
      finding: `${compact(core)} EU employees work in ${always.length} occupations that stay highly exposed in all nine cases tested. The central case has ${compact(cases.central)}.`,
      explanation: [
        'Two choices set the total: how much AI improves by 2027 and the score a task needs to count. The study tries three values for each.',
        `The ${always.length} occupations include bookkeeping, finance, data entry and bank clerks, web developers and financial analysts. General office clerks, the largest group, are highly exposed in ${clerkCases} of the 9.`,
      ],
      limits: [
        EXPOSURE_LIMIT,
        'The nine cases show how far the result depends on the assumptions. They are not a margin of error, and none of them has a probability.',
      ],
      table: {
        caption:
          'Employees in highly exposed occupations, by AI progress and by the score a task needs to count',
        columns: ['AI progress by 2027', '45', '50', '55'],
        rows: [0, 7.5, 15].map((advance) => [
          advance ? `+${advance}%` : 'None',
          ...exposure.sensitivityCases
            .filter((row) => row.advancePct === advance)
            .sort((a, b) => a.taskCut - b.taskCut)
            .map((row) => compact(row.exposedEmployees)),
        ]),
      },
      sources: 'Eurostat, ILO, Microsoft and Anthropic',
      report: ['exposure', 'Exposure to AI'],
    },
    {
      slug: 'degree-advantage',
      question: 'What if those jobs vanished?',
      seconds: 13.2,
      title: 'Graduates and low education: a smaller jobless gap in the stress test',
      description: `If every EU job highly exposed to AI vanished for a year, graduate unemployment would go from ${pct(graduates.base, 1)} to ${pct(graduates.stress, 1)}, close to where low education starts. Not a forecast.`,
      alt: `Animated chart. Three tanks show unemployment by education. Dots for 15.6 million lost jobs rain into them and the levels rise: low education from 12.1% to 15.2%, medium from 5.8% to 13.2% and graduates from 4.1% to 12.2%.`,
      finding: `If every highly exposed job vanished for a year, unemployment among EU graduates would go from ${pct(graduates.base, 1)} to ${pct(graduates.stress, 1)}. People with low education start from ${pct(low.base, 1)}.`,
      explanation: [
        `In the 2027 forecast, the unemployment rate of graduates is ${lead[0]} percentage points below that of people with low education. In the stress test the gap would be ${lead[1]} points.`,
        `Graduates and people with medium education hold most of the highly exposed jobs, so their rates would rise the most. Medium education would go from ${pct(medium.base, 1)} to ${pct(medium.stress, 1)}. Low education would still have the highest rate.`,
      ],
      limits: [
        STRESS_LIMIT,
        'The split by education level is estimated.',
        'Low education means lower secondary school or less.',
      ],
      table: {
        caption: 'EU unemployment rate by education level, 2027',
        columns: ['Education', 'Forecast', 'Stress test'],
        rows: education.map((g) => [g.name, pct(g.base), pct(g.stress)]),
      },
      sources: 'Eurostat and European Commission',
      report: ['education', 'Jobs, by education'],
    },
    {
      slug: 'safety-nets',
      question: 'What would households get back?',
      seconds: 12.8,
      title: 'Same €100 of lost pay, 27 different safety nets',
      description: `In a stress test, average net benefits would replace ${cushion('de')} of every €100 of lost pay in Germany and ${cushion('ro')} in Romania. All 27 EU countries compared in one animated chart.`,
      alt: `Animated chart. One row of 50 dots per EU country, each dot €2 of lost pay. The part that average net benefits would not replace falls away and the rows sort themselves: Germany keeps ${cushion('de')} of every €100, Spain ${cushion('es')} and Romania ${cushion('ro')}.`,
      finding: `For every €100 of take-home pay lost in the stress test, average net benefits would come to ${cushion('de')} in Germany, ${cushion('es')} in Spain and ${cushion('ro')} in Romania. The EU average is ${cushion('eu-27')}.`,
      explanation: [
        `Germany is the only country where benefits would replace more than half of the lost pay. In ${quarter.length} of the 27 they would replace €25 or less.`,
        'The figure divides what each country spends on unemployment benefits, after tax, by everyone who is out of work, and compares it with the pay lost.',
      ],
      limits: [
        STRESS_LIMIT,
        'These are averages per unemployed person and include people who receive nothing. They are not what one person would get.',
        'Germany’s figure includes means-tested support.',
      ],
      table: {
        caption: 'Average net benefits for every €100 of lost take-home pay, stress test',
        columns: ['Country', 'Net benefits'],
        rows: cushions.map((row) => [row.name, eur(row.euros)]),
      },
      sources: 'Eurostat and European Commission',
      report: ['households-finances', 'Households'],
    },
    {
      slug: 'two-budgets',
      question: 'Who would pay?',
      seconds: 13.4,
      title: 'One lost salary leaves two budgets to fill',
      description: `In a one-year stress test, EU households would lose ${money(x.loss)} after benefits, and governments would have to find ${money(x.borrowing)}. An animated chart to share.`,
      alt: 'Animated chart. Dots, each one €1 billion a year, fill the budgets of households and governments, then fall away when the salaries stop. After benefits, households are €230 billion short and governments €534 billion.',
      finding: `If the pay of every highly exposed job stopped for a year, EU households would lose ${money(x.loss)} after benefits. Governments would have to find ${money(x.borrowing)}.`,
      explanation: [
        'A salary pays a household, and it also pays tax and social contributions. When it stops, both budgets lose income.',
        'Governments then pay benefits just as their income falls. That helps households and widens the gap in public accounts.',
      ],
      limits: [
        STRESS_LIMIT,
        'Benefits count in both budgets, so the two losses cannot be added together.',
        'Amounts are in 2027 prices. Household benefits are after tax and government benefits before tax.',
      ],
      table: {
        caption: 'One year without the pay of highly exposed jobs, EU-27',
        columns: ['Budget', 'Line', 'Amount'],
        rows: [
          ['Households', 'Take-home pay lost', money(x.net)],
          ['Households', 'Net benefits received', money(x.netSupport)],
          ['Households', 'Income lost after benefits', money(x.loss)],
          ['Governments', 'Tax and contributions lost', money(x.revenue)],
          ['Governments', 'Benefits paid', money(x.benefits)],
          ['Governments', 'Shortfall', money(x.borrowing)],
        ],
      },
      sources: 'Eurostat and European Commission',
      report: ['public-accounts', 'Government'],
    },
  ];
}
