import { defineConfig } from 'astro/config';
import process from 'node:process';
import discovery from './integrations/discovery.mjs';
import { SITE_PUBLISHER } from './src/content/publisher.ts';
import { EDITION_ISO_DATE } from './src/lib/site.ts';

// Set SITE_URL (for example https://example.org) once the domain is chosen.
// Canonical, Open Graph, structured data and sitemap URLs then become absolute.
const site = process.env.SITE_URL || undefined;

export default defineConfig({
  site,
  integrations: [
    discovery({ lastModified: EDITION_ISO_DATE, securityContact: SITE_PUBLISHER?.email }),
  ],
  output: 'static',
  trailingSlash: 'always',
  compressHTML: true,
  build: {
    assets: '_astro',
    // Inline the CSS so the first paint waits only for the HTML: on a cold
    // mobile connection the three stylesheets arrived about 0.45 s after the
    // report's HTML and held its largest paint over 1.8 s.
    inlineStylesheets: 'always',
  },
  vite: {
    build: {
      target: 'es2022',
    },
  },
});
