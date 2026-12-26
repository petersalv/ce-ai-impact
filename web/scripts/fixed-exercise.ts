import type { TerritoryBundle } from '../src/lib/types';

// The only projection allowed into the separate, static one-year chapter.
// Nothing from a model row is passed through wholesale.
type Row = Record<string, string | null>;
type Read = (file: string, key: string, columns: readonly string[]) => Row[];

function number(row: Row, key: string) {
  const raw = row[key];
  if (!raw?.trim() || !Number.isFinite(Number(raw)))
    throw Error('Missing fixed exercise input ' + key + ' for ' + row.geo);
  return Number(raw);
}
export function reconcile(a: number, b: number, label: string) {
  if (!Number.isFinite(a - b) || Math.abs(a - b) > 0.00001)
    throw Error('Fixed exercise mismatch: ' + label);
}
export function fixedExercise(territories: TerritoryBundle[], read: Read) {
  function country(key: string, fields: string) {
    const rows = read('data/' + key + '.csv', key, ['geo', ...fields.split(' ')]);
    const map = new Map(rows.map((row) => [row.geo, row]));
    if (map.size !== territories.length || rows.length !== map.size)
      throw Error('Invalid coverage in ' + key);
    return (geo: string) => {
      const row = map.get(geo);
      if (!row) throw Error('No ' + key + ' for ' + geo);
      return Object.assign((k: string) => number(row, k), {
        beyond(key: string) {
          const flag = row[key];
          if (
            !flag &&
            key === 'beyond_ecb_sample' &&
            territories.some((t) => t.geo === geo && t.isEu)
          )
            return null;
          if (flag !== 'yes' && flag !== 'no') throw Error('Missing sample flag for ' + geo);
          return flag === 'yes';
        },
      });
    };
  }
  const unemployment = country(
    'unemployment-countries',
    'baseline_unemployed implied_labour_force baseline_rate_pct additional_unemployed simulated_unemployed simulated_rate_pct rise_pp',
  );
  const budget = country(
    'budget-countries',
    'benefits_meur revenue_lost_meur deterioration_meur baseline_deficit_pct simulated_deficit_pct deterioration_pp',
  );
  const income = country(
    'income-debt',
    'year gdp_meur excluded_people gross_wages_meur employee_tax_meur employee_contributions_meur estimated_net_benefits_meur net_wages_meur household_income_loss_meur additional_borrowing_meur baseline_debt_meur simulated_debt_meur baseline_debt_pct_gdp simulated_debt_pct_gdp debt_change_pp',
  );
  const housing = country(
    'mortgage-countries',
    'housing_arrears_pct housing_arrears_2027_pct arrears_rise_pp additional_equivalent_npl_meur lower_sensitivity_meur upper_sensitivity_meur beyond_ecb_sample beyond_housing_sample',
  );
  // Employer contributions exist only per country and in 2025 euros. They check the 2027 amounts below.
  const members = territories.filter((t) => !t.isEu);
  const revenue = read('data/revenue-countries.csv', 'revenue-countries', [
    'geo',
    'implied_employer_contributions_eur',
  ]);
  const uprating = read('data/budget-countries.csv', 'budget-countries', ['geo', 'factor_25_27']);
  if (revenue.length !== members.length) throw Error('Invalid coverage in revenue-countries');
  const employer2027 = new Map(
    members.map(({ geo }) => {
      const paid = revenue.find((r) => r.geo === geo);
      const factor = uprating.find((r) => r.geo === geo);
      if (!paid || !factor) throw Error('No employer contributions for ' + geo);
      return [
        geo,
        (number(paid, 'implied_employer_contributions_eur') / 1e6) * number(factor, 'factor_25_27'),
      ];
    }),
  );
  const education = read('data/budget-education.csv', 'budget-education', [
    'geo',
    'code',
    'additional_unemployed',
    'baseline_rate',
    'simulated_rate',
  ]);
  if (education.length !== territories.length * 4) throw Error('Invalid education coverage');
  const result = territories.map((t) => {
    const { geo } = t;
    const u = unemployment(geo),
      b = budget(geo),
      h = income(geo),
      m = housing(geo);
    const added = u('additional_unemployed');
    reconcile(h('year'), 2027, geo);
    reconcile(added, t.exposure.exposedEmployees, geo + ' exposure');
    reconcile(u('baseline_unemployed') + added, u('simulated_unemployed'), geo + ' headcount');
    reconcile(u('baseline_rate_pct') + u('rise_pp'), u('simulated_rate_pct'), geo + ' rate');
    reconcile(
      h('net_wages_meur') - h('estimated_net_benefits_meur'),
      h('household_income_loss_meur'),
      geo + ' households',
    );
    reconcile(
      b('revenue_lost_meur') + b('benefits_meur'),
      b('deterioration_meur'),
      geo + ' government',
    );
    // A deterioration first uses up any surplus. Only a negative balance is a deficit.
    const balance = t.householdsAndFinances.forecastPublicBalancePctGdp2027;
    if (balance == null) throw Error('Missing opening balance for ' + geo);
    reconcile(Math.max(0, -balance), b('baseline_deficit_pct'), geo + ' initial deficit');
    reconcile(
      (100 * b('deterioration_meur')) / h('gdp_meur'),
      b('deterioration_pp'),
      geo + ' change in balance',
    );
    reconcile(
      Math.max(0, b('deterioration_pp') - balance),
      b('simulated_deficit_pct'),
      geo + ' final deficit',
    );
    reconcile(h('additional_borrowing_meur'), b('deterioration_meur'), geo + ' financing');
    reconcile(
      h('baseline_debt_meur') + h('additional_borrowing_meur'),
      h('simulated_debt_meur'),
      geo + ' debt',
    );
    reconcile(
      m('housing_arrears_pct') + m('arrears_rise_pp'),
      m('housing_arrears_2027_pct'),
      geo + ' housing',
    );
    // Lost receipts are income tax plus both contributions, so the employer part is the remainder.
    const employer =
      b('revenue_lost_meur') - h('employee_tax_meur') - h('employee_contributions_meur');
    reconcile(
      employer,
      t.isEu
        ? [...employer2027.values()].reduce((sum, v) => sum + v, 0)
        : (employer2027.get(geo) ?? NaN),
      geo + ' employer contributions',
    );
    const groups = ['ED0-2', 'ED3_4', 'ED5-8', 'ND'].map((code, index) => {
      const matches = education.filter((x) => x.geo === geo && x.code === code);
      if (matches.length !== 1) throw Error('Missing or duplicated education group ' + geo + code);
      const r = matches[0]!;
      return {
        label: ['Low', 'Medium', 'Tertiary', 'Unassigned'][index]!,
        people: number(r, 'additional_unemployed'),
        base: index === 3 ? null : number(r, 'baseline_rate'),
        stress: index === 3 ? null : number(r, 'simulated_rate'),
      };
    });
    reconcile(
      added,
      groups.reduce((sum, g) => sum + g.people, 0),
      geo + ' education',
    );
    return [
      t.slug,
      {
        geo,
        force: u('implied_labour_force'),
        added,
        groups,
        unemployed: [u('baseline_unemployed'), u('simulated_unemployed'), added],
        rate: [u('baseline_rate_pct'), u('simulated_rate_pct'), u('rise_pp')],
        deficit: [
          b('baseline_deficit_pct'),
          b('simulated_deficit_pct'),
          b('simulated_deficit_pct') - b('baseline_deficit_pct'),
        ],
        debt: [h('baseline_debt_pct_gdp'), h('simulated_debt_pct_gdp'), h('debt_change_pp')],
        arrears: [m('housing_arrears_pct'), m('housing_arrears_2027_pct'), m('arrears_rise_pp')],
        gdp: h('gdp_meur'),
        gross: h('gross_wages_meur'),
        employer,
        payShare: ((h('gross_wages_meur') + employer) / h('gdp_meur')) * 100,
        net: h('net_wages_meur'),
        excluded: h('excluded_people'),
        netSupport: h('estimated_net_benefits_meur'),
        loss: h('household_income_loss_meur'),
        revenue: b('revenue_lost_meur'),
        benefits: b('benefits_meur'),
        borrowing: b('deterioration_meur'),
        bankBeyond: m.beyond('beyond_ecb_sample'),
        housingBeyond: m.beyond('beyond_housing_sample'),
        range: [
          m('lower_sensitivity_meur'),
          m('additional_equivalent_npl_meur'),
          m('upper_sensitivity_meur'),
        ],
      },
    ] as const;
  });
  return Object.fromEntries(result);
}
export type Exercise = ReturnType<typeof fixedExercise>[string];
