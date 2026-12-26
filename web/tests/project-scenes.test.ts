import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { reportModels, projectVolumes } from '../src/content/project-overview';
import { countryPasses, orbitStops } from '../src/content/atlas-orbit';
import { FIELD_DOTS, fieldDot } from '../src/islands/project-scenes';

describe('The Project scenes', () => {
  it('draws one dot for every 10,000 estimated shares', () => {
    expect(FIELD_DOTS).toBe(Math.round(projectVolumes().shares / 10_000));
  });

  it.each([87, 171])('settles into the %i-column grid that CSS paints', (columns) => {
    const rows = FIELD_DOTS / columns;
    expect(Number.isInteger(rows)).toBe(true);
    const css = readFileSync('src/styles/project-essay.css', 'utf8');
    expect(css).toMatch(new RegExp(`--columns: ${columns};\\s+--rows: ${rows};`));
    for (let i = 0; i < FIELD_DOTS; i += 1) {
      const end = fieldDot(i, columns, 1);
      expect(end.settled).toBe(1);
      expect(end.x).toBeCloseTo(((i % columns) + 0.5) / columns);
      expect(end.y).toBeCloseTo((Math.floor(i / columns) + 0.5) / rows);
      expect(fieldDot(i, columns, 0).settled).toBe(0);
    }
  });

  it('has a drawing for every section of the report', () => {
    const glyphs = readFileSync('src/components/project/ModelGlyph.astro', 'utf8');
    for (const { number } of reportModels()) expect(glyphs).toContain(`number === '${number}'`);
  });
});

describe('The opening map of The Project', () => {
  it('passes each of the 27 countries once in a lap', () => {
    const passes = countryPasses();
    expect(new Set(passes.map((pass) => pass.geo)).size).toBe(27);
    for (const { at } of passes) {
      expect(at).toBeGreaterThanOrEqual(0);
      expect(at).toBeLessThanOrEqual(1);
    }
  });

  it('keeps one speed and closes the lap where it began', () => {
    const stops = orbitStops(60);
    const steps = stops
      .slice(1)
      .map((stop, i) => Math.hypot(stop.x - stops[i]!.x, stop.y - stops[i]!.y));
    expect(Math.max(...steps) / Math.min(...steps)).toBeLessThan(1.2);
    expect(stops.at(-1)!.x).toBeCloseTo(stops[0]!.x);
    expect(stops.at(-1)!.y).toBeCloseTo(stops[0]!.y);
  });
});
