/**
 * Tells IndexNow (Bing, Yandex, Seznam, Naver and others) which pages changed,
 * after a publication. It reads the URLs from
 * dist/sitemap.xml, so run it after `npm run build` with SITE_URL set, and only
 * once that deployment is live on the domain: `npm run indexnow`. Add
 * `-- --dry-run` to print the request without sending it. The key file in
 * public/ shows that the site owns the key.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

export const INDEXNOW_KEY = '712220a31ce078d7eb0713f9c6d0a4f3';
export const INDEXNOW_ENDPOINT = 'https://api.indexnow.org/indexnow';

export interface IndexNowRequest {
  host: string;
  key: string;
  keyLocation: string;
  urlList: string[];
}

export function indexNowRequest(sitemapXml: string, siteUrl: string): IndexNowRequest {
  const site = new URL(siteUrl);
  const urlList = [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, loc]) =>
    loc!.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>'),
  );
  if (urlList.length === 0) throw new Error('The sitemap lists no pages.');
  for (const url of urlList) {
    if (new URL(url).host !== site.host) throw new Error(`${url} is not on ${site.host}`);
  }
  return {
    host: site.host,
    key: INDEXNOW_KEY,
    keyLocation: new URL(`/${INDEXNOW_KEY}.txt`, site).href,
    urlList,
  };
}

const isDirectRun =
  process.argv[1] !== undefined &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectRun) {
  const siteUrl = process.env.SITE_URL;
  if (!siteUrl) throw new Error('Set SITE_URL to the public domain, as for the build.');
  const body = indexNowRequest(readFileSync('dist/sitemap.xml', 'utf8'), siteUrl);
  if (process.argv.includes('--dry-run')) {
    console.log(JSON.stringify(body, null, 2));
  } else {
    const response = await fetch(INDEXNOW_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify(body),
    });
    console.log(
      `[indexnow] ${response.status} ${response.statusText} for ${body.urlList.length} URLs`,
    );
    if (!response.ok) process.exit(1);
  }
}
