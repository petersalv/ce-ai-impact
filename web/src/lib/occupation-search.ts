import { normaliseSearchText } from './search-text';

/**
 * "Find your occupation" in 03A. Matches a job name against
 * the 433 scored ISCO-08 unit groups by word starts, so "soft dev" finds
 * Software developers and "nurse" finds Nursing professionals. Digits match
 * the ISCO code. The names are the official ones; a few everyday words that
 * appear in none of them lead to their unit group.
 */
export interface OccupationEntry {
  code: string;
  name: string;
}

// A light stem for one trailing letter: nurse → nurs(ing), secretary → secretar(ies).
const stem = (word: string): string => (word.length >= 5 ? word.slice(0, -1) : word);

/** Everyday job words, singular or plural, that no official name contains. */
const EVERYDAY: Record<string, readonly string[]> = {
  nurse: ['2221', '3221'],
  doctor: ['2211', '2212'],
  firefighter: ['5411'],
  'social worker': ['2635'],
  professor: ['2310'],
  lecturer: ['2310'],
  solicitor: ['2611'],
  nanny: ['5311'],
  nannies: ['5311'],
  'call centre': ['4222', '5244'],
  warehouse: ['4321', '9333'],
  'web designer': ['2166', '2513'],
};

export function searchOccupations<T extends OccupationEntry>(
  entries: readonly T[],
  query: string,
  limit = 8,
): T[] {
  const q = normaliseSearchText(query);
  if (!q) return [];
  const words = q.split(' ');
  const everyday =
    q.length >= 3
      ? Object.entries(EVERYDAY).flatMap(([word, codes]) =>
          word.startsWith(q) || q === `${word}s` ? codes : [],
        )
      : [];
  const hits: { entry: T; rank: number }[] = [];
  for (const entry of entries) {
    let rank = -1;
    if (/^\d+$/.test(q)) {
      if (entry.code.startsWith(q)) rank = 0;
    } else {
      const name = normaliseSearchText(entry.name);
      const parts = name.split(' ');
      if (name.startsWith(q)) rank = 0;
      else if (words.every((w) => parts.some((p) => p.startsWith(stem(w))))) rank = 1;
      else if (everyday.includes(entry.code)) rank = 1;
      else if (name.includes(q)) rank = 2;
    }
    if (rank >= 0) hits.push({ entry, rank });
  }
  hits.sort(
    (a, b) =>
      a.rank - b.rank ||
      a.entry.name.length - b.entry.name.length ||
      a.entry.name.localeCompare(b.entry.name, 'en-GB'),
  );
  return hits.slice(0, limit).map((h) => h.entry);
}
