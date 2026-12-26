import { scaleLinear } from 'd3-scale';
import { formatCompactCount, formatOrdinal, formatPercent } from './format';
import { sectorLabel } from './story';
import type { DivergenceBand, EuSummary, TerritoryBundle, TerritoryRankEntry } from './types';

export interface DivergingBandMeta {
  id: DivergenceBand;
  label: string;
  shortLabel: string;
  greyscaleCue: string;
}

/**
 * Fixed upper-inclusive diverging cuts vs EU-27:
 * <= -1.5 pp | -1.5 to -0.5 pp | -0.5 to +0.5 pp | +0.5 to +1.5 pp | > +1.5 pp
 */
export const CH04_DIVERGING_LEGEND: readonly DivergingBandMeta[] = [
  {
    id: 'far-below',
    label: '≤ −1.5 pp below EU-27',
    shortLabel: '≤ −1.5 pp',
    greyscaleCue: 'Diagonal hatch (dark)',
  },
  {
    id: 'below',
    label: '−1.5 to −0.5 pp',
    shortLabel: '−1.5 to −0.5',
    greyscaleCue: 'Fine hatch (mid-dark)',
  },
  {
    id: 'near-eu',
    label: '−0.5 to +0.5 pp (near EU)',
    shortLabel: '±0.5 pp',
    greyscaleCue: 'Neutral slate',
  },
  {
    id: 'above',
    label: '+0.5 to +1.5 pp',
    shortLabel: '+0.5 to +1.5',
    greyscaleCue: 'Light ice fill',
  },
  {
    id: 'far-above',
    label: '> +1.5 pp above EU-27',
    shortLabel: '> +1.5 pp',
    greyscaleCue: 'Bright highlight fill',
  },
] as const;

export function classifyCh04Band(gapPp: number): DivergenceBand {
  if (gapPp <= -1.5) return 'far-below';
  if (gapPp <= -0.5) return 'below';
  if (gapPp <= 0.5) return 'near-eu';
  if (gapPp <= 1.5) return 'above';
  return 'far-above';
}

export interface SlopegraphWire {
  geo: string;
  slug: string;
  name: string;
  shareRank: number;
  countRank: number;
  contributionRank: number;
  exposureSharePct: number;
  exposedEmployees: number;
  euContributionPct: number;
  euGapPp: number;
  divergenceBand: DivergenceBand;
  missingSections: string | null;
  isSameShareAndCountRank: boolean;
  isNearEuBenchmark: boolean;
  isActive: boolean;
  /** The selected country, or Germany, France and Italy on the EU route. */
  isFocus: boolean;
  yLeft: number;
  yRight: number;
  pathD: string;
  leftLabel: string;
  rightCountLabel: string;
  rightShareLabel: string;
}

export interface SlopegraphModel {
  viewBox: string;
  xLeft: number;
  xRight: number;
  wires: SlopegraphWire[];
  allRankedByShare: TerritoryRankEntry[];
  topFiveByCount: TerritoryRankEntry[];
  topFiveByShare: TerritoryRankEntry[];
  activeEntry: TerritoryRankEntry | null;
  topThreeCodes: string[];
  topThreeContributionPct: number;
  hasIdenticalCountAndContributionOrder: boolean;
}

export const SLOPEGRAPH_VIEWBOX = '-40 0 560 460';
export const SLOPEGRAPH_X_LEFT = 128;
export const SLOPEGRAPH_X_RIGHT = 352;

export function buildSlopegraphModel(euSummary: EuSummary, activeGeo: string): SlopegraphModel {
  const rankings = [...euSummary.memberStateRankings].sort((a, b) => a.shareRank - b.shareRank);
  const yScale = scaleLinear().domain([1, 27]).range([24, 440]);
  const cx1 = 232;
  const cx2 = 248;

  const focusCodes = rankings.some((entry) => entry.geo === activeGeo)
    ? [activeGeo]
    : euSummary.headline.topThreeCodes;

  const hasIdenticalCountAndContributionOrder = rankings.every(
    (entry) => entry.countRank === entry.contributionRank,
  );

  const unsortedWires: SlopegraphWire[] = rankings.map((entry) => {
    const yLeft = Number(yScale(entry.shareRank).toFixed(2));
    const yRight = Number(yScale(entry.countRank).toFixed(2));
    const pathD = `M${SLOPEGRAPH_X_LEFT} ${yLeft}C${cx1} ${yLeft} ${cx2} ${yRight} ${SLOPEGRAPH_X_RIGHT} ${yRight}`;
    return {
      ...entry,
      isActive: entry.geo === activeGeo,
      isFocus: focusCodes.includes(entry.geo),
      yLeft,
      yRight,
      pathD,
      leftLabel: `${entry.shareRank}. ${entry.name} ${formatPercent(entry.exposureSharePct, 2)}`,
      rightCountLabel: `${entry.countRank}. ${entry.name} ${formatCompactCount(entry.exposedEmployees)}`,
      rightShareLabel: `${entry.contributionRank}. ${entry.name} ${formatPercent(entry.euContributionPct, 2)}`,
    };
  });

  // Paint focus wires last so they sit cleanly on top of peer wires
  const wires = [...unsortedWires].sort((a, b) => Number(a.isFocus) - Number(b.isFocus));

  const topFiveByCount = [...rankings].sort((a, b) => a.countRank - b.countRank).slice(0, 5);
  const topFiveByShare = rankings.slice(0, 5);
  const activeEntry = rankings.find((r) => r.geo === activeGeo) ?? null;

  return {
    viewBox: SLOPEGRAPH_VIEWBOX,
    xLeft: SLOPEGRAPH_X_LEFT,
    xRight: SLOPEGRAPH_X_RIGHT,
    wires,
    allRankedByShare: rankings,
    topFiveByCount,
    topFiveByShare,
    activeEntry,
    topThreeCodes: euSummary.headline.topThreeCodes,
    topThreeContributionPct: euSummary.headline.topThreeContributionPct,
    hasIdenticalCountAndContributionOrder,
  };
}

