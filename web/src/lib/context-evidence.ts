import { CUSHION_MEASURE, cushionShares, exerciseFor, fixedRows } from './fixed';
import type { EvidenceFigure, EvidenceMethodRef, EvidenceSourceLink } from './evidence';
import { buildCsvFilename, type CsvDataset } from './csv-export';
import {
  comparisons,
  contextAnchors,
  payslip,
  quality,
  type ContextId,
} from './context';
import {
  formatCount,
  formatEur,
  formatExact,
  formatEurCompactFromMeur,
  formatPercent,
  formatSignedPercent,
  placeName,
} from './format';
import type { TerritoryBundle, EuSummary, SourcesCatalog } from './types';

type Detail = {
  title: string;
  kpi: string;
  unit: string;
  question: string;
  summary: string;
  population: string;
  period: string;
  limit: string;
  formula: string;
  substitution: string;
  rule: string;
  rows: CsvDataset['rows'];
  columns?: Record<string, string>;
  components?: [string, string][];
  links: EvidenceSourceLink[];
  files: string[];
  methods: string[];
  warnings?: string[];
  parameters?: EvidenceFigure['parameters'];
  nature?: EvidenceFigure['dataNature'];
};

export function buildContextFigures(
  t: TerritoryBundle,
  eu: EuSummary,
  s: SourcesCatalog,
  refs: (s: SourcesCatalog, ids: string[]) => EvidenceMethodRef[],
  date: string,
  notice: string,
) {
  const p = t.payAndProtection,
    g = p.payGate,
    h = t.householdsAndFinances;
  const place = t.isEu ? 'the EU' : placeName(t.name);
  const link = (
    module: string,
    key: string,
    label: string,
    datasetCode: string,
    agency = 'Eurostat',
  ): EvidenceSourceLink => {
    const url = s.sourceModules.find((m) => m.id === module)?.urls[key];
    if (!url) throw new Error('Missing archived source ' + key);
    return {
      agency,
      label,
      datasetCode,
      url: url.includes('/eurostat/') && !t.isEu ? url + '&geo=' + t.geo : url,
      external: true,
    };
  };
  const make = (id: ContextId, d: Detail): EvidenceFigure => {
    const warnings = d.warnings?.filter(Boolean) ?? [];
    const nature = d.nature ?? 'Observed';
    const source = d.links.map((l) => l.agency + ' · ' + l.datasetCode).join(' / ');
    const cols = d.columns ?? {
      geo: 'Country code',
      measure: 'Measure',
      value: 'Value',
      unit: 'Unit',
      period: 'Period',
      source: 'Series',
      flag: 'Source flag',
    };
    return {
      id,
      title: d.title,
      shortTitle: d.title,
      territoryGeo: t.geo,
      territorySlug: t.slug,
      territoryName: t.name,
      primaryKpi: d.kpi,
      primaryUnit: d.unit,
      dataNature: nature,
      defaultAnchor: contextAnchors[id],
      snapshotDate: date,
      snapshotIso: s.snapshotDate,
      overview: {
        question: d.question,
        summary: d.summary,
        scope: d.title + ' · ' + t.name,
        population: d.population,
        period: d.period,
        limit: d.limit,
        caveats: warnings.map((detail) => ({ label: 'Coverage and quality', detail })),
      },
      calculation: {
        tabLabel: nature === 'Observed' && !d.components ? 'Definition' : 'Calculation',
        formulaWords: d.formula,
        substitution: d.substitution,
        aggregationRule: d.rule,
        roundingNote: 'Figures are rounded for display. The CSV keeps the original precision.',
        versionNote: d.period,
        components: (d.components ?? [[d.title, d.kpi]]).map(([label, value]) => ({
          label,
          value,
        })),
        tieNote: null,
      },
      parameters: d.parameters ?? null,
      sources: {
        tableCaption: d.title + ' · ' + d.population,
        officialLinks: d.links,
        methodRefs: refs(s, d.methods),
        archivedDatasetRefs: d.files.map((f) => 'English/data/' + f + '.csv'),
        citation: ['AI & Work in Europe', t.name, d.title, d.period, source, date].join(' · '),
        liveSourceNotice: notice,
        csvDataset: {
          filename: buildCsvFilename(t.slug, id, s.snapshotDate),
          title: d.title,
          territoryGeo: t.geo,
          territoryName: t.name,
          snapshotDate: s.snapshotDate,
          source,
          unit: d.unit,
          caveats: [d.population, d.limit, ...warnings],
          columns: Object.entries(cols).map(([key, label]) => ({
            key,
            label,
            align: [
              'value',
              'employees',
              'gross',
              'takeHome',
              'tax',
              'contributions',
              'employer',
              'thousands',
            ].includes(key)
              ? 'right'
              : 'left',
          })),
          rows: d.rows,
        },
      },
    };
  };
  const row = (
    measure: string,
    value: number | null,
    unit: string,
    period: string,
    source: string,
    flag: string | null = null,
    geo = t.geo,
  ) => ({ geo, measure, value, unit, period, source, flag: flag || '' });
  const pay = payslip(t);
  const reference = g.status === 'reference_only' ? g.referenceMeanWage2025Eur : null;
  const coverage = t.opening.missingSections
    ? 'Missing employee counts · ' + t.opening.missingSections
    : '';
  const residence =
    t.geo === 'LU'
      ? 'Workplace estimates include cross-border commuters. Household surveys use residence.'
      : '';
  const earnings = link(
    'revenue',
    '/net.json/url',
    'Earnings, tax and social contributions',
    'earn_nt_net',
  );
  const annual = make(
    'annual-pay',
    pay
      ? {
          title: 'Annual pay',
          kpi: formatEur(pay.netTakeHome),
          unit: 'take-home pay per employee · 2025 euros',
          nature: 'Model estimate',
          question: 'What reaches the employee?',
          summary: `We give more weight to occupations with more employees in ${place}. The result is a group average. Someone working part time or with a different tax allowance may take home a different sum.`,
          population:
            'Employees in highly exposed occupations with a comparable pay and tax estimate.',
          period: '2024 employees · 2025 euros · 2027 technical assumptions',
          limit:
            'This is a weighted average. It measures neither individual pay nor earnings at risk.',
          warnings: [
            coverage,
            residence,
            g.hasUnvaluedExclusion
              ? `${formatCount(g.excludedUnvaluedEmployees)} estimated contact centre salespeople (ISCO 5244)${t.isEu ? ' in Greece, Cyprus and Latvia' : ''} are below the tax range. They remain in exposure. We exclude them from every pay component without assigning zero.`
              : '',
          ],
          formula:
            'Multiply each national occupation group’s annual amount by its covered employee count. Divide the sum by the same employee total for every component.',
          substitution: `${formatEur(pay.gross, 2)} − ${formatEur(pay.incomeTax, 2)} − ${formatEur(pay.employeeContributions, 2)} ≈ ${formatEur(pay.netTakeHome, 2)} per year.`,
          rule: 'The EU calculation pools national employee weights. The EU average for all covered jobs weights each national average by its covered employees. Occupations sharing an identical national pay schedule are grouped by their first ISCO digit. The employer amount is outside gross pay.',
          components: [
            ['Employees in pay average', formatCount(g.valuedEmployees, 2)],
            ['Employees in exposure estimate', formatCount(t.exposure.exposedEmployees, 2)],
            ['Annual gross pay', formatEur(pay.gross, 2)],
            ...pay.parts.map((x) => [x.label, formatEur(x.value, 2)] as [string, string]),
            ['Employer contributions', formatEur(pay.employerContributionsOutsideGross, 2)],
            ...(g.referenceMeanWage2025Eur === null
              ? []
              : [
                  [
                    !t.isEu && t.opening.excludedSectors
                      ? `Average gross pay, all jobs including ${t.opening.excludedSectors}`
                      : 'Average gross pay, all covered jobs',
                    formatEur(g.referenceMeanWage2025Eur, 2),
                  ] as [
                    string,
                    string,
                  ],
                ]),
          ],
          parameters: {
            intro:
              'Workforce 2.2 · Exposure 4.1. The technical assumptions select occupations. They do not determine their pay.',
            items: [
              {
                name: 'Occupation selection',
                value: 'Score above 60',
                rationale:
                  'Fixed 7.5% technical advance and task threshold of 50. Use 2024 employee weights across all business sizes.',
              },
              {
                name: 'National wage',
                value: '2024 to 2025',
                rationale:
                  'Divide business wages by employees. Update using the change in gross earnings for a single person without children at the reference wage.',
              },
              {
                name: 'Occupational pay',
                value: '2022 earnings survey',
                rationale:
                  'Apply each major group’s earnings relative to the national mean for employers with at least ten employees. Assume the same relative pay at smaller firms.',
              },
              {
                name: 'Tax schedule',
                value: '50, 67, 80, 100, 125 and 167% of reference pay',
                rationale:
                  'Interpolate between Eurostat cases for a single person without children. Employer contributions equal total labour cost less gross earnings.',
              },
            ],
            estimatedScope: 'Annual pay on one 2025 price basis.',
            excludedScope: 'Unclassified employees and wages outside the tax schedule.',
            sensitivitySummary: null,
          },
          columns: {
            geo: 'Country code',
            major: 'ISCO major group',
            employees: 'Estimated employees',
            gross: 'Annual gross (€)',
            takeHome: 'Annual take-home pay (€)',
            tax: 'Income tax (€)',
            contributions: 'Employee contributions (€)',
            employer: 'Employer contributions (€)',
            period: 'Price year',
          },
          rows: p.payInputs.map((r) => ({
            ...r,
            takeHome: r.gross - r.tax - r.contributions,
            period: '2025',
          })),
          links: [
            link('revenue', '/masa.json/url', 'Business wages', 'WAGE_MEUR'),
            link('revenue', '/sal2024.json/url', 'Employees', 'SAL_NR'),
            link('revenue', '/ses.json/url', 'Annual earnings by occupation', 'earn_ses22_28'),
            link('revenue', '/net24.json/url', 'Reference earnings in 2024', 'earn_nt_net'),
            earnings,
          ],
          methods: ['revenue', 'vulnerability'],
          files: ['revenue-occupations', 'scenario-weights', 'revenue-countries'],
        }
      : {
          title: 'Reference pay',
          kpi: formatEur(reference),
          unit: '2025 euros',
          nature: 'Model estimate',
          question: 'Is comparable pay available?',
          summary: 'The detailed pay calculation is unavailable.',
          population: 'Business employees',
          period: '2025',
          limit: 'This reference covers the wider business economy.',
          formula: 'Update the 2024 business wage per employee using national earnings growth.',
          substitution: formatEur(reference),
          rule: 'No occupational breakdown.',
          rows: [row('Reference wage', reference, 'EUR', '2025', 'Business earnings')],
          links: [earnings],
          methods: ['revenue'],
          files: ['revenue-countries'],
        },
  );
  function comparison(kind: 'benefit' | 'arrears') {
    const benefit = kind === 'benefit';
    const { rows } = comparisons(t, eu, kind);
    const local = rows[0]!;
    const label = benefit ? 'Receiving support' : 'Late rent or mortgage payments';
    const code = benefit ? 'lfsa_ugadra' : 'ilc_mdes06';
    const reference = rows[1];
    const compare =
      reference && local.value !== null && reference.value !== null
        ? local.value === reference.value
          ? 'The share matches the EU figure.'
          : `The share in ${place} is ${formatCount(Math.abs(local.value - reference.value), 1)} percentage ${Math.abs(local.value - reference.value) === 1 ? 'point' : 'points'} ${local.value > reference.value ? 'above' : 'below'} the EU figure.`
        : 'The EU result comes directly from the survey.';
    return make(benefit ? 'benefit-coverage' : 'housing-arrears', {
      title: label,
      kpi: local.label,
      unit: benefit ? 'of people unemployed for under a year' : 'of the population',
      period: '2025',
      question: benefit ? 'Who reported receiving help?' : 'Whose housing payment was late?',
      summary:
        (benefit
          ? 'The survey counts people who said they received benefits or assistance. This percentage tells us nothing about the amount paid.'
          : 'Everyone living in the household counts, including children and people who did not sign the lease or mortgage.') +
        ' ' +
        compare,
      population: benefit
        ? 'Residents aged 15–\u206074 unemployed for less than 12 months.'
        : 'People in private households, including tenants.',
      limit: benefit
        ? 'This does not show who would qualify for support.'
        : 'The survey cannot identify which residents work in highly exposed occupations.',
      formula: benefit
        ? 'Eurostat reports the share receiving unemployment benefits or assistance. Select both sexes, ages 15–\u206074, duration under 12 months and receipt category UNE_BEN.'
        : 'EU-SILC asks about late rent or mortgage payments for financial reasons over the previous 12 months. Use the share of the total population.',
      substitution: rows.map((r) => r.name + ' · ' + r.label).join(' / '),
      rule: 'Use the published percentages. The EU figure is not a simple average of countries.',
      warnings: [quality(local.flag), residence],
      rows: rows.map((r) => row(label, r.value, '%', '2025', code, r.flag, r.geo)),
      links: [
        benefit
          ? link('budget', '/urls/lfsa_ugadra.json', 'Labour Force Survey', code)
          : link('mortgage', '/series/retrasos.json', 'Income and living conditions', code),
      ],
      methods: [benefit ? 'budget' : 'mortgages'],
      files: benefit ? ['budget-inputs', 'budget-countries'] : ['mortgage-countries'],
    });
  }
  const b = p.beneficiaries2024;
  const spending = make('benefit-spending', {
    title: 'Unemployment benefits',
    kpi: formatEur(p.eurosPerUnemployed2024),
    unit: 'per unemployed person',
    period: '2024',
    question: 'Why do the averages differ?',
    summary:
      'Some people receive no payment. Dividing the same spending by the number of recipients answers a different question.',
    population: 'Periodic cash benefits for full unemployment across all schemes.',
    limit: 'These averages do not establish anyone’s entitlement.',
    formula:
      'Convert spending from millions of euros to euros and divide by average unemployment among people aged 15–\u206074.',
    substitution: `${formatExact(p.expenditureMeur2024)} × 1,000,000 ÷ ${formatExact(p.unemployed2024)} ≈ ${formatEur(p.eurosPerUnemployed2024, 2)}`,
    rule: 'Only ten countries report comparable average recipient counts for 2024. The recipient series covers all ages.',
    components: [
      ['Spending', formatEurCompactFromMeur(p.expenditureMeur2024)],
      ['Average unemployment', formatCount(p.unemployed2024)],
      ...(b.availableInTenCountrySet
        ? ([
            ['Average recipients', formatCount(b.averageRecipients)],
            ['Spending per recipient', formatEur(b.eurosPerRecipient, 2)],
          ] as [string, string][])
        : []),
    ],
    warnings: [
      quality(p.spendingFlag),
      quality(p.unemploymentFlag),
      b.availableInTenCountrySet ? '' : 'No comparable recipient count here.',
    ],
    rows: [
      row('Spending', p.expenditureMeur2024, '€ million', '2024', 'spr_exp_fun', p.spendingFlag),
      row('Unemployed', p.unemployed2024, 'People', '2024', 'une_rt_a', p.unemploymentFlag),
      row('Per unemployed person', p.eurosPerUnemployed2024, 'EUR', '2024', 'ESSPROS / LFS'),
      ...(b.availableInTenCountrySet
        ? [
            row(
              'Recipients',
              b.averageRecipients,
              'People',
              '2024',
              'spr_ubr_ben',
              p.recipientFlag,
            ),
            row('Per recipient', b.eurosPerRecipient, 'EUR', '2024', 'ESSPROS'),
          ]
        : []),
    ],
    links: [
      link('budget', '/urls/spr_exp_fun.json', 'Periodic cash benefits', 'CASH_P_UNE_FULL'),
      link('budget', '/urls/paro.json', 'Unemployment', 'une_rt_a'),
      link('budget', '/urls/spr_ubr_ben.json', 'Average recipients', 'spr_ubr_ben · AAS'),
    ],
    methods: ['budget'],
    files: ['budget-inputs', 'budget-countries'],
  });
  const homes = make('housing-loans', {
    title: 'Homes with a loan',
    kpi: formatPercent(h.ownersWithLoanPct, 1),
    unit: 'of people live in a home owned with a loan',
    period: 'Latest year, from 2024',
    question: 'Who counts as living with a housing loan?',
    summary:
      'Everyone living in the household counts, including children and people who did not sign the loan.',
    population: 'People in private households.',
    limit: 'The survey does not say who pays the loan or how much is left to pay.',
    formula:
      'EU-SILC records how each household holds its home. Use the share of the population in homes owned with a loan or mortgage.',
    substitution: place + ' · ' + formatPercent(h.ownersWithLoanPct, 1),
    rule: 'Use the published percentage for the latest year available.',
    warnings: [residence],
    rows: [
      row(
        'People in a home owned with a loan',
        h.ownersWithLoanPct,
        '%',
        'Latest year, from 2024',
        'ilc_lvho02',
        t.isEu && h.ownersWithLoanPct === null ? 'No EU row' : null,
      ),
    ],
    links: [link('mortgage', '/series/tenencia.json', 'Income and living conditions', 'ilc_lvho02')],
    methods: ['mortgages'],
    files: ['mortgage-countries'],
  });
  const l = h.labour;
  const forecast = make('public-finances', {
    title: 'Public finances',
    kpi: formatPercent(h.forecastGrossDebtPctGdp2027),
    unit: 'gross debt as a share of GDP',
    period: '2027 · Autumn 2026 forecast',
    nature: 'Forecast',
    question: 'How do the two figures differ?',
    summary: `Debt is the amount outstanding at year end. A ${(h.forecastPublicBalancePctGdp2027 ?? 0) < 0 ? 'negative balance means spending exceeds revenue' : 'positive balance means revenue exceeds spending'} over the year. Both are measured against the size of the economy.`,
    population: 'General government in ' + place + '.',
    limit: 'These forecasts describe the wider economy. They do not measure an effect of AI.',
    formula:
      'Divide outstanding debt and the signed annual balance separately by nominal gross domestic product. Multiply each by 100.',
    substitution: `Debt · 100 × ${formatExact(h.debtMeur)} ÷ ${formatExact(h.gdpMeur)} ≈ ${formatPercent(h.forecastGrossDebtPctGdp2027)}. Balance · 100 × (${formatExact(h.balanceMeur)}) ÷ ${formatExact(h.gdpMeur)} ≈ ${formatSignedPercent(h.forecastPublicBalancePctGdp2027)}.`,
    rule: 'Amounts in millions of euros. Sum national amounts before calculating EU percentages. AMECO debt release of 24 November 2026. GDP and balance files dated 24 and 27 November.',
    components: [
      ['Official unemployment rate', formatPercent(l.officialRate, 1)],
      ['Rate reconstructed from totals', formatPercent(l.reconstructedRate, 3)],
      ['Implied employment', formatCount(l.employment)],
      ['Unemployed', formatCount(l.unemployed)],
    ],
    parameters: {
      intro: 'Employment is reconstructed separately from the public accounts.',
      items: [
        {
          name: 'Official unemployment',
          value: formatPercent(l.officialRate, 1),
          rationale:
            'AMECO publishes the rate to one decimal place. National labour force estimates use 100 times the unemployed count divided by this rate. Subtract unemployed people to obtain implied employment.',
        },
        {
          name: 'Reconstructed rate',
          value: formatPercent(l.reconstructedRate, 3),
          rationale: `100 × ${formatExact(l.unemployed)} ÷ ${formatExact(l.labourForce)}. EU totals sum the national estimates, so rounding can produce a difference from the official EU forecast.`,
        },
      ],
      estimatedScope: '2027 labour force and employment implied by national rates.',
      excludedScope: 'No adjustment for AI exposure.',
      sensitivitySummary: null,
    },
    warnings: [residence],
    rows: [
      row('Gross public debt', h.debtMeur, '€ million', '2027', 'UDGG'),
      row('Government balance', h.balanceMeur, '€ million', '2027', 'UBLG'),
      row('Nominal GDP', h.gdpMeur, '€ million', '2027', 'UVGD'),
      row('Debt to GDP', h.forecastGrossDebtPctGdp2027, '%', '2027', 'UDGG / UVGD'),
      row('Balance to GDP', h.forecastPublicBalancePctGdp2027, '%', '2027', 'UBLG / UVGD'),
      row('Official unemployment', l.officialRate, '%', '2027', 'ZUTN'),
      row('Unemployed', l.unemployed, 'People', '2027', 'NUTN'),
      row('Implied labour force', l.labourForce, 'People', '2027', 'NUTN and ZUTN'),
      row('Implied employment', l.employment, 'People', '2027', 'Derived'),
      row('Reconstructed unemployment', l.reconstructedRate, '%', '2027', 'Derived'),
    ],
    links: [
      link('income-debt', 'ameco18.zip', 'Public debt · ZIP', 'UDGG', 'European Commission'),
      link('budget', '/urls/ameco6.zip', 'GDP · ZIP', 'UVGD', 'European Commission'),
      link(
        'budget',
        '/urls/ameco16.zip',
        'Government balance · ZIP',
        'UBLG',
        'European Commission',
      ),
      link('unemployment', '/url', 'Employment · ZIP', 'NUTN · ZUTN', 'European Commission'),
    ],
    methods: ['incomedebt', 'unemployment'],
    files: ['income-debt', 'income-debt-inputs', 'budget-countries', 'unemployment-countries'],
  });
  const x=exerciseFor(t);
  const fixed=make('one-year',{
    title:'One year without wages', kpi:formatPercent(x.rate[1]),unit:'unemployment in the fixed exercise',
    period:'2027 · hypothetical year',nature:'Model estimate',
    question:'What if everyone in the highly exposed group went a year without work?',
    summary:'All exposed employees leave employment on 1 January. Nobody returns to work during the year. The labour force and nominal GDP stay fixed.',
    population:'Covered employees in '+place+'. Labour force rates include people already unemployed. The breakdown by education is estimated. Unassigned cases remain in the total.',
    limit:'Technical exposure is an estimate. It does not predict job losses. The two budgets overlap and must never be added.',
    formula:'Add exposed employees to baseline unemployment and divide by the labour force. For households subtract estimated net benefits from lost take-home pay. Those benefits use average spending per unemployed person, including people who receive nothing. Dividing them by lost take-home pay compares the two amounts. It is not what one person would receive. For government add gross benefits to lost receipts. Borrow that amount and add it to debt. The pay behind these jobs adds employer contributions to gross wages and divides by GDP.',
    substitution:'Household loss in € million = '+formatExact(x.net)+' − '+formatExact(x.netSupport)+'. Government shortfall = '+formatExact(x.revenue)+' + '+formatExact(x.benefits)+'. Pay behind these jobs = 100 × ('+formatExact(x.gross)+' + '+formatExact(x.employer)+') ÷ '+formatExact(x.gdp)+' ≈ '+formatPercent(x.payShare)+' of GDP.',
    rule:'Use unrounded differences. The deficit is the shortfall after any surplus is absorbed. The financing need also includes any lost surplus. Housing uses the survey baseline. The banking range applies changes in non-performing shares to loan balances.',
    parameters:{
      intro:'One fixed assumption, with no assigned probability.',
      items:[{name:'Period',value:'12 months',rationale:'A slower transition or return to employment would shorten the period without wages.'},
      {name:'Financing',value:'Full borrowing',rationale:'The additional shortfall is financed entirely with debt at unchanged GDP.'},
      {name:'GDP',value:'Fixed',rationale:'If AI did the same work, the pay behind these jobs would go mostly to company profits. No extra tax on those profits is counted. The share of GDP shows the size of that pay. It does not estimate a change in GDP.'}],
      estimatedScope:'Households and general government, in 2027 prices.',
      excludedScope:formatCount(x.excluded)+' employees without comparable earnings remain in the headcount.'+(x.excluded>0?' Their pay is missing from the share of GDP.':''),
      sensitivitySummary:'Housing and banking estimates can extend beyond historical observations. Loan balances differ from eventual losses.'
    },
    warnings:[residence,...(t.isEu?['Partial coverage in Ireland and Portugal. The EBA has no EU observation.']:[]),...(t.isEu&&x.excluded>0?['Comparable earnings are missing for '+formatCount(x.excluded)+' employees in Greece, Cyprus and Latvia. They remain in the unemployment figures.']:[])],
    components:[['Labour force',formatExact(x.force)],['Additional people',formatExact(x.added)],['GDP (€ million)',formatExact(x.gdp)]],
    rows:[
      ...fixedRows(x).map(r=>row(r.measure,r.value,r.unit,r.period,r.source)),
      // Chapter 06 sets this measure beside the other editions, so the note carries them all.
      ...cushionShares().filter(r=>r.slug!==t.slug).map(r=>row(CUSHION_MEASURE,r.euros,'%','2027','Income and public accounts',null,r.geo)),
    ],
    links:[...forecast.sources.officialLinks,link('budget','/urls/edat.json','Education by employment status','edat_lfs_9902'),
      link('mortgage','/series/bsi_202606.csv','Housing loans · CSV','BSI A22','ECB'),
      link('mortgage','/anexos_eba/0','Risk Dashboard · Q2 2026 PDF','Mortgage annex','EBA')],
    methods:['incomedebt','unemployment'],
    files:['unemployment-countries','budget-education','budget-countries','income-debt','revenue-countries','mortgage-countries']
  });
  return {
    'annual-pay': annual,
    'benefit-coverage': comparison('benefit'),
    'benefit-spending': spending,
    'housing-arrears': comparison('arrears'),
    'housing-loans': homes,
    'public-finances': forecast,
    'one-year':fixed,
  };
}
