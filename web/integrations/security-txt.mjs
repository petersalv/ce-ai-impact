/**
 * /.well-known/security.txt (RFC 9116): who to write to about a security
 * problem on the site. The contact is the publisher's address from
 * src/content/publisher.ts, and Expires stays under a year from the build, as
 * the RFC recommends, so a site left unbuilt for a year stops vouching for it.
 */
import { URL } from 'node:url';

const DAY_MS = 24 * 60 * 60 * 1000;
export const SECURITY_TXT_LIFETIME_DAYS = 364;

/**
 * @param {{ email: string; site: URL | undefined; now: Date }} options
 * @returns {string}
 */
export function buildSecurityTxt({ email, site, now }) {
  const midnight = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const expires = new Date(midnight + SECURITY_TXT_LIFETIME_DAYS * DAY_MS).toISOString();
  const lines = [`Contact: mailto:${email}`, `Expires: ${expires}`, 'Preferred-Languages: en, es'];
  if (site) lines.push(`Canonical: ${new URL('/.well-known/security.txt', site).href}`);
  return lines.join('\n') + '\n';
}