/**
 * Compact layout of the same two rankings for widths below 768 px. Only the
 * focus countries carry labels; the full list stays in the ranking table.
 * The shape is landscape because the held scene limits the height to about
 * 210 px on a phone: a taller drawing would shrink and leave empty margins.
 */
export const COMPACT_SLOPE = {
  viewBox: '0 0 360 220',
  xLeft: 90,
  xRight: 270,
  yTop: 30,
  yBottom: 206,
} as const;

/**
 * Move one-line labels apart until each has `gap` units, keeping their order
 * and staying as close as possible to their dots, never above `min`.
 */
export function spreadLabels(ys: readonly number[], gap: number, min: number): number[] {
  const order = ys.map((y, i) => ({ y, i })).sort((a, b) => a.y - b.y);
  const groups: { size: number; centre: number }[] = [];
  const top = (g: { size: number; centre: number }) => g.centre - ((g.size - 1) * gap) / 2;
  for (const { y } of order) {
    let group = { size: 1, centre: Math.max(y, min) };
    let prev = groups.at(-1);
    while (prev && top(group) - (top(prev) + (prev.size - 1) * gap) < gap) {
      groups.pop();
      const size = prev.size + group.size;
      const centre = (prev.centre * prev.size + group.centre * group.size) / size;
      group = { size, centre: Math.max(centre, min + ((size - 1) * gap) / 2) };
      prev = groups.at(-1);
    }
    groups.push(group);
  }
  const placed = groups.flatMap((g) => Array.from({ length: g.size }, (_, k) => top(g) + k * gap));
  const result: number[] = [];
  order.forEach(({ i }, k) => (result[i] = Number(placed[k]!.toFixed(2))));
  return result;
}

export interface CompactSlopeWire {
  geo: string;
  shareRank: number;
  countRank: number;
  isFocus: boolean;
  yLeft: number;
  yRight: number;
  pathD: string;
}

export function buildCompactSlopeWires(model: SlopegraphModel): CompactSlopeWire[] {
  const { xLeft, xRight, yTop, yBottom } = COMPACT_SLOPE;
  const y = scaleLinear().domain([1, 27]).range([yTop, yBottom]);
  const mid = (xLeft + xRight) / 2;
  return model.wires.map((w) => {
    const yLeft = Number(y(w.shareRank).toFixed(2));
    const yRight = Number(y(w.countRank).toFixed(2));
    return {
      geo: w.geo,
      shareRank: w.shareRank,
      countRank: w.countRank,
      isFocus: w.isFocus,
      yLeft,
      yRight,
      pathD: `M${xLeft} ${yLeft}C${mid - 6} ${yLeft} ${mid + 6} ${yRight} ${xRight} ${yRight}`,
    };
  });
}

/** The largest closed ring of an atlas path: the country's main land mass. */
export function largestRing(path: string): [number, number][] {
  const rings = (path.match(/M[^MZ]+Z?/g) ?? []).map((ring) =>
    ring
      .replace(/[MZ]/g, ' ')
      .trim()
      .split(/[\s]+/)
      .map((pair) => pair.split(',').map(Number) as [number, number])
      .filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y)),
  );
  const area = (ring: [number, number][]): number =>
    Math.abs(
      ring.reduce((sum, [x, y], i) => {
        const [u, v] = ring[(i + 1) % ring.length]!;
        return sum + x * v - y * u;
      }, 0),
    ) / 2;
  const ring = rings.filter((r) => r.length >= 3).sort((a, b) => area(b) - area(a))[0];
  if (!ring) throw new Error('Atlas geometry has no ring');
  return ring;
}

