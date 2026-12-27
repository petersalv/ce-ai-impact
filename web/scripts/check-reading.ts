import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { exerciseFor, finalMetrics } from '../src/lib/fixed';
import { getAllTerritories } from '../src/lib/territories';
import {
  formatSignedPp,
  formatPercent,
  formatCompactCount,
  formatOrdinal,
  formatEur,
  formatEurCompactFromMeur,
} from '../src/lib/format';
import { chromium } from 'playwright-core';

// Run against a fresh build. Keep browser QA separate so building the study needs no browser.
const routes = readdirSync('dist/report', { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && entry.name !== 'gr')
  .map((entry) => entry.name);
if (routes.length !== 28) throw Error('Expected 28 reports. Run npm run build first.');
const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
);
const editions = new Map(getAllTerritories().map((t) => [t.slug, t]));
const issues: string[] = [];
const count = (line: string) => line.split(/\s+/).filter((w) => /[\p{L}\d]/u.test(w)).length;
console.log(
  'Route / main reading / all visible words including chart labels and controls / cold first view',
);
// Every file a cold load asks for before the fonts settle, gzip for text (450 KB).
const requested = new Set<string>();
const wire = (file: string) => {
  const bytes = readFileSync(file);
  return /\.(woff2|png|jpe?g|webp|avif|gif)$/.test(file) ? bytes.length : gzipSync(bytes).length;
};
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    reducedMotion: 'reduce',
  });
  const origin = 'http://report.test';
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    const file = join('dist', url.pathname.replace(/\/$/, '/index.html'));
    requested.add(file);
    return route.fulfill({ path: file });
  });
  page.on('pageerror', (err) => issues.push(err.message));
  for (const slug of routes) {
    requested.clear();
    await page.goto(origin + '/report/' + slug + '/');
    const { prose, all, notes, stages } = await page.evaluate(async () => {
      await document.fonts.ready;
      // Count the first reading down the entire page, including notes, warnings and bridges.
      // Keep an independent total for chart labels, navigation, controls and metadata too.
      const all: string[] = [],
        prose: string[] = [];
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      const range = document.createRange();
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const el = n.parentElement!;
        const text = n.textContent?.trim().replace(/\s+/g, ' ');
        if (
          !text ||
          // Notes and sources (9.6) is the appendix a reader opens on purpose.
          el.closest('script,style,noscript,.sr-only,select,.report-notes') ||
          !el.checkVisibility({ visibilityProperty: true })
        )
          continue;
        range.selectNodeContents(n);
        if (!range.getClientRects().length) continue;
        all.push(text);
        if (
          el.closest(
            'h1,h2,h3,p,figcaption,.closing-takeaways li,.bridge,.next,.ch04-concentration-band,.mean-size',
          ) &&
          !el.closest('button,summary,.type-meta,.story-meta,.evidence-links,svg,nav')
        )
          prose.push(text);
      }
      // Key findings keeps to its three figures; the coverage caveat sits beside the rate in 03.
      const notes = ['#employee-share'].map(
        (id) => document.querySelector<HTMLElement>(id + ' .coverage-note')?.innerText ?? '',
      );
      const stages = document.querySelectorAll('section[id] h2').length;
      return { prose: prose.join(' '), all: all.join(' '), notes, stages };
    });
    const firstView = [...requested].reduce((sum, file) => sum + wire(file), 0);
    console.log(slug, count(prose), count(all), (firstView / 1024).toFixed(0) + ' KB');
    if (process.argv.includes('--verbose')) console.log(prose);
    const fail = (why: string) => issues.push(slug + ' ' + why);
    if (
      stages < 8 ||
      !prose.includes('Technical exposure is an estimate.') ||
      !prose.includes('One year without pay') ||
      !prose.includes('What does it add up to')
    )
      fail('incomplete report');
    // The full economic chapter is intentional. Word counts are reported for editorial review.
    if (firstView > 450 * 1024) fail('sends more than 450 KB before the first view');
    if (
      /\bhover\b|above the EU average|1 mark = 0\.01 pp/i.test(all) ||
      !all.includes('1 mark = 0.01% of covered employees')
    )
      fail('check touch copy and field unit');
    const check = await page.evaluate(() => {
      const keys = [
        'opening',
        'key-findings',
        'businesses',
        'people-tasks',
        'exposure',
        'employee-share',
        'occupational-mix',
        'industry-comparison',
        'across-europe',
        'across-europe-ranks',
        'eu-concentration',
        'impact',
        'workless',
        'education',
        'households-finances',
        'flows',
        'arrears',
        'support',
        'public-accounts',
        'borrowing',
        'closing',
        'conclusion',
      ];
      const nodes = keys.map((k) => document.getElementById(k));
      const ordered = nodes.every(
        (n, i) =>
          n &&
          (i === 0 ||
            Boolean(nodes[i - 1]!.compareDocumentPosition(n) & Node.DOCUMENT_POSITION_FOLLOWING)),
      );
      return {
        ordered,
        island: !!document.querySelector('[data-island] [data-scroll-progress]'),
        values: Array.from(document.querySelectorAll('#closing .final-plate tbody td'), (td) =>
          td.textContent!.trim(),
        ),
        kpis: document.querySelectorAll('#closing .final-plate tbody tr').length,
        findings: Array.from(
          document.querySelectorAll<HTMLAnchorElement>('.v7-findings a'),
          (a) => ({
            label: a.innerText,
            hash: a.hash,
            target: document.querySelector<HTMLElement>(a.hash)?.innerText,
          }),
        ),
        pay: document.querySelector('#pay-protection')?.textContent,
        claims: ['households-finances', 'public-accounts'].map(
          (id) => document.querySelector(`#${id} h2`)?.textContent,
        ),
        dots: [...document.querySelectorAll('.dot-field i')].map((dot) => dot.className),
        sums: Array.from(document.querySelectorAll('.final-sums strong'), (el) => el.textContent),
        surplus: document.querySelector('#borrowing .story-copy')?.textContent,

        noReplay:
          !document.querySelector('.rewatch') && !document.body.innerText.includes('Replay chart'),
        noOverflow: document.documentElement.scrollWidth <= innerWidth + 1,
      };
    });
    if (!check.ordered || check.kpis !== 4 || !check.island || !check.noReplay || !check.noOverflow)
      fail('V7 sequence or layout ' + JSON.stringify(check));
    const expected = finalMetrics(exerciseFor(editions.get(slug)!)).flatMap((metric) =>
      metric.values.map((n, i) =>
        metric.people
          ? (i === 2 ? '+' : '') + formatCompactCount(n)
          : i === 2
            ? formatSignedPp(n)
            : formatPercent(n),
      ),
    );
    if (expected.length !== check.values.length || expected.some((v, i) => check.values[i] !== v))
      fail('incorrect closing figures');
    const t = editions.get(slug)!;
    const x = exerciseFor(t);
    const exposed = formatCompactCount(t.exposure.exposedEmployees);
    const clerical = t.exposure.byOccupation
      .filter((o) => o.isco.startsWith('4'))
      .reduce((sum, o) => sum + o.exposedEmployees, 0);
    const geography = t.isEu
      ? [
          formatPercent(
            (100 *
              ['de', 'fr', 'it'].reduce(
                (sum, id) => sum + editions.get(id)!.exposure.exposedEmployees,
                0,
              )) /
              t.exposure.exposedEmployees,
          ),
        ]
      : [formatOrdinal(t.acrossEurope.shareRank!), formatOrdinal(t.acrossEurope.countRank!)];
    const findings = [
      [
        '#employee-share',
        [
          exposed,
          formatPercent(t.exposure.exposureSharePct),
          formatCompactCount(t.exposure.includedEmployees),
        ],
      ],
      ['#occupational-mix', [formatPercent((100 * clerical) / t.exposure.exposedEmployees)]],
      [t.isEu ? '#eu-concentration' : '#across-europe-ranks', geography],
    ] as const;
    for (const [i, [hash, figures]] of findings.entries()) {
      const link = check.findings[i];
      if (
        link?.hash !== hash ||
        figures.some((v) => !link.label.includes(v) || !link.target?.includes(v))
      )
        fail('missing or inconsistent finding at ' + hash);
    }
    if (
      !check.pay?.includes(
        formatEur(t.payAndProtection.payGate.perValuedWorker2025Eur!.netTakeHome),
      )
    )
      fail('inconsistent take-home pay');
    if (
      !check.claims[0]?.includes(formatEurCompactFromMeur(x.loss)) ||
      !check.claims[1]?.includes(formatEurCompactFromMeur(x.borrowing))
    )
      fail('incorrect headline amounts in 06 or 07');
    const dots = (name: string) => check.dots.filter((dot) => dot === name).length;
    if (
      check.dots.length !== 100 ||
      dots('dot-before') !== Math.round(x.rate[0]) ||
      dots('dot-before') + dots('dot-added') !== Math.round(x.rate[1])
    )
      fail('incorrect dots in 05');
    if (
      check.sums[0] !== '−' + formatEurCompactFromMeur(x.loss) ||
      check.sums[1] !== '+' + formatEurCompactFromMeur(x.borrowing)
    )
      fail('incorrect household or government total');
    const balance = t.householdsAndFinances.forecastPublicBalancePctGdp2027;
    if (balance && balance > 0 && !check.surplus?.includes(formatPercent(balance)))
      fail('missing opening surplus');
    const limits: Record<string, string[]> = {
      pt: ['724,630', 'mining and manufacturing'],
      ie: ['16,170', 'mining and energy supply'],
    };
    if (limits[slug]?.some((term) => notes.some((note) => !note.includes(term))))
      fail('missing coverage beside a rate');
    if (slug === 'pt' && !prose.includes('Our estimate still leaves this sector out'))
      fail('missing manufacturing note');
  }
} finally {
  await browser.close();
}
if (issues.length) throw Error(issues.join('\n'));
