/**
 * Chapters 05 to 07: one year without pay, told as jobs, households and
 * government. Every figure comes from the fixed exercise (lib/fixed.ts), before
 * rounding. The components print these lines and llms-full.txt repeats them.
 */
import type { Exercise } from '../../scripts/fixed-exercise';
import { benefitSpending, cushionShares, exerciseFor } from '../lib/fixed';
import {
  formatCompactCount as compact,
  formatEurCompactFromMeur as money,
  formatPercent as pct,
  possessiveName,
} from '../lib/format';
import { getTerritoryBySlug } from '../lib/territories';
import type { TerritoryBundle } from '../lib/types';

/** Threads in each drawing of a year of pay, shared out by amount. */
export const THREADS = 36;

export interface CushionRow {
  slug: string;
  name: string;
  /** Average benefit spending per unemployed person, for every €100 of lost take-home pay. */
  euros: number;
}

let cushions: CushionRow[] | undefined;
/** The 27 countries and the EU, from the largest cushion to the smallest. */
export function cushionRows(): CushionRow[] {
  return (cushions ??= cushionShares().map(({ slug, euros }) => {
    const t = getTerritoryBySlug(slug)!;
    return { slug, name: t.isEu ? 'EU-27' : t.name, euros };
  }));
}

/** Five names: both ends of the scale (Germany and Romania), the EU, this report, then Italy and Spain. */
export function cushionPick(slug: string): CushionRow[] {
  const pick = new Set<string>();
  for (const name of ['de', 'eu-27', slug, 'ro', 'it', 'es']) if (pick.size < 5) pick.add(name);
  return cushionRows().filter((row) => pick.has(row.slug));
}

const EDUCATION: Record<string, string> = {
  Low: 'Low education',
  Medium: 'Medium education',
  Tertiary: 'Tertiary education',
};

/** In words, because the rates themselves stand right under the claim. */
export function unemploymentClaim([before, after]: Exercise['rate']): string {
  const times = after / before;
  const rise =
    times > 3
      ? 'more than triple'
      : times > 2
        ? 'more than double'
        : times > 1.85
          ? 'almost double'
          : times > 1.5
            ? 'rise by more than half'
            : 'rise by almost half';
  if (times <= 1.4) throw new Error('Review the unemployment claim for a ratio of ' + times);
  return `Unemployment would ${rise}.`;
}

/** An amount as printed: two decimals in billions, one in millions. */
const printed = (meur: number) => {
  const step = Math.abs(meur) >= 1000 ? 10 : 0.1;
  return Math.round(meur / step) * step;
};
/** Says so when the printed amounts miss their own printed total. */
const roundingNote = (total: number, expected: number) =>
  Math.abs(printed(expected) - printed(total)) > 0.01 ? ' Rounding leaves a small difference.' : '';

/** The balance after the shortfall: a surplus absorbs it first. */
function deficitCopy(t: TerritoryBundle, x: Exercise) {
  const surplus = t.householdsAndFinances.forecastPublicBalancePctGdp2027 ?? 0;
  if (surplus <= 0)
    return { claim: `The deficit would reach ${pct(x.deficit[1])} of GDP.`, surplus: null };
  return x.deficit[1] > 0
    ? {
        claim: 'The public surplus would become a deficit.',
        surplus: `The forecast surplus of ${pct(surplus)} of GDP would turn into a deficit of ${pct(x.deficit[1])}.`,
      }
    : {
        claim: 'The public surplus would shrink.',
        surplus: `The surplus would shrink from ${pct(surplus)} to ${pct(surplus - (100 * x.borrowing) / x.gdp)} of GDP. The deficit stays at zero.`,
      };
}

