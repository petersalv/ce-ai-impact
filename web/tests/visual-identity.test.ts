import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { PUBLIC_ATLAS_SVG_PATH, WEB_ROOT } from '../scripts/build-data.ts';
import { getEuSummary } from '../src/lib/territories.ts';
import {
  filterTerritories,
  getSearchTokensForTerritory,
  matchesTerritoryQuery,
  normalizeSearchQuery,
  type TerritorySearchItem,
} from '../src/lib/territory-search.ts';

const FONTS_DIR = path.join(WEB_ROOT, 'public', 'fonts');
const STYLES_DIR = path.join(WEB_ROOT, 'src', 'styles');

const EXPECTED_FONT_FILES = [
  'source-serif-4-latin-600-normal.woff2',
  'source-serif-4-latin-ext-600-normal.woff2',
  'inter-latin-400-normal.woff2',
  'inter-latin-ext-400-normal.woff2',
  'inter-latin-500-normal.woff2',
  'inter-latin-ext-500-normal.woff2',
  'inter-latin-600-normal.woff2',
  'inter-latin-ext-600-normal.woff2',
  'ibm-plex-mono-latin-400-normal.woff2',
  'ibm-plex-mono-latin-ext-400-normal.woff2',
  'ibm-plex-mono-latin-500-normal.woff2',
  'ibm-plex-mono-latin-ext-500-normal.woff2',
] as const;