/**
 * A point inside a country's largest land mass, in atlas coordinates
 * (viewBox 0 0 560 524). The atlas stores straight-edged rings
 * ("M x,y x,y … Z"). Take the largest ring, cut it at its mid-height and
 * use the centre of the widest interior span, so island states and curved
 * coastlines never put the dot at sea, as a bounding-box centre can.
 */
export function atlasAnchor(path: string): [number, number] {
  const ring = largestRing(path);
  const ys = ring.map(([, y]) => y);
  // Offset by a hair so the cut never runs exactly through a vertex.
  const y = (Math.min(...ys) + Math.max(...ys)) / 2 + 1e-6;
  const cuts: number[] = [];
  ring.forEach(([x1, y1], i) => {
    const [x2, y2] = ring[(i + 1) % ring.length]!;
    if (y1 > y !== y2 > y) cuts.push(x1 + ((x2 - x1) * (y - y1)) / (y2 - y1));
  });
  cuts.sort((a, b) => a - b);
  let best = -1;
  let x = Number.NaN;
  for (let i = 1; i < cuts.length; i += 2) {
    const span = cuts[i]! - cuts[i - 1]!;
    if (span > best) {
      best = span;
      x = (cuts[i]! + cuts[i - 1]!) / 2;
    }
  }
  if (!Number.isFinite(x)) throw new Error('Cannot place a country on the atlas');
  return [Number(x.toFixed(2)), Number(y.toFixed(2))];
}

export interface AtlasFit {
  /** SVG transform that draws the atlas (0 0 560 524) inside the box. */
  transform: string;
  point: (p: [number, number]) => [number, number];
}

/** Fit the atlas into a box of a chart, centred and without distortion. */
export function fitAtlas(box: { x: number; y: number; width: number; height: number }): AtlasFit {
  const scale = Math.min(box.width / 560, box.height / 524);
  const dx = box.x + (box.width - 560 * scale) / 2;
  const dy = box.y + (box.height - 524 * scale) / 2;
  const r = (n: number) => Number(n.toFixed(2));
  return {
    transform: `translate(${r(dx)} ${r(dy)}) scale(${r(scale * 1000) / 1000})`,
    point: ([x, y]) => [r(dx + x * scale), r(dy + y * scale)],
  };
}

export interface SectorShareRow {
  code: string;
  label: string;
  value: number;
  formattedValue: string;
  barWidthPct: number;
  isOther: boolean;
}

/** EU-27 report: the three sectors with most exposed employees, then the rest. */
export function buildEuSectorShares(territory: TerritoryBundle): SectorShareRow[] {
  const sorted = [...territory.exposure.bySector].sort(
    (a, b) => b.shareOfExposedPct - a.shareOfExposedPct,
  );
  const rows = [
    ...sorted.slice(0, 3).map((s) => ({
      code: s.nace,
      label: sectorLabel(s.nace),
      value: s.shareOfExposedPct,
      isOther: false,
    })),
    {
      code: 'OTHER',
      label: `Other ${sorted.length - 3} sectors`,
      value: sorted.slice(3).reduce((sum, s) => sum + s.shareOfExposedPct, 0),
      isOther: true,
    },
  ];
  // Parts of one total: a full track is every exposed employee, never the largest row.
  return rows.map((row) => ({
    ...row,
    formattedValue: formatPercent(row.value, 2),
    barWidthPct: Number(row.value.toFixed(2)),
  }));
}

export interface SectorBalancePart {
  code: string;
  label: string;
  valuePp: number;
  isOther: boolean;
}

export interface SectorBalanceSide {
  id: 'above' | 'below';
  totalPp: number;
  /** The two largest sectors on this side, then all its others as one part. */
  parts: SectorBalancePart[];
}

export interface SectorBalance {
  above: SectorBalanceSide;
  below: SectorBalanceSide;
  netPp: number;
  /** The smaller side offsets more than two thirds of the larger one. */
  largelyCancels: boolean;
  /** Axis end in percentage points: one of three steps, so sizes compare across reports. */
  axisMax: 2 | 4 | 8;
  ticks: number[];
}

/**
 * The gap with the EU as two sides: sectors where the national
 * share of exposed employees is above the EU's and sectors where it is below. Null for the EU itself and where counts are missing.
 */
