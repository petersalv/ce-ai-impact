import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { METHOD_ENTRIES, getSourceRegistry } from '../src/content/project';
import {
  WORKFORCE_2024,
  exposureRange,
  projectVolumes,
  reportModels,
} from '../src/content/project-overview';
import { getAllTerritories, getOccupationsCatalog } from '../src/lib/territories';
import { formatPercent } from '../src/lib/format';

describe('The Project · how the study was built', () => {
  it('ties each volume to the archived edition', () => {
    const v = projectVolumes();
    expect(v.countries).toBe(27);
    expect(v.profiles).toBe(348880);
    expect(v.tasks).toBe(3265);
    expect(v.occupations).toBe(433);
    // Filled cells only: the audit's total also counts the blank ones.
    expect(v.shares).toBeLessThan(v.profiles * WORKFORCE_2024.categories);
  });

  it('covers the eight sections of the report and links to real methods', () => {
    const models = reportModels();
    const ids = new Set(METHOD_ENTRIES.map((m) => m.id));
    expect(models.map((m) => m.number)).toEqual(['01', '02', '03', '04', '05', '06', '07', '08']);
    for (const m of models) for (const id of m.methods) expect(ids.has(id), id).toBe(true);
  });

  it('files every series the stress test needs under a source record', () => {
    const topic = getSourceRegistry().filter((record) => record.topic === 'stress-test');
    expect(topic.flatMap((record) => record.codes)).toEqual(
      expect.arrayContaining(['lfsa_egised', 'spr_net_func', 'SUP', 'une_rt_q']),
    );
    const rows = (file: string) =>
      readFileSync(`../English/data/${file}`, 'utf8')
        .trim()
        .split('\n')
        .slice(1)
        .map((line) => line.split(';')[0]);
    const note = reportModels()[6]!.note!;
    const homes = rows('mortgage-housing-panel.csv');
    const banks = rows('mortgage-bank-panel.csv');
    expect(note).toContain(`${homes.length} yearly changes in ${new Set(homes).size} countries`);
    expect(note).toContain(`${banks.length} in ${new Set(banks).size} countries`);
  });

  it('states the weights the score really uses', () => {
    const score = reportModels()[1]!.formulas[1]!;
    const weights = getOccupationsCatalog().illustrativeOccupations[0]!.components.map((c) => c.weight);
    expect(weights).toHaveLength(4);
    for (const weight of weights) expect(score).toContain(`${weight}%`);
  });

  it('shows how far the EU rate moves with the two assumptions', () => {
    const range = exposureRange();
    expect([range.min, range.central, range.max]).toEqual(['3.27%', '11.31%', '19.05%']);
    expect([range.noProgress, range.mostProgress]).toEqual(['10.72%', '15.10%']);
    expect(range.rows.map((row) => row.cells.map((cell) => cell.rate))).toEqual([
      ['13.45%', '10.72%', '3.27%'],
      ['15.15%', '11.31%', '9.72%'],
      ['19.05%', '15.10%', '11.99%'],
    ]);
    expect(range.cuts).toEqual(['45', '50', '55']);
    expect(range.threshold).toBe('60');
    expect(range.rows.map((row) => row.label)).toEqual(['None', '+7.5%', '+15%']);
    const central = range.rows.flatMap((row) => row.cells).filter((cell) => cell.central);
    expect(central.map((cell) => cell.rate)).toEqual([range.central]);
  });

  it('leaves the results to the report', () => {
    const text = JSON.stringify(reportModels());
    for (const t of getAllTerritories())
      expect(text).not.toContain(formatPercent(t.exposure.exposureSharePct, 2));
  });
});
