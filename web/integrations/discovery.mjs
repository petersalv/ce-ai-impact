/**
 * Writes robots.txt, sitemap.xml and /.well-known/security.txt after the build.
 * The sitemap needs absolute addresses, so it is only written
 * when SITE_URL is set, with the images and videos of the charts. Pages marked
 * noindex and redirect pages stay out of it.
 * security.txt is only written once the publisher has given a contact.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { URL, fileURLToPath } from 'node:url';
import { buildSecurityTxt } from './security-txt.mjs';

const NOINDEX = /<meta name="robots" content="[^"]*noindex/;
const REDIRECT = /<meta http-equiv="refresh"/i;
const CANONICAL = /<link rel="canonical" href="([^"]+)"/;

function escapeXml(value) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

const JSON_LD = /<script type="application\/ld\+json">(.*?)<\/script>/s;

/**
 * The day a page last changed: the edition's date, or the day its video was published if later.
 * @param {string} html
 * @param {string} edition
 */
export function lastChange(html, edition) {
  const published = /"uploadDate":"(\d{4}-\d{2}-\d{2})/.exec(html)?.[1] ?? '';
  return published > edition ? published : edition;
}

/**
 * Image and video entries for the sitemap, read from the page's own structured data.
 * @param {string} html
 */
export function sitemapMedia(html) {
  const raw = JSON_LD.exec(html)?.[1];
  const nodes = raw ? [JSON.parse(raw)].flat() : [];
  return nodes
    .map((node) => {
      if (node['@type'] === 'ImageObject')
        return [node.contentUrl, node.thumbnailUrl]
          .map((url) => `<image:image><image:loc>${escapeXml(url)}</image:loc></image:image>`)
          .join('');
      if (node['@type'] === 'VideoObject')
        return (
          `<video:video><video:thumbnail_loc>${escapeXml(node.thumbnailUrl[0])}</video:thumbnail_loc>` +
          `<video:title>${escapeXml(node.name)}</video:title>` +
          `<video:description>${escapeXml(node.caption)}</video:description>` +
          `<video:content_loc>${escapeXml(node.contentUrl)}</video:content_loc>` +
          `<video:duration>${/\d+/.exec(node.duration)[0]}</video:duration>` +
          `<video:publication_date>${node.uploadDate}</video:publication_date></video:video>`
        );
      return '';
    })
    .join('');
}

/** @param {{ lastModified: string; securityContact?: string | undefined }} options */
export default function discovery({ lastModified, securityContact }) {
  /** @type {URL | undefined} */
  let site;
  return {
    name: 'aiwe-discovery',
    hooks: {
      'astro:config:done': ({ config }) => {
        site = config.site ? new URL(config.site) : undefined;
      },
      'astro:build:done': ({ dir, pages, logger }) => {
        const root = fileURLToPath(dir);
        const robots = ['User-agent: *', 'Allow: /'];
        if (site) robots.push('', `Sitemap: ${new URL('/sitemap.xml', site).href}`);
        writeFileSync(join(root, 'robots.txt'), robots.join('\n') + '\n');
        if (securityContact) {
          mkdirSync(join(root, '.well-known'), { recursive: true });
          writeFileSync(
            join(root, '.well-known', 'security.txt'),
            buildSecurityTxt({ email: securityContact, site, now: new Date() }),
          );
        }
        if (!site) {
          logger.info('SITE_URL is not set: robots.txt written, sitemap.xml skipped.');
          return;
        }

        /** @type {Map<string, { media: string; changed: string }>} */
        const urls = new Map();
        for (const { pathname } of pages) {
          const file =
            pathname === '' || pathname.endsWith('/')
              ? join(root, pathname, 'index.html')
              : join(root, pathname);
          let html;
          try {
            html = readFileSync(file.endsWith('.html') ? file : `${file}.html`, 'utf8');
          } catch {
            continue;
          }
          if (NOINDEX.test(html) || REDIRECT.test(html)) continue;
          const canonical = CANONICAL.exec(html)?.[1];
          if (canonical)
            urls.set(canonical, {
              media: sitemapMedia(html),
              changed: lastChange(html, lastModified),
            });
        }
        const body = [...urls]
          .sort(([a], [b]) => a.length - b.length || a.localeCompare(b))
          .map(
            ([url, { media, changed }]) =>
              `  <url><loc>${escapeXml(url)}</loc><lastmod>${changed}</lastmod>${media}</url>`,
          )
          .join('\n');
        writeFileSync(
          join(root, 'sitemap.xml'),
          `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">\n${body}\n</urlset>\n`,
        );
        logger.info(`sitemap.xml written with ${urls.size} pages.`);
      },
    },
  };
}
