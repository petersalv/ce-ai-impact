import { describe, expect, it } from 'vitest';
import { searchOccupations } from '../src/lib/occupation-search';
import { byListOrder } from '../src/lib/occupation-families';
import { getAllTerritories, getEuTerritory, getOccupationsCatalog } from '../src/lib/territories';

const scored = getOccupationsCatalog().unitGroups.filter((g) => g.exposureScore2027 !== null);
const names = (q: string) => searchOccupations(scored, q).map((g) => g.name);

describe('find your occupation', () => {
  it('searches the 433 scored unit groups by word starts, case and accents aside', () => {
    expect(scored).toHaveLength(433);
    expect(names('soft dev')[0]).toBe('Software developers');
    expect(names('SOFTWARE')).toContain('Software developers');
    expect(names('électrician').some((n) => /electricians/i.test(n))).toBe(true);
  });

  it('finds common job words through a one-letter stem and codes by digits', () => {
    expect(names('nurse')[0]).toBe('Nursing professionals');
    expect(names('secretary').some((n) => n.startsWith('Secretaries'))).toBe(true);
    expect(searchOccupations(scored, '2512')[0]!.code).toBe('2512');
    expect(searchOccupations(scored, '25').every((g) => g.code.startsWith('25'))).toBe(true);
  });

  it('leads the list with the highest score that has employees and keeps all 32', () => {
    const employees = new Map(
      getEuTerritory().exposure.byOccupation.map((r) => [r.isco, Math.round(r.exposedEmployees)]),
    );
    const list = scored
      .filter((g) => g.isHighExposure)
      .map((g) => ({
        code: g.code,
        value: g.exposureScore2027!,
        high: true,
        noEmployees: employees.get(g.code) === 0,
      }))
      .sort(byListOrder);
    expect(list).toHaveLength(32);
    expect(list[0]!.code).toBe('2513');
    expect(list.filter((g) => g.noEmployees).map((g) => g.code)).toEqual(['4414']);
    expect(list.at(-1)!.code).toBe('4414');
  });

  it('shows the three misprinted occupation names corrected, also in the reports', () => {
    const name = new Map(getOccupationsCatalog().unitGroups.map((g) => [g.code, g.name]));
    expect(name.get('2522')).toBe('Systems administrators');
    expect(name.get('3331')).toBe('Clearing and forwarding agents');
    expect(name.get('3359')).toBe(
      'Government regulatory associate professionals not elsewhere classified',
    );
    expect(names('administrators')).toContain('Systems administrators');
    expect(JSON.stringify([getAllTerritories(), getOccupationsCatalog()])).not.toMatch(
      /aministr|aents|associatepp/,
    );
  });

  it('returns nothing for an empty or unknown query and caps the list', () => {
    expect(names('')).toEqual([]);
    expect(names('zzzz')).toEqual([]);
    expect(names('workers').length).toBeLessThanOrEqual(8);
  });
});
