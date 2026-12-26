import { fixedExercise } from './fixed-exercise';
import { unzipSync } from 'fflate';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';
import type {
  AtlasGeometry,
  BusinessSectionRow,
  DataManifest,
  DivergenceBand,
  PayInput,
  LabourForecast,
  EuSummary,
  ExposedOccupationBreakdownRow,
  ExposedSectorBreakdownRow,
  FirmSizeTierSummary,
  GroundedTaskItem,
  IllustrativeOccupation,
  IscoUnitGroupRecord,
  LfsMajorGroupShare,
  MethodDocumentRef,
  OccupationsCatalog,
  OfficialSourceModule,
  PayGateResult,
  SectorOccupationShare,
  SectoralGapContribution,
  SensitivityCasePoint,
  ShareTiePeer,
  SourcesCatalog,
  TerritoryBundle,
  TerritoryCaveat,
  TerritoryRankEntry,
  VerifiedSourceFile,
} from '../src/lib/types.ts';
import { formatCount, placeName } from '../src/lib/format.ts';
import { WORKFORCE_ARCHIVE, loadWorkforceExtract } from './workforce-extract.ts';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
export const WEB_ROOT = path.resolve(SCRIPT_DIR, '..');
export const REPO_ROOT = path.resolve(WEB_ROOT, '..');
export const ENGLISH_ROOT = path.join(REPO_ROOT, 'English');
export const GENERATED_DIR = path.join(WEB_ROOT, 'src', 'data', 'generated');
export const TERRITORIES_GENERATED_DIR = path.join(GENERATED_DIR, 'territories');
export const SHARED_GENERATED_DIR = path.join(GENERATED_DIR, 'shared');
export const TASKS_GENERATED_DIR = path.join(SHARED_GENERATED_DIR, 'tasks');
export const PUBLIC_ATLAS_SVG_PATH = path.join(WEB_ROOT, 'public', 'assets', 'atlas-europe.svg');

export const MAX_TERRITORY_GZ_BYTES = 80 * 1024; // 80 KB strict cap

export const NACE_SECTIONS_ORDERED = [
  'B',
  'C',
  'D',
  'E',
  'F',
  'G',
  'H',
  'I',
  'J',
  'K',
  'L',
  'M',
  'N',
  'P',
  'Q',
  'R',
  'S',
] as const;

/**
 * Explicit banned simulation / stress-test field denylist.
 * NONE of these keys may ever appear in any generated Report JSON.
 */
export const BANNED_SIMULATION_KEYS: readonly string[] = [
  'simulated_job_losses',
  'additional_unemployed',
  'simulated_unemployed',
  'simulated_employment',
  'simulated_rate_pct',
  'unemployment_rise_pp',
  'rise_pp',
  'displaced',
  'average_extra_unemployed',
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
  'unvalued_average',
  'beyond_bank_sample',
] as const;

export const CONSUMED_ENGLISH_FILES = [
  { relativePath: 'checks.json', checksKey: null },
  { relativePath: 'data/vulnerability-central.csv', checksKey: 'vulnerability-central' },
  { relativePath: 'data/vulnerability.csv', checksKey: 'vulnerability' },
  { relativePath: 'data/enterprises-2024.csv', checksKey: 'enterprises-2024' },
  { relativePath: 'data/workforce-2024.zip', checksKey: null },
  { relativePath: 'data/workforce-summary.csv', checksKey: 'workforce-summary' },
  { relativePath: 'data/budget-education.csv', checksKey: 'budget-education' },
  { relativePath: 'data/unemployment-countries.csv', checksKey: 'unemployment-countries' },
  { relativePath: 'data/unemployment-occupations.csv', checksKey: 'unemployment-occupations' },
  { relativePath: 'data/revenue-sections.csv', checksKey: 'revenue-sections' },
  { relativePath: 'data/revenue-countries.csv', checksKey: 'revenue-countries' },
  { relativePath: 'data/revenue-occupations.csv', checksKey: 'revenue-occupations' },
  { relativePath: 'data/revenue-detail.csv', checksKey: 'revenue-detail' },
  { relativePath: 'data/exposure-high.csv', checksKey: 'exposure-high' },
  { relativePath: 'data/exposure-isco.csv', checksKey: 'exposure-isco' },
  { relativePath: 'data/budget-countries.csv', checksKey: 'budget-countries' },
  { relativePath: 'data/budget-inputs.csv', checksKey: 'budget-inputs' },
  { relativePath: 'data/scenario-weights.csv', checksKey: 'scenario-weights' },
  { relativePath: 'data/income-debt-inputs.csv', checksKey: 'income-debt-inputs' },
  { relativePath: 'data/income-debt.csv', checksKey: 'income-debt' },
  { relativePath: 'data/mortgage-countries.csv', checksKey: 'mortgage-countries' },
  { relativePath: 'Employment.html', checksKey: null },
  { relativePath: 'Workforce.html', checksKey: null },
  { relativePath: 'Occupations.html', checksKey: null },
  { relativePath: 'methods/Budget.md', checksKey: null },
  { relativePath: 'methods/Employment.md', checksKey: null },
  { relativePath: 'methods/IncomeDebt.md', checksKey: null },
  { relativePath: 'methods/Mortgages.md', checksKey: null },
  { relativePath: 'methods/Occupations.md', checksKey: null },
  { relativePath: 'methods/Revenue.md', checksKey: null },
  { relativePath: 'methods/Scenarios.md', checksKey: null },
  { relativePath: 'methods/Unemployment.md', checksKey: null },
  { relativePath: 'methods/Vulnerability.md', checksKey: null },
  { relativePath: 'methods/Workforce.md', checksKey: null },
  { relativePath: 'data/budget-sources.json', checksKey: null },
  { relativePath: 'data/exposure-sources.json', checksKey: null },
  { relativePath: 'data/income-debt-sources.json', checksKey: null },
  { relativePath: 'data/mortgage-sources.json', checksKey: null },
  { relativePath: 'data/revenue-sources.json', checksKey: null },
  { relativePath: 'data/unemployment-sources.json', checksKey: null },
  { relativePath: 'data/workforce-sources.json', checksKey: null },
] as const;

export interface ChecksJson {
  reference_checks_passed: number;
  rows: Record<string, number>;
  countries: number;
  isco: number;
  esco: number;
  ilo_tasks: number;
}

export function sha256File(filePath: string): string {
  const bytes = fs.readFileSync(filePath);
  return crypto.createHash('sha256').update(bytes).digest('hex');
}

export function parseSha256Sums(sumsPath: string): Map<string, string> {
  const text = fs.readFileSync(sumsPath, 'utf8').replace(/^\uFEFF/, '');
  const map = new Map<string, string>();
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    const match = /^([a-f0-9]{64})\s+(.+)$/i.exec(line);
    if (!match) {
      throw new Error(`Malformed SHA256SUMS line: ${line}`);
    }
    const digest = match[1]!.toLowerCase();
    const relPath = match[2]!.trim().replace(/\\/g, '/');
    map.set(relPath, digest);
  }
  return map;
}

/**
 * Parses a semicolon-delimited UTF-8 CSV (with BOM tolerance and RFC-4180 quote handling).
 * All values remain strings or null (blank -> null, preserving '0' distinctly).
 */
export function parseSemicolonCsv(
  rawText: string,
  allowedColumns?: readonly string[],
): Array<Record<string, string | null>> {
  const text = rawText.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          currentField += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        currentField += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ';') {
      currentRow.push(currentField);
      currentField = '';
    } else if (ch === '\r') {
      if (text[i + 1] === '\n') {
        i++;
      }
      currentRow.push(currentField);
      rows.push(currentRow);
      currentRow = [];
      currentField = '';
    } else if (ch === '\n') {
      currentRow.push(currentField);
      rows.push(currentRow);
      currentRow = [];
      currentField = '';
    } else {
      currentField += ch;
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField);
    rows.push(currentRow);
  }

  const nonEmptyRows = rows.filter((r) => !(r.length === 1 && r[0] === ''));
  if (nonEmptyRows.length === 0) {
    throw new Error('CSV contains no rows');
  }

  const headers = nonEmptyRows[0]!.map((h) => h.trim());
  const allowSet = allowedColumns ? new Set(allowedColumns) : null;
  if (allowSet) {
    for (const col of allowSet) {
      if (!headers.includes(col)) {
        throw new Error(`Allowlisted column '${col}' missing from CSV headers`);
      }
    }
  }

  const records: Array<Record<string, string | null>> = [];
  for (let r = 1; r < nonEmptyRows.length; r++) {
    const cells = nonEmptyRows[r]!;
    if (cells.length !== headers.length) {
      throw new Error(
        `CSV column count mismatch on line ${r + 1}: expected ${headers.length}, got ${cells.length}`,
      );
    }
    const obj: Record<string, string | null> = {};
    for (let c = 0; c < headers.length; c++) {
      const colName = headers[c]!;
      if (allowSet && !allowSet.has(colName)) {
        continue;
      }
      const rawVal = cells[c]!;
      obj[colName] = rawVal === '' ? null : rawVal;
    }
    records.push(obj);
  }

  return records;
}

export function parseRequiredNumber(val: string | null | undefined, label: string): number {
  if (val === null || val === undefined || val === '') {
    throw new Error(`Missing required numeric value for ${label}`);
  }
  const n = Number(val);
  if (!Number.isFinite(n)) {
    throw new Error(`Non-finite numeric value for ${label}: '${val}'`);
  }
  return n;
}

export function parseNullableNumber(val: string | null | undefined, label: string): number | null {
  if (val === null || val === undefined || val === '') {
    return null;
  }
  const n = Number(val);
  if (!Number.isFinite(n)) {
    throw new Error(`Non-finite nullable numeric value for ${label}: '${val}'`);
  }
  return n;
}

export function parseRequiredString(val: string | null | undefined, label: string): string {
  if (val === null || val === undefined || val === '') {
    throw new Error(`Missing required string value for ${label}`);
  }
  return val;
}

/**
 * Recursively collects any keys inside an emitted JSON object that appear on
 * the banned simulation-column denylist.
 */
export function findBannedKeys(value: unknown, trail = ''): string[] {
  const bannedSet = new Set(BANNED_SIMULATION_KEYS);
  const hits: string[] = [];

  if (Array.isArray(value)) {
    value.forEach((item, idx) => {
      hits.push(...findBannedKeys(item, `${trail}[${idx}]`));
    });
    return hits;
  }

  if (value !== null && typeof value === 'object') {
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      const nextTrail = trail ? `${trail}.${k}` : k;
      if (bannedSet.has(k)) {
        hits.push(nextTrail);
      }
      hits.push(...findBannedKeys(v, nextTrail));
    }
  }

  return hits;
}

function occupationTitle(name: string): string {
  const title = name
    .replaceAll('Organization', 'Organisation')
    .toLowerCase()
    .replace(/\bict\b/g, 'ICT');
  return title.charAt(0).toUpperCase() + title.slice(1);
}

function geoToSlug(geo: string): string {
  return geo === 'EU27_2020' ? 'eu-27' : geo.toLowerCase();
}

/**
 * Fixed diverging cuts (−1.5, −0.5, +0.5, +1.5 pp vs EU-27, upper-inclusive).
 */
export function classifyDivergenceBand(gapPp: number): DivergenceBand {
  if (gapPp <= -1.5) return 'far-below';
  if (gapPp <= -0.5) return 'below';
  if (gapPp <= 0.5) return 'near-eu';
  if (gapPp <= 1.5) return 'above';
  return 'far-above';
}

function extractEmbeddedJson<T>(html: string, prefix: string, label: string): T {
  const start = html.indexOf(prefix);
  if (start === -1) {
    throw new Error(`Could not locate embedded JSON '${prefix}' in ${label}`);
  }
  const end = html.indexOf(';\n', start);
  if (end === -1) {
    throw new Error(`Could not locate end of embedded JSON '${prefix}' in ${label}`);
  }
  return JSON.parse(html.slice(start + prefix.length, end)) as T;
}

