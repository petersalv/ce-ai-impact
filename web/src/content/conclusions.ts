import type { Exercise } from '../../scripts/fixed-exercise';
import { exerciseFor } from '../lib/fixed';
import {
  formatCompactCount as compact,
  formatEurCompactFromMeur as money,
  formatPercent as pct,
  formatSignedPp as pp,
} from '../lib/format';
import { getTerritoryBySlug } from '../lib/territories';
import type { EvidenceFigureId } from '../lib/evidence';
import type { TerritoryBundle } from '../lib/types';

/**
 * The conclusion that closes a report: one sentence, then where the shock
 * would land, what makes it harder and what would soften it. Every figure is
 * read from the data here; the sentences are written per edition and
 * tests/conclusions.test.ts checks the comparisons they make.
 */
export interface ConclusionReason {
  label: string;
  value: string;
  text: string;
  /** The chapter that shows this figure in full, and the note that sources it. */
  chapter: string;
  href: `#${string}`;
  figure: EvidenceFigureId;
}

export interface Conclusion {
  headline: string;
  reasons: [ConclusionReason, ConclusionReason, ConclusionReason];
  /** Editions whose own conclusion makes a telling contrast. */
  elsewhere: [string, string, string];
}

/** One line per edition, also shown as a door from other reports. */
export const HEADLINES: Record<string, string> = {
  'eu-27': 'Most exposed employees do clerical work. A lost wage would hit two budgets.',
  at: 'The risk starts in banking and ends in the public accounts.',
  be: 'An office risk for a state already deep in debt.',
  bg: 'The risk points to technology and to skilled jobs.',
  hr: 'The exposed jobs pay better than average.',
  cy: 'Its households would be among the hardest hit, relative to the economy.',
  cz: 'The risk also runs through industry.',
  dk: 'A state with room to act, and many households with a mortgage.',
  ee: 'A key part of its technology jobs is exposed.',
  fi: 'The highest unemployment forecast in the EU meets its most software-heavy exposure.',
  fr: 'A large bill for a state with little room.',
  de: 'More exposed employees than any other country, and a large bill for the state.',
  el: 'An office risk in a country where many are already behind on payments.',
  hu: 'The shock would hit a budget already deep in the red.',
  ie: 'The risk points to skilled jobs in finance and technology.',
  it: 'Office work is its weak point.',
  lv: 'Few exposed jobs, but they pay better than average.',
  lt: 'The lowest exposure in the EU falls mostly on graduates.',
  lu: 'The risk is concentrated in finance.',
  mt: 'Unemployment would more than triple from a very low level.',
  nl: 'The risk lands in the most mortgaged country in the EU.',
  pl: 'Moderate exposure, with the highest public deficit forecast in the EU.',
  pt: 'The risk stands out in services that support other companies.',
  ro: 'Less exposed than most, but few of its unemployed get support.',
  sk: 'The risk is spread out, with no single sector to protect.',
  si: 'Unemployment would more than double from a low level.',
  es: 'Spain’s exposure rate is below the EU’s. Its unemployment forecast is among the highest.',
  se: 'Exposed technology jobs in a heavily mortgaged country.',
};

export const clericalShare = (t: TerritoryBundle): number =>
  t.exposure.byOccupation
    .filter((o) => o.isco.startsWith('4'))
    .reduce((sum, o) => sum + o.shareOfExposedPct, 0);

/**
 * Benefit spending per unemployed person, after tax, against lost take-home pay. It averages
 * all unemployment spending over everyone out of work, paid or not, so it is not what a person
 * who has just lost a job would receive. No headline rests on it and no country is ranked by it, nor by the
 * rise in debt, which carries the same spending. Below the EU figure it never counts as relief.
 */
export const benefitSpending = (x: Exercise): number => (x.netSupport / x.net) * 100;

/** Household income lost in the exercise, as a share of GDP. */
export const lossShare = (x: Exercise): number => (x.loss / x.gdp) * 100;

/** Estimated share of exposed employees with tertiary education. */
export const tertiaryShare = (x: Exercise): number =>
  (x.groups.find((g) => g.label === 'Tertiary')!.people / x.added) * 100;

