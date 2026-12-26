/** Validate the links readers get, including the no-script evidence panels. */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, sep } from 'node:path';
import { parse, type DefaultTreeAdapterMap } from 'parse5';

const origin = 'https://report.invalid';
const pages = new Map<string, Set<string>>();
const links: { from: string; to: URL }[] = [];
const files = readdirSync('dist', { recursive: true, encoding: 'utf8' });
const assets = new Set(files.filter((file) => statSync(join('dist', file)).isFile())
  .map((file) => '/' + file.split(sep).join('/')));

for (const file of files.filter((name) => name.endsWith('.html'))) {
  const route = ('/' + file.split(sep).join('/')).replace(/index\.html$/, '');
  const ids = new Set<string>();
  pages.set(route, ids);
  const html = readFileSync(join('dist', file), 'utf8');
  function visit(node: DefaultTreeAdapterMap['node']) {
    if ('attrs' in node) {
      for (const { name, value } of node.attrs) {
        if (name === 'id') ids.add(value);
        if (node.tagName === 'a' && name === 'href') {
          const to = new URL(value, origin + route);
          if (to.origin === origin) links.push({ from: route, to });
        }
      }
    }
    if ('childNodes' in node) node.childNodes.forEach(visit);
  }
  visit(parse(html, { scriptingEnabled: false }));
}

const broken = new Set<string>();
for (const { from, to } of links) {
  const path = decodeURIComponent(to.pathname).replace(/index\.html$/, '');
  const ids = pages.get(path);
  const fragment = decodeURIComponent(to.hash.slice(1));
  if (ids ? fragment && !ids.has(fragment) : !assets.has(path)) {
    broken.add(`${from} → ${to.pathname}${to.hash}`);
  }
}
if (!pages.size || !links.length) throw new Error('No built pages or links found.');
if (broken.size) throw new Error('Broken internal links:\n' + [...broken].join('\n'));
console.log(`Checked ${links.length} internal links across ${pages.size} pages.`);