const CRITICAL_PRELOAD_FONTS = [
  'source-serif-4-latin-600-normal.woff2',
  'inter-latin-400-normal.woff2',
  'ibm-plex-mono-latin-400-normal.woff2',
] as const;

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace(/^#/, '').trim();
  if (clean.length !== 6) {
    throw new Error(`Expected 6-digit hex colour, got '${hex}'`);
  }
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

function contrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function parseCssHexTokens(cssText: string): Map<string, string> {
  const tokens = new Map<string, string>();
  for (const m of cssText.matchAll(/(--color-[a-z0-9-]+)\s*:\s*(#[0-9a-fA-F]{6})\s*;/g)) {
    tokens.set(m[1]!, m[2]!.toLowerCase());
  }
  return tokens;
}

describe('Self-hosted WOFF2 webfonts & metric-adjusted fallbacks', () => {
  it('ships all 12 subsetted WOFF2 files with valid wOF2 binary headers and bounded payload', () => {
    let totalBytes = 0;
    let criticalBytes = 0;

    for (const filename of EXPECTED_FONT_FILES) {
      const fullPath = path.join(FONTS_DIR, filename);
      expect(fs.existsSync(fullPath), `Missing font file ${filename}`).toBe(true);
      const buf = fs.readFileSync(fullPath);
      expect(buf.subarray(0, 4).toString('ascii'), `${filename} must start with wOF2`).toBe('wOF2');
      totalBytes += buf.length;
      if ((CRITICAL_PRELOAD_FONTS as readonly string[]).includes(filename)) {
        criticalBytes += buf.length;
      }
    }

    expect(totalBytes).toBeLessThanOrEqual(320 * 1024);
    expect(criticalBytes).toBeLessThanOrEqual(70 * 1024);
  });

  it('declares font-display: swap, unicode-range, metric-adjusted fallbacks, and critical preloads only', () => {
    const fontsCss = fs.readFileSync(path.join(STYLES_DIR, 'fonts.css'), 'utf8');
    const webfontBlocks = fontsCss
      .split('@font-face')
      .slice(1)
      .filter((b) => b.includes('.woff2'));

    expect(webfontBlocks).toHaveLength(12);
    for (const block of webfontBlocks) {
      expect(block).toContain('font-display: swap');
      expect(block).toContain('unicode-range:');
    }

    for (const fallback of [
      'Source Serif 4 Fallback',
      'Inter Fallback',
      'IBM Plex Mono Fallback',
    ]) {
      expect(fontsCss).toContain(`font-family: '${fallback}'`);
    }
    expect(fontsCss).toContain('size-adjust:');
    expect(fontsCss).toContain('ascent-override:');
    expect(fontsCss).toContain('descent-override:');
    expect(fontsCss).toContain('line-gap-override:');

    const baseLayout = fs.readFileSync(
      path.join(WEB_ROOT, 'src', 'layouts', 'BaseLayout.astro'),
      'utf8',
    );
    const preloads = [...baseLayout.matchAll(/href="\/fonts\/([^"]+\.woff2)"/g)].map((m) => m[1]);
    expect(preloads).toEqual([...CRITICAL_PRELOAD_FONTS]);
  });
});

describe('WCAG 2.2 AA programmatic contrast & #FFBD7A dark-only guard', () => {
  const tokensCss = fs.readFileSync(path.join(STYLES_DIR, 'tokens.css'), 'utf8');
  const tokens = parseCssHexTokens(tokensCss);

  it('meets >= 4.5:1 text contrast and >= 3:1 UI/focus contrast across paper, plate, and ink surfaces', () => {
    const ink = tokens.get('--color-ink')!;
    const inkRadial = tokens.get('--color-ink-radial')!;
    const paper = tokens.get('--color-paper')!;
    const plate = tokens.get('--color-plate')!;
    const textPaper = tokens.get('--color-text-paper')!;
    const textInk = tokens.get('--color-text-ink')!;
    const mutedPaper = tokens.get('--color-muted-paper')!;
    const mutedInk = tokens.get('--color-muted-ink')!;
    const signal = tokens.get('--color-signal')!;
    const ice = tokens.get('--color-ice')!;
    const warm = tokens.get('--color-warm')!;
    const attention = tokens.get('--color-attention')!;
    const focus = tokens.get('--color-focus')!;

    // Paper & plate text pairs (>= 4.5:1)
    expect(contrastRatio(textPaper, paper)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(textPaper, plate)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(mutedPaper, paper)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(mutedPaper, plate)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(signal, paper)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(signal, plate)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(attention, paper)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(attention, plate)).toBeGreaterThanOrEqual(4.5);

    // Ink text pairs (>= 4.5:1)
    expect(contrastRatio(textInk, ink)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(mutedInk, ink)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(ice, ink)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(warm, ink)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(textInk, inkRadial)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(warm, inkRadial)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(ink, warm)).toBeGreaterThanOrEqual(4.5); // Primary ink CTA button

    // Universal double-ring focus indicator (#091D2B inner ring + 3px #DF7400 outer ring)
    // Achieves >= 6.7:1 contrast on both ink and paper surfaces (single #DF7400 on paper is 2.95:1)
    expect(contrastRatio(focus, ink)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(ink, paper)).toBeGreaterThanOrEqual(4.5);
    const a11yCss = fs.readFileSync(path.join(STYLES_DIR, 'a11y.css'), 'utf8');
    expect(a11yCss).toContain('outline: 3px solid var(--color-focus)');
    expect(a11yCss).toContain('box-shadow: 0 0 0 3px var(--color-ink)');

    // Confirm #FFBD7A fails AA text contrast on paper (proving why it is dark-only!)
    expect(contrastRatio(warm, paper)).toBeLessThan(3);
  });

  it('never assigns #FFBD7A (--color-warm) as a text colour on warm paper surfaces', () => {
    const paperBlockMatch = /\[data-surface='paper'\][\s\S]*?\}/.exec(tokensCss);
    expect(paperBlockMatch).not.toBeNull();
    expect(paperBlockMatch![0]).not.toContain('--color-warm');
    expect(paperBlockMatch![0].toLowerCase()).not.toContain('#ffbd7a');

    const rootBlockMatch = /:root\s*\{[\s\S]*?\}/.exec(tokensCss);
    expect(rootBlockMatch).not.toBeNull();
    const rootSurfaceLines = rootBlockMatch![0]
      .split('\n')
      .filter((l) => l.includes('--surface-'));
    for (const line of rootSurfaceLines) {
      expect(line).not.toContain('--color-warm');
    }
  });
});

describe('Shared Natural Earth Atlas SVG asset', () => {
  it('defines viewBox="0 0 560 524", all 27 member-state paths (EL, no GR), and zero hardcoded path fills', () => {
    expect(fs.existsSync(PUBLIC_ATLAS_SVG_PATH)).toBe(true);
    const svg = fs.readFileSync(PUBLIC_ATLAS_SVG_PATH, 'utf8');

    expect(svg).toContain('viewBox="0 0 560 524"');
    expect(svg).toContain('id="atlas-eu-all"');
    expect(svg).toContain('id="engrave"');

    const pathTags = [...svg.matchAll(/<path id="geo-([A-Z]{2})"[^>]*>/g)];
    expect(pathTags).toHaveLength(27);
    const codes = pathTags.map((m) => m[1]!);
    expect(codes).toContain('EL');
    expect(codes).not.toContain('GR');

    for (const match of pathTags) {
      expect(match[0]).not.toContain('fill=');
      expect(match[0]).not.toContain('stroke=');
    }

    const atlasComponent = fs.readFileSync(
      path.join(WEB_ROOT, 'src', 'components', 'AtlasMap.astro'),
      'utf8',
    );
    expect(atlasComponent).toContain('/assets/atlas-europe.svg#');
  });
});

describe('TerritoryPicker search (case, accent, code, GR->EL, and endonyms)', () => {
  const summary = getEuSummary();
  const items: TerritorySearchItem[] = [
    {
      geo: 'EU27_2020',
      slug: 'eu-27',
      name: 'European Union (EU-27)',
      isEu: true,
      exposureSharePct: summary.headline.exposureSharePct,
    },
    ...summary.memberStateRankings.map((m) => ({
      geo: m.geo,
      slug: m.slug,
      name: m.name,
      isEu: false,
      exposureSharePct: m.exposureSharePct,
    })),
  ];

  it('pins EU-27 first followed by 27 alphabetical member states on empty query', () => {
    const all = filterTerritories(items, '');
    expect(all).toHaveLength(28);
    expect(all[0]!.geo).toBe('EU27_2020');
    expect(all[1]!.name).toBe('Austria');
    expect(all[27]!.name).toBe('Sweden');
  });

  it('maps GR/gr strictly to Eurostat EL (Greece) and matches EU-27 queries', () => {
    expect(filterTerritories(items, 'GR').map((x) => x.geo)).toEqual(['EL']);
    expect(filterTerritories(items, 'gr').map((x) => x.geo)).toEqual(['EL']);
    expect(filterTerritories(items, 'EL').map((x) => x.geo)).toContain('EL');
    expect(filterTerritories(items, 'eu-27').map((x) => x.geo)).toEqual(['EU27_2020']);
  });

  it('matches diacritic-insensitive endonyms across Latin and Greek scripts', () => {
    expect(normalizeSearchQuery('España')).toBe('espana');
    expect(filterTerritories(items, 'España').map((x) => x.geo)).toEqual(['ES']);
    expect(filterTerritories(items, 'Deutschland').map((x) => x.geo)).toEqual(['DE']);
    expect(filterTerritories(items, 'Česko').map((x) => x.geo)).toEqual(['CZ']);
    expect(filterTerritories(items, 'Österreich').map((x) => x.geo)).toEqual(['AT']);
    expect(filterTerritories(items, 'België').map((x) => x.geo)).toEqual(['BE']);
    expect(filterTerritories(items, 'Ελλάδα').map((x) => x.geo)).toEqual(['EL']);
    expect(filterTerritories(items, 'Suomi').map((x) => x.geo)).toEqual(['FI']);
    expect(filterTerritories(items, 'Polska').map((x) => x.geo)).toEqual(['PL']);
    expect(filterTerritories(items, 'Sverige').map((x) => x.geo)).toEqual(['SE']);
  });

  it('gives the picker the same matches as filterTerritories, from its data-search tokens', () => {
    // The picker reads the tokens back from `data-search` (joined with |) and calls the same rule.
    const queries = ['', 'gr', 'GR', 'el', 'eu', 'Spain', 'españa', 'ia', 'land', 'Ελλάδα', 'xyz'];
    for (const query of queries) {
      const norm = normalizeSearchQuery(query);
      const picker = items
        .filter((item) =>
          matchesTerritoryQuery(
            getSearchTokensForTerritory(item).join('|').split('|'),
            item.geo,
            norm,
          ),
        )
        .map((item) => item.geo)
        .sort();
      const filtered = filterTerritories(items, query)
        .map((item) => item.geo)
        .sort();
      expect(picker, query).toEqual(filtered);
    }
  });
});