/** Average pay in exposed jobs against the average for all employees covered. */
export const payGap = (t: TerritoryBundle): number => {
  const { perValuedWorker2025Eur: pay, referenceMeanWage2025Eur: mean } =
    t.payAndProtection.payGate;
  return (pay!.gross / mean! - 1) * 100;
};

/** One NACE section or one ISCO group inside the exposed total. */
export const sector = (t: TerritoryBundle, nace: string) =>
  t.exposure.bySector.find((s) => s.nace === nace)!;
export const occupation = (t: TerritoryBundle, isco: string): number =>
  t.exposure.byOccupation.find((o) => o.isco === isco)!.shareOfExposedPct;

function edition(slug: string): TerritoryBundle {
  const t = getTerritoryBySlug(slug);
  if (!t) throw new Error('No edition for ' + slug);
  return t;
}
const spendingIn = (slug: string) => pct(benefitSpending(exerciseFor(edition(slug))));
/** The household surveys publish one decimal. */
const survey = (value: number | null) => pct(value, 1);

type Place = Pick<ConclusionReason, 'chapter' | 'href' | 'figure'>;
const MIX: Place = {
  chapter: '03 · Exposure',
  href: '#occupational-mix',
  figure: 'national-share',
};
const SECTORS: Place = { ...MIX, href: '#exposed-mix' };
const COUNT: Place = { ...MIX, href: '#exposure' };
const FINANCE: Place = { ...MIX, href: '#sector-comparison' };
const RATE: Place = { ...MIX, chapter: '04 · Across Europe', href: '#across-europe' };
const PAY: Place = {
  chapter: '05 · Pay & protection',
  href: '#pay-protection',
  figure: 'annual-pay',
};
const SUPPORT: Place = { ...PAY, href: '#support', figure: 'benefit-coverage' };
const HOUSEHOLDS: Place = {
  chapter: '06 · Households & public finances',
  href: '#households-finances',
  figure: 'housing-arrears',
};
const MORTGAGES: Place = { ...HOUSEHOLDS, figure: 'housing-loans' };
const ACCOUNTS: Place = { ...HOUSEHOLDS, href: '#public-accounts', figure: 'public-finances' };
const YEAR: Place = { chapter: '07 · 2027 stress test', href: '#impact', figure: 'one-year' };
const JOBS: Place = { ...YEAR, href: '#workless' };
const WAGES: Place = { ...YEAR, href: '#flows' };
const DEBT: Place = { ...YEAR, href: '#borrowing' };

type Draft = [value: string, text: string, place: Place];
interface Entry {
  land: Draft;
  harder: Draft;
  softer: Draft;
  elsewhere: Conclusion['elsewhere'];
}

const SPENDING = 'of lost take-home pay matched by benefit spending per unemployed person';
const AVERAGE = `${SPENDING}. The average includes people who receive nothing.`;
const spendingLine = (x: Exercise) =>
  `Benefit spending per unemployed person equals ${pct(benefitSpending(x))} of lost take-home pay.`;

