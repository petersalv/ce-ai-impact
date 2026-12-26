import type { IscoUnitGroupRecord, TerritoryBundle } from './types';

const sectorLabels: Record<string, string> = {
  B: 'Mining and quarrying',
  C: 'Manufacturing',
  D: 'Energy',
  E: 'Water and waste',
  F: 'Construction',
  G: 'Wholesale and retail',
  H: 'Transport and storage',
  I: 'Hotels and food services',
  J: 'Information and communication',
  K: 'Finance and insurance',
  L: 'Real estate',
  M: 'Professional services',
  N: 'Administrative services',
  P: 'Education',
  Q: 'Health and social work',
  R: 'Arts and recreation',
  S: 'Other services',
};
export const sectorLabel = (nace: string) => sectorLabels[nace] ?? nace;

/** Sector names inside a sentence. */
const sectorPhrases: Record<string, string> = {
  I: 'accommodation and food services',
};
export const sectorPhrase = (nace: string) =>
  sectorPhrases[nace] ?? sectorLabel(nace).toLowerCase();

/** Sectors with both counts, each with its share of firms and of people employed. */
export function sectorShares(t: TerritoryBundle) {
  return t.businesses.sections.flatMap((r) =>
    r.shareOfEnterprisesPct === null || r.shareOfPeopleEmployedPct === null
      ? []
      : [
          {
            ...r,
            label: sectorLabel(r.nace),
            firm: r.shareOfEnterprisesPct,
            people: r.shareOfPeopleEmployedPct,
            change: r.shareOfPeopleEmployedPct - r.shareOfEnterprisesPct,
          },
        ],
  );
}

export const SECTORS_SHOWN = 5;

/**
 * Chapter 01: the largest sectors by each measure, and the sector whose share
 * of people employed exceeds its share of firms by most, with its place in both.
 */
export function compareSectors(t: TerritoryBundle) {
  const values = sectorShares(t);
  const byFirms = [...values].sort((a, b) => b.firm - a.firm);
  const byPeople = [...values].sort((a, b) => b.people - a.people);
  const highlight = [...values].sort((a, b) => b.change - a.change)[0]!;
  return {
    firms: byFirms.slice(0, SECTORS_SHOWN),
    people: byPeople.slice(0, SECTORS_SHOWN),
    highlight,
    firmRank: byFirms.indexOf(highlight) + 1,
    peopleRank: byPeople.indexOf(highlight) + 1,
  };
}

export function occupationMix(t: TerritoryBundle) {
  const { sectorMix, sectorUnclassified } = t.peopleAndTasks;
  return [
    ...sectorMix.slice(0, 3),
    {
      code: 'other',
      name: 'Other identified occupations',
      share: sectorMix.slice(3).reduce((sum, g) => sum + g.share, 0),
    },
    { code: 'unknown', name: 'Unclassified', share: sectorUnclassified },
  ];
}

/** Preserve the horizontal score exactly. Pack only the vertical dimension. */
export function scoreLayout(groups: IscoUnitGroupRecord[]) {
  const lanes: number[] = [];
  const dots = groups
    .flatMap((g) => (g.exposureScore2027 === null ? [] : [{ ...g, score: g.exposureScore2027 }]))
    .sort((a, b) => a.score - b.score || a.code.localeCompare(b.code))
    .map((g) => {
      const x = g.score * 3.4;
      let lane = lanes.findIndex((prev) => x - prev >= 5.6);
      if (lane === -1) lane = lanes.length;
      lanes[lane] = x;
      return { ...g, x, y: (lane % 2 === 0 ? 1 : -1) * Math.ceil(lane / 2) * 5.6 };
    });
  return { dots, half: Math.ceil(lanes.length / 2) * 5.6 + 7 };
}

export function fieldCount(pct: number) {
  return Math.round(Math.max(0, Math.min(100, pct)) * 100);
}
