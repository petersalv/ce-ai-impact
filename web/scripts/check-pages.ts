/**
 * Check what every built page tells browsers and link previews:
 * one title and one h1, a description, a canonical address or noindex,
 * Open Graph tags, and no unfinished copy in the visible text.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join, sep } from 'node:path';
import { parse, type DefaultTreeAdapterMap } from 'parse5';

type Node = DefaultTreeAdapterMap['node'];
type Element = DefaultTreeAdapterMap['element'];

const REQUIRED_PROPERTIES = [
  'og:site_name',
  'og:locale',
  'og:type',
  'og:title',
  'og:description',
  'og:image',
  'og:image:alt',
];
const MAX_DESCRIPTION = 200;
const UNFINISHED_COPY: Array<{ label: string; regex: RegExp }> = [
  { label: 'lorem ipsum', regex: /\blorem\b/i },
  { label: 'TODO', regex: /\b(TODO|TBD|FIXME)\b/ },
  { label: 'reserved route', regex: /\breserved route\b/i },
  { label: 'build phase', regex: /\bphase\s+\d/i },
  { label: 'coming soon', regex: /\bcoming soon\b/i },
  { label: 'placeholder', regex: /\bplaceholder\b/i },
  { label: 'undefined or NaN', regex: /\b(undefined|NaN)\b/ },
];

function elements(node: Node, out: Element[] = []): Element[] {
  if ('tagName' in node) out.push(node);
  if ('childNodes' in node) for (const child of node.childNodes) elements(child, out);
  if (node.nodeName === 'template' && 'content' in node) elements(node.content as Node, out);
  return out;
}

function attr(element: Element, name: string): string | undefined {
  return element.attrs.find((a) => a.name === name)?.value;
}

function text(node: Node): string {
  if (node.nodeName === '#text' && 'value' in node) return node.value;
  if ('tagName' in node && ['script', 'style', 'template'].includes(node.tagName)) return '';
  return 'childNodes' in node ? node.childNodes.map(text).join(' ') : '';
}

const problems: string[] = [];
const titles = new Map<string, string>();
const files = readdirSync('dist', { recursive: true, encoding: 'utf8' }).filter((name) =>
  name.endsWith('.html'),
);

for (const file of files) {
  const route = ('/' + file.split(sep).join('/')).replace(/index\.html$/, '');
  // Parse the fallbacks too. Data keys and official query URLs can still use Eurostat IDs.
  const document = parse(readFileSync(join('dist', file), 'utf8'), { scriptingEnabled: false });
  const all = elements(document);
  const report = (message: string): void => {
    problems.push(`${route}: ${message}`);
  };

  const html = all.find((el) => el.tagName === 'html');
  if (attr(html!, 'lang') !== 'en-GB') report('html lang is not en-GB');

  const titleElements = all.filter((el) => el.tagName === 'title');
  const title = titleElements[0] ? text(titleElements[0]).trim() : '';
  if (titleElements.length !== 1 || !title) report('needs exactly one non-empty <title>');
  else if (titles.has(title)) report(`title repeats ${titles.get(title)}: "${title}"`);
  else titles.set(title, route);

  const meta = (key: 'name' | 'property', value: string): string | undefined => {
    const element = all.find((el) => el.tagName === 'meta' && attr(el, key) === value);
    return element && attr(element, 'content');
  };

  const description = meta('name', 'description') ?? '';
  if (!description) report('missing meta description');
  if (description.length > MAX_DESCRIPTION)
    report(`description is ${description.length} characters`);

  const noindex = /\bnoindex\b/.test(meta('name', 'robots') ?? '');
  const canonical = all.filter((el) => el.tagName === 'link' && attr(el, 'rel') === 'canonical');
  if (noindex === (canonical.length === 1))
    report('needs either one canonical link or robots noindex');
  const canonicalHref = canonical[0] ? (attr(canonical[0], 'href') ?? '') : '';
  if (canonical[0] && new URL(canonicalHref, 'https://site.invalid').pathname !== route) {
    report(`canonical ${canonicalHref} differs from route`);
  }

  for (const property of REQUIRED_PROPERTIES)
    if (!meta('property', property)) report(`missing ${property}`);
  if (meta('property', 'og:title') !== title) report('og:title differs from <title>');
  if (meta('property', 'og:description') !== description)
    report('og:description differs from the description');
  if (!meta('name', 'twitter:card')) report('missing twitter:card');

  if (!noindex && !/max-image-preview:large/.test(meta('name', 'robots') ?? ''))
    report('indexable page lacks max-image-preview:large');
  for (const script of all.filter(
    (el) => el.tagName === 'script' && attr(el, 'type') === 'application/ld+json',
  )) {
    try {
      const raw = script.childNodes.map((child) => ('value' in child ? child.value : '')).join('');
      const nodes = [JSON.parse(raw || 'null')].flat() as Array<Record<string, unknown> | null>;
      if (
        !nodes.every((node) => node && node['@context'] === 'https://schema.org' && node['@type'])
      ) {
        report('structured data node without @context or @type');
      }
      // A licence in the structured data must also be a visible rel="license" link.
      for (const node of nodes) {
        const licence = node?.license;
        if (
          typeof licence === 'string' &&
          !all.some(
            (el) =>
              el.tagName === 'a' &&
              attr(el, 'href') === licence &&
              (attr(el, 'rel') ?? '').split(/\s+/).includes('license'),
          )
        )
          report(`structured data names the licence ${licence} but the page does not show it`);
      }
    } catch {
      report('structured data is not valid JSON');
    }
  }

  const isRedirect = all.some(
    (el) => el.tagName === 'meta' && attr(el, 'http-equiv')?.toLowerCase() === 'refresh',
  );
  const h1Count = all.filter((el) => el.tagName === 'h1').length;
  if (!isRedirect && h1Count !== 1) report(`has ${h1Count} h1 elements`);

  const body = all.find((el) => el.tagName === 'body');
  const visible = body ? text(body).replace(/\s+/g, ' ') : '';
  const accessibleText = all.flatMap((el) =>
    el.attrs
      .filter(({ name }) => ['aria-label', 'alt', 'title', 'placeholder'].includes(name))
      .map(({ value }) => value),
  );
  const copy = [title, description, visible, ...accessibleText].join(' ');
  if (/EU27_2020/i.test(copy)) report('reader-facing text contains EU27_2020');
  if (/\b0\.00\s*pp\s+vs\s+EU-27/i.test(copy)) report('EU-27 compared with itself');
  for (const el of all) {
    // 9.6 · One reference per figure: a source credit and a numbered note. A
    // block that closes on several figures merges their credits into one line
    // and keeps one note per figure.
    if (attr(el, 'class')?.split(/\s+/).includes('evidence-links')) {
      const notes = el.childNodes.find(
        (child): child is Element =>
          'tagName' in child && attr(child, 'class') === 'evidence-links__notes',
      );
      const buttons = (notes?.childNodes ?? []).filter(
        (child): child is Element => 'tagName' in child && child.tagName === 'button',
      );
      const figures = buttons.map((b) => attr(b, 'data-figure'));
      if (
        !buttons.length ||
        buttons.some((b) => attr(b, 'data-detail') !== 'overview' || !attr(b, 'data-figure')) ||
        new Set(figures).size !== figures.length ||
        !/^Sources? ?: /.test(text(el).replace(/\s+/g, ' ').trim())
      )
        report('expected a source credit and one note per figure');
    }
    if (el.tagName === 'a' && text(el).includes('↗')) {
      const href = attr(el, 'href') ?? '';
      if (
        !/^https?:\/\//.test(href) ||
        new URL(href).origin === new URL(canonicalHref, 'https://site.invalid').origin
      )
        report('internal link marked as external');
    }
    if (attr(el, 'data-evidence-trigger') === undefined) continue;
    const label = text(el).replace(/\s+/g, ' ').trim();
    const detail = attr(el, 'data-detail');
    if (!(
      (/^Note \d+ ?†?$/.test(label) && detail === 'overview') ||
      (/^(Calculation|Definition) and data$/.test(label) && detail === 'calculation')
    ))
      report(`unexpected evidence action "${label}" for ${detail}`);
  }
  for (const { label, regex } of UNFINISHED_COPY)
    if (regex.test(visible)) report(`visible text contains ${label}`);
}

if (!files.length) throw new Error('No built pages found. Run the build first.');
if (problems.length) throw new Error('Page checks failed:\n' + problems.join('\n'));
console.log(
  `Checked titles, descriptions, canonical or noindex, Open Graph and headings on ${files.length} pages.`,
);