const EDITIONS: Record<string, (t: TerritoryBundle, x: Exercise) => Entry> = {
  'eu-27': (t, x) => ({
    land: [
      pct(clericalShare(t)),
      `of exposed employees work in clerical support. Software development adds another ${pct(occupation(t, '2512'))}.`,
      MIX,
    ],
    harder: [
      pct(x.rate[1]),
      `unemployment in the stress test, up from a forecast of ${pct(x.rate[0])}. Households would lose ${money(x.loss)} in income, and the public deficit would go from ${pct(x.deficit[0])} to ${pct(x.deficit[1])} of GDP.`,
      YEAR,
    ],
    softer: [pct(benefitSpending(x)), AVERAGE, WAGES],
    elsewhere: ['es', 'nl', 'ro'],
  }),
  at: (t, x) => ({
    land: [
      pct(sector(t, 'K').sectorExposureRatePct),
      'of employees in finance and insurance work in highly exposed occupations, the second-highest rate in the EU for that sector.',
      FINANCE,
    ],
    harder: [
      pp(x.debt[2]),
      `added to the debt ratio after a year without these jobs, against ${pp(exerciseFor(edition('eu-27')).debt[2])} in the EU. ${spendingLine(x)}`,
      DEBT,
    ],
    softer: [
      survey(t.payAndProtection.shortTermBenefitCoveragePct2025),
      `of people unemployed for under a year report receiving support, the second-highest share in the EU.`,
      SUPPORT,
    ],
    elsewhere: ['de', 'lu', 'hu'],
  }),
  be: (t, x) => ({
    land: [
      pct(clericalShare(t)),
      `of exposed employees work in clerical support. Health and social care holds ${pct(sector(t, 'Q').shareOfExposedPct)} of the exposed group, the largest share in the EU.`,
      MIX,
    ],
    harder: [
      pct(x.debt[0]),
      `of GDP in public debt before the shock. A year without these jobs would take the deficit from ${pct(x.deficit[0])} to ${pct(x.deficit[1])}. ${spendingLine(x)}`,
      DEBT,
    ],
    softer: [
      survey(t.householdsAndFinances.housingArrearsPct2025),
      `of people live in households behind on rent or mortgage payments, against ${survey(edition('eu-27').householdsAndFinances.housingArrearsPct2025)} in the EU.`,
      HOUSEHOLDS,
    ],
    elsewhere: ['fr', 'it', 'dk'],
  }),
  bg: (t, x) => ({
    land: [
      pct(sector(t, 'J').shareOfExposedPct),
      `of exposed employees work in information and communication, against ${pct(sector(edition('eu-27'), 'J').shareOfExposedPct)} in the EU. An estimated ${pct(tertiaryShare(x))} of the exposed group has tertiary education.`,
      SECTORS,
    ],
    harder: [
      pct(benefitSpending(x)),
      `${SPENDING}. Only ${survey(t.payAndProtection.shortTermBenefitCoveragePct2025)} of people unemployed for under a year report receiving support.`,
      WAGES,
    ],
    softer: [
      pct(x.rate[0]),
      `unemployment before the shock, one of the lowest forecasts in the EU. A year without these jobs would take it to ${pct(x.rate[1])}.`,
      JOBS,
    ],
    elsewhere: ['ro', 'ee', 'de'],
  }),
  hr: (t, x) => ({
    land: [
      `+${pct(payGap(t))}`,
      `average pay in exposed jobs compared with all covered jobs, the widest gap in the EU. Professional and technical services hold ${pct(sector(t, 'M').shareOfExposedPct)} of them, also the largest share.`,
      PAY,
    ],
    harder: [pct(benefitSpending(x)), AVERAGE, WAGES],
    softer: [
      survey(t.householdsAndFinances.housingArrearsPct2025),
      'of people live in households behind on rent or mortgage payments, the lowest share in the EU.',
      HOUSEHOLDS,
    ],
    elsewhere: ['lv', 'fr', 'si'],
  }),
  cy: (t, x) => ({
    land: [
      pct(t.exposure.exposureSharePct),
      `of covered employees are highly exposed, the second-highest rate in the EU. Technology, finance and insurance hold ${pct(sector(t, 'J').shareOfExposedPct + sector(t, 'K').shareOfExposedPct)} of them.`,
      RATE,
    ],
    harder: [
      pct(lossShare(x)),
      `of GDP in lost household income, against ${pct(lossShare(exerciseFor(edition('eu-27'))))} in the EU. Unemployment would go from ${pct(x.rate[0])} to ${pct(x.rate[1])}.`,
      WAGES,
    ],
    softer: [
      pct(x.deficit[1]),
      'deficit after a year without these jobs. The surplus forecast for the public accounts would absorb the whole shortfall.',
      DEBT,
    ],
    elsewhere: ['mt', 'ie', 'el'],
  }),
  cz: (t, x) => ({
    land: [
      pct(sector(t, 'C').shareOfExposedPct),
      'of exposed employees work in manufacturing, the largest share in the EU. Most are in clerical, computing and finance jobs, away from the production line.',
      SECTORS,
    ],
    harder: [pct(benefitSpending(x)), AVERAGE, WAGES],
    softer: [
      pct(x.rate[1]),
      `unemployment after a year without these jobs, up from ${pct(x.rate[0])}. It would still be the lowest rate in the EU.`,
      JOBS,
    ],
    elsewhere: ['de', 'pl', 'sk'],
  }),
  dk: (t, x) => ({
    land: [
      pct(sector(t, 'K').shareOfExposedPct),
      `of exposed employees work in finance and insurance, the third-largest share in the EU. General office clerks are the largest occupation, with ${pct(occupation(t, '4110'))}. Software developers follow with ${pct(occupation(t, '2512'))}.`,
      SECTORS,
    ],
    harder: [
      survey(t.householdsAndFinances.ownersWithLoanPct),
      `of people live in a home owned with a loan. ${spendingLine(x)}`,
      MORTGAGES,
    ],
    softer: [
      pct(x.debt[0]),
      'of GDP in public debt before the shock, the lowest forecast in the EU.',
      ACCOUNTS,
    ],
    elsewhere: ['nl', 'se', 'ee'],
  }),
  ee: (t, x) => ({
    land: [
      pct(occupation(t, '2512')),
      `of exposed employees are software developers, the third-largest share in the EU. Information and communication holds ${pct(sector(t, 'J').shareOfExposedPct)} of the exposed group.`,
      MIX,
    ],
    harder: [
      pct(lossShare(x)),
      `of GDP in lost household income, one of the five largest shares in the EU. ${spendingLine(x)}`,
      WAGES,
    ],
    softer: [
      pct(x.debt[0]),
      'of GDP in public debt before the shock, the second-lowest forecast in the EU.',
      ACCOUNTS,
    ],
    elsewhere: ['fi', 'lt', 'es'],
  }),
  fi: (t, x) => ({
    land: [
      pct(occupation(t, '2512')),
      `of exposed employees are software developers, the largest share in the EU. Clerical support holds ${pct(clericalShare(t))}, less than in almost any other country.`,
      MIX,
    ],
    harder: [
      pct(x.rate[0]),
      `unemployment before the shock, the highest forecast in the EU. A year without these jobs would take it to ${pct(x.rate[1])}. ${spendingLine(x)}`,
      JOBS,
    ],
    softer: [
      survey(t.payAndProtection.shortTermBenefitCoveragePct2025),
      `of people unemployed for under a year report receiving support, the third-highest share in the EU.`,
      SUPPORT,
    ],
    elsewhere: ['se', 'es', 'ee'],
  }),
  fr: (t, x) => ({
    land: [
      compact(t.exposure.exposedEmployees),
      `exposed employees, the second-largest number in the EU. Their average pay is ${pct(-payGap(t))} below the average for all covered jobs, the widest shortfall in the EU.`,
      COUNT,
    ],
    harder: [
      pct(x.debt[0]),
      `of GDP in public debt before the shock, the third-highest forecast in the EU. A year without these jobs would take the deficit from ${pct(x.deficit[0])} to ${pct(x.deficit[1])}.`,
      DEBT,
    ],
    softer: [pct(benefitSpending(x)), AVERAGE, WAGES],
    elsewhere: ['de', 'it', 'be'],
  }),
  de: (t, x) => ({
    land: [
      compact(t.exposure.exposedEmployees),
      `exposed employees, more than in France and Italy combined. Clerical support accounts for ${pct(clericalShare(t))} of them.`,
      COUNT,
    ],
    harder: [
      pp(x.debt[2]),
      `added to the debt ratio after a year without these jobs, against ${pp(exerciseFor(edition('eu-27')).debt[2])} in the EU.`,
      DEBT,
    ],
    softer: [
      pct(benefitSpending(x)),
      `${SPENDING}. It includes means-tested support for people on low incomes. That spending is also part of the bill for the state.`,
      WAGES,
    ],
    elsewhere: ['fr', 'at', 'es'],
  }),
  el: (t, x) => ({
    land: [
      pct(clericalShare(t)),
      'of exposed employees work in clerical support, the second-largest share in the EU. Trade is the sector with the most exposed employees.',
      MIX,
    ],
    harder: [
      survey(t.householdsAndFinances.housingArrearsPct2025),
      `of people live in households behind on rent or mortgage payments, the highest share in the EU. ${spendingLine(x)}`,
      HOUSEHOLDS,
    ],
    softer: [
      pp(x.debt[2]),
      `added to the debt ratio, against ${pp(exerciseFor(edition('eu-27')).debt[2])} in the EU. The starting point is high, at ${pct(x.debt[0])} of GDP.`,
      DEBT,
    ],
    elsewhere: ['es', 'it', 'cy'],
  }),
  hu: (t, x) => ({
    land: [
      pct(sector(t, 'J').shareOfExposedPct),
      `of exposed employees work in information and communication. Manufacturing follows with ${pct(sector(t, 'C').shareOfExposedPct)}.`,
      SECTORS,
    ],
    harder: [
      pct(x.deficit[1]),
      `of GDP in public deficit after a year without these jobs, up from a ${pct(x.deficit[0])} forecast. ${spendingLine(x)}`,
      DEBT,
    ],
    softer: [
      survey(t.householdsAndFinances.housingArrearsPct2025),
      `of people live in households behind on rent or mortgage payments, against ${survey(edition('eu-27').householdsAndFinances.housingArrearsPct2025)} in the EU.`,
      HOUSEHOLDS,
    ],
    elsewhere: ['ro', 'at', 'pl'],
  }),
  ie: (t, x) => ({
    land: [
      pct(sector(t, 'J').shareOfExposedPct + sector(t, 'K').shareOfExposedPct),
      `of exposed employees work in finance, insurance and technology. An estimated ${pct(tertiaryShare(x))} of the exposed group has tertiary education.`,
      SECTORS,
    ],
    harder: [
      pct(x.rate[1]),
      `unemployment after a year without these jobs, up from ${pct(x.rate[0])}. Already ${survey(t.householdsAndFinances.housingArrearsPct2025)} of people live in households behind on rent or mortgage payments, the second-highest share in the EU.`,
      JOBS,
    ],
    softer: [
      pct(x.deficit[1]),
      `deficit after the shock. The surplus forecast would absorb the whole shortfall. ${spendingLine(x)}`,
      DEBT,
    ],
    elsewhere: ['lu', 'cy', 'bg'],
  }),
  it: (t, x) => ({
    land: [
      pct(clericalShare(t)),
      'of exposed employees work in clerical support, the largest share in the EU. Software development weighs less than in any other country.',
      MIX,
    ],
    harder: [
      pct(x.debt[0]),
      `of GDP in public debt before the shock, the highest forecast in the EU. A year without these jobs would take it to ${pct(x.debt[1])}. ${spendingLine(x)}`,
      DEBT,
    ],
    softer: [
      survey(t.householdsAndFinances.housingArrearsPct2025),
      `of people live in households behind on rent or mortgage payments, against ${survey(edition('eu-27').householdsAndFinances.housingArrearsPct2025)} in the EU.`,
      HOUSEHOLDS,
    ],
    elsewhere: ['el', 'fr', 'es'],
  }),
  lv: (t, x) => ({
    land: [
      `+${pct(payGap(t))}`,
      `average pay in exposed jobs compared with all covered jobs. Information and communication holds ${pct(sector(t, 'J').shareOfExposedPct)} of them, more than twice the EU share.`,
      PAY,
    ],
    harder: [
      pct(x.rate[1]),
      `unemployment after a year without these jobs, up from ${pct(x.rate[0])}. ${spendingLine(x)}`,
      JOBS,
    ],
    softer: [
      pct(t.exposure.exposureSharePct),
      'of covered employees are highly exposed, the fifth-lowest rate in the EU.',
      RATE,
    ],
    elsewhere: ['lt', 'ee', 'hr'],
  }),
  lt: (t, x) => ({
    land: [
      pct(tertiaryShare(x)),
      `of exposed employees have tertiary education, the largest estimated share in the EU. Software developers make up ${pct(occupation(t, '2512'))} of the exposed group.`,
      JOBS,
    ],
    harder: [
      pct(benefitSpending(x)),
      `${SPENDING}. Unemployment would go from ${pct(x.rate[0])} to ${pct(x.rate[1])}.`,
      WAGES,
    ],
    softer: [
      survey(t.payAndProtection.shortTermBenefitCoveragePct2025),
      'of people unemployed for under a year report receiving support, the fourth-highest share in the EU.',
      SUPPORT,
    ],
    elsewhere: ['lv', 'lu', 'ro'],
  }),
  lu: (t, x) => ({
    land: [
      pct(sector(t, 'K').shareOfExposedPct),
      `of exposed employees work in finance and insurance, the largest share in the EU. Financial and investment advisers alone make up ${pct(occupation(t, '2412'))}.`,
      SECTORS,
    ],
    harder: [
      pp(x.debt[2]),
      `added to the debt ratio after a year without these jobs, against ${pp(exerciseFor(edition('eu-27')).debt[2])} in the EU. Part of the lost income could belong to people who live in another country.`,
      DEBT,
    ],
    softer: [
      pct(x.debt[0]),
      `of GDP in public debt before the shock, against ${pct(exerciseFor(edition('eu-27')).debt[0])} in the EU.`,
      ACCOUNTS,
    ],
    elsewhere: ['ie', 'at', 'de'],
  }),
  mt: (t, x) => ({
    land: [
      pct(t.exposure.exposureSharePct),
      `of covered employees are highly exposed, the third-highest rate in the EU. Arts and entertainment hold ${pct(sector(t, 'R').shareOfExposedPct)} of them, the largest share in the EU.`,
      RATE,
    ],
    harder: [pct(benefitSpending(x)), AVERAGE, WAGES],
    softer: [
      pct(x.rate[0]),
      `unemployment before the shock, one of the lowest forecasts in the EU. A year without these jobs would take it to ${pct(x.rate[1])}.`,
      JOBS,
    ],
    elsewhere: ['cy', 'pl', 'pt'],
  }),
  nl: (t, x) => ({
    land: [
      pct(clericalShare(t)),
      `of exposed employees work in clerical support. Technology, trade, finance, business support and professional services each hold between 13% and 18% of the exposed group.`,
      MIX,
    ],
    harder: [
      survey(t.householdsAndFinances.ownersWithLoanPct),
      `of people live in a home owned with a loan, the largest share in the EU. Unemployment would go from ${pct(x.rate[0])} to ${pct(x.rate[1])}.`,
      MORTGAGES,
    ],
    softer: [
      pct(x.debt[0]),
      `of GDP in public debt before the shock, against ${pct(exerciseFor(edition('eu-27')).debt[0])} in the EU. A year without these jobs would add ${pp(x.debt[2]).replace('+', '')}.`,
      ACCOUNTS,
    ],
    elsewhere: ['dk', 'se', 'be'],
  }),
  pl: (t, x) => ({
    land: [
      compact(t.exposure.exposedEmployees),
      `exposed employees, the fifth-largest number in the EU. Trade holds ${pct(sector(t, 'G').shareOfExposedPct)} of them and manufacturing ${pct(sector(t, 'C').shareOfExposedPct)}.`,
      COUNT,
    ],
    harder: [
      pct(benefitSpending(x)),
      `${SPENDING}. The deficit forecast is the highest in the EU, at ${pct(x.deficit[0])} of GDP.`,
      WAGES,
    ],
    softer: [
      pct(x.rate[1]),
      `unemployment after a year without these jobs, up from ${pct(x.rate[0])}. It would still be the second-lowest rate in the EU.`,
      JOBS,
    ],
    elsewhere: ['ro', 'cz', 'de'],
  }),
  pt: (t, x) => ({
    land: [
      pct(sector(t, 'N').sectorExposureRatePct),
      `of employees in administrative and support services work in highly exposed occupations, against ${pct(sector(edition('eu-27'), 'N').sectorExposureRatePct)} in the EU.`,
      SECTORS,
    ],
    harder: [
      pct(x.rate[1]),
      `unemployment after a year without these jobs, up from ${pct(x.rate[0])}. ${spendingLine(x)}`,
      JOBS,
    ],
    softer: [
      pct(x.deficit[0]),
      `of GDP in public deficit before the shock, against ${pct(exerciseFor(edition('eu-27')).deficit[0])} in the EU. A year without these jobs would take it to ${pct(x.deficit[1])}.`,
      DEBT,
    ],
    elsewhere: ['es', 'ie', 'mt'],
  }),
  ro: (t, x) => ({
    land: [
      pct(sector(t, 'J').shareOfExposedPct),
      `of exposed employees work in information and communication, the fourth-largest share in the EU. The national rate is the second-lowest, at ${pct(t.exposure.exposureSharePct)}.`,
      SECTORS,
    ],
    harder: [
      pct(benefitSpending(x)),
      `${SPENDING}. Only ${survey(t.payAndProtection.shortTermBenefitCoveragePct2025)} of people unemployed for under a year report receiving support, the lowest share in the EU.`,
      WAGES,
    ],
    softer: [
      pp(x.rate[2]),
      `added to the unemployment rate, the smallest rise in the EU. It would go from ${pct(x.rate[0])} to ${pct(x.rate[1])}.`,
      JOBS,
    ],
    elsewhere: ['pl', 'bg', 'de'],
  }),
  sk: (t, x) => ({
    land: [
      pct(sector(t, 'G').shareOfExposedPct),
      `of exposed employees work in trade. Manufacturing, with ${pct(sector(t, 'C').shareOfExposedPct)}, and technology, with ${pct(sector(t, 'J').shareOfExposedPct)}, are close behind.`,
      SECTORS,
    ],
    harder: [
      pct(benefitSpending(x)),
      `${SPENDING}. The public deficit would go from ${pct(x.deficit[0])} to ${pct(x.deficit[1])} of GDP.`,
      WAGES,
    ],
    softer: [
      pp(x.rate[2]),
      `added to the unemployment rate, one of the five smallest rises in the EU. It would go from ${pct(x.rate[0])} to ${pct(x.rate[1])}.`,
      JOBS,
    ],
    elsewhere: ['cz', 'si', 'pl'],
  }),
  si: (t, x) => ({
    land: [
      pct(sector(t, 'G').shareOfExposedPct),
      `of exposed employees work in trade and ${pct(sector(t, 'C').shareOfExposedPct)} in manufacturing. The national rate is below the EU average.`,
      SECTORS,
    ],
    harder: [
      pct(benefitSpending(x)),
      `${SPENDING}, against ${spendingIn('eu-27')} in the EU.`,
      WAGES,
    ],
    softer: [
      pct(x.rate[0]),
      `unemployment before the shock, against ${pct(exerciseFor(edition('eu-27')).rate[0])} in the EU. A year without these jobs would take it to ${pct(x.rate[1])}.`,
      JOBS,
    ],
    elsewhere: ['hr', 'at', 'fi'],
  }),
  es: (t, x) => ({
    land: [
      pct(clericalShare(t)),
      'of exposed employees work in clerical support. General office clerks are the largest occupation, followed by staff at enquiry desks.',
      MIX,
    ],
    harder: [
      pct(x.rate[0]),
      `unemployment before the shock, the second-highest forecast in the EU. A year without these jobs would take it to ${pct(x.rate[1])}. ${spendingLine(x)}`,
      JOBS,
    ],
    softer: [
      pct(x.deficit[0]),
      `of GDP in public deficit before the shock, against ${pct(exerciseFor(edition('eu-27')).deficit[0])} in the EU. A year without these jobs would take it to ${pct(x.deficit[1])}.`,
      DEBT,
    ],
    elsewhere: ['eu-27', 'de', 'ro'],
  }),
  se: (t, x) => ({
    land: [
      pct(occupation(t, '2512')),
      `of exposed employees are software developers. Information and communication holds ${pct(sector(t, 'J').shareOfExposedPct)} of the exposed group.`,
      MIX,
    ],
    harder: [
      survey(t.householdsAndFinances.ownersWithLoanPct),
      `of people live in a home owned with a loan, the second-largest share in the EU. ${spendingLine(x)}`,
      MORTGAGES,
    ],
    softer: [
      pct(x.debt[0]),
      `of GDP in public debt before the shock, against ${pct(exerciseFor(edition('eu-27')).debt[0])} in the EU.`,
      ACCOUNTS,
    ],
    elsewhere: ['nl', 'dk', 'fi'],
  }),
};

const reason = (label: string, [value, text, place]: Draft): ConclusionReason => ({
  label,
  value,
  text,
  ...place,
});

export function conclusionFor(t: TerritoryBundle): Conclusion {
  const build = EDITIONS[t.slug];
  const headline = HEADLINES[t.slug];
  if (!build || !headline) throw new Error('No conclusion for ' + t.slug);
  const entry = build(t, exerciseFor(t));
  return {
    headline,
    reasons: [
      reason('Where it would land', entry.land),
      reason('What makes it harder', entry.harder),
      reason('What would soften it', entry.softer),
    ],
    elsewhere: entry.elsewhere,
  };
}
