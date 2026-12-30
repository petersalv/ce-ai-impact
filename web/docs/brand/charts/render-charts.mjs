/**
 * Renders the media of /project/charts/ into public/charts/: for each chart a GIF and an MP4
 * (864 × 1080, 25 fps), a still, the first frame as the video poster and a 1200 × 630 share preview.
 *
 * Needs Chrome, ffmpeg and gifsicle, plus two packages that are not project dependencies:
 *   npm install --no-save flag-icons @fontsource/source-serif-4
 *   node docs/brand/charts/render-charts.mjs --chrome "C:\Program Files\Google\Chrome\Application\chrome.exe"
 * Run from web/. Add --stills to leave the GIF and MP4 files as they are, or --only and a file
 * name to draw one chart.
 */
/* global document, window -- page.evaluate callbacks run inside the browser page. */
import { Buffer } from 'node:buffer';
import { execFileSync } from 'node:child_process';
import console from 'node:console';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import process from 'node:process';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';

const HERE = 'docs/brand/charts';
const OUT = 'public/charts';
const FPS = 25;
// One line per scene, in the order of scenes.js: file name, GIF colours, GIF loss and the
// second of the still. The title is the one on the page (src/content/charts.ts).
const SCENES = [
  ['one-in-nine', 64, 0, 8.6, '1 in 9 employees work in jobs highly exposed to AI'],
  ['three-jobs', 64, 0, 9.6, 'Three jobs hold half of the employees highly exposed to AI'],
  ['industry-gap', 128, 0, 10, 'Your industry says more about AI exposure than your country'],
  ['tasks-not-jobs', 64, 0, 9.8, 'Which tasks could AI help with? Nine jobs compared'],
  ['nine-tests', 64, 0, 10.5, '4.5 million employees are highly exposed in all nine tests'],
  [
    'degree-advantage',
    64,
    0,
    10.6,
    'Graduates and low education: a smaller jobless gap in the stress test',
  ],
  ['safety-nets', 128, 0, 10.6, 'Same €100 of lost pay, 27 different safety nets'],
  ['two-budgets', 64, 0, 9.8, 'One lost salary leaves two budgets to fill'],
];
const STRESS = 'A stress test, not a forecast.';
const EXPOSURE = 'Technical exposure, not a forecast of job losses.';
const limits = [EXPOSURE, EXPOSURE, EXPOSURE, EXPOSURE, EXPOSURE, STRESS, STRESS, STRESS];

const flag = process.argv.indexOf('--chrome');
const executablePath = flag > 0 ? process.argv[flag + 1] : process.env.CHROME_PATH;
if (!executablePath) throw new Error('Pass --chrome <path to Chrome> or set CHROME_PATH.');
const stillsOnly = process.argv.includes('--stills');
const only = process.argv.includes('--only') && process.argv[process.argv.indexOf('--only') + 1];

mkdirSync(OUT, { recursive: true });
const data = JSON.parse(readFileSync(join(HERE, 'data.json'), 'utf8'));
const browser = await chromium.launch({
  executablePath,
  args: ['--allow-file-access-from-files', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.addInitScript((v) => {
  window.V = v;
}, data);
await page.goto(pathToFileURL(resolve(HERE, 'scenes.html')).href);
const seconds = await page.evaluate(() => window.init(1));
const frame = async (scene, time) =>
  Buffer.from(await page.evaluate(([n, t]) => window.shot(n, t), [scene, time]), 'base64');

const card = await browser.newPage({ viewport: { width: 1200, height: 630 } });
const template = readFileSync(join(HERE, 'social-card.html'), 'utf8');
const temp = mkdtempSync(join(tmpdir(), 'charts-'));

for (const [n, [slug, colours, lossy, still, title]] of SCENES.entries()) {
  if (only && only !== slug) continue;
  const target = (ending) => join(OUT, `${slug}${ending}`);
  const png = await frame(n, still);
  for (const [image, ending, quality] of [
    [png, '.jpg', ['-q:v', '7']],
    [await frame(n, 0), '-start.webp', ['-quality', '70']],
  ]) {
    const source = join(temp, `${slug}${ending}.png`);
    writeFileSync(source, image);
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', source, ...quality, target(ending)]);
  }

  const html = join(resolve(HERE), 'social-card.html');
  await card.goto(pathToFileURL(html).href);
  await card.setContent(
    template
      .replace('<head>', `<head><base href="${pathToFileURL(html).href}" />`)
      .replace('{{TITLE}}', title)
      .replace('{{LIMIT}}', limits[n])
      .replace('{{EDITION}}', data.edition)
      .replace('{{CHART}}', `data:image/png;base64,${png.toString('base64')}`),
    { waitUntil: 'load' },
  );
  await card.evaluate(() => document.fonts.ready);
  await card.screenshot({ path: target('-share.jpg'), type: 'jpeg', quality: 88 });

  if (!stillsOnly) {
    const frames = mkdtempSync(join(temp, `${slug}-`));
    for (let i = 0; i < Math.round(seconds[n] * FPS); i += 1)
      writeFileSync(join(frames, `${String(i).padStart(4, '0')}.png`), await frame(n, i / FPS));
    const input = ['-v', 'error', '-y', '-framerate', String(FPS), '-i', join(frames, '%04d.png')];
    const raw = join(temp, `${slug}.gif`);
    const palette = `split[a][b];[a]palettegen=max_colors=${colours}:stats_mode=full[p];[b][p]paletteuse=dither=none:diff_mode=rectangle`;
    execFileSync('ffmpeg', [...input, '-vf', palette, '-loop', '0', raw]);
    execFileSync('gifsicle', ['-O3', `--lossy=${lossy}`, raw, '-o', target('.gif')]);
    execFileSync('ffmpeg', [
      ...input,
      ...['-c:v', 'libx264', '-crf', '25', '-preset', 'slow', '-pix_fmt', 'yuv420p'],
      ...['-movflags', '+faststart', target('.mp4')],
    ]);
  }
  console.log('Rendered', slug);
}
await browser.close();
