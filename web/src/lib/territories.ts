import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import euSummaryRaw from '../data/generated/eu-summary.json';
import manifestRaw from '../data/generated/manifest.json';
import atlasGeometryRaw from '../data/generated/shared/atlas-geometry.json';
import occupationsCatalogRaw from '../data/generated/shared/occupations.json';
import sourcesCatalogRaw from '../data/generated/shared/sources.json';
import { normalizeGeoSlug } from './format';
import type {
  AtlasGeometry,
  DataManifest,
  EuSummary,
  OccupationsCatalog,
  SourcesCatalog,
  TerritoryBundle,
} from './types';

const LIB_DIR = path.dirname(fileURLToPath(import.meta.url));
const CANDIDATE_TERRITORY_DIRS = [
  path.resolve(LIB_DIR, '../data/generated/territories'),
  path.resolve(process.cwd(), 'src/data/generated/territories'),
  path.resolve(process.cwd(), 'web/src/data/generated/territories'),
];
const TERRITORIES_DIR =
  CANDIDATE_TERRITORY_DIRS.find((d) => fs.existsSync(path.join(d, 'eu-27.json'))) ??
  CANDIDATE_TERRITORY_DIRS[0]!;

/**
 * Three occupation names carry typing errors in the source file. The archived data and the
 * generated files keep them as published; every page, download and the game read the names here.
 */
const NAME_CORRECTIONS = [
  ['Systems aministrators', 'Systems administrators'],
  ['Clearing and forwarding aents', 'Clearing and forwarding agents'],
  ['regulatory associatepprofessionals', 'regulatory associate professionals'],
] as const;
const parseCorrected = <T>(json: string): T =>
  JSON.parse(
    NAME_CORRECTIONS.reduce((text, [typo, name]) => text.replaceAll(typo, name), json),
  ) as T;

const euSummary = euSummaryRaw as unknown as EuSummary;
const manifest = manifestRaw as unknown as DataManifest;
const occupationsCatalog = parseCorrected<OccupationsCatalog>(
  JSON.stringify(occupationsCatalogRaw),
);
const sourcesCatalog = sourcesCatalogRaw as unknown as SourcesCatalog;
const atlasGeometry = atlasGeometryRaw as unknown as AtlasGeometry;

const territoryCache = new Map<string, TerritoryBundle>();

const ALL_SLUGS: readonly string[] = [
  'eu-27',
  ...euSummary.memberStateRankings.map((entry) => entry.slug),
];

function loadTerritoryFile(slug: string): TerritoryBundle | undefined {
  const cached = territoryCache.get(slug);
  if (cached) return cached;
  const filePath = path.join(TERRITORIES_DIR, `${slug}.json`);
  if (!fs.existsSync(filePath)) {
    return undefined;
  }
  const bundle = parseCorrected<TerritoryBundle>(fs.readFileSync(filePath, 'utf8'));
  territoryCache.set(slug, bundle);
  return bundle;
}

export function getAllReportSlugs(): string[] {
  return [...ALL_SLUGS];
}

export function getTerritoryBySlug(slug: string): TerritoryBundle | undefined {
  const canonical = normalizeGeoSlug(slug);
  return loadTerritoryFile(canonical);
}

export function getAllTerritories(): TerritoryBundle[] {
  return ALL_SLUGS.map((slug) => {
    const bundle = loadTerritoryFile(slug);
    if (!bundle) {
      throw new Error(`Missing generated territory bundle: ${slug}.json`);
    }
    return bundle;
  });
}

export function getEuTerritory(): TerritoryBundle {
  const eu = loadTerritoryFile('eu-27');
  if (!eu) {
    throw new Error('EU27_2020 record missing from generated territories/eu-27.json');
  }
  return eu;
}

export function getMemberStates(): TerritoryBundle[] {
  return getAllTerritories().filter((t) => !t.isEu);
}

export function getMemberStatesByName(): TerritoryBundle[] {
  return [...getMemberStates()].sort((a, b) => a.name.localeCompare(b.name, 'en-GB'));
}

export function getEuSummary(): EuSummary {
  return euSummary;
}

export function getDataManifest(): DataManifest {
  return manifest;
}

export function getOccupationsCatalog(): OccupationsCatalog {
  return occupationsCatalog;
}

export function getSourcesCatalog(): SourcesCatalog {
  return sourcesCatalog;
}

export function getAtlasGeometry(): AtlasGeometry {
  return atlasGeometry;
}
