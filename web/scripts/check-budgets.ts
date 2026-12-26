/**
 * Check the page-weight budgets on a fresh build, without a browser:
 * the JavaScript each page loads at start, following the static import graph, is at most
 * 100 KB gz on a report and 3 KB gz on any other route (4 KB on Data & Sources, which carries
 * the source search, and on The Project, which fetches its scenes later); and the bytes every visitor gets
 * before anything is drawn (HTML, that JavaScript, preloaded fonts and eager images) stay
 * within the 450 KB cold first view. The game's world, figures and 3D library, fetched once its
 * page has opened, have 450 KB of their own. Fonts the browser picks later by unicode-range are
 * only known in a browser: `npm run qa:reading` measures the full cold load of each report.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join, posix, sep } from 'node:path';
import { gzipSync } from 'node:zlib';
import { parse, type DefaultTreeAdapterMap } from 'parse5';

const KB = 1024;
const REPORT_JS = 100 * KB;
const OTHER_JS = 3 * KB;
/** Routes with a JS budget of their own, agreed on 20 and 22 December 2026. */
const ROUTE_JS: Readonly<Record<string, number>> = {
  '/project/': 4 * KB,
  '/project/data-and-sources/': 4 * KB,
};
const FIRST_VIEW = 450 * KB;
/** Everything the game fetches once its page has opened, agreed on 22 December 2026. */
const GAME_WORLD = 450 * KB;

const sizes = new Map<string, number>();
/** Bytes on the wire: gzip for text, the file itself for formats that are compressed already. */
function wire(path: string): number {
  let size = sizes.get(path);
  if (size === undefined) {
    const bytes = readFileSync(join('dist', ...path.split('/')));
    size = /\.(woff2|png|jpe?g|webp|avif|gif)$/.test(path) ? bytes.length : gzipSync(bytes).length;
    sizes.set(path, size);
  }
  return size;
}

/** `_astro/a.js` and everything it imports statically. */
function jsGraph(path: string, seen: Set<string>): void {
  if (seen.has(path)) return;
  seen.add(path);
  const code = readFileSync(join('dist', ...path.split('/')), 'utf8');
  for (const [, spec] of code.matchAll(/(?:\bfrom|\bimport)\s*["']([^"']+\.js)["']/g)) {
    jsGraph(resolve(path, spec!), seen);
  }
}

function resolve(from: string, spec: string): string {
  return spec.startsWith('/') ? spec.slice(1) : posix.join(posix.dirname(from), spec);
}

const files = readdirSync('dist', { recursive: true, encoding: 'utf8' }).filter((name) =>
  name.endsWith('.html'),
);
if (files.length === 0) throw Error('No pages in dist. Run npm run build first.');

const issues: string[] = [];
const worst = { report: { js: 0, view: 0, route: '' }, other: { js: 0, view: 0, route: '' } };

for (const file of files) {
  const path = file.split(sep).join('/');
  const route = '/' + path.replace(/index\.html$/, '');
  const isReport = /^\/report\/[^/]+\/$/.test(route);
  const modules = new Set<string>();
  const eager = new Set<string>();

  function visit(node: DefaultTreeAdapterMap['node']): void {
    if ('tagName' in node) {
      const attr = (name: string) => node.attrs.find((a) => a.name === name)?.value;
      const local = (url: string | undefined) =>
        url && url.startsWith('/') && !url.startsWith('//') ? url.slice(1).split(/[?#]/)[0]! : null;
      if (node.tagName === 'script' && attr('type') === 'module') {
        const src = local(attr('src'));
        if (src) modules.add(src);
        const inline = node.childNodes.map((c) => ('value' in c ? c.value : '')).join('');
        for (const [, spec] of inline.matchAll(/(?:\bfrom|\bimport)\s*["'](\/[^"']+\.js)["']/g)) {
          modules.add(spec!.slice(1));
        }
      }
      const rel = attr('rel');
      if (node.tagName === 'link' && rel === 'modulepreload') {
        const href = local(attr('href'));
        if (href) modules.add(href);
      }
      if (node.tagName === 'link' && rel === 'preload') {
        const href = local(attr('href'));
        if (href) eager.add(href);
      }
      if (node.tagName === 'img' && attr('loading') !== 'lazy') {
        const src = local(attr('src'));
        if (src) eager.add(src);
      }
      if (node.tagName === 'use') {
        const href = local(attr('href'));
        if (href) eager.add(href);
      }
    }
    if ('childNodes' in node) node.childNodes.forEach(visit);
    if ('content' in node) visit(node.content as DefaultTreeAdapterMap['node']);
  }
  visit(parse(readFileSync(join('dist', file), 'utf8'), { scriptingEnabled: true }));

  const graph = new Set<string>();
  for (const entry of modules) jsGraph(entry, graph);
  const js = [...graph].reduce((sum, f) => sum + wire(f), 0);
  const view = wire(path) + js + [...eager].reduce((sum, f) => sum + wire(f), 0);

  const group = isReport ? worst.report : worst.other;
  if (js > group.js) Object.assign(group, { js, route });
  group.view = Math.max(group.view, view);

  const jsLimit = isReport ? REPORT_JS : (ROUTE_JS[route] ?? OTHER_JS);
  if (js > jsLimit) {
    issues.push(`${route} loads ${(js / KB).toFixed(1)} KB gz of JS (budget ${jsLimit / KB} KB)`);
  }
  if (view > FIRST_VIEW) {
    issues.push(`${route} sends ${(view / KB).toFixed(1)} KB before first view (budget 450 KB)`);
  }
}

const world = readdirSync('dist/_astro').filter((name) =>
  /^(walk-europe|three)\..*\.js$/.test(name),
);
if (world.length !== 2)
  issues.push(`expected the game and its 3D library, found ${world.length} files`);
const game = [...world.map((name) => `_astro/${name}`), 'data/game.json'].reduce(
  (sum, file) => sum + wire(file),
  0,
);
if (game > GAME_WORLD) {
  issues.push(`/game/ fetches ${(game / KB).toFixed(1)} KB gz once open (budget 450 KB)`);
}

const kb = (n: number) => (n / KB).toFixed(1);
console.log(
  `Checked page budgets on ${files.length} pages. Reports: at most ${kb(worst.report.js)} KB gz JS ` +
    `(${worst.report.route}) and ${kb(worst.report.view)} KB first view. Other routes: at most ` +
    `${kb(worst.other.js)} KB gz JS (${worst.other.route}) and ${kb(worst.other.view)} KB first view. ` +
    `The game fetches ${kb(game)} KB gz once open.`,
);
if (issues.length) throw Error(issues.join('\n'));
