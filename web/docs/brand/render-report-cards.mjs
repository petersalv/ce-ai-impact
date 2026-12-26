/**
 * Renders the share preview of every report and records the
 * figures it shows in src/content/social-cards.json, so a test can flag cards
 * that no longer match the data.
 *
 * Needs Chrome and puppeteer-core, which are not project dependencies:
 *   npm install --no-save puppeteer-core
 *   node docs/brand/render-report-cards.mjs --chrome "C:\Program Files\Google\Chrome\Application\chrome.exe"
 * Run from web/ after `npm run data:build`.
 */
/* global document -- page.evaluate callbacks run inside the browser page. */
import console from 'node:console';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';

const SITE_NAME = 'AI & Work in Europe';
const EDITION = '22 December 2026';
const SMALL_STATES = new Set(['LU', 'MT', 'CY']);
const chromeIndex = process.argv.indexOf('--chrome');
const executablePath = chromeIndex > 0 ? process.argv[chromeIndex + 1] : process.env.CHROME_PATH;
if (!executablePath) throw new Error('Pass --chrome <path to Chrome> or set CHROME_PATH.');

const pct = new Intl.NumberFormat('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const count = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 0 });
const escapeHtml = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
const place = (name) => (name === 'Netherlands' ? 'the Netherlands' : name);

const fontFaces = [
  ['Source Serif 4', 600, 'source-serif-4-latin-600-normal.woff2'],
  ['Inter', 400, 'inter-latin-400-normal.woff2'],
  ['IBM Plex Mono', 500, 'ibm-plex-mono-latin-500-normal.woff2'],
]
  .map(([family, weight, file]) => {
    const data = readFileSync(join('public/fonts', file)).toString('base64');
    return `@font-face { font-family: '${family}'; font-weight: ${weight}; src: url(data:font/woff2;base64,${data}) format('woff2'); }`;
  })
  .join('\n');

const atlas = readFileSync('public/assets/atlas-europe.svg', 'utf8');
const pathFor = (geo) => new RegExp(`<path id="geo-${geo}" d="([^"]+)"`).exec(atlas)?.[1];
const allLand = [...atlas.matchAll(/<path id="geo-([A-Z]{2})" d="([^"]+)"/g)]
  .map((m) => `<path d="${m[2]}" />`)
  .join('');

const template = readFileSync('docs/brand/report-card.html', 'utf8');
const eu = JSON.parse(readFileSync('src/data/generated/eu-summary.json', 'utf8'));
const euShare = `${pct.format(eu.headline.exposureSharePct)}%`;
const territories = readdirSync('src/data/generated/territories')
  .filter((file) => file.endsWith('.json'))
  .map((file) => JSON.parse(readFileSync(join('src/data/generated/territories', file), 'utf8')));

const { default: puppeteer } = await import('puppeteer-core');
const browser = await puppeteer.launch({ executablePath, headless: true, args: ['--no-sandbox'] });
const page = await browser.newPage();
await page.setViewport({ width: 1200, height: 630, deviceScaleFactor: 1 });
mkdirSync('public/social/report', { recursive: true });
const manifest = {};

for (const t of territories.sort((a, b) => a.slug.localeCompare(b.slug))) {
  const share = `${pct.format(t.exposure.exposureSharePct)}%`;
  const name = t.isEu ? 'EU-27' : t.name;
  const line = t.isEu
    ? 'of covered employees in the EU work in occupations highly exposed to AI'
    : `of covered employees in ${place(t.name)} work in occupations highly exposed to AI`;
  const compare = t.isEu
    ? `${count.format(t.exposure.includedEmployees)} employees · 27 member states`
    : `EU-27 · ${euShare}`;
  const focus = t.isEu ? '' : `<path class="focus" d="${pathFor(t.geo)}" />`;
  const html = template
    .replace('{{FONTS}}', fontFaces)
    .replace('{{SITE_NAME}}', escapeHtml(SITE_NAME))
    .replace('{{NAME}}', escapeHtml(name))
    .replace('{{SHARE}}', escapeHtml(share))
    .replace('{{LINE}}', escapeHtml(line))
    .replace('{{COMPARE}}', escapeHtml(compare))
    .replace('{{EDITION}}', escapeHtml(EDITION))
    .replace(
      '{{MAP}}',
      `<g class="land">${allLand}</g>${focus}<circle class="ring" id="ring" r="0" />`,
    );
  await page.setContent(html, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  if (!t.isEu && SMALL_STATES.has(t.geo)) {
    await page.evaluate(() => {
      const box = document.querySelector('.focus').getBBox();
      const ring = document.getElementById('ring');
      ring.setAttribute('cx', String(box.x + box.width / 2));
      ring.setAttribute('cy', String(box.y + box.height / 2));
      ring.setAttribute('r', '14');
    });
  }
  const file = `public/social/report/${t.slug}.jpg`;
  await page.screenshot({ path: file, type: 'jpeg', quality: 86 });
  manifest[t.slug] = {
    image: `/social/report/${t.slug}.jpg`,
    share,
    euShare,
    alt: `${name}: an estimated ${share} of covered employees work in occupations highly exposed to AI. Technical exposure, not a forecast of job losses.`,
  };
  console.log('Rendered', file);
}
await browser.close();
writeFileSync(
  'src/content/social-cards.json',
  JSON.stringify({ edition: EDITION, cards: manifest }, null, 2) + '\n',
);
console.log(`Wrote src/content/social-cards.json with ${Object.keys(manifest).length} cards.`);