export function stressTest(t: TerritoryBundle) {
  const x = exerciseFor(t);
  const spending = benefitSpending(x);
  const groups = x.groups.flatMap((g) =>
    g.base === null || g.stress === null
      ? []
      : [{ key: g.label, label: EDUCATION[g.label]!, base: g.base, stress: g.stress }],
  );
  const hardest = groups.reduce((a, b) => (b.stress - b.base > a.stress - a.base ? b : a));
  const deficit = deficitCopy(t, x);
  const dotsBefore = Math.round(x.rate[0]);
  const pay = x.net + x.revenue;
  const netThreads = Math.round((THREADS * x.net) / pay);

  return {
    x,
    jobs: {
      indexLabel: '05 · Jobs',
      title: 'Jobs',
      claim: 'One year without pay.',
      premise:
        'Suppose employers replaced all of them with AI on 1 January 2027, and no new jobs appeared all year.',
      limit: 'A stress test, not a forecast. Labour force and GDP stay fixed.',
      unemploymentClaim: unemploymentClaim(x.rate),
      /** Workplace jobs over a resident labour force: only Luxembourg needs the warning. */
      scopeNote:
        t.geo === 'LU'
          ? 'These jobs include cross-border commuters. The labour force counts only residents, so the rise may be overstated.'
          : null,
      dots: { before: dotsBefore, added: Math.round(x.rate[1]) - dotsBefore },
      educationClaim:
        hardest.key === 'Tertiary'
          ? 'Graduates would see the biggest rise.'
          : `The biggest rise would hit people with ${hardest.key.toLowerCase()} education.`,
      groups,
      educationLimit: Math.ceil(Math.max(...groups.map((g) => g.stress)) / 2) * 2,
      educationNote: 'Unemployment rate, forecast → stress test. Estimated education levels.',
      transition: 'What would households lose?',
    },
    households: {
      claim: `Households would lose ${money(x.loss)}, even after benefits.`,
      spending,
      threads: {
        net: netThreads,
        covered: Math.round((netThreads * spending) / 100),
        other: THREADS - netThreads,
      },
      ledger: [
        { label: 'Take-home pay lost', value: money(x.net) },
        { label: `Net benefits (${pct(spending)})`, value: '−' + money(x.netSupport) },
        { label: 'Income lost', value: money(x.loss) },
      ] as const,
      note:
        '2027 prices. Benefits after tax, at average spending per unemployed person, including people who receive nothing.' +
        roundingNote(x.loss, printed(x.net) - printed(x.netSupport)),
      cushionClaim: 'The cushion varies widely across Europe.',
      cushionBody:
        'Average net benefits per unemployed person, for every €100 of lost take-home pay.',
      cushionNote: 'Not what one person would receive. Germany includes means-tested support.',
      arrearsClaim: 'More people would fall behind on rent or mortgage.',
      arrearsNote: '2025 survey → stress test.',
      arrearsCaution: x.housingBeyond
        ? 'Read with caution: the data behind it contain no rise in unemployment this large.'
        : null,
      transition: `And what would it cost ${t.isEu ? 'governments' : 'the government'}?`,
    },
    government: {
      indexLabel: '07 · Government',
      title: 'Government',
      claim: `${t.isEu ? 'Governments' : 'The government'} would have to find ${money(x.borrowing)}.`,
      threads: { lost: Math.round((THREADS * x.revenue) / x.borrowing) },
      receipts: money(x.revenue),
      benefits: money(x.benefits),
      shortfall: money(x.borrowing),
      overlap:
        '2027 prices. Benefits count in both budgets: do not add the two losses.' +
        roundingNote(x.borrowing, printed(x.revenue) + printed(x.benefits)),
      gdp: 'GDP stays fixed. If AI did the same work, most of the pay would go to company profits. No extra tax on those profits is counted.',
      deficitClaim: deficit.claim,
      surplusNote: deficit.surplus,
      basis: '2027 forecast → stress test, if borrowing covers the full shortfall.',
      gdpShare: `The pay behind these jobs, including employer contributions, equals ${pct(x.payShare, 1)} of ${t.isEu ? 'EU' : possessiveName(t.name)} GDP. The exercise fixes GDP, so this shows the size of that pay, not a fall in output.`,
      benefitTax: 'The shortfall counts benefits before tax. Any tax they return would reduce it.',
      transition: 'How do the two paths for 2027 compare?',
    },
    people: {
      exposed: compact(x.added),
      unemployed: compact(x.unemployed[0]),
      total: compact(x.unemployed[1]),
      force: compact(x.force),
    },
  };
}

export type StressTest = ReturnType<typeof stressTest>;
