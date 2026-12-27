import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { parkIdleKeepAlive } from '../lib/frame-idle';
import { isMotionPaused } from '../lib/motion-state';

/**
 * Pinned, reversible scenes.
 *
 * A scene is a story pair split into a head (step label, title, figure), a
 * stage (the figure) and a body (the rest of the copy). While a scene is
 * live, CSS keeps the stage in view and the scroll position alone sets the
 * figure's state, so reading back up reverses it and a jump paints the
 * right state at once. There is no timer, no queue and no scroll-jacking.
 *
 * Scenes are live only with motion allowed, at 360 × 640 or more: below
 * 640 px tall the figures stay in flow, though the
 * smaller reveals in lib/motion.ts still run. The held graphic
 * ([data-scene-fit]) is sized to the room left (`--scene-fit`): stacked
 * (below 900 px) at most 42 svh, and 340 px on phones, with 220 px left to
 * read; beside the copy at most 68 svh, with the whole stage on screen. If
 * the graphic would fall under 150 px the scene stays in flow. Everywhere
 * else, and without JavaScript, the HTML shows the final figure in flow.
 */
export const SCENE_QUERY =
  '(prefers-reduced-motion: no-preference) and (min-width: 360px) and (min-height: 640px)';
const WIDE_QUERY = '(min-width: 900px)';
const PHONE_QUERY = '(max-width: 767px)';
/** Room a stacked stage leaves for reading. */
const MIN_READING = 220;
/** Held graphic: stacked at most 42 svh (340 px on phones), beside the copy 68 svh. */
const STACKED_SHARE = 0.42;
const PHONE_MAX = 340;
const WIDE_SHARE = 0.68;
/** Space kept under a stage held beside the copy. */
const WIDE_MARGIN = 16;
/** Smallest held graphic worth scrubbing. */
const MIN_FIGURE = 150;
/** Finish the figure a little before the stage is released. */
const FINISH_AT = 0.82;

/** The small viewport height (toolbars shown), the one CSS `svh` uses. */
export const smallViewport = (): number => {
  const probe = document.createElement('div');
  probe.style.cssText =
    'position:absolute;top:0;left:0;width:0;height:100svh;visibility:hidden;pointer-events:none';
  document.body.append(probe);
  const height = probe.offsetHeight;
  probe.remove();
  return height > 0 ? Math.min(height, window.innerHeight) : window.innerHeight;
};

export interface SceneHandler {
  /** Paint the state for progress 0–1. Must be cheap and idempotent. */
  progress: (p: number) => void;
  /** Leave the final, static figure. */
  final: () => void;
  /** Where the stage may be held: everywhere, or only beside the copy at 900 px and up. */
  pin?: 'all' | 'wide';
  /** Keep the stage under the copy at every width, as in a full-bleed scene. */
  stacked?: boolean;
  /** Share of the window by which the sequence starts before the stage is held. */
  lead?: number;
  /** Room to leave under a stacked stage that carries its own copy. */
  reading?: number;
  /** Largest share of the small viewport for a stacked graphic. */
  share?: number;
  /**
   * Smallest height of a stacked graphic that gives way to a tool under it. The body
   * pushes the graphic up as it arrives, down to this height, and back down on the way up.
   */
  compact?: (room: { svh: number; phone: boolean; top: number }) => number;
  /** Stacked, let the stage scroll with the page at its full size instead of holding it. */
  flow?: boolean;
}

let ready = false;

/** Measure every scene again after a block above them changes height. */
export const refreshScenes = (): void => ScrollTrigger.refresh();

const stickyTop = (wide: boolean): number => {
  const bar = document.querySelector<HTMLElement>('.report-topbar, [data-topbar], header.topbar');
  const base = bar ? bar.getBoundingClientRect().height : 56;
  return Math.round(base + (wide ? 32 : 10));
};

