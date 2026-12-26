/**
 * 9.6 · One note per figure. Every evidence figure gets a stable number (its
 * place in EVIDENCE_FIGURE_IDS, which follows the chapters), a one-line source
 * credit and an entry in the closing "Notes and sources" section. Caveats
 * shared by several figures are listed once there under a letter.
 */
import {
  EVIDENCE_FIGURE_IDS,
  type EvidenceCatalog,
  type EvidenceFigure,
  type EvidenceFigureId,
} from './evidence';
import { placeName } from './format';
import { getMemberStates } from './territories';
import type { TerritoryBundle } from './types';

export function noteNumber(figure: EvidenceFigureId): number {
  return EVIDENCE_FIGURE_IDS.indexOf(figure) + 1;
}

export function noteId(figure: EvidenceFigureId): string {
  return `note-${noteNumber(figure)}`;
}

const AGENCY_ALIASES: Record<string, string> = {
  'ILO / NASK': 'ILO/NASK',
  'ILO and NASK': 'ILO/NASK',
};

/** Publishers named in a figure's official links, short and deduplicated. */
export function sourceAgencies(fig: EvidenceFigure): string[] {
  const names = fig.sources.officialLinks.map((l) => AGENCY_ALIASES[l.agency] ?? l.agency);
  const unique = [...new Set(names)];
  // ILO alone is the code list behind ILO/NASK; one name is enough.
  return unique.includes('ILO/NASK') ? unique.filter((n) => n !== 'ILO') : unique;
}

export function sourceLine(fig: EvidenceFigure): string {
  const agencies = sourceAgencies(fig);
  return agencies.length ? `Source: ${agencies.join(', ')}` : 'Source: AI & Work in Europe';
}

type Caveat = EvidenceFigure['overview']['caveats'][number];
const caveatKey = (c: Caveat) => `${c.label}\u0000${c.detail}`;

export interface NoteEntry {
  number: number;
  id: string;
  fig: EvidenceFigure;
  own: Caveat[];
  shared: string[];
}

export interface NoteGroup {
  label: string;
  anchor: string;
  notes: NoteEntry[];
}

export interface NotesModel {
  shared: Array<{ key: string; caveat: Caveat }>;
  groups: NoteGroup[];
}

const CHAPTERS: Array<{ label: string; anchor: string; figures: EvidenceFigureId[] }> = [
  { label: '01 · Businesses', anchor: '#businesses', figures: ['opening-economy'] },
  {
    label: '02 · People & tasks',
    anchor: '#people-tasks',
    figures: ['industry-mix', 'task-scores'],
  },
  { label: '03 · Exposure', anchor: '#exposure', figures: ['occupation-scores', 'national-share'] },
  {
    label: '04 · Across Europe',
    anchor: '#across-europe',
    figures: ['dual-rank', 'eu-contribution', 'sectoral-gap'],
  },
];

/** Chapters 05 and 06 take the remaining (context) figures in catalogue order. */
function chapterFor(id: EvidenceFigureId): { label: string; anchor: string } {
  if(id==='one-year') return {label:'07 · Economic impact',anchor:'#impact'};
  const hit = CHAPTERS.find((c) => c.figures.includes(id));
  if (hit) return hit;
  return id.startsWith('housing') || id === 'public-finances'
    ? { label: '06 · Households & public finances', anchor: '#households-finances' }
    : { label: '05 · Pay & protection', anchor: '#pay-protection' };
}

export function buildNotes(catalog: EvidenceCatalog): NotesModel {
  const figures = EVIDENCE_FIGURE_IDS.map((id) => catalog.figures[id]);
  const counts = new Map<string, number>();
  for (const fig of figures)
    for (const key of new Set(fig.overview.caveats.map(caveatKey)))
      counts.set(key, (counts.get(key) ?? 0) + 1);

  const shared: NotesModel['shared'] = [];
  const letterFor = new Map<string, string>();
  for (const fig of figures)
    for (const caveat of fig.overview.caveats) {
      const key = caveatKey(caveat);
      if ((counts.get(key) ?? 0) < 2 || letterFor.has(key)) continue;
      const letter = String.fromCharCode(65 + shared.length);
      letterFor.set(key, letter);
      shared.push({ key: letter, caveat });
    }

  const groups: NoteGroup[] = [];
  for (const fig of figures) {
    const chapter = chapterFor(fig.id);
    let group = groups.find((g) => g.label === chapter.label);
    if (!group) groups.push((group = { ...chapter, notes: [] }));
    const seen = new Set<string>();
    const own: Caveat[] = [];
    const sharedKeys: string[] = [];
    for (const caveat of fig.overview.caveats) {
      const key = caveatKey(caveat);
      if (seen.has(key)) continue;
      seen.add(key);
      const letter = letterFor.get(key);
      if (letter) sharedKeys.push(letter);
      else own.push(caveat);
    }
    group.notes.push({
      number: noteNumber(fig.id),
      id: noteId(fig.id),
      fig,
      own,
      shared: sharedKeys,
    });
  }
  return { shared, groups };
}

/**
 * Short form of the partial-coverage note for the EU-27 page: it names the
 * member states beside the rate; the sectors and counts live in the notes.
 */
export function partialCoverageLine(territory: TerritoryBundle): string | null {
  if (!territory.opening.excludedSectors) return null;
  if (!territory.isEu) return `Excludes ${territory.opening.excludedSectors}.`;
  const names = getMemberStates()
    .filter((m) => m.opening.excludedSectors)
    .map((m) => placeName(m.name))
    .sort((a, b) => a.localeCompare(b, 'en-GB'));
  const list =
    names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : (names[0] ?? '');
  return `Partial coverage in ${list}.`;
}
