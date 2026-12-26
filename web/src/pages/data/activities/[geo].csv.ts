import type { APIRoute, GetStaticPaths } from 'astro';
import { activitiesDataset } from '../../../lib/activities';
import { serializeCsv } from '../../../lib/csv-export';
import { getAllTerritories, getSourcesCatalog } from '../../../lib/territories';
import type { TerritoryBundle } from '../../../lib/types';

export const getStaticPaths: GetStaticPaths = () =>
  getAllTerritories().map((territory) => ({
    params: { geo: territory.slug },
    props: { territory },
  }));

export const GET: APIRoute = ({ props }) =>
  new Response(
    serializeCsv(activitiesDataset((props as { territory: TerritoryBundle }).territory, getSourcesCatalog())),
    { headers: { 'Content-Type': 'text/csv; charset=utf-8' } },
  );
