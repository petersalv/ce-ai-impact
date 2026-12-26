import type { APIRoute } from 'astro';
import { serializeCsv } from '../../lib/csv-export';
import { exposureByCountryDataset } from '../../lib/exposure-by-country';
import { getEuSummary, getEuTerritory, getMemberStatesByName, getSourcesCatalog } from '../../lib/territories';

export const GET: APIRoute = () =>
  new Response(
    serializeCsv(
      exposureByCountryDataset(
        [getEuTerritory(), ...getMemberStatesByName()],
        getEuSummary(),
        getSourcesCatalog(),
      ),
    ),
    { headers: { 'Content-Type': 'text/csv; charset=utf-8' } },
  );
