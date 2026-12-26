import type { APIRoute } from 'astro';
import { buildHomePoints } from '../../lib/home-points';

/** The points of Home as x, y pairs in tenths of an atlas unit, the lit ones first. */
export const GET: APIRoute = () => {
  const { warm, ice } = buildHomePoints();
  const pairs = [...warm, ...ice].flatMap(({ x, y }) => [Math.round(x * 10), Math.round(y * 10)]);
  return new Response(Uint16Array.from(pairs).buffer, {
    headers: { 'Content-Type': 'application/octet-stream' },
  });
};