export function registerScene(scene: HTMLElement, handler: SceneHandler): () => void {
  if (!ready) {
    gsap.registerPlugin(ScrollTrigger);
    parkIdleKeepAlive();
    ready = true;
  }
  const stage = scene.querySelector<HTMLElement>('.scene-stage');
  const head = scene.querySelector<HTMLElement>('.scene-head');
  if (!stage) {
    handler.final();
    return () => undefined;
  }
  const mm = gsap.matchMedia();
  mm.add({ live: SCENE_QUERY, wide: WIDE_QUERY, phone: PHONE_QUERY }, (context) => {
    const conditions = context.conditions as {
      live: boolean;
      wide: boolean;
      phone: boolean;
    };
    const { live, phone } = conditions;
    const wide = conditions.wide && !handler.stacked;
    if (!live || isMotionPaused() || (handler.pin === 'wide' && !conditions.wide)) {
      handler.final();
      return;
    }
    let top = stickyTop(wide);
    scene.style.setProperty('--scene-top', `${top}px`);
    scene.dataset.sceneLive = wide ? 'wide' : 'narrow';
    const release = () => {
      delete scene.dataset.sceneLive;
      scene.style.removeProperty('--scene-top');
      scene.style.removeProperty('--scene-fit');
      scene.style.removeProperty('--stage-height');
      scene.style.removeProperty('--stage-held');
      stage
        .querySelectorAll<HTMLElement>('[data-scene-fit]')
        .forEach((el) => {
          el.style.removeProperty('--scene-fit');
          el.style.removeProperty('--scene-given');
        });
      handler.final();
    };
    // Stacked, the stage leaves 220 px to read; beside the copy the text has
    // the whole height and the stage only has to stay on screen.
    const held = wide || !handler.flow;
    const room = held
      ? window.innerHeight - top - (wide ? WIDE_MARGIN : (handler.reading ?? MIN_READING))
      : Infinity;
    const fit = Array.from(stage.querySelectorAll<HTMLElement>('[data-scene-fit]')).find(
      (el) => el.getBoundingClientRect().height > 0,
    );
    if (fit && held) {
      const svh = smallViewport();
      const cap = (wide ? WIDE_SHARE : (handler.share ?? STACKED_SHARE)) * svh;
      const overhead = stage.offsetHeight - fit.getBoundingClientRect().height;
      const size = Math.min(cap, phone ? PHONE_MAX : Infinity, room - overhead - 2);
      scene.style.setProperty('--scene-fit', `${Math.floor(size)}px`);
    }
    const fitted = fit ? fit.getBoundingClientRect().height : Infinity;
    if (stage.offsetHeight > room + 1 || fitted < MIN_FIGURE) {
      release();
      return;
    }
    scene.style.setProperty('--stage-height', stage.offsetHeight+'px');
    // A stage with its own copy rests a little lower, so the spare room is shared
    // above and below it instead of gathering under the last line.
    if (!wide && handler.reading !== undefined) {
      top += Math.max(0, Math.round((smallViewport() - top - stage.offsetHeight) * 0.35));
      scene.style.setProperty('--scene-top', `${top}px`);
    }
    const body = scene.querySelector<HTMLElement>('.scene-body');
    if (handler.compact && fit && body && !wide && held) {
      // The stage keeps its place in the page and only the graphic inside it shrinks,
      // so nothing below moves and the reader's scroll stays where it was.
      const full = parseFloat(scene.style.getPropertyValue('--scene-fit'));
      const arrival = top + stage.offsetHeight + (parseFloat(getComputedStyle(scene).rowGap) || 0);
      let small = full;
      // Measured again with the triggers, so a window made shorter gets a shorter graphic.
      const fold = (): number => {
        small = Math.min(full, Math.round(handler.compact!({ svh: smallViewport(), phone, top })));
        scene.style.setProperty('--stage-held', `${stage.offsetHeight - (full - small)}px`);
        return arrival - Math.max(1, full - small);
      };
      const squeeze = ({ progress }: ScrollTrigger) => {
        fit.style.setProperty('--scene-fit', `${Math.round(full - (full - small) * progress)}px`);
        fit.style.setProperty('--scene-given', progress.toFixed(3));
      };
      ScrollTrigger.create({
        trigger: body,
        start: `top ${arrival}px`,
        end: () => `top ${fold()}px`,
        invalidateOnRefresh: true,
        onUpdate: squeeze,
        onRefresh: squeeze,
      });
    }
    const offset = () => (wide ? 0 : (head?.offsetHeight ?? 0) + 28);
    const trigger = ScrollTrigger.create({
      trigger: scene,
      // A stacked chart can release before its conclusion enters the sticky area.
      endTrigger: wide ? scene : (scene.querySelector<HTMLElement>('[data-scene-track]') ?? scene),
      start: () =>
        `top+=${offset() - Math.round((handler.lead ?? 0) * window.innerHeight)} ${top}px`,
      end: () => `bottom ${top + stage.offsetHeight}px`,
      invalidateOnRefresh: true,
      onUpdate: (self) => handler.progress(Math.min(1, self.progress / FINISH_AT)),
      onRefresh: (self) => handler.progress(Math.min(1, self.progress / FINISH_AT)),
    });
    handler.progress(Math.min(1, trigger.progress / FINISH_AT));
    return release;
  });
  return () => mm.revert();
}
