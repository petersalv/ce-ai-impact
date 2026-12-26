/**
 * Pure UTF-8 semicolon-delimited CSV serializer with strict anti-simulation guard.
 * Compliant with English/Integrity.md and RFC-4180 (; delimiter).
 * Zero Node-only imports so it runs identically in Astro SSG, Vitest, and browser islands.
 */

export type CsvCellValue = string | number | boolean | null | undefined;

export type CsvColumnFormat =
  | 'text'
  | 'code'
  | 'int'
  | 'dec2'
  | 'dec3'
  | 'pct2'
  | 'pct3'
  | 'signedPp2'
  | 'signedPp3';

export interface CsvColumnDef {
  /** Internal row lookup key (must never match a banned simulation column). */
  key: string;
  /** Reader-facing British English CSV column header. */
  label: string;
  /** Force string preservation (never strip leading zeroes on geo, NACE, or ISCO codes). */
  forceString?: boolean;
  /** Alignment hint for HTML Evidence table rendering. */
  align?: 'left' | 'right';
  /** Display format hint for HTML Evidence table rendering (raw CSV always preserves full precision). */
  displayFormat?: CsvColumnFormat;
}

export interface CsvDataset {
  filename: string;
  title: string;
  territoryGeo: string;
  territoryName: string;
  snapshotDate: string;
  source: string;
  unit: string;
  caveats: string[];
  columns: CsvColumnDef[];
  rows: Array<Record<string, CsvCellValue>>;
}

/**
 * Complete 47-key banned simulation & stress-test denylist.
 * Runtime-enforced on every exported CSV and every EvidencePanel payload.
 */
export const BANNED_SIMULATION_COLUMNS: readonly string[] = [
  'simulated_job_losses',
  'additional_unemployed',
  'simulated_unemployed',
  'simulated_employment',
  'simulated_rate_pct',
  'unemployment_rise_pp',
  'rise_pp',
  'displaced',
  'average_extra_unemployed',
  'unvalued_average',
  'adoption_pct',
  'displacement_pct',
  'returning_pct',
  'months_out',
  'rollout_months',
  'gross_deterioration_pp',
  'net_deterioration_pp',
  'deterioration_meur',
  'deterioration_pp',
  'simulated_balance_meur',
  'simulated_balance_pct',
  'simulated_deficit_pct',
  'benefits_meur',
  'revenue_lost_meur',
  'revenue_lost_2025_meur',
  'revenue_loss_eur_2025',
  'household_income_loss_meur',
  'household_loss_pct_gdp',
  'income_loss_pct_gdp',
  'additional_borrowing_meur',
  'simulated_debt_meur',
  'simulated_debt_pct_gdp',
  'net_debt_pct',
  'debt_change_pp',
  'npl_2027_pct',
  'npl_increase_pp',
  'npl_low_meur',
  'npl_high_meur',
  'lower_npl_pct',
  'upper_npl_pct',
  'equivalent_change_pp',
  'additional_equivalent_npl_meur',
  'lower_sensitivity_meur',
  'upper_sensitivity_meur',
  'housing_arrears_2027_pct',
  'arrears_rise_pp',
  'beyond_bank_sample',
] as const;

const BANNED_SET = new Set<string>(BANNED_SIMULATION_COLUMNS.map((k) => k.toLowerCase()));

/**
 * Checks whether a single key or header matches the 47-key banned simulation denylist.
 */
export function isBannedSimulationKey(key: string): boolean {
  const normalized = key.trim().toLowerCase().replace(/\s+/g, '_');
  return BANNED_SET.has(normalized);
}

/**
 * Recursively scans any object/array payload and returns paths to any banned simulation keys.
 */
export function findBannedSimulationKeys(value: unknown, trail = 'root'): string[] {
  const hits: string[] = [];
  if (Array.isArray(value)) {
    value.forEach((item, index) => {
      hits.push(...findBannedSimulationKeys(item, `${trail}[${index}]`));
    });
    return hits;
  }
  if (value !== null && typeof value === 'object') {
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (isBannedSimulationKey(k)) {
        hits.push(`${trail}.${k}`);
      }
      hits.push(...findBannedSimulationKeys(v, `${trail}.${k}`));
    }
  }
  return hits;
}

/**
 * Runtime assertion rejecting any banned simulation column in a CSV schema or row.
 */
