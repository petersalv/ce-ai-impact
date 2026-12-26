/**
 * The figures of the game (/game/), projected at build time from the same generated files as the
 * 27 reports. Nothing is typed by hand: the only extra input is the island layout, which carries
 * no data. Served by pages/data/game.json.ts and loaded when the visitor starts.
 */
import layout from '../game/layout.json';
import { conclusionFor } from '../content/conclusions';
import { exerciseFor } from './fixed';
import { EDITION_DISPLAY_DATE } from './site';
import {
  getEuSummary,
  getEuTerritory,
  getOccupationsCatalog,
  getTerritoryBySlug,
} from './territories';
import type { TerritoryBundle } from './types';

type Task = [text: string, exposed: number];
const shards = import.meta.glob<{ default: { groups: Record<string, Task[]> } }>(
  '../data/generated/shared/tasks/*.json',
  { eager: true },
);

const round = (value: number, decimals: number): number => Number(value.toFixed(decimals));
/** Long endings are shortened. The names arrive corrected from lib/territories.ts. */
const cleanName = (name: string): string => name.replace(' not elsewhere classified', ', other');
const cleanActivity = (name: string): string =>
  name.replace('; repair of motor vehicles and motorcycles', '');

const official = (t: TerritoryBundle) => ({
  cov: t.payAndProtection.shortTermBenefitCoveragePct2025,
  un: t.householdsAndFinances.labour.officialRate,
  debt: t.householdsAndFinances.forecastGrossDebtPctGdp2027,
  arr: t.householdsAndFinances.housingArrearsPct2025,
  loan: t.householdsAndFinances.ownersWithLoanPct,
});

export function buildGameData() {
  const occupations = getOccupationsCatalog().unitGroups.filter((group) => group.isHighExposure);
  const tasks = Object.assign(
    {},
    ...Object.values(shards).map((shard) => shard.default.groups),
  ) as Record<string, Task[]>;
  const position = new Map(occupations.map((group, i) => [group.code, i]));
  const MORE: Record<string, { o: number[][]; x: number[][] }> = {};

  const D = getEuSummary().memberStateRankings.map((rank) => {
    const t = getTerritoryBySlug(rank.slug)!;
    const { exposure } = t;
    const byOccupation = [...exposure.byOccupation].sort(
      (a, b) => b.exposedEmployees - a.exposedEmployees,
    );
    const conclusion = conclusionFor(t);
    const exercise = exerciseFor(t);
    MORE[t.geo] = {
      o: byOccupation
        .filter((o) => Math.round(o.exposedEmployees) > 0)
        .map((o) => [
          position.get(o.isco)!,
          round(o.shareOfExposedPct, 5),
          Math.round(o.exposedEmployees),
        ]),
      x: [exercise.rate, exercise.deficit, exercise.debt].map((pair) =>
        pair.slice(0, 2).map((v) => round(v, 8)),
      ),
    };
    return {
      id: t.geo,
      slug: t.slug,
      name: t.name,
      pct: exposure.exposureSharePct,
      people: Math.round(exposure.exposedEmployees),
      emp: exposure.includedEmployees,
      rp: rank.shareRank,
      rn: rank.countRank,
      jobs: byOccupation.slice(0, 4).map((o) => [cleanName(o.name), round(o.shareOfExposedPct, 1)]),
      sec: [...exposure.bySector]
        .filter((s) => !s.missing)
        .sort((a, b) => b.exposedEmployees - a.exposedEmployees)
        .slice(0, 3)
        .map((s) => [cleanActivity(s.activity), round(s.shareOfExposedPct, 1)]),
      ...official(t),
      line: conclusion.headline,
      why: conclusion.reasons.map((reason) => [reason.label, reason.value, reason.text]),
      ...layout[t.geo as keyof typeof layout],
    };
  });

  return {
    DATE: EDITION_DISPLAY_DATE,
    EU: { pct: getEuTerritory().exposure.exposureSharePct, ...official(getEuTerritory()) },
    D,
    OCC: occupations.map((group) => [
      cleanName(group.name),
      tasks[group.code]!.map(([text, exposed]) => [text.trim(), exposed]),
    ]),
    MORE,
  };
}
