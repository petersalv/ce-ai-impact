import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { describe, expect, it } from 'vitest';
import {
  OCCUPATION_TASK_GROUPS,
  OCCUPATION_TASK_TOTAL,
  TASKS_GENERATED_DIR,
  WEB_ROOT,
} from '../scripts/build-data.ts';
import { layoutStars, type Star } from '../src/islands/constellation.ts';
import {
  FAMILY_ROWS,
  FAMILY_ROWS_TALL,
  OCCUPATION_FAMILIES,
  familyOf,
  windowStart,
} from '../src/lib/occupation-families.ts';
import { getOccupationsCatalog } from '../src/lib/territories.ts';

type Shard = { major: string; taskCut: number; groups: Record<string, Array<[string, 0 | 1]>> };
const readShards = (): Shard[] =>
  fs
    .readdirSync(TASKS_GENERATED_DIR)
    .filter((f) => f.endsWith('.json'))
    .map((f) => JSON.parse(fs.readFileSync(path.join(TASKS_GENERATED_DIR, f), 'utf8')) as Shard);

describe('ILO/NASK task lists for the occupation finder', () => {
  it('holds every task of the 427 directly scored groups, one file per ISCO major group', () => {
    const shards = readShards();
    expect(shards.map((s) => s.major).sort()).toEqual([
      '1',
      '2',
      '3',
      '4',
      '5',
      '6',
      '7',
      '8',
      '9',
    ]);
    const groups = shards.flatMap((s) => Object.entries(s.groups));
    expect(groups).toHaveLength(OCCUPATION_TASK_GROUPS);
    expect(groups.reduce((n, [, tasks]) => n + tasks.length, 0)).toBe(OCCUPATION_TASK_TOTAL);
    for (const shard of shards) {
      expect(shard.taskCut).toBe(50);
      for (const code of Object.keys(shard.groups)) expect(code.charAt(0)).toBe(shard.major);
    }
  });

  it('agrees with the published task counts of every group and leaves inherited groups out', () => {
    const tasksByCode = new Map(readShards().flatMap((s) => Object.entries(s.groups)));
    for (const group of getOccupationsCatalog().unitGroups) {
      const tasks = tasksByCode.get(group.code);
      if (group.iscoType !== 'direct') {
        expect(tasks, group.code).toBeUndefined();
        continue;
      }
      expect(tasks, group.code).toBeDefined();
      expect(tasks!.length).toBe(group.totalTasks);
      expect(tasks!.filter((t) => t[1] === 1).length).toBe(group.exposedTasks);
      for (const [text] of tasks!) expect(text.trim().length).toBeGreaterThan(10);
    }
    const software = tasksByCode.get('2512')!;
    expect(software).toHaveLength(8);
    expect(software.filter((t) => t[1] === 1)).toHaveLength(6);
  });

  it('keeps each file small enough to fetch on demand and serves all nine from the build', () => {
    for (const file of fs.readdirSync(TASKS_GENERATED_DIR)) {
      const gz = zlib.gzipSync(fs.readFileSync(path.join(TASKS_GENERATED_DIR, file)), {
        level: 9,
      }).length;
      expect(gz, file).toBeLessThanOrEqual(30 * 1024);
    }
    const built = path.join(WEB_ROOT, 'dist', 'data', 'tasks');
    if (!fs.existsSync(built)) return;
    expect(fs.readdirSync(built).sort()).toEqual(
      ['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((m) => `${m}.json`),
    );
  });
});

describe('Constellation layout', () => {
  const stars = (): Star[] =>
    getOccupationsCatalog()
      .unitGroups.filter((g) => g.exposureScore2027 !== null)
      .map((g) => ({
        code: g.code,
        name: g.name,
        score: g.exposureScore2027!,
        high: g.isHighExposure,
        inherited: g.iscoType === 'inherited',
        x: 0,
        y: 0,
        y0: 0,
        order: 0,
        litRank: 0,
      }));

  it('places every star across at its real score and inside the plot, at phone and desktop widths', () => {
    for (const [width, height] of [
      [390, 264],
      [1440, 378],
      // Compact, under the finder.
      [390, 192],
      [1440, 160],
    ] as const) {
      const list = stars();
      const view = layoutStars(list, width, height);
      expect(list).toHaveLength(433);
      for (const s of list) {
        expect(s.x).toBeCloseTo(view.x(s.score), 9);
        expect(s.x).toBeGreaterThanOrEqual(view.left);
        expect(s.x).toBeLessThanOrEqual(view.right);
        expect(s.y).toBeGreaterThanOrEqual(view.top);
        expect(s.y).toBeLessThanOrEqual(view.bottom);
        expect(s.y0).toBeGreaterThanOrEqual(view.top);
        expect(s.y0).toBeLessThanOrEqual(view.bottom);
      }
      const sorted = [...list].sort((a, b) => a.score - b.score);
      for (let i = 1; i < sorted.length; i++)
        expect(sorted[i]!.x).toBeGreaterThanOrEqual(sorted[i - 1]!.x);
      expect(view.x(0)).toBe(view.left);
      expect(view.x(view.max)).toBeCloseTo(view.right, 9);
      // The phone scale ends at 80, so the highest score lands near the edge.
      expect(view.max).toBe(width < 480 ? 80 : 100);
      expect(list.filter((s) => s.high && s.score > 60)).toHaveLength(32);
    }
  });

  it('trades the landmark names and the size of the stars for room when compact', () => {
    const full = layoutStars(stars(), 390, 340);
    const compact = layoutStars(stars(), 390, 160);
    expect(full.names).toBe(1);
    expect(compact.names).toBe(0);
    expect(compact.radius).toBeLessThan(full.radius);
    expect(compact.radius).toBeGreaterThanOrEqual(1.3);
    expect(compact.x(60)).toBe(full.x(60));
  });

  it('starts from the same loose cloud on every visit', () => {
    const a = stars();
    const b = stars();
    layoutStars(a, 390, 264);
    layoutStars(b, 390, 264);
    expect(a.map((s) => s.y0)).toEqual(b.map((s) => s.y0));
  });
});

describe('03A · Families of work in the finder', () => {
  const scored = getOccupationsCatalog().unitGroups.filter((g) => g.exposureScore2027 !== null);
  const above = (key: string) =>
    scored.filter((g) => familyOf(g.code) === key && g.isHighExposure).length;

  it('covers every scored occupation, and only the first four families pass 60', () => {
    const keys = OCCUPATION_FAMILIES.map(([key]) => key as string);
    expect(new Set(keys).size).toBe(9);
    for (const g of scored) expect(keys).toContain(familyOf(g.code));
    expect(keys.map(above)).toEqual([14, 13, 4, 1, 0, 0, 0, 0, 0]);
  });

  it('keeps the chosen row in the short list without moving a list that already shows it', () => {
    expect(windowStart(29, -1, 0)).toBe(0);
    expect(windowStart(29, FAMILY_ROWS - 1, 0)).toBe(0);
    expect(windowStart(92, 60, 0)).toBe(59);
    expect(windowStart(92, 91, 0)).toBe(92 - FAMILY_ROWS);
    expect(windowStart(2, 1, 0)).toBe(0);
    expect(windowStart(92, FAMILY_ROWS_TALL - 1, 0, FAMILY_ROWS_TALL)).toBe(0);
    expect(windowStart(92, 91, 0, FAMILY_ROWS_TALL)).toBe(92 - FAMILY_ROWS_TALL);
  });
});
