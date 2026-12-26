/**
 * Cookieless visit counter: Vercel Web Analytics.
 *
 * It is on only when the build sets SITE_ANALYTICS=vercel, and only the
 * Production environment of the Vercel project sets it, so local builds
 * and previews never count visits. The script (about 2 KB gz)
 * is served from the site's own address and sets no cookies. The loader adds it
 * after the load event, at an idle moment, so it stays out of the start-up JS
 * budget and the first view.
 */
export const ANALYTICS_SCRIPT_SRC = '/_vercel/insights/script.js';

export function analyticsEnabled(env: Readonly<Record<string, string | undefined>>): boolean {
  return env.SITE_ANALYTICS === 'vercel';
}

/** Inlined in the head by BaseLayout when analytics is on. */
export const ANALYTICS_LOADER_SCRIPT = `addEventListener('load',function(){function a(){var s=document.createElement('script');s.src='${ANALYTICS_SCRIPT_SRC}';s.defer=true;document.head.appendChild(s)};'requestIdleCallback'in window?requestIdleCallback(a,{timeout:4000}):setTimeout(a,0)},{once:true})`;
