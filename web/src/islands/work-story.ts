import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { parkIdleKeepAlive } from '../lib/frame-idle';
import { isMotionPaused } from '../lib/motion-state';
import { initConstellation } from './constellation';
import { SCENE_QUERY, refreshScenes, registerScene } from './scenes';
import {
  FIELD_MARKS,
  boundary,
  gridPoint,
  loadOutline,
  outlineStarts,
  type FieldPoint,
} from './field-assembly';

function occupations(root: HTMLElement) {
  const svg = root.querySelector('svg')!;
  const choices = root.querySelector('select')!;
  const output = root.querySelector('output')!;
  const cursor = svg.querySelector<SVGCircleElement>('.locator')!;
  const dots = [...svg.querySelectorAll<SVGCircleElement>('circle[data-code]')];
  function update() {
    const option = choices.selectedOptions[0]!;
    const dot = dots.find((d) => d.dataset.code === choices.value)!;
    cursor.setAttribute('cx', dot.getAttribute('cx')!);
    cursor.setAttribute('cy', dot.getAttribute('cy')!);
    output.textContent = option.dataset.score + ' / 100 · ' + option.dataset.kind + ' score';
  }
  choices.addEventListener('change', update);
  root.addEventListener('example', () => {
    dots.forEach((d) => d.classList.toggle('marked', d.dataset.code === root.dataset.example));
    update();
  });
  svg.addEventListener('click', (event) => {
    const transform = svg.getScreenCTM();
    if (!transform) return;
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(transform.inverse());
    const dist = (dot: SVGCircleElement) =>
      Math.hypot(dot.cx.baseVal.value - point.x, dot.cy.baseVal.value - point.y);
    const closest = dots.reduce((a, b) => (dist(a) < dist(b) ? a : b));
    if (dist(closest) > 16) return;
    choices.value = closest.dataset.code!;
    // Through the change event, so the occupation finder hears it too.
    choices.dispatchEvent(new Event('change'));
  });
}

const NEUTRAL = '#5d97ac';
const LIT = '#ffbd7a';

