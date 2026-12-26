/**
 * Writes robots.txt, sitemap.xml and /.well-known/security.txt after the build.
 * The sitemap needs absolute addresses, so it is only written
 * when SITE_URL is set. Pages marked noindex and redirect pages stay out of it.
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

        const urls = new Set();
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
          if (canonical) urls.add(canonical);
        }
        const body = [...urls]
          .sort((a, b) => a.length - b.length || a.localeCompare(b))
          .map(
            (url) => `  <url><loc>${escapeXml(url)}</loc><lastmod>${lastModified}</lastmod></url>`,
          )
          .join('\n');
        writeFileSync(
          join(root, 'sitemap.xml'),
          `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`,
        );
        logger.info(`sitemap.xml written with ${urls.size} pages.`);
      },
    },
  };
}