export function assertNoBannedColumns(
  columns: readonly (CsvColumnDef | string)[],
  rows?: readonly Record<string, CsvCellValue>[],
): void {
  for (const col of columns) {
    const key = typeof col === 'string' ? col : col.key;
    const label = typeof col === 'string' ? col : col.label;
    if (isBannedSimulationKey(key) || isBannedSimulationKey(label)) {
      throw new Error(`Banned simulation column rejected from CSV export: "${key}" ("${label}")`);
    }
  }
  if (rows) {
    for (let i = 0; i < rows.length; i += 1) {
      const row = rows[i]!;
      for (const key of Object.keys(row)) {
        if (isBannedSimulationKey(key)) {
          throw new Error(`Banned simulation key "${key}" rejected in CSV row ${i}`);
        }
      }
    }
  }
}

/**
 * Escapes a single CSV field for RFC-4180 semicolon-delimited UTF-8 output.
 * - Preserves null / undefined / NaN strictly as empty string "" (never coerced to 0).
 * - Preserves real 0 as "0".
 * - Preserves leading zeroes on string codes (e.g. "0110", "EL").
 */
export function escapeCsvField(value: CsvCellValue, forceString = false): string {
  if (value === null || value === undefined) {
    return '';
  }
  if (typeof value === 'number' && !Number.isFinite(value)) {
    return '';
  }

  const raw = forceString ? String(value) : String(value);
  const needsQuotes =
    raw.includes(';') || raw.includes('"') || raw.includes('\r') || raw.includes('\n');
  if (!needsQuotes) {
    return raw;
  }
  return `"${raw.replace(/"/g, '""')}"`;
}

/**
 * Builds a clean canonical CSV filename for a territory and Evidence figure.
 */
export function buildCsvFilename(
  territorySlug: string,
  figureId: string,
  snapshotIso: string,
): string {
  const safeSlug = territorySlug.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-');
  const safeFigure = figureId.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-');
  const safeDate = snapshotIso.trim().replace(/[^0-9-]+/g, '');
  return `ai-work-europe-${safeSlug}-${safeFigure}-${safeDate}.csv`;
}

/**
 * Serializes a CsvDataset to UTF-8 (with BOM by default for Excel compatibility)
 * semicolon-delimited CSV with mandatory metadata (unit, snapshot date, source, caveats).
 */
export function serializeCsv(
  dataset: CsvDataset,
  options: { includeBom?: boolean } = {},
): string {
  const { includeBom = true } = options;

  assertNoBannedColumns(dataset.columns, dataset.rows);

  const hasUnitCol = dataset.columns.some((c) => c.key === 'unit');
  const hasDateCol = dataset.columns.some((c) => c.key === 'snapshot_date');
  const hasSourceCol = dataset.columns.some((c) => c.key === 'source');
  const hasCaveatsCol = dataset.columns.some((c) => c.key === 'caveats');

  const metaColumns: CsvColumnDef[] = [];
  if (!hasUnitCol) {
    metaColumns.push({ key: 'unit', label: 'Unit', forceString: true });
  }
  if (!hasDateCol) {
    metaColumns.push({ key: 'snapshot_date', label: 'Snapshot date', forceString: true });
  }
  if (!hasSourceCol) {
    metaColumns.push({ key: 'source', label: 'Source', forceString: true });
  }
  if (!hasCaveatsCol) {
    metaColumns.push({ key: 'caveats', label: 'Caveats', forceString: true });
  }

  const allColumns = [...dataset.columns, ...metaColumns];
  const caveatsText = dataset.caveats.join(' | ');

  const headerLine = allColumns.map((col) => escapeCsvField(col.label, true)).join(';');

  const bodyLines = dataset.rows.map((row) => {
    const cells = allColumns.map((col) => {
      if (col.key === 'unit' && !hasUnitCol) {
        return escapeCsvField(dataset.unit, true);
      }
      if (col.key === 'snapshot_date' && !hasDateCol) {
        return escapeCsvField(dataset.snapshotDate, true);
      }
      if (col.key === 'source' && !hasSourceCol) {
        return escapeCsvField(dataset.source, true);
      }
      if (col.key === 'caveats' && !hasCaveatsCol) {
        return escapeCsvField(caveatsText === '' ? null : caveatsText, true);
      }
      const value = row[col.key];
      return escapeCsvField(value === 'EU27_2020' ? 'EU-27' : value, Boolean(col.forceString));
    });
    return cells.join(';');
  });

  const csvBody = [headerLine, ...bodyLines].join('\r\n') + '\r\n';
  return includeBom ? `\uFEFF${csvBody}` : csvBody;
}