/** The outlines of the 27 member states, kept in data/atlas-geometry.json. */
function readAtlasGeometry(): AtlasGeometry {
  const geometry = JSON.parse(
    fs.readFileSync(path.join(WEB_ROOT, 'data', 'atlas-geometry.json'), 'utf8'),
  ) as AtlasGeometry;
  if (geometry.viewBox !== '0 0 560 524') {
    throw new Error(`Unexpected atlas viewBox: ${geometry.viewBox}`);
  }
  const codes = Object.keys(geometry.memberStates);
  if (codes.length !== 27 || !geometry.memberStates.EL || geometry.memberStates.GR) {
    throw new Error(`Atlas geometry must contain 27 EU codes including EL (got ${codes.length})`);
  }
  return geometry;
}

/**
 * The two occupations a reader can follow in Chapter 02, in the order shown:
 * the largest and second-largest groups among the EU's highly exposed
 * employees. Short labels are ours and follow the source's task order.
 */
const ILLUSTRATIVE_OCCUPATIONS = [
  {
    code: '4110',
    exposedTasks: 7,
    shortLabels: [
      'Transcribing and proofreading',
      'Checking figures and invoices',
      'Routine reports and letters',
      'Answering enquiries',
      'Recording and filing',
      'Logging equipment issued',
      'Photocopying and faxing',
      'Sorting and sending mail',
    ],
  },
  {
    code: '2512',
    exposedTasks: 6,
    shortLabels: [
      'Testing and validation',
      'Evaluating requirements',
      'Maintenance procedures',
      'Programming and documentation',
      'Designing software systems',
      'Adapting existing software',
      'Consulting engineers',
      'Consulting customers',
    ],
  },
] as const;

function extractRawTasksFromOccupationsHtml(
  occHtml: string,
  code: string,
): Array<[number, string, 'predicted' | 'reconciled']> {
  const start = occHtml.indexOf(`"${code}":{`);
  if (start === -1) {
    throw new Error(`Could not find ISCO ${code} record in English/Occupations.html`);
  }
  const tasksKeyIdx = occHtml.indexOf('"tasks":[[', start);
  if (tasksKeyIdx === -1) {
    throw new Error(`Could not find ISCO ${code} tasks array in English/Occupations.html`);
  }
  const arrayStart = tasksKeyIdx + '"tasks":'.length;
  const arrayEnd = occHtml.indexOf(']]', arrayStart) + 2;
  const parsed = JSON.parse(occHtml.slice(arrayStart, arrayEnd)) as Array<
    [number, string, 'predicted' | 'reconciled']
  >;
  if (parsed.length !== 8) {
    throw new Error(
      `Expected 8 ISCO ${code} tasks in English/Occupations.html, got ${parsed.length}`,
    );
  }
  return parsed;
}

/**
 * Verbatim ILO/NASK task lists for every directly scored
 * ISCO-08 unit group, read from the SHA-256-verified English/Occupations.html.
 * Each task keeps its description and whether its central score (base × 1.075,
 * capped at 100) reaches the task cut of 50. The count of tasks that reach it
 * must equal `exposed_tasks` in exposure-isco.csv for every group, and the
 * totals must match the method note (3,265 tasks in 427 unit groups).
 */
export interface OccupationTaskShard {
  snapshotDate: string;
  taskCut: number;
  major: string;
  /** ISCO code → [description, 1 if the central score reaches the cut else 0]. */
  groups: Record<string, Array<[string, 0 | 1]>>;
}

export const OCCUPATION_TASK_GROUPS = 427;
export const OCCUPATION_TASK_TOTAL = 3265;

function extractOccupationTaskShards(
  occHtml: string,
  unitGroups: IscoUnitGroupRecord[],
  snapshotDate: string,
): OccupationTaskShard[] {
  const recordStart = /"(\d{4})":\{/g;
  const starts = [...occHtml.matchAll(recordStart)].map((m) => ({
    code: m[1]!,
    at: m.index! + m[0].length,
  }));
  const lists = new Map<string, Array<[number, string, string]>>();
  starts.forEach(({ code, at }, i) => {
    if (lists.has(code)) return;
    const next = starts[i + 1]?.at ?? occHtml.length;
    const key = occHtml.indexOf('"tasks":[[', at);
    if (key === -1 || key > next) return;
    const from = key + '"tasks":'.length;
    const to = occHtml.indexOf(']]', from) + 2;
    lists.set(code, JSON.parse(occHtml.slice(from, to)) as Array<[number, string, string]>);
  });
  const direct = unitGroups.filter((u) => u.iscoType === 'direct');
  const shards = new Map<string, OccupationTaskShard>();
  let total = 0;
  for (const group of direct) {
    const raw = lists.get(group.code);
    if (!raw) throw new Error(`No ILO/NASK task list for directly scored ISCO ${group.code}`);
    const tasks = raw.map(([base, description]): [string, 0 | 1] => {
      const central = Math.min(100, base * 100 * 1.075);
      return [description.trim().replace(/;$/, '.'), central >= 50 ? 1 : 0];
    });
    const reached = tasks.filter((t) => t[1] === 1).length;
    if (reached !== group.exposedTasks || tasks.length !== group.totalTasks) {
      throw new Error(
        `ISCO ${group.code} task count mismatch: ${reached}/${tasks.length} vs ${group.exposedTasks}/${group.totalTasks}`,
      );
    }
    total += tasks.length;
    const major = group.code.charAt(0);
    const shard = shards.get(major) ?? { snapshotDate, taskCut: 50, major, groups: {} };
    shard.groups[group.code] = tasks;
    shards.set(major, shard);
  }
  if (direct.length !== OCCUPATION_TASK_GROUPS || total !== OCCUPATION_TASK_TOTAL) {
    throw new Error(
      `Expected ${OCCUPATION_TASK_TOTAL} tasks in ${OCCUPATION_TASK_GROUPS} unit groups, got ${total} in ${direct.length}`,
    );
  }
  return [...shards.values()].sort((a, b) => a.major.localeCompare(b.major));
}

function normalizeStringMap(obj: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (!obj || typeof obj !== 'object') return out;
  for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
    if (typeof v === 'string') {
      out[k] = v;
    } else if (v !== null && v !== undefined && typeof v !== 'object') {
      out[k] = String(v);
    }
  }
  return out;
}

export interface BuiltDataArtifacts {
  exercise: ReturnType<typeof fixedExercise>;
  territories: TerritoryBundle[];
  euSummary: EuSummary;
  occupationsCatalog: OccupationsCatalog;
  occupationTaskShards: OccupationTaskShard[];
  sourcesCatalog: SourcesCatalog;
  atlasGeometry: AtlasGeometry;
  manifest: DataManifest;
}

