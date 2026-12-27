/**
 * 03A · The nine ISCO-08 major groups with scored occupations, in plain words.
 * The first four are the only ones with occupations above 60, and carry the
 * same names as the wheel in "Inside the estimate" (ExposureMix.astro).
 */
export const OCCUPATION_FAMILIES = [
  ['4', 'Clerical support'],
  ['2', 'Professionals'],
  ['3', 'Technicians and associates'],
  ['5', 'Service and sales'],
  ['1', 'Managers'],
  ['8', 'Machines and driving'],
  ['7', 'Craft and trades'],
  ['9', 'Elementary work'],
  ['6', 'Farming and fishing'],
] as const;

/** The family of an ISCO-08 code is its first digit. */
export const familyOf = (code: string): string => code.charAt(0);

/**
 * Order of the list under the chart: by score, highest first. An occupation above the line
 * with no employees in the EU estimate comes after the others above it, so it never leads.
 */
export const byListOrder = (
  a: { value: number; high: boolean; noEmployees: boolean },
  b: { value: number; high: boolean; noEmployees: boolean },
): number =>
  Number(b.high) - Number(a.high) ||
  Number(a.noEmployees) - Number(b.noEmployees) ||
  b.value - a.value;

/** Rows shown before "Show all", and in a window wide and tall enough for more. */
export const FAMILY_ROWS = 3;
export const FAMILY_ROWS_TALL = 5;

/** First row of the short list: keep it still while it already shows the chosen row. */
export function windowStart(
  length: number,
  chosen: number,
  current: number,
  rows = FAMILY_ROWS,
): number {
  const last = Math.max(0, length - rows);
  const start = Math.min(Math.max(0, current), last);
  if (chosen < 0 || (chosen >= start && chosen < start + rows)) return start;
  return Math.min(last, Math.max(0, chosen - 1));
}

/** Familiar jobs offered as one-tap examples, on both sides of the line. */
export const TRY_FIRST = [
  ['2221', 'Nurses'],
  ['2642', 'Journalists'],
  ['8332', 'Truck drivers'],
  ['2643', 'Translators'],
  ['5120', 'Cooks'],
] as const;
