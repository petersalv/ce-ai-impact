/**
 * Case-, accent-, code-, and endonym-insensitive territory search for TerritoryPicker.
 * Handles Eurostat Greece code EL (aliasing GR -> EL) and EU-27 pinned-first ordering.
 */

export interface TerritorySearchItem {
  geo: string;
  slug: string;
  name: string;
  isEu: boolean;
  exposureSharePct: number;
}

const ENDONYMS_AND_ALIASES: Readonly<Record<string, readonly string[]>> = {
  EU27_2020: ['eu', 'eu27', 'eu-27', 'european union', 'europe', 'union europea', 'ue'],
  AT: ['osterreich', 'österreich', 'austria'],
  BE: ['belgie', 'belgië', 'belgique', 'belgien', 'belgium'],
  BG: ['българия', 'balgariya', 'bulgaria'],
  CY: ['κυπρος', 'κύπρος', 'kypros', 'kibris', 'cyprus'],
  CZ: ['cesko', 'česko', 'ceska republika', 'česká republika', 'czech republic', 'czechia'],
  DE: ['deutschland', 'germany', 'alemania'],
  DK: ['danmark', 'denmark', 'dinamarca'],
  EE: ['eesti', 'estonia'],
  EL: ['gr', 'gre', 'greece', 'ελλαδα', 'ελλάδα', 'ελλας', 'ελλάς', 'ellada', 'ellas', 'grecia'],
  ES: ['espana', 'españa', 'spain'],
  FI: ['suomi', 'finland', 'finlandia'],
  FR: ['france', 'francia'],
  HR: ['hrvatska', 'croatia', 'croacia'],
  HU: ['magyarorszag', 'magyarország', 'hungary', 'hungria'],
  IE: ['eire', 'éire', 'ireland', 'irlanda'],
  IT: ['italia', 'italy'],
  LT: ['lietuva', 'lithuania', 'lituania'],
  LU: ['letzebuerg', 'lëtzebuerg', 'luxembourg', 'luxemburg', 'luxemburgo'],
  LV: ['latvija', 'latvia', 'letonia'],
  MT: ['malta'],
  NL: ['nederland', 'holland', 'netherlands', 'the netherlands', 'paises bajos'],
  PL: ['polska', 'poland', 'polonia'],
  PT: ['portugal'],
  RO: ['romania', 'românia', 'rumania'],
  SE: ['sverige', 'sweden', 'suecia'],
  SI: ['slovenija', 'slovenia', 'eslovenia'],
  SK: ['slovensko', 'slovakia', 'eslovaquia'],
};

/**
 * Normalises text for case- and diacritic-insensitive search across Latin & Greek scripts.
 */
export function normalizeSearchQuery(input: string): string {
  return input
    .trim()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}

export function getSearchTokensForTerritory(item: Pick<TerritorySearchItem, 'geo' | 'slug' | 'name'>): string[] {
  const aliases = ENDONYMS_AND_ALIASES[item.geo] ?? [];
  const rawTokens = [item.geo, item.slug, item.name, ...aliases];
  return [...new Set(rawTokens.map((t) => normalizeSearchQuery(t)))];
}

/**
 * The one match rule, shared by the picker in the browser and by `filterTerritories`, so the
 * tests cover the code that runs. `norm` comes from `normalizeSearchQuery`; an empty query
 * matches everything and `gr` matches Greece only (Eurostat code EL).
 */
export function matchesTerritoryQuery(
  tokens: readonly string[],
  geo: string,
  norm: string,
): boolean {
  if (!norm) return true;
  if (norm === 'gr') return geo === 'EL';
  return tokens.some((token) => token.includes(norm));
}

export function filterTerritories<T extends TerritorySearchItem>(
  items: readonly T[],
  query: string,
): T[] {
  const euFirst = [...items].sort((a, b) => {
    if (a.isEu && !b.isEu) return -1;
    if (!a.isEu && b.isEu) return 1;
    return a.name.localeCompare(b.name, 'en-GB');
  });

  const norm = normalizeSearchQuery(query);
  return euFirst.filter((item) =>
    matchesTerritoryQuery(getSearchTokensForTerritory(item), item.geo, norm),
  );
}
