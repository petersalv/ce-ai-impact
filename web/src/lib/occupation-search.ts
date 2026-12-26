import { normaliseSearchText } from './search-text';

/**
 * "Find your occupation" in 03A. Matches a job name against
 * the 433 scored ISCO-08 unit groups by word starts, so "soft dev" finds
 * Software developers and "nurse" finds Nursing professionals. Digits match
 * the ISCO code. No synonyms: the names are the official ones.
 */
export interface OccupationEntry {
  code: string;
  name: string;
}

// A light stem for one trailing letter: nurse → nurs(ing), secretary → secretar(ies).
const stem = (word: string): string => (word.length >= 5 ? word.slice(0, -1) : word);

export function searchOccupations<T extends OccupationEntry>(
  entries: readonly T[],
  query: string,
  limit = 8,
): T[] {
  const q = normaliseSearchText(query);
  if (!q) return [];
  const words = q.split(' ');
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
