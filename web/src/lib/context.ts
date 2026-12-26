import type { EuSummary, TerritoryBundle } from './types';
import { formatCoveragePercent, formatPercent, formatEur } from './format';

export const contextAnchors = {
  'annual-pay': '#pay-protection',
  'benefit-coverage': '#support',
  'benefit-spending': '#support',
  'housing-arrears': '#households-finances',
  'housing-loans': '#households-finances',
  'public-finances': '#public-accounts',
  'one-year': '#impact',
} as const;

export type ContextId = keyof typeof contextAnchors;
export function quality(flag: string | null) {
  const meanings: Record<string, string> = {
    p: 'Provisional',
    b: 'Break in series',
    u: 'Low reliability',
    d: 'The national definition differs from the EU standard, limiting comparability.',
    e: 'Estimated',
  };
  return flag ? [...flag.trim()].map((c) => meanings[c] ?? c).join(' · ') : '';
}

export function comparisons(t: TerritoryBundle, eu: EuSummary, kind: 'benefit' | 'arrears') {
  const benefit = kind === 'benefit';
  const value = benefit
    ? t.payAndProtection.shortTermBenefitCoveragePct2025
    : t.householdsAndFinances.housingArrearsPct2025;
  const flag = benefit ? t.payAndProtection.coverageFlag : t.householdsAndFinances.arrearsFlag;
  const max = benefit ? 100 : 12;
  const rows = [{ name: t.isEu ? 'EU-27' : t.name, geo: t.geo, value, flag }];
  if (!t.isEu) rows.push({ name: 'EU-27', geo: 'EU27_2020', value: eu.context[kind], flag: null });
  return {
    max,
    rows: rows.map((r) => {
      if (r.value !== null && (r.value < 0 || r.value > max))
        throw new Error('Review scale for ' + kind + ' ' + r.geo);
      return {
        ...r,
        label: benefit ? formatCoveragePercent(r.value) : formatPercent(r.value, 1),
        position: r.value === null ? null : (100 * r.value) / max,
      };
    }),
  };
}

export function payslip(t: TerritoryBundle) {
  const gate = t.payAndProtection.payGate;
  const pay = gate.status === 'reconciled_2025_valued' ? gate.perValuedWorker2025Eur : null;
  if (!pay) return null;
  const parts = [
    { label: 'Take-home pay', value: pay.netTakeHome, style: 'net' },
    { label: 'Income tax', value: pay.incomeTax, style: 'tax' },
    { label: 'Employee contributions', value: pay.employeeContributions, style: 'social' },
  ].map((p) => ({ ...p, amount: formatEur(p.value), share: (100 * p.value) / pay.gross }));
  return {
    ...pay,
    parts,
    employerWidth: (100 * pay.employerContributionsOutsideGross) / pay.gross,
    rounded: parts.reduce((s, p) => s + Math.round(p.value), 0) !== Math.round(pay.gross),
  };
}
