import type { APIRoute } from 'astro';
import { buildGameData } from '../../lib/game';

/** The figures of the game, fetched only when a visitor starts it. */
export const GET: APIRoute = () =>
  new Response(JSON.stringify(buildGameData()), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
