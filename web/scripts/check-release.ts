/**
 * Gate before any public release. The site builds and
 * passes QA without these items, but it must not be published until each one
 * is in place. Run after `npm run build` with the same SITE_URL.
 */
import { existsSync, readFileSync } from 'node:fs';
import process from 'node:process';
import { AUTHOR_PROFILE } from '../src/content/author.ts';
import { SITE_PUBLISHER } from '../src/content/publisher.ts';

const missing: string[] = [];

const siteUrl = process.env.SITE_URL ?? '';
if (!/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}\/?$/.test(siteUrl)) {
  missing.push(
    'SITE_URL is not set to the public https domain, so canonical and preview URLs are not absolute.',
  );
}

if (!AUTHOR_PROFILE) {
  missing.push(
    'About Me has no author text. Add the author’s approved words to src/content/author.ts.',
  );
} else {
  // The name is optional: the author may prefer not to give one.
  if (AUTHOR_PROFILE.bio.length === 0 || AUTHOR_PROFILE.bio.some((paragraph) => !paragraph.trim()))
    missing.push('The author profile needs a bio with no empty paragraphs.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(AUTHOR_PROFILE.approvedOn))
    missing.push('The author profile needs the date the author approved it.');
  if (AUTHOR_PROFILE.portrait && !existsSync(`public${AUTHOR_PROFILE.portrait.src}`)) {
    missing.push(`The portrait ${AUTHOR_PROFILE.portrait.src} is not in public/.`);
  }
}

if (!SITE_PUBLISHER) {
  missing.push(
    'The privacy page has no publisher. Add the contact address and country to src/content/publisher.ts.',
  );
} else if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(SITE_PUBLISHER.email) || !SITE_PUBLISHER.country.trim()) {
  missing.push('The privacy publisher needs a contact address and a country.');
}

if (existsSync('dist/index.html')) {
  const home = readFileSync('dist/index.html', 'utf8');
  if (!/<meta property="og:image" content="https:\/\//.test(home)) {
    missing.push('The built Home has a relative og:image. Rebuild with SITE_URL set.');
  }
} else {
  missing.push('No build found in dist/. Run npm run build with SITE_URL set.');
}

if (missing.length) {
  console.error('Not ready for release:\n- ' + missing.join('\n- '));
  process.exit(1);
}
console.log(
  'Release items are in place: domain, author text, privacy contact and absolute preview URLs.',
);