function field(canvas: HTMLCanvasElement, withOutline: boolean) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const count = Number(canvas.dataset.count);
  const euCount = canvas.dataset.euCount ? Number(canvas.dataset.euCount) : null;
  // 0 → 1 marks travel from the outline to the grid, 1 → 2 marks light up, 2 → 3 the EU line.
  const state = { t: 3 };
  let starts: FieldPoint[] | null = null;
  let scrub: number | null = null;
  let pitch = 0;
  // The canvas takes its size at start-up, so the page never grows under the
  // reader; the 10,000 marks are drawn only once the field nears the screen.
  let near = false;

  /** Every mark of the finished grid in one colour, drawn once per size. */
  const grids = new Map<string, HTMLCanvasElement>();
  const grid = (colour: string) => {
    let sheet = grids.get(colour);
    if (!sheet) {
      sheet = document.createElement('canvas');
      sheet.width = sheet.height = 100 * pitch;
      const pen = sheet.getContext('2d')!;
      const radius = Math.max(0.9, pitch * 0.33);
      pen.fillStyle = colour;
      pen.beginPath();
      for (let i = 0; i < FIELD_MARKS; i++) {
        const { x, y } = gridPoint(i);
        pen.moveTo(x * pitch + radius, y * pitch);
        pen.arc(x * pitch, y * pitch, radius, 0, Math.PI * 2);
      }
      pen.fill();
      grids.set(colour, sheet);
    }
    return sheet;
  };
  const ease = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.pow(1 - x, 3));
  function paint() {
    if (!ctx || pitch <= 0 || !near) return;
    // A live scene sets the state from the scroll; the outline may arrive after the first paint.
    if (scrub !== null) state.t = starts ? Math.min(3, scrub * 3) : 1 + Math.min(2, scrub * 2);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const travel = starts ? Math.min(1, state.t) : 1;
    if (travel < 1 && starts) {
      // On the move, 10,000 small squares of the same area cost far less than circles.
      const side = Math.max(0.9, pitch * 0.33) * 1.77;
      ctx.fillStyle = NEUTRAL;
      for (let i = 0; i < FIELD_MARKS; i++) {
        // Columns leave in order, the way the band fills, within one sweep.
        const column = Math.floor(i / 100);
        const k = ease((travel - (column / 100) * 0.35) / 0.65);
        const start = starts[i]!;
        const x = start.x + (column + 0.5 - start.x) * k;
        const y = start.y + ((i % 100) + 0.5 - start.y) * k;
        ctx.fillRect(x * pitch - side / 2, y * pitch - side / 2, side, side);
      }
    } else {
      // In place, the marks light up column by column over the finished grid.
      const lit = Math.round(count * Math.min(1, Math.max(0, state.t - 1)));
      ctx.drawImage(grid(NEUTRAL), 0, 0);
      const column = Math.floor(lit / 100) * pitch;
      for (const [x, width, height] of [
        [0, column, 100 * pitch],
        [column, pitch, (lit % 100) * pitch],
      ] as const) {
        if (!width || !height) continue;
        ctx.clearRect(x, 0, width, height);
        ctx.drawImage(grid(LIT), x, 0, width, height, x, 0, width, height);
      }
    }
    // The EU share as a dashed outline around its first marks (member states only).
    const line = euCount === null ? 0 : Math.min(1, Math.max(0, state.t - 2));
    if (line > 0 && euCount !== null) {
      ctx.save();
      ctx.globalAlpha = line;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(1.5, pitch * 0.24);
      ctx.setLineDash([pitch * 0.9, pitch * 0.6]);
      ctx.beginPath();
      boundary(euCount).forEach((p, i) =>
        i ? ctx.lineTo(p.x * pitch, p.y * pitch) : ctx.moveTo(p.x * pitch, p.y * pitch),
      );
      ctx.stroke();
      ctx.restore();
    }
  }
  const resize = () => {
    const size = Math.min(canvas.parentElement!.clientWidth, 490);
    if (size < 260) return;
    const next = Math.max(3, Math.round((size * Math.min(2, window.devicePixelRatio)) / 100));
    if (pitch === next) return;
    pitch = next;
    grids.clear();
    canvas.width = canvas.height = 100 * pitch;
    canvas.dataset.ready = '';
    paint();
  };
  resize();
  new ResizeObserver(resize).observe(canvas.parentElement!);
  const watch = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      watch.disconnect();
      near = true;
      paint();
      // The marks start from the country's outline only when the scene can
      // run; the atlas file is usually cached by the opening map.
      if (!withOutline) return;
      void loadOutline(canvas.dataset.geo ?? '')
        .then((paths) => {
          starts = outlineStarts(paths);
          paint();
        })
        .catch(() => undefined);
    },
    { rootMargin: '100% 0px' },
  );
  watch.observe(canvas.parentElement!);

  const scene = canvas.closest<HTMLElement>('[data-scene]');
  const final = () => {
    scrub = null;
    state.t = 3;
    paint();
  };
  if (!scene) return final();
  // First third: marks travel into the grid. Second: the exposed marks light up. Last: the EU line.
  registerScene(scene, {
    // Stacked, the marks set off as the field rises and settle about when it reaches the
    // top, so nothing is held, no copy slides under it and no empty run is needed.
    flow: true,
    get lead() {
      if (scene.dataset.sceneLive !== 'narrow') return 0;
      // On a short phone the outline is seen whole before it leaves.
      return Math.min(0.36, 1 - (canvas.clientHeight + 126) / window.innerHeight);
    },
    progress: (p) => {
      scrub = scene.dataset.sceneLive === 'narrow' ? Math.min(1, p * 1.1) : p;
      paint();
    },
    final,
  });
}

