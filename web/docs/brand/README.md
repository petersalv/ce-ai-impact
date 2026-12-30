# Brand and share images

Sources for the files in `public/` that browsers and link previews use.
The site name stays **AI & Work in Europe**. Change it only in `src/lib/site.ts`, then render
every image below again.

| File in `public/` | Source | Size |
| --- | --- | --- |
| `favicon.svg` | itself | vector |
| `favicon.ico` | `favicon.svg` at 16, 32 and 48 px | 16, 32, 48 |
| `apple-touch-icon.png` | `apple-touch-icon.svg` | 180 × 180 |
| `social/ai-work-europe.png` | `social-image.html` | 1200 × 630 |
| `social/report/<slug>.jpg` | `report-card.html` and `render-report-cards.mjs` | 1200 × 630 |
| `charts/<slug>.gif`, `.mp4`, `.jpg`, `-start.webp` | `charts/scenes.js` and `charts/render-charts.mjs` | 864 × 1080 |
| `charts/<slug>-share.jpg` | `charts/social-card.html` and `charts/render-charts.mjs` | 1200 × 630 |

## Site image and icons

1. Build the site (`npm run build`) and serve `dist/` at the root of a local server, so the
   fonts and `/assets/atlas-europe.svg` resolve.
2. Copy `social-image.html` and `apple-touch-icon.svg` next to it and open them in Chrome at
   1200 × 630 and 180 × 180, with a device pixel ratio of 1.
3. Capture each page as PNG. Reduce the social image to 256 colours so it stays near 120 KB.
4. Build `favicon.ico` from the 16, 32 and 48 px captures of `favicon.svg`.

## One share preview per report

Each report has its own preview with its headline figure, the EU-27 figure, its place on
the map and the limit of the estimate. `src/content/social-cards.json` records the figures
printed on each image. `tests/project.test.ts` fails when the data no longer match the
images, for example after a new edition.

```sh
npm run data:build
npm install --no-save puppeteer-core
node docs/brand/render-report-cards.mjs --chrome "C:\Program Files\Google\Chrome\Application\chrome.exe"
```

The script inlines the fonts and the map, so it needs no server. It writes the 28 JPEG files
(about 90 KB each) and the JSON file. Check a few cards by eye before committing, including
Luxembourg, Malta and Cyprus, which get a ring because they are small on the map.

## Charts to share

`charts/scenes.js` draws the eight animated charts of `/project/charts/` as functions of time, with
the figures in `charts/data.json` and a few written in the scenes. `tests/charts.test.ts` fails
when they no longer match the study. After a new edition, update the figures, then:

```sh
npm install --no-save flag-icons @fontsource/source-serif-4
node docs/brand/charts/render-charts.mjs --chrome "C:\Program Files\Google\Chrome\Application\chrome.exe"
```

It needs `ffmpeg` and `gifsicle` on the path; `--stills` renders only the stills and the share
previews. Keep every GIF under 5 MB and 350 frames, so that social networks accept it. The words
of each page are in `src/content/charts.ts`.
