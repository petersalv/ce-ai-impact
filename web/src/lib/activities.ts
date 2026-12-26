import type { CsvDataset } from './csv-export';
import type { SourcesCatalog, TerritoryBundle } from './types';

/** Every NACE activity of one edition, offered as a file beside the sector table in Chapter 01. */
export const activitiesPath = (t: TerritoryBundle) => `/data/activities/${t.slug}.csv`;

export function activitiesDataset(t: TerritoryBundle, sources: SourcesCatalog): CsvDataset {
  return {
    filename: `${t.slug}.csv`,
    title: `${t.name} · Business activities`,
    territoryGeo: t.geo,
    territoryName: t.name,
    snapshotDate: sources.snapshotDate,
    source: 'Eurostat Structural Business Statistics (sbs_ovw_act, 2024)',
    unit: 'Enterprises and persons (headcount)',
    caveats: [
      'Each deeper level is already included in its parent. An empty cell means the count is unavailable.',
    ],
    columns: [
      { key: 'geo', label: 'Territory code', forceString: true },
      { key: 'nace', label: 'NACE code', forceString: true },
      { key: 'activity', label: 'Business activity (NACE Rev. 2)' },
      { key: 'enterprises', label: 'Enterprises (2024)' },
      { key: 'people_employed', label: 'People employed (2024)' },
      { key: 'mean_size', label: 'People per enterprise' },
    ],
    rows: t.businesses.detail.map((r) => ({
      geo: t.geo,
      nace: r.code,
      activity: r.activity,
      enterprises: r.firms,
      people_employed: r.people,
      mean_size: r.firms && r.people !== null ? r.people / r.firms : null,
    })),
  };
}