function swarmScene(root: HTMLElement) {
  const scene = root.closest<HTMLElement>('[data-scene]');
  const svg = root.querySelector('svg');
  if (!scene || !svg) return;
  const high = [...svg.querySelectorAll<SVGCircleElement>('circle.high')].sort(
    (a, b) => Number(b.getAttribute('cx')) - Number(a.getAttribute('cx')),
  );
  let shown = -1;
  registerScene(scene, {
    progress: (p) => {
      // All occupations first, then those above 60 from the highest score down, then the example.
      const lit = Math.round(high.length * Math.min(1, Math.max(0, (p - 0.12) / 0.6)));
      if (lit !== shown) {
        high.forEach((dot, i) => dot.classList.toggle('dim', i >= lit));
        shown = lit;
      }
      svg.setAttribute('data-locator', p >= 0.82 ? 'on' : 'off');
    },
    final: () => {
      high.forEach((dot) => dot.classList.remove('dim'));
      svg.removeAttribute('data-locator');
      shown = -1;
    },
  });
}

/** 0–1 position of p between a and b. */
const span = (p: number, a: number, b: number) => Math.min(1, Math.max(0, (p - a) / (b - a)));

/** 02B: how far the first line has risen past its edge, in lines, to the scene's
 * own progress. The scores draw with the first line, the cut runs with the
 * second and the weighted band closes with the third. */
type Stops = readonly (readonly [risen: number, progress: number])[];
const BESIDE: Stops = [
  [-0.4, 0.28],
  [0.15, 0.52],
  [1.15, 0.76],
  [1.9, 1],
];
/** Under the list each line rests while its step runs, and the figure waits
 * between steps while one line gives way to the next. */
const UNDER: Stops = [
  [-0.25, 0.28],
  [0.3, 0.52],
  [0.7, 0.52],
  [1.35, 0.76],
  [1.7, 0.76],
  [2.2, 1],
];
function pace(risen: number, stops: Stops): number {
  if (risen <= stops[0]![0]) return stops[0]![1];
  for (let i = 1; i < stops.length; i++) {
    const [x1, y1] = stops[i]!;
    const [x0, y0] = stops[i - 1]!;
    if (risen < x1) return y0 + ((risen - x0) / (x1 - x0)) * (y1 - y0);
  }
  return 1;
}

/**
 * The X-ray of an occupation (02B). The title opens in two halves,
 * the eight tasks come out of the gap and draw their scores, a light line runs
 * down the cut at 50 and marks those that reach it, and the weighted band
 * closes at the occupation's score. Both examples take every state, so the
 * reader can switch at any point. Every state is set from the scroll position alone.
 */
