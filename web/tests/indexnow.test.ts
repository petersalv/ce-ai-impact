import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { INDEXNOW_KEY, indexNowRequest } from '../scripts/indexnow.ts';

describe('IndexNow', () => {
  it('serves the key from public/ under its own name', () => {
    expect(INDEXNOW_KEY).toMatch(/^[a-f0-9]{32}$/);
    expect(readFileSync(`public/${INDEXNOW_KEY}.txt`, 'utf8')).toBe(INDEXNOW_KEY);
  });

  it('lists every sitemap page on the site host', () => {
    const sitemap =
      '<urlset><url><loc>https://aiexposure.eu/</loc></url><url><loc>https://aiexposure.eu/report/es/?a=1&amp;b=2</loc></url></urlset>';
    expect(indexNowRequest(sitemap, 'https://aiexposure.eu')).toEqual({
      host: 'aiexposure.eu',
      key: INDEXNOW_KEY,
      keyLocation: `https://aiexposure.eu/${INDEXNOW_KEY}.txt`,
      urlList: ['https://aiexposure.eu/', 'https://aiexposure.eu/report/es/?a=1&b=2'],
    });
    expect(() =>
      indexNowRequest('<loc>https://example.org/</loc>', 'https://aiexposure.eu'),
    ).toThrow();
  });
});
