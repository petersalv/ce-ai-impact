import assert from 'node:assert/strict';
import { join } from 'node:path';
import { chromium, type Page } from 'playwright-core';

const origin = 'http://report.test';
const browser = await chromium.launch({
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
  ignoreDefaultArgs: ['--disable-back-forward-cache'],
});
const errors: string[] = [];
async function setup(page: Page) {
  page.setDefaultTimeout(7000);
  page.on('pageerror', (err) => errors.push(err.message));
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    return route.fulfill({ path: join('dist', url.pathname.replace(/\/$/, '/index.html')) });
  });
}
try {
  const viewport = { width: 390, height: 844 };
  const page = await browser.newPage({ viewport, isMobile: true, hasTouch: true });
  await setup(page);
  const settle = async () => {
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(500);
  };
  const scroll = async (selector: string, top: number) => {
    await page
      .locator(selector)
      .evaluate(
        (el, top) => scrollBy({ top: el.getBoundingClientRect().top - top, behavior: 'instant' }),
        top,
      );
    await page.waitForTimeout(260);
  };
  const expectState = async (selector: string, attribute: string, value: string) => {
    await page.waitForSelector(selector + '[' + attribute + '="' + value + '"]', {
      state: 'attached',
    });
  };
  // The close of a report: the outline fills the screen and the sentence appears, both ways.
  const checkConclusion = async () => {
    const scene = page.locator('[data-arrival][data-live]');
    await scene.waitFor({ state: 'attached' });
    const range = await scene.evaluate((el) => el.clientHeight - innerHeight);
    const at = async (progress: number) => {
      await scroll('[data-arrival]', -range * progress);
      await page.waitForTimeout(550);
      return scene.evaluate((el) => {
        const title = el.querySelector('h2')!.getBoundingClientRect();
        const shape = JSON.parse((el as HTMLElement).dataset.arrival!) as { r: number };
        const box = el.querySelector('svg')!.viewBox.baseVal;
        return {
          arrived: el.hasAttribute('data-arrived'),
          opacity: Number(getComputedStyle(el.querySelector('.arrival-answer')!).opacity),
          inView: title.top >= 60 && title.bottom <= innerHeight,
          filled: Math.hypot(box.width, box.height) / 2 < shape.r,
        };
      });
    };
    for (const progress of [0, 0.7, 1, 0]) {
      const state = await at(progress);
      const done = progress > 0.6;
      assert.equal(state.arrived, done, 'conclusion at ' + progress);
      assert.equal(state.opacity, done ? 1 : 0);
      if (done) assert(state.inView && state.filled, 'conclusion cut or with sea in view');
    }
  };
  // A true mouse viewport as well as a touch viewport. Check the reading position
  // at the turn from chapter 04 to 05, retained across a pause.
  const desktop = await browser.newPage({ viewport: { width: 1366, height: 650 } });
  await setup(desktop);
  for (const screen of [desktop, page]) {
    await screen.goto(origin + '/report/es/');
    await screen.evaluate(() => document.fonts.ready);
    await screen.waitForSelector('[data-arrival][data-live]', { state: 'attached' });
    const turn = screen.locator('#across-europe .bridge');
    await turn.evaluate((el) =>
      scrollBy({ top: el.getBoundingClientRect().top - 100, behavior: 'instant' }),
    );
    await screen.waitForTimeout(300);
    for (const paused of ['true', 'false']) {
      const toggle = screen.locator('[data-motion-toggle]');
      await toggle.click();
      await screen.waitForSelector('[data-motion-toggle][data-paused="' + paused + '"]', {
        state: 'attached',
      });
      await screen.waitForTimeout(280);
      assert(
        Math.abs((await turn.evaluate((el) => el.getBoundingClientRect().top)) - 100) < 3,
        'lost the transition when changing motion',
      );
    }
    const label = screen.locator('.arrival-label');
    const top = await label.evaluate(
      (el) => el.getBoundingClientRect().top - el.parentElement!.getBoundingClientRect().top,
    );
    assert(top >= 64, 'conclusion overlaps the header');
  }
  await desktop.close();
  await page.setViewportSize({ width: 390, height: 580 });
  await settle();
  assert.equal(await page.locator('[data-arrival][data-live]').count(), 0);
  await page.setViewportSize(viewport);
  await settle();
  assert.equal(await page.locator('[data-arrival][data-live]').count(), 1);
  console.log('Reading position and conclusion across viewport changes passed.');
  for (const slug of ['eu-27', 'es']) {
    await page.goto(origin + '/report/' + slug + '/');
    await settle();
    await expectState('[data-island]', 'data-island-state', 'full');
    // The full phone screen can be 844 px high while the in-app browser
    // provides just 724 px or less. Exercise both, including the 640 px limit.
    for (const [width, height] of [
      [393, 724],
      [360, 640],
      [390, 844],
    ] as const) {
      await page.setViewportSize({ width, height });
      await settle();
      for (const kind of ['business', 'sector']) {
        const selector = '#' + kind + '-comparison';
        const chart = page.locator(selector);
        await chart.locator('.pair-tabs').waitFor();
        assert(
          await chart.evaluate((el) => el.classList.contains('guided')),
          slug + ' ' + kind + ' static at ' + height,
        );
        assert.equal(await chart.locator('.pair-view:visible').count(), 1);
        const touch = await chart.locator('button').first().boundingBox();
        assert(touch && touch.height >= 44);
        const plate = chart.locator('.comparison-plate');
        assert(await plate.evaluate((el) => el.clientHeight <= innerHeight * 0.42));
        const rest = await chart.evaluate((el) => parseFloat(el.style.getPropertyValue('--rest')));
        assert(Number.isFinite(rest));
        for (const [offset, expected] of [
          [0, '0'],
          [250, '1'],
          [0, '0'],
        ] as const) {
          if (expected === '1') {
            // Observe the switch in the same frame as the scroll. A single delayed
            // sample can miss the whole animation on a busy test machine.
            const intermediate = await chart.evaluate(async (el, top) => {
              scrollBy({ top: el.getBoundingClientRect().top - top, behavior: 'instant' });
              const until = performance.now() + 1500;
              while (performance.now() < until) {
                await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
                if (el.dataset.side !== '1') continue;
                const marks = [...el.querySelectorAll('.pair-view:not([hidden]) .pair-track i')];
                if (
                  marks.some((mark) => {
                    const scale = new DOMMatrix(getComputedStyle(mark).transform).a;
                    return scale > 0 && scale < 1;
                  })
                )
                  return true;
              }
              return false;
            }, rest - offset);
            assert(intermediate, kind + ' did not draw after switching');
          } else await scroll(selector, rest - offset);
          await expectState(selector, 'data-side', expected);
          const rect = await plate.boundingBox();
          assert(rect && rect.y >= 65 && rect.y + rect.height < height);
        }
        await chart.locator('button').last().click();
        await scroll(selector, rest - 15);
        await expectState(selector, 'data-side', '1');
      }
      await checkConclusion();
    }
    const ring = page.locator('[data-fold]');
    for (const size of [
      { width: 393, height: 724 },
      { width: 1440, height: 900 },
    ]) {
      await page.setViewportSize(size);
      await settle();
      await scroll('#eu-concentration', 72);
      const positions = await ring.evaluate((el) => {
        const scene = el.closest<HTMLElement>('[data-scene="fold"]')!;
        const box = scene.getBoundingClientRect();
        const narrow = scene.dataset.sceneLive === 'narrow';
        const start =
          parseFloat(scene.style.getPropertyValue('--scene-top')) -
          (narrow ? scene.querySelector<HTMLElement>('.scene-head')!.offsetHeight + 28 : 0);
        const end = narrow
          ? scene.querySelector('.fold-track')!.getBoundingClientRect().bottom
          : box.bottom;
        const stop =
          parseFloat(scene.style.getPropertyValue('--scene-top')) +
          el.getBoundingClientRect().height -
          (end - box.top);
        // The last part of the track holds the completed chart for reading.
        return [start, start + (stop - start) / 3, stop];
      });
      for (const n of [1, 2, 3, 2, 1]) {
        await scroll('#eu-concentration', positions[n - 1]!);
        await expectState('[data-fold]', 'data-step', String(n));
        assert.equal(await ring.locator('[data-fold-value]:visible').count(), 1);
        if (n === 3) {
          assert.equal(await ring.locator('strong:visible').textContent(), '52.79%');
          if (size.width < 900) {
            const box = await ring.boundingBox();
            const call = await page.locator('.fold-body').boundingBox();
            assert(box && call && box.y + box.height <= call.y);
          }
        }
      }
      await ring.locator('button').last().click();
      await scroll('#eu-concentration', positions[1]!);
      await expectState('[data-fold]', 'data-step', '3');
      await expectState('[data-fold-caption="3"]', 'data-state', 'now');
      await scroll('#closing', 72);
    }
    await page.setViewportSize(viewport);
    await settle();
    const rank = page.locator('#across-europe-ranks');
    const { start, range } = await rank.evaluate((el) => {
      const head = el.querySelector<HTMLElement>('.scene-head')!.offsetHeight + 28;
      return {
        start: parseFloat(getComputedStyle(el).getPropertyValue('--scene-top')) - head,
        range:
          el.getBoundingClientRect().height -
          el.querySelector<HTMLElement>('.scene-stage')!.offsetHeight -
          head,
      };
    });
    for (const fraction of [0.58, 0.86, 0.58]) {
      await scroll('#across-europe-ranks', start - range * fraction);
      const metric = fraction > 0.7 ? 'contribution' : 'count';
      await expectState('[data-ch04-metric="' + metric + '"]', 'aria-pressed', 'true');
      const labels = await rank.locator('[data-rank-value]').allTextContents();
      assert.equal(labels.length, slug === 'es' ? 1 : 3);
      assert(labels.every((value) => value.includes('%') === (metric === 'contribution')));
    }
    await page.locator('[data-ch04-metric="count"]').click();
    await scroll('#across-europe-ranks', start - range * 0.9);
    await expectState('[data-ch04-metric="count"]', 'aria-pressed', 'true');
    // Chapters 05 to 07 follow the finger both ways: each drawing opens empty,
    // fills with the scroll, empties on the way back and leaves the amounts alone.
    for (const [figure, property, from, to] of [
      ['[data-year-clock]', '--year', 72, 12],
      ['[data-workforce]', '--filled', 88, 48],
      ['[data-pay-split]', '--drawn', 84, 48],
      ['[data-pay-split]', '--covered', 44, 16],
      ['[data-pay-join]', '--drawn', 74, 22],
    ] as const) {
      const at = (share: number) => (viewport.height * (from + (to - from) * share)) / 100;
      const words = await page.locator(figure).locator('strong').allTextContents();
      for (const share of [-0.1, 0.5, 1.1, 0.5, -0.1]) {
        await scroll(figure, at(share));
        const value = await page
          .locator(figure)
          .evaluate((el, name) => Number(getComputedStyle(el).getPropertyValue(name)), property);
        assert(
          Math.abs(value - Math.min(1, Math.max(0, share))) < 0.02,
          `${figure} ${property} reads ${value} at ${share}`,
        );
        assert.deepEqual(await page.locator(figure).locator('strong').allTextContents(), words);
      }
    }
    // Pausing in Chapter 05 finishes the drawings and keeps the reader's place.
    await scroll('#impact', 20);
    const place = await page.locator('#impact h2').evaluate((el) => el.getBoundingClientRect().top);
    await page.locator('[data-motion-toggle]').click();
    await expectState('[data-motion-toggle]', 'data-paused', 'true');
    assert.equal(
      await page.locator('[data-clock-date]').textContent(),
      '1 January to 31 December 2027',
    );
    assert(
      Math.abs(
        (await page.locator('#impact h2').evaluate((el) => el.getBoundingClientRect().top)) - place,
      ) < 2,
      'pausing moves the page',
    );
    await page.locator('[data-motion-toggle]').click();
    // A link from the conclusion opens the disclosure it lands on.
    await page.evaluate(() => (location.hash = '#support'));
    await page.waitForFunction(() => document.querySelector<HTMLDetailsElement>('#support')!.open);
    await scroll('#workless', 100);
    const note = page.locator('#workless [data-figure="one-year"]').first();
    await note.click();
    await page.locator('[data-evidence-title]').waitFor();
    await page.keyboard.press('Escape');
    await page.locator('[data-evidence-title]').waitFor({ state: 'hidden' });
    assert(await note.evaluate((el) => el === document.activeElement));
    for (const [width, height] of [
      [320, 568],
      [360, 640],
      [390, 664],
      [393, 724],
      [430, 932],
      [810, 1024],
      [844, 390],
      [1024, 768],
      [1440, 900],
      [390, 844],
    ] as const) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(350);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      assert(overflow <= 1, slug + ' overflows at ' + width + ' by ' + overflow);
    }
    console.log(
      slug +
        ' • reversible comparisons, direct choices, KPI sequence, evidence return and ten viewports',
    );
  }
  // A figure that draws itself is met in its opening pose as it comes up from
  // below, never shown finished and then wound back to draw again.
  await page.setViewportSize(viewport);
  await page.goto(origin + '/report/eu-27/');
  await settle();
  const drawn = (selector: string) =>
    page
      .locator(selector)
      .first()
      .evaluate((el) => {
        const { transform, opacity } = getComputedStyle(el);
        const flat = transform === 'none' || transform === 'matrix(1, 0, 0, 1, 0, 0)';
        return flat && Number(opacity) > 0.99;
      });
  // In reading order: each jump lands on a figure that has not been reached yet.
  for (const [figure, mark] of [
    ['.ch04-gap-list', '.ch04-gap-list .ch04-bar-fill'],
    ['.delta-row >> nth=0', '.delta-row .delta-track i'],
    ['[data-cushion="true"]', '[data-cushion="true"] .cushion-bar i'],
  ] as const) {
    await scroll(figure, viewport.height - 30);
    assert(!(await drawn(mark)), figure + ' comes into view already drawn');
    await scroll(figure, viewport.height * 0.3);
    await page.waitForTimeout(1600);
    assert(await drawn(mark), figure + ' does not finish drawing');
  }
  // Each figure draws once per visit: read again, from above or from below, it stays as it is.
  await scroll('[data-cushion]', 120);
  assert(await drawn('.cushion-bar i'), 'the drawn figure is wound back when read from above');
  await page.waitForTimeout(400);
  assert(await drawn('.cushion-bar i'), 'the drawn figure replays when read from above');
  await scroll('[data-cushion]', viewport.height + 160);
  await page.waitForTimeout(600);
  await scroll('[data-cushion]', viewport.height - 30);
  assert(await drawn('.cushion-bar i'), 'the drawn figure is set up to draw again');
  // Words and figures never wait for a figure to draw.
  await page.goto(origin + '/report/es/');
  await settle();
  const faint = await page.evaluate(() =>
    ['.workforce-dots', '.year-of-pay', '.cushion', '.delta-row', '.story-copy > h3']
      .flatMap((selector) => [...document.querySelectorAll(selector)])
      .flatMap((el) => [el, ...(el.parentElement?.querySelectorAll('h3, td, th, b, strong') ?? [])])
      .filter((el) => el.textContent!.trim() && Number(getComputedStyle(el).opacity) < 1)
      .map((el) => el.className || el.tagName),
  );
  assert.deepEqual(faint, [], 'text waits faded: ' + faint.join());
  // A comparison that redraws as it switches view keeps its bars when read back up.
  await page.setViewportSize({ width: 393, height: 724 });
  await settle();
  const plate = '#business-comparison .comparison-plate';
  const bars = '#business-comparison .pair-view:not([hidden]) .pair-track i';
  await scroll(plate, 300);
  await page.waitForTimeout(1100);
  await scroll('#business-comparison', -900);
  await page.waitForTimeout(600);
  for (let i = 0; i < 160; i++) {
    const top = await page.locator(plate).evaluate((el) => el.getBoundingClientRect().top);
    if (top > 760) break;
    await page.evaluate(() => scrollBy({ top: -40, behavior: 'instant' }));
    await page.waitForTimeout(30);
  }
  await page.waitForTimeout(600);
  await scroll(plate, 724 - 30);
  assert(await drawn(bars), 'a comparison read back up is set up to draw again');
  await page.setViewportSize(viewport);
  console.log(
    'eu-27 and es • figures are met in their opening pose, draw once and keep their words readable',
  );
  await page.goto(origin + '/report/eu-27/');
  await settle();
  await scroll('#sector-comparison', -155);
  await scroll('#sector-comparison', -65);
  await expectState('[data-island]', 'data-island-state', 'full');
  await page.locator('[data-island] [data-picker-open]').click();
  await page.locator('[data-picker-item] a[href*="/report/es/"]').first().click();
  await page.waitForURL('**/es/?view=2#sector-comparison');
  await settle();
  await expectState('#sector-comparison', 'data-side', '1');
  // Cached documents resume without firing another load event.
  await page.goBack({ waitUntil: 'commit' });
  await page.waitForURL('**/report/eu-27/', { waitUntil: 'commit' });
  await settle();
  assert.equal(
    await page.locator('[data-picker-backdrop][open], [data-picker-item] [aria-busy]').count(),
    0,
  );
  await page.goForward({ waitUntil: 'commit' });
  await settle();
  await page.locator('[data-motion-toggle]').click();
  await expectState('[data-motion-toggle]', 'data-paused', 'true');
  // Paused, the close is three plain blocks in flow.
  await page.waitForSelector('[data-arrival]:not([data-live])', { state: 'attached' });
  await expectState('[data-fold]', 'data-step', '3');
  await page.locator('[data-motion-toggle]').click();
  await page.goto(origin + '/report/es/?occupation=2512#occupation-finder');
  await settle();
  assert.equal(await page.locator('#occupation-search').inputValue(), 'Software developers');
  const projectReturn = async (target: string) => {
    await page.locator('.report-island__summary').click();
    await page.locator('.report-island__link[href="/project/"]').click();
    const link = page.locator('[data-return-report]').first();
    await page.waitForSelector('[data-return-report][href="/report/es/' + target + '"]', {
      state: 'attached',
    });
    await link.click();
    await page.waitForURL(origin + '/report/es/' + target);
    await settle();
  };
  await page.locator('[data-try="2221"]').click();
  await projectReturn('?occupation=2221#occupation-finder');
  assert.equal(await page.locator('#occupation-search').inputValue(), 'Nursing professionals');
  await scroll('#country-rankings', 120);
  await page.locator('#country-rankings summary').click();
  await projectReturn('#country-rankings');
  await page.locator('#country-rankings[open] table').waitFor();
  await page.locator('.report-island__summary').click();
  await page.locator('[data-chapter-label][href="#notes"]').click();
  await page.locator('.notes-disclosure[open] h2').waitFor();
  await scroll('#notes-title', 120);
  await projectReturn('#notes');
  await page.locator('.notes-disclosure[open] h2').waitFor();
  assert.equal(await page.locator('[data-chapter-name-display]').textContent(), 'Sources');

  await scroll('#flows', 100);
  for (const size of [{ width: 844, height: 390 }, viewport]) {
    await page.setViewportSize(size);
    await settle();
    const y = await page.locator('#flows').evaluate((el) => el.getBoundingClientRect().top);
    assert(Math.abs(y - 100) < (size === viewport ? 3 : 30), 'lost the passage on rotation');
  }
  await page.goto(origin + '/project/data-and-sources/');
  const search = page.locator('#source-search-input');
  await search.fill('Eurostat');
  const sources = page.locator('article[data-search-item]:not([hidden])');
  const count = await sources.count();
  await page.locator('a[href="#source-eurostat-sbs"]').first().click();
  await search.fill('Anthropic');
  assert.notEqual(await sources.count(), count);
  await page.goBack({ waitUntil: 'commit' });
  assert.equal(await search.inputValue(), 'Eurostat');
  assert.equal(await sources.count(), count);
  await page.goto(origin + '/report/es/');
  await settle();
  for (const [width, height] of [[320, 568], [360, 640]] as const) {
    await page.setViewportSize({ width, height });
    await settle();
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    await page.locator('[data-map-country="Finland"]').dispatchEvent('click', { detail: 1 });
    const box = await page.locator('[data-map-choice]').boundingBox();
    assert(box && box.y > 64 && box.y + box.height <= height + 1);
    await page.locator('[data-map-cancel]').click();
  }
  await page.locator('.opening-about').click();
  await page.waitForURL(origin + '/project/');
  await page.locator('[data-motion-toggle]').click();
  await page.goBack({ waitUntil: 'commit' });
  await expectState('[data-motion-toggle]', 'data-paused', 'true');
  await page.locator('[data-motion-toggle]').click();
  console.log('Report and Project return links, rotation and search history passed.');
  for (const javaScriptEnabled of [true, false]) {
    const staticPage = await browser.newPage({
      viewport,
      javaScriptEnabled,
      reducedMotion: 'reduce',
    });
    await setup(staticPage);
    await staticPage.goto(origin + '/report/es/');
    await staticPage.evaluate(() => document.fonts.ready);
    assert.equal(await staticPage.locator('.pair-view:visible').count(), 4);
    assert.equal(await staticPage.locator('.final-plate tbody tr').count(), 4);
    assert.equal(await staticPage.locator('.guided').count(), 0);
    assert.equal(await staticPage.locator('[data-fold] strong:visible').textContent(), '52.79%');
    assert.equal(await staticPage.locator('[data-fold-ribbon]').count(), 27);
    await staticPage.locator('.notes-disclosure summary').click();
    assert(await staticPage.locator('#notes-title').isVisible());
    await staticPage.close();
  }
  assert.deepEqual(errors, []);
  console.log(
    'Territory, pause, occupation, KPI links, reduced motion and script-free access passed.',
  );
} finally {
  await browser.close();
}
