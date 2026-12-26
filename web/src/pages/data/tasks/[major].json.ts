import type { APIRoute, GetStaticPaths } from 'astro';

/**
 * The ILO/NASK task lists of one ISCO-08 major group, as
 * built and checked by scripts/build-data.ts. The occupation finder fetches a
 * file only when a reader opens an occupation of that group.
 */
const shards = import.meta.glob<{ default: unknown }>(
  '../../../data/generated/shared/tasks/*.json',
  {
    eager: true,
  },
);

export const getStaticPaths: GetStaticPaths = () =>
  Object.entries(shards).map(([file, mod]) => ({
    params: { major: file.replace(/^.*\/(\d)\.json$/, '$1') },
    props: { body: JSON.stringify(mod.default) },
  }));

export const GET: APIRoute = ({ props }) =>
  new Response((props as { body: string }).body, {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