export function buildVerifiedData(): BuiltDataArtifacts {
  const sumsPath = path.join(ENGLISH_ROOT, 'SHA256SUMS.txt');
  const checksPath = path.join(ENGLISH_ROOT, 'checks.json');

  const shaMap = parseSha256Sums(sumsPath);
  const checks = JSON.parse(fs.readFileSync(checksPath, 'utf8')) as ChecksJson;

  const verifiedFiles: VerifiedSourceFile[] = [];

  function verifyFileHash(relativePath: string): { absPath: string; sha256: string } {
    const absPath = path.join(ENGLISH_ROOT, relativePath);
    const expectedHash = shaMap.get(relativePath);
    if (!expectedHash) {
      throw new Error(`File '${relativePath}' not listed in English/SHA256SUMS.txt`);
    }
    const actualHash = sha256File(absPath);
    if (actualHash !== expectedHash) {
      throw new Error(
        `SHA-256 mismatch for ${relativePath}: expected ${expectedHash}, got ${actualHash}`,
      );
    }
    return { absPath, sha256: actualHash };
  }

  function verifyAndReadNonCsv(relativePath: string): { text: string; sha256: string } {
    const { absPath, sha256 } = verifyFileHash(relativePath);
    verifiedFiles.push({
      relativePath,
      sha256,
      expectedRows: null,
      actualRows: null,
    });
    return { text: fs.readFileSync(absPath, 'utf8'), sha256 };
  }

  function verifyAndReadCsv(
    relativePath: string,
    checksKey: string,
    allowedColumns: readonly string[],
  ): Array<Record<string, string | null>> {
    const { absPath, sha256 } = verifyFileHash(relativePath);
    const expectedRows = checks.rows[checksKey];
    if (typeof expectedRows !== 'number') {
      throw new Error(`checks.json missing row count for '${checksKey}'`);
    }

    const rawText = fs.readFileSync(absPath, 'utf8');
    const records = parseSemicolonCsv(rawText, allowedColumns);
    if (records.length !== expectedRows) {
      throw new Error(
        `Row count mismatch for ${relativePath}: expected ${expectedRows}, got ${records.length}`,
      );
    }

    if (!verifiedFiles.some(f=>f.relativePath===relativePath)) verifiedFiles.push({
      relativePath,
      sha256,
      expectedRows,
      actualRows: records.length,
    });

    return records;
  }

  // Verify checks.json itself
  verifyAndReadNonCsv('checks.json');
  // The archive lives in Git LFS. Read the committed extract of the rows used
  // below, checked against the archive's SHA-256 (scripts/workforce-extract.ts).
  const archive = WORKFORCE_ARCHIVE;
  const archiveSha256 = shaMap.get(archive);
  if (!archiveSha256) {
    throw new Error(`File '${archive}' not listed in English/SHA256SUMS.txt`);
  }
  const workforce = loadWorkforceExtract(archiveSha256);
  verifiedFiles.push({
    relativePath: archive,
    sha256: archiveSha256,
    expectedRows: null,
    actualRows: null,
  });

  // 1. Central vulnerability & 9-case sensitivity (STRICT ALLOWLIST — zero simulation columns)
  const vulnCentralRows = verifyAndReadCsv(
    'data/vulnerability-central.csv',
    'vulnerability-central',
    [
      'geo',
      'country',
      'advance_pct',
      'task_cut',
      'rank',
      'vulnerability_pct',
      'eu_gap_pp',
      'central_pct',
      'minimum_pct',
      'maximum_pct',
      'included_employees',
      'selected_employees',
      'classified_pct',
      'missing_sections',
      'mean_exposure_points',
      'count_rank',
      'eu_contribution_pct',
      'contribution_rank',
      'central_employees',
      'minimum_employees',
      'maximum_employees',
    ],
  );

  const vulnAllRows = verifyAndReadCsv('data/vulnerability.csv', 'vulnerability', [
    'geo',
    'advance_pct',
    'task_cut',
    'rank',
    'vulnerability_pct',
    'selected_employees',
    'count_rank',
    'eu_contribution_pct',
  ]);
  const sensitivityByGeo = new Map<string, SensitivityCasePoint[]>();
  for (const row of vulnAllRows) {
    const geo = parseRequiredString(row.geo, 'vulnerability.geo');
    const list = sensitivityByGeo.get(geo) ?? [];
    list.push({
      advancePct: parseRequiredNumber(row.advance_pct, `${geo}.advance_pct`),
      taskCut: parseRequiredNumber(row.task_cut, `${geo}.task_cut`),
      exposureSharePct: parseRequiredNumber(row.vulnerability_pct, `${geo}.vulnerability_pct`),
      exposedEmployees: parseRequiredNumber(row.selected_employees, `${geo}.selected_employees`),
      euContributionPct: parseRequiredNumber(row.eu_contribution_pct, `${geo}.eu_contribution_pct`),
      shareRank: parseNullableNumber(row.rank, `${geo}.rank`),
      countRank: parseNullableNumber(row.count_rank, `${geo}.count_rank`),
    });
    sensitivityByGeo.set(geo, list);
  }

  // 2. Official 2024 SBS enterprises (Total + 17 NACE Sections)
  const entRows = verifyAndReadCsv('data/enterprises-2024.csv', 'enterprises-2024', [
    'geo',
    'level',
    'code',
    'activity',
    'enterprises',
    'percentage_of_total',
    'flag',
  ]);
  const enterprisesTotalByGeo = new Map<string, number>();
  const enterprisesSectionByGeo = new Map<
    string,
    Map<
      string,
      { activity: string; enterprises: number | null; pct: number | null; flag: string | null }
    >
  >();
  const sectionNameByCode = new Map<string, string>();

  for (const row of entRows) {
    const geo = parseRequiredString(row.geo, 'enterprises-2024.geo');
    const code = parseRequiredString(row.code, 'enterprises-2024.code');
    if (row.level === 'Total' && code === 'TOTAL') {
      enterprisesTotalByGeo.set(
        geo,
        parseRequiredNumber(row.enterprises, `enterprises-2024.${geo}.TOTAL`),
      );
    } else if (row.level === 'Section') {
      const activity = parseRequiredString(row.activity, `enterprises-2024.${geo}.${code}`);
      if (!sectionNameByCode.has(code)) {
        sectionNameByCode.set(code, activity);
      }
      let secMap = enterprisesSectionByGeo.get(geo);
      if (!secMap) {
        secMap = new Map();
        enterprisesSectionByGeo.set(geo, secMap);
      }
      secMap.set(code, {
        activity,
        enterprises: parseNullableNumber(row.enterprises, `enterprises.${geo}.${code}`),
        pct: parseNullableNumber(row.percentage_of_total, `enterprises_pct.${geo}.${code}`),
        flag: row.flag ?? null,
      });
    }
  }

  // 3. Verified 2024 SBS people employed per NACE section from English/Employment.html (series[5])
  const { text: empHtml } = verifyAndReadNonCsv('Employment.html');
  interface EmploymentHtmlData {
    series: Array<{
      rev: string;
      date: string;
      src: string[];
      geo: Record<string, Record<string, [number | null, string]>>;
    }>;
  }
  const empData = extractEmbeddedJson<EmploymentHtmlData>(
    empHtml,
    'const {names,series}=',
    'English/Employment.html',
  );
  const sbsPeople2024Series = empData.series[5];
  if (
    !sbsPeople2024Series ||
    sbsPeople2024Series.date !== '2024' ||
    !sbsPeople2024Series.src.includes('sbs_ovw_act')
  ) {
    throw new Error('Unexpected series[5] metadata in English/Employment.html');
  }

  // 4. Workforce summary (2024 All sizes + 4 size tiers)
  const wfRows = verifyAndReadCsv('data/workforce-summary.csv', 'workforce-summary', [
    'year',
    'geo',
    'size',
    'sections_included',
    'missing_sections',
    'sbs_people_employed',
    'coverage_pct_of_sections',
    'mean_exposure_points',
    'high_critical_pct_of_sections',
    'coverage_status',
  ]);
  const peopleTotalByGeo = new Map<string, { people: number; sectionsIncluded: number }>();
  const sizeTiersByGeo = new Map<string, FirmSizeTierSummary[]>();

  for (const row of wfRows) {
    if (row.year !== '2024') continue;
    const geo = parseRequiredString(row.geo, 'workforce-summary.geo');
    const size = parseRequiredString(row.size, 'workforce-summary.size');
    const sectionsIncluded = parseRequiredNumber(
      row.sections_included,
      `workforce-summary.${geo}.${size}.sections`,
    );
    const people = parseNullableNumber(
      row.sbs_people_employed,
      `workforce-summary.${geo}.${size}.people`,
    );
    if (size === 'All sizes') {
      if (people === null) {
        throw new Error(`Missing All sizes sbs_people_employed for ${geo}`);
      }
      peopleTotalByGeo.set(geo, { people, sectionsIncluded });
    }
    const tiers = sizeTiersByGeo.get(geo) ?? [];
    tiers.push({
      size,
      sectionsIncluded,
      missingSections: row.missing_sections ?? null,
      peopleEmployed: people,
      classifiedPct: parseRequiredNumber(
        row.coverage_pct_of_sections,
        `workforce-summary.${geo}.${size}.cov`,
      ),
      meanExposurePoints: parseRequiredNumber(
        row.mean_exposure_points,
        `workforce-summary.${geo}.${size}.mean`,
      ),
      highExposureSharePct: parseRequiredNumber(
        row.high_critical_pct_of_sections,
        `workforce-summary.${geo}.${size}.high`,
      ),
      coverageStatus: parseRequiredString(
        row.coverage_status,
        `workforce-summary.${geo}.${size}.status`,
      ),
    });
    sizeTiersByGeo.set(geo, tiers);
  }

  // 5. Verified 2024 EU-LFS 1-digit ISCO major groups inside ICT (Section J) from English/Workforce.html
  const { text: wfHtml } = verifyAndReadNonCsv('Workforce.html');
  interface WorkforceHtmlData {
    fam: string[];
    years: Array<{
      geo: Record<
        string,
        {
          lfs: Record<string, Array<[number | null, string]>>;
          totals: Record<string, number>;
        }
      >;
    }>;
  }
  const wfData = extractEmbeddedJson<WorkforceHtmlData>(
    wfHtml,
    'const D=',
    'English/Workforce.html',
  );
  const wf2024Geo = wfData.years[0]?.geo;
  if (!wf2024Geo) {
    throw new Error('Missing years[0].geo in English/Workforce.html');
  }

  // 6. Observed 2024 SBS official employees (allowlist ONLY observed SBS fields)
  const sbsEmpRows = verifyAndReadCsv('data/unemployment-countries.csv', 'unemployment-countries', [
    'geo',
    'sbs_employees',
    'official_rate_pct',
    'baseline_unemployed',
    'implied_labour_force',
    'implied_employment',
    'baseline_rate_pct',
    'included_sbs',
  ]);
  const labour = new Map<string, LabourForecast>();
  const officialEmpByGeo = new Map<string, number>();
  for (const row of sbsEmpRows) {
    const geo = parseRequiredString(row.geo, 'unemployment-countries.geo');
    labour.set(geo, {
      officialRate: parseRequiredNumber(row.official_rate_pct, geo),
      unemployed: parseRequiredNumber(row.baseline_unemployed, geo),
      labourForce: parseRequiredNumber(row.implied_labour_force, geo),
      employment: parseRequiredNumber(row.implied_employment, geo),
      reconstructedRate: parseRequiredNumber(row.baseline_rate_pct, geo),
    });
    officialEmpByGeo.set(geo, parseRequiredNumber(row.sbs_employees, `sbs_employees.${geo}`));
  }

  // 7. Ch. 03 numerator breakdown by 32 exposed occupations (strictly mapped to clean exposedEmployees)
  const occBreakdownRows = verifyAndReadCsv(
    'data/unemployment-occupations.csv',
    'unemployment-occupations',
    ['geo', 'code', 'name', 'additional_unemployed'],
  );
  const occBreakdownByGeo = new Map<
    string,
    Array<{ isco: string; name: string; exposed: number }>
  >();
  for (const row of occBreakdownRows) {
    const geo = parseRequiredString(row.geo, 'unemployment-occupations.geo');
    const list = occBreakdownByGeo.get(geo) ?? [];
    list.push({
      isco: parseRequiredString(row.code, `occ_breakdown.${geo}.code`),
      name: occupationTitle(parseRequiredString(row.name, `occ_breakdown.${geo}.name`)),
      exposed: parseRequiredNumber(row.additional_unemployed, `occ_breakdown.${geo}.exposed`),
    });
    occBreakdownByGeo.set(geo, list);
  }

  // 8. Ch. 03 & Ch. 04D NACE section employees & exposed counts (27 countries -> sum to EU-27)
  const revSecRows = verifyAndReadCsv('data/revenue-sections.csv', 'revenue-sections', [
    'geo',
    'nace',
    'activity',
    'employees',
    'simulated_job_losses',
    'status',
  ]);
  const secDataByGeo = new Map<
    string,
    Map<string, { activity: string; employees: number | null; exposed: number; missing: boolean }>
  >();
  const euSecAgg = new Map<string, { activity: string; employees: number; exposed: number }>();

  for (const row of revSecRows) {
    const geo = parseRequiredString(row.geo, 'revenue-sections.geo');
    const nace = parseRequiredString(row.nace, `revenue-sections.${geo}.nace`);
    const activity = parseRequiredString(row.activity, `revenue-sections.${geo}.${nace}.activity`);
    const employees = parseNullableNumber(row.employees, `revenue-sections.${geo}.${nace}.emp`);
    const exposed = parseNullableNumber(
      row.simulated_job_losses,
      `revenue-sections.${geo}.${nace}.exp`,
    );
    const missing = employees === null || row.status === 'No data';

    let geoMap = secDataByGeo.get(geo);
    if (!geoMap) {
      geoMap = new Map();
      secDataByGeo.set(geo, geoMap);
    }
    geoMap.set(nace, {
      activity,
      employees,
      exposed: exposed ?? 0,
      missing,
    });

    const euEntry = euSecAgg.get(nace) ?? { activity, employees: 0, exposed: 0 };
    euEntry.employees += employees ?? 0;
    euEntry.exposed += exposed ?? 0;
    euSecAgg.set(nace, euEntry);
  }

  const euSecMap = new Map<
    string,
    { activity: string; employees: number | null; exposed: number; missing: boolean }
  >();
  for (const [nace, agg] of euSecAgg.entries()) {
    euSecMap.set(nace, {
      activity: agg.activity,
      employees: agg.employees,
      exposed: agg.exposed,
      missing: false,
    });
  }
  secDataByGeo.set('EU27_2020', euSecMap);

  // 9. Ch. 02 modelled 4-digit exposed occupations inside ICT (Section J) from revenue-detail.csv
  const revDetailRows = verifyAndReadCsv('data/revenue-detail.csv', 'revenue-detail', [
    'geo',
    'nace',
    'isco',
    'occupation',
    'points',
    'section_employees',
    'share_pct',
    'scenario_people',
  ]);
  const ictOccsByGeo = new Map<string, SectorOccupationShare[]>();
  const euIctOccAgg = new Map<string, { name: string; score: number; exposed: number }>();
  let euIctEmployees = 0;
  const seenIctGeo = new Set<string>();

  for (const row of revDetailRows) {
    if (row.nace !== 'J') continue;
    const geo = parseRequiredString(row.geo, 'revenue-detail.geo');
    const secEmp = parseNullableNumber(row.section_employees, `revenue-detail.${geo}.J.emp`) ?? 0;
    if (!seenIctGeo.has(geo)) {
      seenIctGeo.add(geo);
      euIctEmployees += secEmp;
    }
    const exposed = parseNullableNumber(row.scenario_people, `revenue-detail.${geo}.J.people`) ?? 0;
    const sharePct = parseNullableNumber(row.share_pct, `revenue-detail.${geo}.J.share`) ?? 0;
    if (exposed <= 0 && sharePct <= 0) continue;

    const isco = parseRequiredString(row.isco, `revenue-detail.${geo}.J.isco`);
    const name = parseRequiredString(row.occupation, `revenue-detail.${geo}.J.occ`);
    const score = parseRequiredNumber(row.points, `revenue-detail.${geo}.J.points`);

    const list = ictOccsByGeo.get(geo) ?? [];
    list.push({
      isco,
      name,
      exposureScore2027: score,
      shareOfSectorEmployeesPct: sharePct,
      exposedEmployees: exposed,
    });
    ictOccsByGeo.set(geo, list);

    const euOcc = euIctOccAgg.get(isco) ?? { name, score, exposed: 0 };
    euOcc.exposed += exposed;
    euIctOccAgg.set(isco, euOcc);
  }
  const euIctList: SectorOccupationShare[] = [...euIctOccAgg.entries()].map(([isco, v]) => ({
    isco,
    name: v.name,
    exposureScore2027: v.score,
    shareOfSectorEmployeesPct: euIctEmployees > 0 ? (100 * v.exposed) / euIctEmployees : 0,
    exposedEmployees: v.exposed,
  }));
  ictOccsByGeo.set('EU27_2020', euIctList);

  // 10. Ch. 05A Pay Reconciliation Gate (strictly 2025 EUR per valued exposed employee; ZERO aggregate loss emitted)
  const revCountryRows = verifyAndReadCsv('data/revenue-countries.csv', 'revenue-countries', [
    'geo',
    'included_employees',
    'updated_mean_wage_eur',
    'valued_employees',
    'unvalued_groups',
  ]);
  const refMeanWage2025ByGeo = new Map<string, number>();
  for (const row of revCountryRows) {
    const geo = parseRequiredString(row.geo, 'revenue-countries.geo');
    refMeanWage2025ByGeo.set(
      geo,
      parseRequiredNumber(row.updated_mean_wage_eur, `revenue-countries.${geo}.wage`),
    );
  }
  // The file has no EU row: weight each national mean by its covered employees.
  let euWageSum = 0;
  let euWageBase = 0;
  for (const row of revCountryRows) {
    const employees = parseRequiredNumber(row.included_employees, `revenue-countries.${row.geo}.included`);
    euWageSum += employees * refMeanWage2025ByGeo.get(row.geo!)!;
    euWageBase += employees;
  }
  refMeanWage2025ByGeo.set('EU27_2020', euWageSum / euWageBase);

  const weights = new Map(
    verifyAndReadCsv('data/scenario-weights.csv', 'scenario-weights', [
      'geo',
      'isco',
      'employees',
      'takehome_2025_eur_per_worker',
    ]).map((r) => [r.geo + '-' + r.isco, r]),
  );
  const payInputs = new Map<string, PayInput>();
  const revOccRows = verifyAndReadCsv('data/revenue-occupations.csv', 'revenue-occupations', [
    'geo',
    'isco',
    'valued_employees',
    'individual_gross_wage_eur',
    'individual_tax_eur',
    'individual_contributions_eur',
    'individual_employer_eur',
  ]);

  const budgetBaseRows = verifyAndReadCsv('data/budget-countries.csv', 'budget-countries', [
    'geo',
    'coverage_under_12m_pct_2025',
    'unemployed_2024',
    'baseline_balance_meur',
    'gdp_meur',
    'expenditure_meur_2024',
    'euros_per_unemployed_2024',
    'average_recipients_2024',
    'euros_per_recipient_2024',
    'baseline_balance_pct',
    'factor_25_27',
  ]);
  const budgetBaseByGeo = new Map<
    string,
    {
      coveragePct2025: number | null;
      expenditureMeur2024: number | null;
      eurosPerUnemployed2024: number | null;
      averageRecipients2024: number | null;
      eurosPerRecipient2024: number | null;
      baselineBalancePct: number | null;
      factor25To27: number | null;
    }
  >();
  for (const row of budgetBaseRows) {
    const geo = parseRequiredString(row.geo, 'budget-countries.geo');
    budgetBaseByGeo.set(geo, {
      coveragePct2025: parseNullableNumber(row.coverage_under_12m_pct_2025, `budget.${geo}.cov`),
      expenditureMeur2024: parseNullableNumber(row.expenditure_meur_2024, `budget.${geo}.exp24`),
      eurosPerUnemployed2024: parseNullableNumber(
        row.euros_per_unemployed_2024,
        `budget.${geo}.eur_unemp`,
      ),
      averageRecipients2024: parseNullableNumber(row.average_recipients_2024, `budget.${geo}.rec`),
      eurosPerRecipient2024: parseNullableNumber(
        row.euros_per_recipient_2024,
        `budget.${geo}.eur_rec`,
      ),
      baselineBalancePct: parseNullableNumber(row.baseline_balance_pct, `budget.${geo}.bal`),
      factor25To27: parseNullableNumber(row.factor_25_27, `budget.${geo}.f2527`),
    });
  }

  // Cross-check pay internally. Only public debt and GDP enter the forecast.
  const incDebtCheckRows = verifyAndReadCsv('data/income-debt.csv', 'income-debt', [
    'geo',
    'valued_people',
    'baseline_debt_meur',
    'gdp_meur',
    'baseline_debt_pct_gdp',
    'excluded_people',
    'gross_wages_meur',
  ]);
  const incDebtCheckByGeo = new Map<
    string,
    { valuedPeople: number; excludedPeople: number; grossWages2027Meur: number }
  >();
  for (const row of incDebtCheckRows) {
    const geo = parseRequiredString(row.geo, 'income-debt.geo');
    incDebtCheckByGeo.set(geo, {
      valuedPeople: parseRequiredNumber(row.valued_people, `income-debt.${geo}.valued`),
      excludedPeople: parseRequiredNumber(row.excluded_people, `income-debt.${geo}.excluded`),
      grossWages2027Meur: parseRequiredNumber(row.gross_wages_meur, `income-debt.${geo}.gross`),
    });
  }

  // Aggregate per-valued-worker 2025 EUR payslip from revenue-occupations.csv
  interface PayAcc {
    valued: number;
    unvalued: number;
    excludedCodes: Set<string>;
    grossSum: number;
    taxSum: number;
    empContribSum: number;
    employerContribSum: number;
  }
  const payAccByGeo = new Map<string, PayAcc>();
  const euPayAcc: PayAcc = {
    valued: 0,
    unvalued: 0,
    excludedCodes: new Set<string>(),
    grossSum: 0,
    taxSum: 0,
    empContribSum: 0,
    employerContribSum: 0,
  };

  for (const row of revOccRows) {
    const geo = parseRequiredString(row.geo, 'revenue-occupations.geo');
    const isco = parseRequiredString(row.isco, `revenue-occupations.${geo}.isco`);
    const weight = weights.get(geo + '-' + isco);
    const exp = parseRequiredNumber(weight?.employees ?? null, geo + '.' + isco);
    const val = parseRequiredNumber(row.valued_employees, geo + '.' + isco);
    if (
      Math.abs(exp - val) > 1e-6 &&
      !(val === 0 && isco === '5244' && ['CY', 'EL', 'LV'].includes(geo))
    )
      throw new Error('Unmatched pay weight ' + geo + ' ' + isco);

    let acc = payAccByGeo.get(geo);
    if (!acc) {
      acc = {
        valued: 0,
        unvalued: 0,
        excludedCodes: new Set<string>(),
        grossSum: 0,
        taxSum: 0,
        empContribSum: 0,
        employerContribSum: 0,
      };
      payAccByGeo.set(geo, acc);
    }

    if (val > 0) {
      const gross = parseRequiredNumber(row.individual_gross_wage_eur, `rev-occ.${geo}.${isco}.g`);
      const tax = parseRequiredNumber(row.individual_tax_eur, `rev-occ.${geo}.${isco}.t`);
      const empC = parseRequiredNumber(
        row.individual_contributions_eur,
        `rev-occ.${geo}.${isco}.ec`,
      );
      const emplrC = parseRequiredNumber(row.individual_employer_eur, `rev-occ.${geo}.${isco}.erc`);
      const takeHome = parseRequiredNumber(
        weight?.takehome_2025_eur_per_worker ?? null,
        geo + '.' + isco,
      );
      if (Math.abs(gross - tax - empC - takeHome) > 1e-6)
        throw new Error('Unmatched take-home pay ' + geo + ' ' + isco);
      // The national wage and tax schedule are identical within each ISCO major group.
      const major = isco.charAt(0);
      const key = geo + major;
      const item = payInputs.get(key) ?? {
        geo,
        major,
        employees: 0,
        gross,
        tax,
        contributions: empC,
        employer: emplrC,
      };
      if (
        item.gross !== gross ||
        item.tax !== tax ||
        item.contributions !== empC ||
        item.employer !== emplrC
      )
        throw new Error('Pay varies within ' + key);
      item.employees += val;
      payInputs.set(key, item);
      acc.valued += val;
      acc.grossSum += val * gross;
      acc.taxSum += val * tax;
      acc.empContribSum += val * empC;
      acc.employerContribSum += val * emplrC;

      euPayAcc.valued += val;
      euPayAcc.grossSum += val * gross;
      euPayAcc.taxSum += val * tax;
      euPayAcc.empContribSum += val * empC;
      euPayAcc.employerContribSum += val * emplrC;
    } else if (exp > 0) {
      acc.unvalued += exp;
      acc.excludedCodes.add(isco);
      euPayAcc.unvalued += exp;
      euPayAcc.excludedCodes.add(isco);
    }
  }
  payAccByGeo.set('EU27_2020', euPayAcc);

  // Verify Ch. 05A Pay Reconciliation Gate across all 27 member states
  for (const [geo, acc] of payAccByGeo.entries()) {
    if (geo === 'EU27_2020') continue;
    const chk = incDebtCheckByGeo.get(geo);
    const bud = budgetBaseByGeo.get(geo);
    if (!chk || !bud?.factor25To27) {
      throw new Error(`Missing Ch. 05A reconciliation inputs for ${geo}`);
    }
    const deflatedGross2025 = (chk.grossWages2027Meur * 1_000_000) / bud.factor25To27;
    const relDiff = Math.abs(acc.grossSum - deflatedGross2025) / deflatedGross2025;
    if (relDiff > 1e-6 || Math.abs(acc.valued - chk.valuedPeople) > 0.01) {
      throw new Error(
        `Ch. 05A pay reconciliation failed for ${geo}: relDiff=${relDiff}, valued=${acc.valued} vs ${chk.valuedPeople}`,
      );
    }
  }

  // Survey observations only. The education baseline in the fiscal model uses 2027 totals.
  const inputs = verifyAndReadCsv('data/budget-inputs.csv', 'budget-inputs', [
    'geo',
    'table',
    'series',
    'period',
    'unit',
    'value',
    'flag',
  ]);
  const education: TerritoryBundle['payAndProtection']['education'] = [];
  for (const r of inputs) {
    if (r.table !== 'edat' || r.period !== '2025' || r.unit !== 'THS_PER') continue;
    const match = r.series?.match(/^isced11=(TOTAL|ED0-2|ED3_4|ED5-8),wstatus=EMP,age=Y15-74$/);
    if (match && r.geo !== 'EU27_2020')
      education.push({
        geo: parseRequiredString(r.geo, 'education country'),
        level: match[1]!,
        thousands: parseNullableNumber(r.value, 'employment by education'),
        flag: r.flag ?? null,
      });
  }

  // 12. Observed / Forecast macro & housing baselines (ZERO simulations)
  const debtBaseRows = verifyAndReadCsv('data/income-debt-inputs.csv', 'income-debt-inputs', [
    'geo',
    'debt_2027_pct_gdp',
  ]);
  const debtBaseByGeo = new Map<string, number | null>();
  for (const row of debtBaseRows) {
    const geo = parseRequiredString(row.geo, 'income-debt-inputs.geo');
    debtBaseByGeo.set(geo, parseNullableNumber(row.debt_2027_pct_gdp, `debt.${geo}`));
  }

  const mortgageBaseRows = verifyAndReadCsv('data/mortgage-countries.csv', 'mortgage-countries', [
    'geo',
    'population_owners_with_loan_pct',
    'housing_arrears_pct',
    'arrears_flags',
    'eba_npl_pct',
    'housing_loans_jun26_meur',
  ]);
  const mortgageBaseByGeo = new Map<
    string,
    {
      ownersWithLoanPct: number | null;
      housingArrearsPct: number | null;
      ebaNplPct: number | null;
      housingLoansMeur: number | null;
    }
  >();
  for (const row of mortgageBaseRows) {
    const geo = parseRequiredString(row.geo, 'mortgage-countries.geo');
    mortgageBaseByGeo.set(geo, {
      ownersWithLoanPct: parseNullableNumber(row.population_owners_with_loan_pct, `m.${geo}.own`),
      housingArrearsPct: parseNullableNumber(row.housing_arrears_pct, `m.${geo}.arr`),
      ebaNplPct: parseNullableNumber(row.eba_npl_pct, `m.${geo}.npl`),
      housingLoansMeur: parseNullableNumber(row.housing_loans_jun26_meur, `m.${geo}.loans`),
    });
  }

  // 13. Shared occupations catalog (436 ISCO unit groups + grounded tasks of two examples)
  const highOccRows = verifyAndReadCsv('data/exposure-high.csv', 'exposure-high', [
    'code',
    'name',
    'exposure_2027_100',
  ]);
  const highCodeSet = new Set(highOccRows.map((r) => parseRequiredString(r.code, 'high.code')));

  const iscoRows = verifyAndReadCsv('data/exposure-isco.csv', 'exposure-isco', [
    'code',
    'name',
    'scenario',
    'exposure_2027_100',
    'band',
    'isco_type',
    'scenario_ilo_mean_100',
    'scenario_microsoft_100',
    'autonomy_100',
    'ilo_mean_weight_pct',
    'microsoft_weight_pct',
    'ilo_coverage_weight_pct',
    'autonomy_weight_pct',
    'inherited',
    'task_coverage_pct',
    'exposed_tasks',
    'total_tasks',
    'sensitivity_min_100',
    'sensitivity_max_100',
  ]);
  const centralIscoRows = iscoRows.filter((r) => r.scenario === 'Central');
  if (centralIscoRows.length !== checks.isco) {
    throw new Error(`Expected ${checks.isco} Central ISCO rows, got ${centralIscoRows.length}`);
  }

  const unitGroups: IscoUnitGroupRecord[] = centralIscoRows.map((row) => {
    const code = parseRequiredString(row.code, 'isco.code');
    const rawType = parseRequiredString(row.isco_type, `isco.${code}.type`);
    const iscoType: IscoUnitGroupRecord['iscoType'] =
      rawType === 'unscored' ? 'unscored' : row.inherited === 'yes' ? 'inherited' : 'direct';
    return {
      code,
      name: occupationTitle(parseRequiredString(row.name, `isco.${code}.name`)),
      exposureScore2027: parseNullableNumber(row.exposure_2027_100, `isco.${code}.score`),
      band: parseRequiredString(row.band, `isco.${code}.band`),
      iscoType,
      taskCoveragePct: parseNullableNumber(row.task_coverage_pct, `isco.${code}.cov`),
      exposedTasks: parseNullableNumber(row.exposed_tasks, `isco.${code}.et`),
      totalTasks: parseNullableNumber(row.total_tasks, `isco.${code}.tt`),
      sensitivityMin: parseNullableNumber(row.sensitivity_min_100, `isco.${code}.min`),
      sensitivityMax: parseNullableNumber(row.sensitivity_max_100, `isco.${code}.max`),
      isHighExposure: highCodeSet.has(code),
    };
  });

  const unscoredArmedForces = unitGroups.filter((u) => u.iscoType === 'unscored').length;
  const inheritedScored = unitGroups.filter((u) => u.iscoType === 'inherited').length;
  const directScored = unitGroups.filter((u) => u.iscoType === 'direct').length;

  // Verbatim ILO/NASK tasks of the Chapter 02 examples from SHA-256-verified English/Occupations.html
  const { text: occHtml } = verifyAndReadNonCsv('Occupations.html');
  const illustrativeOccupations = ILLUSTRATIVE_OCCUPATIONS.map(
    ({ code, exposedTasks, shortLabels }): IllustrativeOccupation => {
      const record = unitGroups.find((u) => u.code === code);
      if (!record || record.exposureScore2027 === null || record.taskCoveragePct === null) {
        throw new Error(`Missing ISCO ${code} record in exposure-isco.csv`);
      }
      const tasks = extractRawTasksFromOccupationsHtml(occHtml, code).map(
        ([baseFraction, rawDesc, tag], i): GroundedTaskItem => {
          const centralScore100 = Math.min(100, Number((baseFraction * 100 * 1.075).toFixed(4)));
          return {
            index: i + 1,
            shortLabel: shortLabels[i]!,
            description: rawDesc.trim().replace(/;$/, '.'),
            baseScore100: Number((baseFraction * 100).toFixed(4)),
            centralScore100,
            passesThreshold: centralScore100 >= 50,
            sourceTag: tag,
          };
        },
      );
      const passed = tasks.filter((t) => t.passesThreshold).length;
      if (
        passed !== exposedTasks ||
        record.exposedTasks !== exposedTasks ||
        record.totalTasks !== tasks.length
      ) {
        throw new Error(`ISCO ${code} task threshold mismatch: ${passed} of ${tasks.length}`);
      }
      const row = centralIscoRows.find((r) => r.code === code)!;
      const components = (
        [
          ['Mean task score · ILO', 'scenario_ilo_mean_100', 'ilo_mean_weight_pct'],
          ['Applicability · Microsoft', 'scenario_microsoft_100', 'microsoft_weight_pct'],
          ['Task coverage · ILO', 'task_coverage_pct', 'ilo_coverage_weight_pct'],
          ['Autonomy · Anthropic', 'autonomy_100', 'autonomy_weight_pct'],
        ] as const
      ).map(([label, key, weight]) => ({
        label,
        score: parseRequiredNumber(row[key], key),
        weight: parseRequiredNumber(row[weight], weight),
      }));
      const total = components.reduce((s, c) => s + (c.score * c.weight) / 100, 0);
      if (Math.abs(total - record.exposureScore2027) > 1e-6) {
        throw new Error(`ISCO ${code} components do not reconcile`);
      }
      return {
        code,
        components,
        name: record.name,
        exposureScore2027: record.exposureScore2027,
        exposedTasks: record.exposedTasks,
        totalTasks: record.totalTasks,
        taskCoveragePct: record.taskCoveragePct,
        provenance: `Verbatim ILO/NASK task descriptions and base scores extracted read-only from SHA-256-verified English/Occupations.html (ISCO ${code}); the short labels are this site’s own.`,
        tasks,
      };
    },
  );
  const occupationTaskShards = extractOccupationTaskShards(occHtml, unitGroups, '2026-12-22');
  const occupationsCatalog: OccupationsCatalog = {
    snapshotDate: '2026-12-22',
    centralAdvancePct: 7.5,
    centralTaskCut: 50,
    thresholdStrictAbove: 60,
    counts: {
      totalUnitGroups: unitGroups.length,
      directScored,
      inheritedScored,
      unscoredArmedForces,
      highExposureCentral: highCodeSet.size,
    },
    unitGroups,
    illustrativeOccupations,
  };

  // 14. Shared sources catalog (10 methods/*.md + 7 data/*-sources.json, all SHA-256 verified)
  const methodFilenames = [
    'Budget.md',
    'Employment.md',
    'IncomeDebt.md',
    'Mortgages.md',
    'Occupations.md',
    'Revenue.md',
    'Scenarios.md',
    'Unemployment.md',
    'Vulnerability.md',
    'Workforce.md',
  ] as const;

  const methods: MethodDocumentRef[] = methodFilenames.map((filename) => {
    const rel = `methods/${filename}`;
    const { text, sha256 } = verifyAndReadNonCsv(rel);
    const firstLine =
      text
        .replace(/^\uFEFF/, '')
        .split(/\r?\n/)[0]
        ?.replace(/^#\s*/, '')
        .trim() ?? filename;
    return {
      id: filename.replace(/\.md$/i, '').toLowerCase(),
      filename,
      relativePath: `English/${rel}`,
      title: firstLine,
      sha256,
    };
  });

  const sourceJsonFilenames = [
    'budget-sources.json',
    'exposure-sources.json',
    'income-debt-sources.json',
    'mortgage-sources.json',
    'revenue-sources.json',
    'unemployment-sources.json',
    'workforce-sources.json',
  ] as const;

  const sourceModules: OfficialSourceModule[] = sourceJsonFilenames.map((filename) => {
    const rel = `data/${filename}`;
    const { text, sha256 } = verifyAndReadNonCsv(rel);
    const parsed = JSON.parse(text) as Record<string, unknown>;
    const datesObj: Record<string, string> = parsed.dates
      ? normalizeStringMap(parsed.dates)
      : {
          ...(typeof parsed.ameco_edition === 'string'
            ? { ameco_edition: parsed.ameco_edition }
            : {}),
          ...(typeof parsed.eurostat_updated === 'string'
            ? { eurostat_updated: parsed.eurostat_updated }
            : {}),
        };
    return {
      id: filename.replace(/-sources\.json$/i, ''),
      filename,
      relativePath: `English/${rel}`,
      sha256,
      dates: datesObj,
      urls: normalizeStringMap(parsed.urls),
    };
  });

  const sourcesCatalog: SourcesCatalog = {
    snapshotDate: '2026-12-22',
    methods,
    sourceModules,
  };

  // 15. Shared Natural Earth 1:50m Lambert azimuthal Atlas SVG geometry
  const atlasGeometry = readAtlasGeometry();

  // Precompute EU totals & share lookup for ties and Ch. 04D gap decomposition
  const euCentralRow = vulnCentralRows.find((r) => r.geo === 'EU27_2020');
  if (!euCentralRow) {
    throw new Error('Missing EU27_2020 benchmark row in vulnerability-central.csv');
  }
  const euIncludedTotal = parseRequiredNumber(euCentralRow.included_employees, 'EU.included');
  const euExposedTotal = parseRequiredNumber(euCentralRow.selected_employees, 'EU.exposed');
  const euExposureSharePct = parseRequiredNumber(euCentralRow.vulnerability_pct, 'EU.share');

  const shareLookup = vulnCentralRows.map((r) => ({
    geo: parseRequiredString(r.geo, 'vuln.geo'),
    name: parseRequiredString(r.country, 'vuln.country'),
    sharePct: parseRequiredNumber(r.vulnerability_pct, 'vuln.share'),
    shareRank: parseNullableNumber(r.rank, 'vuln.rank'),
  }));

  // Build all 28 TerritoryBundles
  const sectorNames: Record<string, string> = {
    B: 'mining',
    C: 'manufacturing',
    D: 'energy supply',
  };
  const territories: TerritoryBundle[] = vulnCentralRows.map((row) => {
    const geo = parseRequiredString(row.geo, 'vuln.geo');
    const name = parseRequiredString(row.country, 'vuln.country');
    const isEu = geo === 'EU27_2020';
    const slug = geoToSlug(geo);

    const enterprises2024 = enterprisesTotalByGeo.get(geo);
    const peopleInfo = peopleTotalByGeo.get(geo);
    const officialEmployees2024 = officialEmpByGeo.get(geo);
    if (enterprises2024 === undefined || !peopleInfo || officialEmployees2024 === undefined) {
      throw new Error(`Missing 2024 SBS headline totals for ${geo}`);
    }

    const includedEmployees = parseRequiredNumber(row.included_employees, `${geo}.included`);
    const exposedEmployees = parseRequiredNumber(row.selected_employees, `${geo}.exposed`);
    const exposureSharePct = parseRequiredNumber(row.vulnerability_pct, `${geo}.share`);
    const euGapPp = parseRequiredNumber(row.eu_gap_pp, `${geo}.gap`);
    const classifiedPct = parseRequiredNumber(row.classified_pct, `${geo}.classified`);
    const meanExposurePoints = parseRequiredNumber(row.mean_exposure_points, `${geo}.mean`);
    const shareRank = parseNullableNumber(row.rank, `${geo}.shareRank`);
    const countRank = parseNullableNumber(row.count_rank, `${geo}.countRank`);
    const contributionRank = parseNullableNumber(row.contribution_rank, `${geo}.contribRank`);
    const euContributionPct = parseRequiredNumber(row.eu_contribution_pct, `${geo}.contrib`);
    const missingSections = row.missing_sections ?? null;

    // Read one geography at a time. Never combine overlapping size bands.
    const filename = '2024_' + geo + '.csv';
    const entry = unzipSync(workforce, { filter: (file) => file.name === filename })[filename];
    if (!entry) throw new Error('Missing workforce file for ' + geo);
    const lines = new TextDecoder().decode(entry).split('\n');
    const allSizes = lines.filter((line) => line.includes(';All sizes;'));
    const detail = parseSemicolonCsv([lines[0], ...allSizes].join('\n'), [
      'nace',
      'activity',
      'enterprises',
      'persons_employed',
      'size',
      'geo',
    ]).map((r) => {
      if (r.size !== 'All sizes' || r.geo !== geo) throw new Error('Unexpected workforce scope');
      return {
        code: parseRequiredString(r.nace, 'nace'),
        activity: parseRequiredString(r.activity, 'activity'),
        firms: parseNullableNumber(r.enterprises, 'firms'),
        people: parseNullableNumber(r.persons_employed, 'people'),
      };
    });
    const sectionJ = allSizes.filter((line) => line.includes(';J;'));
    if (sectionJ.length !== 1) throw new Error('Expected one ICT section in ' + filename);
    const mixColumns = unitGroups
      .filter((group) => group.iscoType !== 'unscored')
      .map((group) => 'pct_' + group.code);
    const mixRow = parseSemicolonCsv([lines[0], sectionJ[0]].join('\n'), [
      'coverage_pct',
      ...mixColumns,
    ])[0]!;
    const sectorUnclassified = 100 - parseRequiredNumber(mixRow.coverage_pct, 'coverage');
    const sectorMix = unitGroups
      .flatMap((group) => {
        const field = 'pct_' + group.code;
        if (mixRow[field] == null) return [];
        return [
          { code: group.code, name: group.name, share: parseRequiredNumber(mixRow[field], field) },
        ];
      })
      .sort((a, b) => b.share - a.share);
    if (Math.abs(sectorMix.reduce((sum, g) => sum + g.share, sectorUnclassified) - 100) > 0.001)
      throw new Error('Inconsistent ICT mix in ' + filename);
    // Ch. 01: 17 NACE sections
    const geoEntSections = enterprisesSectionByGeo.get(geo);
    const geoPeopleSections = sbsPeople2024Series.geo[geo];
    const geoRevSections = secDataByGeo.get(geo);
    if (!geoEntSections || !geoPeopleSections || !geoRevSections) {
      throw new Error(`Missing NACE section tables for ${geo}`);
    }

    const businessSections: BusinessSectionRow[] = NACE_SECTIONS_ORDERED.map((nace) => {
      const entEntry = geoEntSections.get(nace);
      const pplPair = geoPeopleSections[nace];
      const revEntry = geoRevSections.get(nace);
      const entVal = entEntry?.enterprises ?? null;
      const pplVal = pplPair ? pplPair[0] : null;
      const pplFlag = pplPair && pplPair[1] !== '' ? pplPair[1] : null;
      const incEmp = revEntry?.employees ?? null;
      const missing = entVal === null || pplVal === null || Boolean(revEntry?.missing);

      return {
        nace,
        activity: entEntry?.activity ?? revEntry?.activity ?? sectionNameByCode.get(nace) ?? nace,
        enterprises: entVal,
        shareOfEnterprisesPct: entVal !== null ? (100 * entVal) / enterprises2024 : null,
        peopleEmployed: pplVal,
        shareOfPeopleEmployedPct: pplVal !== null ? (100 * pplVal) / peopleInfo.people : null,
        includedEmployees: incEmp,
        impliedMeanSize: entVal !== null && entVal > 0 && pplVal !== null ? pplVal / entVal : null,
        enterprisesFlag: entEntry?.flag ?? null,
        peopleFlag: pplFlag,
        missing,
      };
    });

    const comparable = businessSections.filter(
      (s) => s.shareOfEnterprisesPct !== null && s.shareOfPeopleEmployedPct !== null,
    );
    const gap = (s: BusinessSectionRow) =>
      Math.abs(s.shareOfPeopleEmployedPct! - s.shareOfEnterprisesPct!);
    const largestShift = [...comparable].sort((a, b) => gap(b) - gap(a))[0]!;
    const byScale = [...comparable].sort(
      (a, b) => b.shareOfPeopleEmployedPct! - a.shareOfPeopleEmployedPct!,
    );
    const spotlightNaceCodes = [
      ...new Set(['C', 'G', largestShift.nace, ...byScale.map((r) => r.nace)]),
    ]
      .filter((code) => comparable.some((s) => s.nace === code))
      .slice(0, 5);

    // Ch. 02: ICT (Section J) observed LFS major groups + modelled exposed occupations + size tiers
    const wfGeoEntry = wf2024Geo[geo];
    const ictLfsArr = wfGeoEntry?.lfs.J ?? [];
    const ictLfsTotal = wfGeoEntry?.totals.J ?? 0;
    const lfsMajorGroups: LfsMajorGroupShare[] = wfData.fam.map((label, idx) => {
      const pair = ictLfsArr[idx];
      const val = pair ? pair[0] : null;
      const flag = pair && pair[1] !== '' ? pair[1] : null;
      return {
        code: `OC${idx + 1}`,
        label,
        employedThousands: val,
        sharePct: val !== null && ictLfsTotal > 0 ? (100 * val) / ictLfsTotal : null,
        flag,
      };
    });

    const topExposedOccupationsInSector = [...(ictOccsByGeo.get(geo) ?? [])]
      .sort((a, b) => b.exposedEmployees - a.exposedEmployees)
      .slice(0, 6);

    // Ch. 03: Numerator breakdown by 32 exposed occupations & 17 NACE sectors
    const rawOccList = occBreakdownByGeo.get(geo) ?? [];
    const byOccupation: ExposedOccupationBreakdownRow[] = [...rawOccList]
      .sort((a, b) => b.exposed - a.exposed)
      .map((o) => ({
        isco: o.isco,
        name: o.name,
        exposedEmployees: o.exposed,
        shareOfExposedPct: exposedEmployees > 0 ? (100 * o.exposed) / exposedEmployees : 0,
        shareOfIncludedPct: includedEmployees > 0 ? (100 * o.exposed) / includedEmployees : 0,
      }));

    const bySector: ExposedSectorBreakdownRow[] = NACE_SECTIONS_ORDERED.map((nace) => {
      const s = geoRevSections.get(nace);
      const inc = s?.employees ?? null;
      const exp = s?.exposed ?? 0;
      const missing = Boolean(s?.missing);
      return {
        nace,
        activity: s?.activity ?? sectionNameByCode.get(nace) ?? nace,
        includedEmployees: inc,
        exposedEmployees: exp,
        sectorExposureRatePct: inc !== null && inc > 0 ? (100 * exp) / inc : null,
        shareOfExposedPct: exposedEmployees > 0 ? (100 * exp) / exposedEmployees : 0,
        missing,
      };
    });

    // Ch. 04D: Exact arithmetic sectoral gap decomposition
    const allSectionGaps: SectoralGapContribution[] = NACE_SECTIONS_ORDERED.map((nace) => {
      const cSec = geoRevSections.get(nace);
      const euSec = euSecMap.get(nace);
      const cComp = includedEmployees > 0 ? (100 * (cSec?.exposed ?? 0)) / includedEmployees : 0;
      const euComp = euIncludedTotal > 0 ? (100 * (euSec?.exposed ?? 0)) / euIncludedTotal : 0;
      return {
        nace,
        activity: cSec?.activity ?? euSec?.activity ?? sectionNameByCode.get(nace) ?? nace,
        contributionPp: isEu ? 0 : cComp - euComp,
        territoryComponentPct: cComp,
        euComponentPct: euComp,
      };
    });

    const sortedByAbsGap = [...allSectionGaps].sort(
      (a, b) => Math.abs(b.contributionPp) - Math.abs(a.contributionPp),
    );
    const topThreeGaps = isEu ? [] : sortedByAbsGap.slice(0, 3);
    const otherSectorsPp = isEu
      ? 0
      : sortedByAbsGap.slice(3).reduce((acc, x) => acc + x.contributionPp, 0);
    const netGapPp = isEu
      ? 0
      : topThreeGaps.reduce((acc, x) => acc + x.contributionPp, 0) + otherSectorsPp;

    // Edge-case flags
    const isSameShareAndCountRank = !isEu && shareRank !== null && shareRank === countRank;
    const isNearEuBenchmark = !isEu && Math.abs(euGapPp) < 0.1;
    const rounded2dp = exposureSharePct.toFixed(2);
    const shareTiePeers: ShareTiePeer[] = isEu
      ? []
      : shareLookup
          .filter(
            (p) =>
              p.geo !== 'EU27_2020' &&
              p.geo !== geo &&
              p.sharePct.toFixed(2) === rounded2dp &&
              p.shareRank !== null,
          )
          .map((p) => ({
            geo: p.geo,
            name: p.name,
            exposureSharePct: p.sharePct,
            shareRank: p.shareRank!,
          }));

    // Ch. 05: Pay Reconciliation Gate + Observed Social Protection
    const payAcc = payAccByGeo.get(geo);
    if (!payAcc || payAcc.valued <= 0) {
      throw new Error(`Missing Ch. 05A valued pay accumulator for ${geo}`);
    }
    if (Math.abs(payAcc.valued + payAcc.unvalued - exposedEmployees) > 0.01)
      throw new Error('Incomplete pay base ' + geo);
    const grossPw = payAcc.grossSum / payAcc.valued;
    const taxPw = payAcc.taxSum / payAcc.valued;
    const empContribPw = payAcc.empContribSum / payAcc.valued;
    const employerContribPw = payAcc.employerContribSum / payAcc.valued;
    const netPw = grossPw - taxPw - empContribPw;
    const excludedCodes = [...payAcc.excludedCodes].sort();
    const hasUnvaluedExclusion = payAcc.unvalued > 0.01;

    const payGate: PayGateResult = {
      status: 'reconciled_2025_valued',
      reason: hasUnvaluedExclusion
        ? `Reconciled on identical 2025 EUR price year and valued exposed employee base (${payAcc.valued.toFixed(2)} workers); ${payAcc.unvalued.toFixed(2)} workers in ISCO ${excludedCodes.join(', ')} fall below the lowest Eurostat tax bracket and are excluded rather than assigned zero tax.`
        : `Reconciled on identical 2025 EUR price year and full exposed employee base (${payAcc.valued.toFixed(2)} workers, zero unvalued exclusions).`,
      priceYear: 2025,
      workerBase: 'valued_exposed_employees',
      valuedEmployees: payAcc.valued,
      excludedUnvaluedEmployees: payAcc.unvalued,
      excludedIscoCodes: excludedCodes,
      hasUnvaluedExclusion,
      referenceMeanWage2025Eur: refMeanWage2025ByGeo.get(geo) ?? null,
      perValuedWorker2025Eur: {
        gross: grossPw,
        netTakeHome: netPw,
        incomeTax: taxPw,
        employeeContributions: empContribPw,
        employerContributionsOutsideGross: employerContribPw,
      },
    };

    const bud = budgetBaseByGeo.get(geo);
    const mort = mortgageBaseByGeo.get(geo);
    const flag = (table: string, period: string) =>
      inputs.find((r) => r.geo === geo && r.table === table && r.period === period)?.flag ?? null;
    const budget = budgetBaseRows.find((r) => r.geo === geo)!;
    const debt = incDebtCheckRows.find((r) => r.geo === geo)!;
    const gdpMeur = parseRequiredNumber(debt.gdp_meur, geo);
    const debtMeur = parseRequiredNumber(debt.baseline_debt_meur, geo);
    const balanceMeur = parseRequiredNumber(budget.baseline_balance_meur, geo);
    const debtRate = parseRequiredNumber(debt.baseline_debt_pct_gdp, geo);
    if (
      !labour.has(geo) ||
      !bud ||
      bud.baselineBalancePct === null ||
      gdpMeur <= 0 ||
      Math.abs(gdpMeur - parseRequiredNumber(budget.gdp_meur, geo)) > 0.001 ||
      Math.abs((100 * debtMeur) / gdpMeur - debtRate) > 1e-7 ||
      Math.abs((100 * balanceMeur) / gdpMeur - bud.baselineBalancePct) > 1e-7 ||
      Math.abs(debtRate - (debtBaseByGeo.get(geo) ?? -1)) > 0.001
    )
      throw new Error('Unreconciled forecast ' + geo);

    // Structured caveats
    const caveats: TerritoryCaveat[] = [];
    if (missingSections) {
      caveats.push({
        code: 'missing_sections',
        label: 'Incomplete NACE section coverage',
        detail: `Excluded due to confidential or unavailable 2024 SBS data: ${missingSections}.`,
      });
    }
    if (geo === 'LU') {
      caveats.push({
        code: 'cross_border_workplace',
        label: 'Workplace vs. residence scope',
        detail:
          'Luxembourg business employment counts cross-border commuters who work in Luxembourg but live in neighbouring countries.',
      });
    }
    if (hasUnvaluedExclusion) {
      caveats.push({
        code: 'unvalued_isco_5244',
        label: 'Pay bracket coverage note (ISCO 5244)',
        detail:
          'Contact centre salespersons (ISCO 5244) in Greece, Cyprus and Latvia fall below the lowest Eurostat tax bracket; they remain in exposure counts and are excluded from 2025 pay valuation rather than assigned zero pay or tax.',
      });
    }
    if (shareTiePeers.length > 0) {
      const peerText = shareTiePeers
        .map((p) => `${p.name} (${p.exposureSharePct.toFixed(3)}%, #${p.shareRank})`)
        .join(', ');
      caveats.push({
        code: 'share_tie_2dp',
        label: 'Two-decimal display tie',
        detail: `Rounds to ${rounded2dp}% alongside ${peerText}; rank order uses full unrounded precision (${exposureSharePct.toFixed(3)}%).`,
      });
    }
    if (isSameShareAndCountRank && shareRank !== null) {
      caveats.push({
        code: 'same_share_count_rank',
        label: 'Same rank under both measures',
        detail: `${placeName(name, true)} holds rank #${shareRank} by both national share and exposed employee count.`,
      });
    }
    if (isNearEuBenchmark) {
      caveats.push({
        code: 'near_eu_benchmark',
        label: 'Within 0.10 pp of the EU-27 average',
        detail: `${placeName(name, true)} sits within 0.10 percentage points of the EU-27 benchmark (${euGapPp >= 0 ? '+' : '−'}${Math.abs(euGapPp).toFixed(2)} pp).`,
      });
    }
    if (isEu) {
      caveats.push({
        code: 'eba_no_eu_row',
        label: 'No EU-27 EBA mortgage NPL row',
        detail:
          'The EBA Q2 2026 mortgage NPL table provides national figures only; no unweighted or synthetic EU-27 average is fabricated.',
      });
    }
    caveats.push({
      code: 'housing_arrears_includes_rent',
      label: 'EU-SILC arrears include rent',
      detail:
        'EU-SILC 2025 housing arrears cover households behind on either mortgage or rent payments across the general population.',
    });

    const ictSectionRow = businessSections.find((b) => b.nace === 'J');

    return {
      geo,
      slug,
      name,
      isEu,
      opening: {
        enterprises2024,
        peopleEmployed2024: peopleInfo.people,
        officialEmployees2024,
        includedEmployees,
        coverageGapEmployees: officialEmployees2024 - includedEmployees,
        sectionsIncluded: peopleInfo.sectionsIncluded,
        missingSections,
        excludedSectors:
          bySector
            .filter((s) => s.missing)
            .map((s) => sectorNames[s.nace] ?? s.activity.toLowerCase())
            .join(' and ') || null,
      },
      businesses: {
        spotlightNaceCodes,
        detail,
        sections: businessSections,
      },
      peopleAndTasks: {
        sectorMix,
        sectorUnclassified,
        spotlightSectorNace: 'J',
        spotlightSectorName: ictSectionRow?.activity ?? 'Information and communication',
        spotlightSectorEmployees: ictSectionRow?.includedEmployees ?? null,
        classifiedPct,
        unclassifiedPct: 100 - classifiedPct,
        lfsMajorGroups,
        topExposedOccupationsInSector,
        sizeTiers: sizeTiersByGeo.get(geo) ?? [],
        illustrativeOccupationCode: '2512',
      },
      exposure: {
        officialEmployees2024,
        includedEmployees,
        coverageGapEmployees: officialEmployees2024 - includedEmployees,
        exposedEmployees,
        exposureSharePct,
        classifiedPct,
        meanExposurePoints,
        sensitivitySharePct: {
          min: parseRequiredNumber(row.minimum_pct, `${geo}.min_pct`),
          central: parseRequiredNumber(row.central_pct, `${geo}.central_pct`),
          max: parseRequiredNumber(row.maximum_pct, `${geo}.max_pct`),
        },
        sensitivityEmployees: {
          min: parseRequiredNumber(row.minimum_employees, `${geo}.min_emp`),
          central: parseRequiredNumber(row.central_employees, `${geo}.central_emp`),
          max: parseRequiredNumber(row.maximum_employees, `${geo}.max_emp`),
        },
        sensitivityCases: sensitivityByGeo.get(geo) ?? [],
        byOccupation,
        bySector,
      },
      acrossEurope: {
        exposureSharePct,
        euGapPp,
        divergenceBand: classifyDivergenceBand(euGapPp),
        shareRank,
        countRank,
        contributionRank,
        euContributionPct,
        isSameShareAndCountRank,
        isNearEuBenchmark,
        shareTiePeers,
        sectoralGapDecomposition: {
          topThree: topThreeGaps,
          otherSectorsPp,
          netGapPp,
          allSections: allSectionGaps,
        },
      },
      payAndProtection: {
        payGate,
        payInputs: Array.from(payInputs.values()).filter((r) => isEu || r.geo === geo),
        education: education.filter((r) => isEu || r.geo === geo),
        unemployed2024: parseRequiredNumber(budget.unemployed_2024, geo),
        coverageFlag: flag('lfsa_ugadra', '2025'),
        spendingFlag: flag('spr_exp_fun', '2024'),
        unemploymentFlag: flag('unemployment', '2024'),
        recipientFlag: flag('spr_ubr_ben', '2024'),
        shortTermBenefitCoveragePct2025: bud?.coveragePct2025 ?? null,
        expenditureMeur2024: bud?.expenditureMeur2024 ?? null,
        eurosPerUnemployed2024: bud?.eurosPerUnemployed2024 ?? null,
        beneficiaries2024: {
          availableInTenCountrySet:
            bud?.averageRecipients2024 !== null && bud?.averageRecipients2024 !== undefined,
          averageRecipients: bud?.averageRecipients2024 ?? null,
          eurosPerRecipient: bud?.eurosPerRecipient2024 ?? null,
        },
      },
      householdsAndFinances: {
        housingArrearsPct2025: mort?.housingArrearsPct ?? null,
        housingArrearsIncludesRent: true,
        ownersWithLoanPct: mort?.ownersWithLoanPct ?? null,
        ebaMortgageNplBaselinePct: mort?.ebaNplPct ?? null,
        ebaOneDecimalTranscriptionCaveat: true,
        housingLoansJun2026Meur: mort?.housingLoansMeur ?? null,
        forecastGrossDebtPctGdp2027: debtRate,
        arrearsFlag: mortgageBaseRows.find((r) => r.geo === geo)?.arrears_flags ?? null,
        gdpMeur,
        debtMeur,
        balanceMeur,
        labour: labour.get(geo)!,
        forecastPublicBalancePctGdp2027: bud?.baselineBalancePct ?? null,
        amecoEditionDate: '2026-11-24',
      },
      caveats,
      evidence: {
        formulaInputs: {
          exposedEmployees,
          includedEmployees,
          officialEmployees2024,
          euExposureSharePct,
          centralAdvancePct: 7.5,
          centralTaskCut: 50,
          thresholdStrictAbove: 60,
          highExposureGroupCount: highCodeSet.size,
        },
        sourceIds: [
          'employment',
          'workforce',
          'occupations',
          'vulnerability',
          'revenue',
          'budget',
          'incomedebt',
          'mortgages',
        ],
      },
    };
  });

  // Reconciliation checks
  const eu = territories.find((t) => t.geo === 'EU27_2020');
  const members = territories.filter((t) => !t.isEu);
  const spain = territories.find((t) => t.geo === 'ES');
  const greece = territories.find((t) => t.geo === 'EL');

  if (!eu || members.length !== 27 || !spain || !greece) {
    throw new Error('EU totals: missing EU27_2020, ES, EL, or 27 member states');
  }

  // The aggregate has a row for every sector, but some national inputs are missing.
  const partial = members.filter((m) => m.opening.excludedSectors);
  eu.opening.excludedSectors =
    partial.map((m) => `${m.opening.excludedSectors} in ${m.name}`).join(', ') || null;
  const coverage = eu.caveats.find((c) => c.code === 'missing_sections');
  if (coverage) {
    const gaps = members.filter((m) => m.opening.coverageGapEmployees !== 0);
    const net = gaps.reduce((sum, m) => sum + m.opening.coverageGapEmployees, 0);
    if (net !== eu.opening.coverageGapEmployees)
      throw Error('EU employee coverage does not reconcile');
    const differences = gaps.map((m) => {
      const gap = m.opening.coverageGapEmployees;
      return `${m.name} (${formatCount(Math.abs(gap))} ${gap > 0 ? 'below' : 'above'})`;
    });
    coverage.detail += ` Sector totals differ from official employee counts in ${differences.join(', ')}. The net EU shortfall is ${formatCount(net)} employees.`;
  }

  const sumIncluded = members.reduce((acc, m) => acc + m.opening.includedEmployees, 0);
  const sumExposed = members.reduce((acc, m) => acc + m.exposure.exposedEmployees, 0);
  const sumContribution = members.reduce((acc, m) => acc + m.acrossEurope.euContributionPct, 0);

  if (
    Math.abs(sumIncluded - 138_192_008) > 0.01 ||
    Math.abs(sumIncluded - euIncludedTotal) > 0.01
  ) {
    throw new Error(`EU totals: included_employees sum ${sumIncluded} != 138,192,008`);
  }
  if (
    Math.abs(sumExposed - 15_629_742.964485087) > 0.01 ||
    Math.abs(sumExposed - euExposedTotal) > 0.01
  ) {
    throw new Error(`EU totals: exposed_employees sum ${sumExposed} != ${euExposedTotal}`);
  }
  if (Math.abs(sumContribution - 100) > 1e-6) {
    throw new Error(`EU totals: EU contribution sum ${sumContribution} != 100%`);
  }
  if (eu.exposure.exposureSharePct.toFixed(2) !== '11.31') {
    throw new Error(`EU totals: EU share ${eu.exposure.exposureSharePct} != 11.31%`);
  }
  if (
    spain.exposure.exposureSharePct.toFixed(2) !== '10.65' ||
    spain.acrossEurope.shareRank !== 14 ||
    spain.acrossEurope.countRank !== 4
  ) {
    throw new Error('EU totals: Spain headline mismatch');
  }

  // Breakdown checks across all 28 territories
  for (const t of territories) {
    const occSum = t.exposure.byOccupation.reduce((acc, o) => acc + o.exposedEmployees, 0);
    if (Math.abs(occSum - t.exposure.exposedEmployees) > 0.05) {
      throw new Error(
        `Breakdowns (${t.geo}): byOccupation sum ${occSum} != exposed ${t.exposure.exposedEmployees}`,
      );
    }
    const secIncSum = t.exposure.bySector.reduce((acc, s) => acc + (s.includedEmployees ?? 0), 0);
    const secExpSum = t.exposure.bySector.reduce((acc, s) => acc + s.exposedEmployees, 0);
    if (Math.abs(secIncSum - t.opening.includedEmployees) > 0.5) {
      throw new Error(
        `Breakdowns (${t.geo}): bySector included sum ${secIncSum} != ${t.opening.includedEmployees}`,
      );
    }
    if (Math.abs(secExpSum - t.exposure.exposedEmployees) > 0.05) {
      throw new Error(
        `Breakdowns (${t.geo}): bySector exposed sum ${secExpSum} != ${t.exposure.exposedEmployees}`,
      );
    }
    if (!t.isEu) {
      const gapDiff = Math.abs(
        t.acrossEurope.sectoralGapDecomposition.netGapPp - t.acrossEurope.euGapPp,
      );
      if (gapDiff > 1e-6) {
        throw new Error(
          `Breakdowns (${t.geo}): sectoral gap sum ${t.acrossEurope.sectoralGapDecomposition.netGapPp} != euGapPp ${t.acrossEurope.euGapPp}`,
        );
      }
    }
    if (t.exposure.sensitivityCases.length !== 9) {
      throw new Error(
        `Breakdowns (${t.geo}): expected 9 sensitivity cases, got ${t.exposure.sensitivityCases.length}`,
      );
    }
  }

  // Build EuSummary
  const topThreeByCount = [...members]
    .sort((a, b) => b.exposure.exposedEmployees - a.exposure.exposedEmployees)
    .slice(0, 3);
  const topThreeContributionPct = topThreeByCount.reduce(
    (acc, m) => acc + m.acrossEurope.euContributionPct,
    0,
  );

  const memberStateRankings: TerritoryRankEntry[] = [...members]
    .sort((a, b) => (a.acrossEurope.shareRank ?? 99) - (b.acrossEurope.shareRank ?? 99))
    .map((m) => ({
      geo: m.geo,
      slug: m.slug,
      name: m.name,
      exposureSharePct: m.exposure.exposureSharePct,
      exposedEmployees: m.exposure.exposedEmployees,
      includedEmployees: m.opening.includedEmployees,
      euGapPp: m.acrossEurope.euGapPp,
      divergenceBand: m.acrossEurope.divergenceBand,
      shareRank: m.acrossEurope.shareRank!,
      countRank: m.acrossEurope.countRank!,
      contributionRank: m.acrossEurope.contributionRank!,
      euContributionPct: m.acrossEurope.euContributionPct,
      missingSections: m.opening.missingSections,
      isSameShareAndCountRank: m.acrossEurope.isSameShareAndCountRank,
      isNearEuBenchmark: m.acrossEurope.isNearEuBenchmark,
    }));

  const euSummary: EuSummary = {
    context: {
      benefit: eu.payAndProtection.shortTermBenefitCoveragePct2025,
      arrears: eu.householdsAndFinances.housingArrearsPct2025,
    },
    snapshotDate: '2026-12-22',
    centralCase: {
      advancePct: 7.5,
      taskCut: 50,
      thresholdStrictAbove: 60,
      highExposureOccupationCount: highCodeSet.size,
    },
    headline: {
      enterprises2024: eu.opening.enterprises2024,
      peopleEmployed2024: eu.opening.peopleEmployed2024,
      officialEmployees2024: eu.opening.officialEmployees2024,
      includedEmployees: eu.opening.includedEmployees,
      exposedEmployees: eu.exposure.exposedEmployees,
      exposureSharePct: eu.exposure.exposureSharePct,
      topThreeContributionPct,
      topThreeCodes: topThreeByCount.map((t) => t.geo),
    },
    sensitivityBounds: {
      minSharePct: eu.exposure.sensitivitySharePct.min,
      centralSharePct: eu.exposure.sensitivitySharePct.central,
      maxSharePct: eu.exposure.sensitivitySharePct.max,
      minEmployees: eu.exposure.sensitivityEmployees.min,
      centralEmployees: eu.exposure.sensitivityEmployees.central,
      maxEmployees: eu.exposure.sensitivityEmployees.max,
      cases: eu.exposure.sensitivityCases,
    },
    iscoCoverage: occupationsCatalog.counts,
    memberStateRankings,
  };

  // Compute gzipped sizes for every per-territory bundle and enforce <= 80 KB cap
  const territoryGzMap: Record<string, number> = {};
  let maxTerritoryGzBytes = 0;
  let maxTerritorySlug = '';
  for (const t of territories) {
    const jsonBytes = Buffer.from(`${JSON.stringify(t)}\n`, 'utf8');
    const gzLen = zlib.gzipSync(jsonBytes, { level: 9 }).length;
    if (gzLen > MAX_TERRITORY_GZ_BYTES) {
      throw new Error(
        `Territory bundle '${t.slug}.json' exceeds 80 KB gz budget (${gzLen} B > ${MAX_TERRITORY_GZ_BYTES} B)`,
      );
    }
    territoryGzMap[t.slug] = gzLen;
    if (gzLen > maxTerritoryGzBytes) {
      maxTerritoryGzBytes = gzLen;
      maxTerritorySlug = t.slug;
    }
  }

  const exercise = fixedExercise(territories, verifyAndReadCsv);
  const manifest: DataManifest = {
    generatedAt: new Date().toISOString(),
    snapshotDate: '2026-12-22',
    englishChecksPassed: checks.reference_checks_passed,
    countriesCount: members.length,
    verifiedFiles,
    reconciliation: {
      sumIncludedEmployees: sumIncluded,
      euIncludedEmployees: eu.opening.includedEmployees,
      sumExposedEmployees: sumExposed,
      euExposedEmployees: eu.exposure.exposedEmployees,
      sumEuContributionPct: sumContribution,
      spainSharePct: spain.exposure.exposureSharePct,
      spainExposedEmployees: spain.exposure.exposedEmployees,
      spainShareRank: spain.acrossEurope.shareRank!,
      spainCountRank: spain.acrossEurope.countRank!,
      greeceCode: greece.geo,
      qa09TerritoriesVerified: territories.length,
      payGateStatus: eu.payAndProtection.payGate.status,
    },
    bundleSizesGzBytes: {
      maxTerritoryGzBytes,
      maxTerritorySlug,
      territories: territoryGzMap,
    },
    denylistVerifiedClean: true,
  };

  // Strict recursive denylist check across ALL emitted artifacts
  const bannedHits = [
    ...findBannedKeys(territories, 'territories'),
    ...findBannedKeys(euSummary, 'euSummary'),
    ...findBannedKeys(occupationsCatalog, 'occupationsCatalog'),
    ...findBannedKeys(occupationTaskShards, 'occupationTaskShards'),
    ...findBannedKeys(sourcesCatalog, 'sourcesCatalog'),
    ...findBannedKeys(atlasGeometry, 'atlasGeometry'),
    ...findBannedKeys(manifest, 'manifest'),
  ];
  if (bannedHits.length > 0) {
    throw new Error(`Banned simulation columns detected in output: ${bannedHits.join(', ')}`);
  }

  return {
    exercise,
    territories,
    euSummary,
    occupationsCatalog,
    occupationTaskShards,
    sourcesCatalog,
    atlasGeometry,
    manifest,
  };
}

export function renderAtlasEuropeSvg(atlas: AtlasGeometry): string {
  const sortedCodes = Object.keys(atlas.memberStates).sort();
  const defPaths = sortedCodes
    .map((code) => `    <path id="geo-${code}" d="${atlas.memberStates[code]!}" />`)
    .join('\n');
  const allUses = sortedCodes.map((code) => `    <use href="#geo-${code}" />`).join('\n');

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${atlas.viewBox}">`,
    '  <defs>',
    '    <pattern id="engrave" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">',
    '      <path d="M0 0V5" stroke="#7DDEFF" stroke-opacity="0.24" stroke-width="1" />',
    '    </pattern>',
    defPaths,
    '  </defs>',
    '  <g id="atlas-eu-all">',
    allUses,
    '  </g>',
    '</svg>',
    '',
  ].join('\n');
}