function tasksScene() {
  const scene = document.querySelector<HTMLElement>('[data-scene="tasks"]');
  if (!scene) return;
  const sheets = [...scene.querySelectorAll<HTMLElement>('.xray-sheet')].map((sheet) => {
    const tasks = [...sheet.querySelectorAll<HTMLElement>('.task')];
    return {
      tasks,
      rails: tasks.map((t) => t.querySelector<HTMLElement>('.rail i')),
      cut: sheet.querySelector<HTMLElement>('.xray-cut'),
      track: sheet.querySelector<HTMLElement>('.xray-band'),
      band: [...sheet.querySelectorAll<HTMLElement>('.xray-band i')],
      late: [...sheet.querySelectorAll<HTMLElement>('.xray-mark, .xray-weights, .xray-stamp')],
    };
  });
  const stage = scene.querySelector<HTMLElement>('.scene-stage');
  const captions = [...scene.querySelectorAll<HTMLElement>('[data-xray-caption]')];
  registerScene(scene, {
    progress: (raw) => {
      // The head names the job, so the list stands from the start and the three
      // lines set the pace: under the list, or beside it from 900 px.
      const first = captions[0]?.getBoundingClientRect();
      let p = raw;
      if (stage && first && first.height > 0) {
        const beside = scene.dataset.sceneLive === 'wide';
        // A line is current from when it is well in view until the list covers all
        // of it or, beside it, until it rises past the middle of the window.
        const edge = beside ? window.innerHeight * 0.4 : stage.getBoundingClientRect().bottom;
        const at = (first.top - edge) / first.height;
        p = pace(-at, beside ? BESIDE : UNDER);
        // Read every position before writing, so the browser lays the page out once a frame.
        const covered = captions.map(
          (line) => !beside && line.firstElementChild!.getBoundingClientRect().bottom <= edge,
        );
        captions.forEach((line, i) => {
          const pos = at + i;
          const past = beside ? pos < (i < captions.length - 1 ? -0.6 : -2) : covered[i];
          line.dataset.state = past
            ? 'past'
            : i === 0 || pos < (beside ? 0.85 : 0.5)
              ? 'now'
              : 'next';
        });
      }
      for (const { tasks, rails, cut, track, band, late } of sheets) {
        // 1 · The tasks draw their scores in order.
        rails.forEach((rail, i) => {
          if (rail)
            rail.style.transform = `scaleX(${span(p, 0.28 + i * 0.022, 0.44 + i * 0.022).toFixed(3)})`;
        });
        // 2 · The light line runs down the cut; each task it passes takes its colour.
        const k = span(p, 0.52, 0.76);
        if (cut) {
          cut.style.setProperty('--cut', k.toFixed(4));
          cut.style.setProperty('--cut-on', span(p, 0.49, 0.53).toFixed(3));
        }
        tasks.forEach((task, i) =>
          task.classList.toggle('pending', k < (i + 0.5) / tasks.length),
        );
        // 3 · The four weighted measures close the band at the occupation score.
        if (track) track.style.opacity = span(p, 0.74, 0.78).toFixed(3);
        band.forEach((seg, i) => {
          seg.style.transform = `scaleX(${span(p, 0.78 + i * 0.05, 0.83 + i * 0.05).toFixed(3)})`;
        });
        late.forEach((el) => (el.style.opacity = span(p, 0.93, 1).toFixed(3)));
      }
    },
    final: () => {
      for (const { tasks, rails, cut, track, band, late } of sheets) {
        [...rails, track, ...band, ...late].forEach((el) => {
          el?.style.removeProperty('transform');
          el?.style.removeProperty('opacity');
        });
        cut?.style.removeProperty('--cut');
        cut?.style.removeProperty('--cut-on');
        tasks.forEach((task) => task.classList.remove('pending'));
      }
    },
  });
}

/** The occupation followed in Chapter 02. CSS swaps the copy and the figures; the
 * chart of Chapter 03 names the same one, and the scenes measure again. */
function exampleChoice(swarm: HTMLElement) {
  const radios = [...document.querySelectorAll<HTMLInputElement>('[data-example-choice]')];
  const select = swarm.querySelector('select')!;
  const sync = () => {
    const code = radios.find((r) => r.checked)?.value;
    if (!code || code === swarm.dataset.example) return;
    // An occupation the reader has already chosen in Chapter 03 stays.
    if (select.value === swarm.dataset.example) select.value = code;
    swarm.dataset.example = code;
    swarm.dispatchEvent(new Event('example'));
    refreshScenes();
  };
  radios.forEach((r) => r.addEventListener('change', sync));
  // The browser may bring back the other choice on a reload.
  sync();
}

export function initWorkStory() {
  gsap.registerPlugin(ScrollTrigger);
  parkIdleKeepAlive();
  document.documentElement.classList.add('story-live');
  const swarm = document.querySelector<HTMLElement>('[data-swarm]')!;
  // the constellation; the SVG swarm stays where a canvas is not available.
  if (!initConstellation(swarm)) {
    occupations(swarm);
    swarmScene(swarm);
  }
  tasksScene();
  exampleChoice(swarm);
  const canvas = document.querySelector<HTMLCanvasElement>('canvas[data-count]')!;
  // Set the field and its held stage up now, before the scroll director
  // measures the page; only the drawing waits for the field to near the screen.
  field(canvas, window.matchMedia(SCENE_QUERY).matches && !isMotionPaused());
  document
    .querySelectorAll('.story details')
    .forEach((el) => el.addEventListener('toggle', () => ScrollTrigger.refresh()));
  // ScrollTrigger measures again on DOMContentLoaded and load. A font that
  // arrives after that changes line breaks, so measure once more then.
  document.fonts.ready.then(() => {
    if (document.readyState === 'complete') ScrollTrigger.refresh();
  });
}
