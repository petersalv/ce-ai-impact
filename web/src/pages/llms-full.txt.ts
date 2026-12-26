import type { APIRoute } from 'astro';
import { buildReportScript } from '../content/report-script';
import { buildLlmsFullText } from '../lib/llms-full';
import {
  getEuSummary,
  getEuTerritory,
  getMemberStatesByName,
  getOccupationsCatalog,
  getSourcesCatalog,
} from '../lib/territories';

export const GET: APIRoute = ({ site }) => {
  const summary = getEuSummary();
  const sources = getSourcesCatalog();
  const occupations = getOccupationsCatalog();
  const reports = [getEuTerritory(), ...getMemberStatesByName()].map((territory) => ({
    territory,
    script: buildReportScript(territory, summary, sources, occupations),
  }));
  return new Response(buildLlmsFullText(summary, reports, site), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
