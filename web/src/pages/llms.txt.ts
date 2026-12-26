import type { APIRoute } from 'astro';
import { buildLlmsText } from '../lib/llms';
import { getEuSummary, getEuTerritory, getMemberStatesByName } from '../lib/territories';

export const GET: APIRoute = ({ site }) =>
  new Response(buildLlmsText(getEuSummary(), getEuTerritory(), getMemberStatesByName(), site), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
