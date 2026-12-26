import type { Exercise } from '../../scripts/fixed-exercise';
import type { TerritoryBundle } from './types';
import snapshot from '../data/generated/fixed.json';

// Called only from the static renderer and its evidence builder.
export function exerciseFor(t: TerritoryBundle): Exercise {
  const x = (snapshot as unknown as Record<string, Exercise>)[t.slug];
  if (!x || x.geo !== t.geo) throw new Error('Exercise territory mismatch for ' + t.slug);
  return x;
}

export const finalMetrics = (x: Exercise) => [
  { name: 'Unemployment', values: x.rate, people: false },
  { name: 'People out of work', values: x.unemployed, people: true },
  { name: 'Deficit / GDP', values: x.deficit, people: false },
  { name: 'Debt / GDP', values: x.debt, people: false },
];

export function fixedRows(x: Exercise) {
  const rows: {
    measure: string;
    value: number | null;
    unit: string;
    period: string;
    source: string;
  }[] = [];
  function add(
    measure: string,
    value: number | null,
    unit: string,
    source: string,
    period = '2027',
  ) {
    rows.push({ measure, value, unit, period, source });
  }
  add('Labour force', x.force, 'people', 'Labour force');
  for (const metric of finalMetrics(x)) {
    metric.values.forEach((value, i) =>
      add(
        metric.name + ' · ' + ['baseline', 'stress', 'change'][i],
        value,
        metric.people ? 'people' : i === 2 ? 'pp' : '%',
        metric.people || metric.name === 'Unemployment' ? 'Labour force' : 'Public accounts',
      ),
    );
  }
  for (const g of x.groups) {
    add(g.label + ' · additional unemployment', g.people, 'people', 'Education');
    if (g.base !== null) {
      add(g.label + ' · baseline', g.base, '%', 'Education');
      add(g.label + ' · stress', g.stress, '%', 'Education');
    }
  }
  add('Employees without comparable pay', x.excluded, 'people', 'Income');
  for (const [label, value] of [
    ['Gross wages', x.gross],
    ['Employer contributions', x.employer],
    ['Net wages', x.net],
    ['Estimated net benefits', x.netSupport],
    ['Household income lost', x.loss],
    ['Tax and contributions lost', x.revenue],
    ['Gross benefits', x.benefits],
    ['Additional borrowing', x.borrowing],
    ['GDP', x.gdp],
  ] as const)
    add(label, value, '€ million', 'Income and public accounts');
  add(
    'Benefit spending per unemployed person as a share of lost take-home pay',
    (x.netSupport / x.net) * 100,
    '%',
    'Income and public accounts',
  );
  add(
    'Gross wages and employer contributions / GDP',
    x.payShare,
    '%',
    'Income and public accounts',
  );
  add('Rent or mortgage arrears', x.arrears[0], '%', 'EU-SILC', '2025');
  add('Arrears under stress', x.arrears[1], '%', 'Housing');
  add('Change in arrears', x.arrears[2], 'pp', 'Housing');
  x.range.forEach((v, i) =>
    add(
      'Change in non-performing balances · ' + ['lower', 'central', 'upper'][i],
      v,
      '€ million',
      'Banking sensitivity',
    ),
  );
  add('Beyond housing sample', Number(x.housingBeyond), '1 = yes, 0 = no', 'Housing');
  add(
    'Beyond ECB sample',
    x.bankBeyond === null ? null : Number(x.bankBeyond),
    '1 = yes, 0 = no',
    'Banking sensitivity',
  );
  return rows;
}
