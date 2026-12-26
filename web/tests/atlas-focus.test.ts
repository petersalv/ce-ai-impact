import { describe, expect, it } from 'vitest';
import { atlasRing, RING_MAX, RING_MIN } from '../src/lib/atlas-focus';
import { getAtlasGeometry } from '../src/lib/territories';

const states = getAtlasGeometry().memberStates;

describe('atlas focus ring', () => {
  it('places one ring for each of the 27 member states inside the map', () => {
    const codes = Object.keys(states);
    expect(codes).toHaveLength(27);
    for (const code of codes) {
      const { cx, cy, r } = atlasRing(states[code]!);
      expect(r).toBeGreaterThanOrEqual(RING_MIN);
      expect(r).toBeLessThanOrEqual(RING_MAX);
      expect(cx - r).toBeGreaterThanOrEqual(0);
      expect(cx + r).toBeLessThanOrEqual(560);
      expect(cy - r).toBeGreaterThanOrEqual(0);
      expect(cy + r).toBeLessThanOrEqual(524);
    }
  });

  it('centres the ring on the main land mass and keeps tiny states findable', () => {
    const es = atlasRing(states.ES!);
    // Mainland Spain spans x 55–175 and y 342–447 in atlas units.
    expect(es.cx).toBeGreaterThan(55);
    expect(es.cx).toBeLessThan(175);
    expect(es.cy).toBeGreaterThan(342);
    expect(es.cy).toBeLessThan(447);
    expect(es.r).toBe(RING_MAX);
    expect(atlasRing(states.LU!).r).toBe(RING_MIN);
    expect(atlasRing(states.MT!).r).toBe(RING_MIN);
  });
});