export function writeGeneratedData(): DataManifest {
  const {
    exercise,
    territories,
    euSummary,
    occupationsCatalog,
    occupationTaskShards,
    sourcesCatalog,
    atlasGeometry,
    manifest,
  } = buildVerifiedData();

  fs.mkdirSync(TERRITORIES_GENERATED_DIR, { recursive: true });
  fs.mkdirSync(SHARED_GENERATED_DIR, { recursive: true });
  fs.mkdirSync(path.dirname(PUBLIC_ATLAS_SVG_PATH), { recursive: true });

  fs.writeFileSync(path.join(GENERATED_DIR,'fixed.json'),JSON.stringify(exercise)+'\n','utf8');
  for (const t of territories) {
    fs.writeFileSync(
      path.join(TERRITORIES_GENERATED_DIR, `${t.slug}.json`),
      `${JSON.stringify(t)}\n`,
      'utf8',
    );
  }

  fs.writeFileSync(
    path.join(SHARED_GENERATED_DIR, 'occupations.json'),
    `${JSON.stringify(occupationsCatalog)}\n`,
    'utf8',
  );
  // one task file per ISCO major group, fetched only when a reader opens an occupation.
  fs.rmSync(TASKS_GENERATED_DIR, { recursive: true, force: true });
  fs.mkdirSync(TASKS_GENERATED_DIR, { recursive: true });
  for (const shard of occupationTaskShards) {
    fs.writeFileSync(
      path.join(TASKS_GENERATED_DIR, `${shard.major}.json`),
      `${JSON.stringify(shard)}\n`,
      'utf8',
    );
  }
  fs.writeFileSync(
    path.join(SHARED_GENERATED_DIR, 'sources.json'),
    `${JSON.stringify(sourcesCatalog, null, 2)}\n`,
    'utf8',
  );
  fs.writeFileSync(
    path.join(SHARED_GENERATED_DIR, 'atlas-geometry.json'),
    `${JSON.stringify(atlasGeometry)}\n`,
    'utf8',
  );
  fs.writeFileSync(PUBLIC_ATLAS_SVG_PATH, renderAtlasEuropeSvg(atlasGeometry), 'utf8');
  fs.writeFileSync(
    path.join(GENERATED_DIR, 'eu-summary.json'),
    `${JSON.stringify(euSummary, null, 2)}\n`,
    'utf8',
  );
  fs.writeFileSync(
    path.join(GENERATED_DIR, 'manifest.json'),
    `${JSON.stringify(manifest, null, 2)}\n`,
    'utf8',
  );

  return manifest;
}

const isDirectRun =
  process.argv[1] !== undefined &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectRun) {
  const manifest = writeGeneratedData();
  console.log(
    `[data:build] Verified ${manifest.verifiedFiles.length} English/ files (SHA-256 + checks.json).`,
  );
  console.log(
    `[data:build] Totals and breakdowns reconciled across all ${manifest.reconciliation.qa09TerritoriesVerified} territories (EU-27 ${manifest.reconciliation.euExposedEmployees.toFixed(2)} / ${manifest.reconciliation.euIncludedEmployees} = 11.31%; ES ${manifest.reconciliation.spainSharePct.toFixed(2)}% #${manifest.reconciliation.spainShareRank}/#${manifest.reconciliation.spainCountRank}; PayGate=${manifest.reconciliation.payGateStatus}).`,
  );
  console.log(
    `[data:build] Emitted 28 territories/[slug].json (max ${(manifest.bundleSizesGzBytes.maxTerritoryGzBytes / 1024).toFixed(2)} KB gz: ${manifest.bundleSizesGzBytes.maxTerritorySlug}.json), shared/{occupations,sources,atlas-geometry}.json, eu-summary.json, manifest.json (denylist clean).`,
  );
}
