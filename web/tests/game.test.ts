import { describe, expect, it } from 'vitest';
import { BANNED_SIMULATION_KEYS } from '../scripts/build-data';
import { HEADLINES, conclusionFor } from '../src/content/conclusions';
import { exerciseFor } from '../src/lib/fixed';
import { buildGameData } from '../src/lib/game';
import { getEuTerritory, getMemberStates, getTerritoryBySlug } from '../src/lib/territories';

const game = buildGameData();

describe('Walk Europe', () => {
  it('has the 27 member states with the figures of their reports', () => {
    expect(game.D.map((d) => d.slug).sort()).toEqual(
      getMemberStates()
        .map((t) => t.slug)
        .sort(),
    );
    for (const d of game.D) {
      const t = getTerritoryBySlug(d.slug)!;
      expect(d.pct).toBe(t.exposure.exposureSharePct);
      expect(d.people).toBe(Math.round(t.exposure.exposedEmployees));
      expect(d.cov).toBe(t.payAndProtection.shortTermBenefitCoveragePct2025);
      expect(d.line).toBe(HEADLINES[d.slug]);
      expect(d.why.map(([, value]) => value)).toEqual(conclusionFor(t).reasons.map((r) => r.value));
      const exercise = exerciseFor(t);
      game.MORE[d.id]!.x.forEach((pair, i) =>
        pair.forEach((value, j) =>
          expect(value).toBeCloseTo([exercise.rate, exercise.deficit, exercise.debt][i]![j]!, 7),
        ),
      );
    }
    expect(game.EU.pct).toBe(getEuTerritory().exposure.exposureSharePct);
  });

  it('lists 32 exposed occupations whose shares add up in every country', () => {
    expect(game.OCC).toHaveLength(32);
    expect(JSON.stringify(game.OCC)).not.toMatch(/aents|aministrators/);
    for (const { o } of Object.values(game.MORE)) {
      expect(o.reduce((sum, [, share]) => sum + share!, 0)).toBeCloseTo(100, 2);
    }
  });

  it('carries no simulation key and no missing value', () => {
    const json = JSON.stringify(game);
    for (const key of BANNED_SIMULATION_KEYS) expect(json).not.toContain(`"${key}"`);
    expect(json).not.toMatch(/null|NaN/);
  });
});
