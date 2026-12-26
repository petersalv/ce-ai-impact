import { describe, expect, it } from 'vitest';
import { EVIDENCE_FIGURE_IDS, buildEvidenceCatalog } from '../src/lib/evidence.ts';
import { buildNotes, noteNumber, partialCoverageLine, sourceLine } from '../src/lib/notes.ts';
import {
  getAllTerritories,
  getEuSummary,
  getOccupationsCatalog,
  getSourcesCatalog,
  getTerritoryBySlug,
} from '../src/lib/territories.ts';

const catalogFor = (slug: string) =>
  buildEvidenceCatalog(
    getTerritoryBySlug(slug)!,
    getEuSummary(),
    getSourcesCatalog(),
    getOccupationsCatalog(),
  );

describe('Notes and sources (9.6)', () => {
  it('numbers the 14 figures in chapter order and keeps every caveat', () => {
    expect(EVIDENCE_FIGURE_IDS.map(noteNumber)).toEqual(EVIDENCE_FIGURE_IDS.map((_, i) => i + 1));
    for (const territory of getAllTerritories()) {
      const catalog = catalogFor(territory.slug);
      const { shared, groups } = buildNotes(catalog);
      const notes = groups.flatMap((g) => g.notes);
      expect(notes.map((n) => n.number)).toEqual(notes.map((_, i) => i + 1));
      const letters = new Map(shared.map((s) => [s.key, s.caveat]));
      for (const note of notes) {
        const shown = [...note.own, ...note.shared.map((key) => letters.get(key)!)];
        const expected = note.fig.overview.caveats;
        for (const caveat of expected) expect(shown).toContainEqual(caveat);
      }
    }
  });

  it('lists an exception shared by several figures once, under a letter', () => {
    const { shared } = buildNotes(catalogFor('eu-27'));
    expect(shared[0]?.key).toBe('A');
    expect(shared[0]?.caveat.detail).toContain('740,798');
  });

  it('keeps the missing sectors in the EU-27 note and beside the rate at home', () => {
    expect(partialCoverageLine(getTerritoryBySlug('eu-27')!)).toBeNull();
    const { shared, groups } = buildNotes(catalogFor('eu-27'));
    const rate = groups.flatMap((g) => g.notes).find((n) => n.fig.id === 'national-share')!;
    const details = [
      ...rate.own,
      ...shared.filter((s) => rate.shared.includes(s.key)).map((s) => s.caveat),
    ].map((c) => c.detail);
    expect(details.join(' ')).toContain('Ireland (B, D) · Portugal (B, C)');
    expect(partialCoverageLine(getTerritoryBySlug('pt')!)).toContain('mining and manufacturing');
    expect(partialCoverageLine(getTerritoryBySlug('es')!)).toBeNull();
  });

  it('credits short publisher names on one line', () => {
    const { figures } = catalogFor('eu-27');
    expect(sourceLine(figures['national-share'])).toBe(
      'Source: Eurostat, ILO/NASK, Microsoft Research',
    );
    expect(sourceLine(figures['task-scores'])).toBe(
      'Source: ILO/NASK, Microsoft Research, Anthropic',
    );
  });
});