export function buildSectorBalance(territory: TerritoryBundle): SectorBalance | null {
  if (territory.isEu || territory.opening.missingSections) return null;
  const { allSections, netGapPp } = territory.acrossEurope.sectoralGapDecomposition;

  const side = (id: SectorBalanceSide['id'], sign: 1 | -1): SectorBalanceSide => {
    const sectors = allSections
      .flatMap(({ nace, contributionPp }) =>
        contributionPp !== null && contributionPp * sign > 0
          ? [{ code: nace, label: sectorLabel(nace), valuePp: contributionPp, isOther: false }]
          : [],
      )
      .sort((a, b) => Math.abs(b.valuePp) - Math.abs(a.valuePp));
    const others = sectors.slice(2);
    const sum = (rows: SectorBalancePart[]) => rows.reduce((total, r) => total + r.valuePp, 0);
    return {
      id,
      totalPp: sum(sectors),
      parts: [
        ...sectors.slice(0, 2),
        ...(others.length
          ? [
              {
                code: 'OTHER',
                label: `${others.length} other ${others.length === 1 ? 'sector' : 'sectors'}`,
                valuePp: sum(others),
                isOther: true,
              },
            ]
          : []),
      ],
    };
  };

  const above = side('above', 1);
  const below = side('below', -1);
  const larger = Math.max(above.totalPp, -below.totalPp);
  const axisMax = larger <= 2 ? 2 : larger <= 4 ? 4 : 8;
  return {
    above,
    below,
    netPp: netGapPp,
    largelyCancels: Math.abs(netGapPp) < larger / 3,
    axisMax,
    ticks: axisMax === 8 ? [0, 2, 4, 6, 8] : Array.from({ length: axisMax + 1 }, (_, i) => i),
  };
}

export function formatDualRankSummary(
  entry: Pick<
    TerritoryRankEntry,
    'shareRank' | 'countRank' | 'exposureSharePct' | 'exposedEmployees' | 'isSameShareAndCountRank'
  >,
): string {
  if (entry.isSameShareAndCountRank) {
    return `${formatOrdinal(entry.shareRank)} by share · ${formatOrdinal(entry.countRank)} by count — Same rank under both measures`;
  }
  return `${formatOrdinal(entry.shareRank)} by share (${formatPercent(entry.exposureSharePct, 2)}) · ${formatOrdinal(entry.countRank)} by count (${formatCompactCount(entry.exposedEmployees)})`;
}

/* -------------------------------------------------------------------------- */
/* 04C · Europe folds                                        */
/* -------------------------------------------------------------------------- */

export interface FoldRibbon {
  geo: string;
  name: string;
  /** Rank by exposed employees, which is also the order of EU contributions. */
  countRank: number;
  /** Share of the EU-27 exposed employees, in percent. */
  pct: number;
  /** Clockwise offset from twelve o’clock, as a percentage of the EU total. */
  startPct: number;
  isTopThree: boolean;
  isFocus: boolean;
  exposedEmployees: number;
}

export interface FoldModel {
  ribbons: FoldRibbon[];
  steps: { country: FoldRibbon; share: number; employees: number }[];
  topThreeNames: string[];
  topThreeContributionPct: number;
  otherContributionPct: number;
  /** The member state of the report, or null on the EU route. */
  focus: FoldRibbon | null;
  /** Number of ribbons, in count order, needed to pass half of the EU total. */
  ribbonsToHalf: number;
}

/**
 * The 27 EU contributions in count order, laid end to end. The unit never
 * changes: every ribbon is a share of the same EU-27 total of exposed
 * employees, measured clockwise from the start of the ring.
 */
export function buildFoldModel(euSummary: EuSummary, activeGeo: string): FoldModel {
  const ordered = [...euSummary.memberStateRankings].sort((a, b) => a.countRank - b.countRank);
  const topThree = euSummary.headline.topThreeCodes;
  let start = 0;
  let ribbonsToHalf = 0;
  const ribbons = ordered.map((entry) => {
    const ribbon: FoldRibbon = {
      geo: entry.geo,
      name: entry.name,
      countRank: entry.countRank,
      pct: entry.euContributionPct,
      startPct: start,
      isTopThree: topThree.includes(entry.geo),
      isFocus: entry.geo === activeGeo,
      exposedEmployees: entry.exposedEmployees,
    };
    start += entry.euContributionPct;
    if (!ribbonsToHalf && start > 50) ribbonsToHalf = entry.countRank;
    return ribbon;
  });
  const topThreeContributionPct = euSummary.headline.topThreeContributionPct;
  let employees = 0;
  const steps = ribbons
    .filter((r) => r.isTopThree)
    .map((country) => {
      employees += country.exposedEmployees;
      return { country, share: country.startPct + country.pct, employees };
    });
  return {
    ribbons,
    steps,
    topThreeNames: topThree.map((geo) => ribbons.find((r) => r.geo === geo)!.name),
    topThreeContributionPct,
    otherContributionPct: 100 - topThreeContributionPct,
    focus: ribbons.find((r) => r.isFocus) ?? null,
    ribbonsToHalf,
  };
}
