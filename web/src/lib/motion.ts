import { smallViewport } from '../islands/scenes';
import { readingLine, readingSections } from '../islands/chapter-navigation';
import { conclusionScene } from '../islands/conclusion-scene';
import { initReadingControls, readingMotion } from '../islands/reading-scenes';
import { stressScenes } from '../islands/stress-scenes';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { parkIdleKeepAlive } from './frame-idle';
import { isMotionPaused } from './motion-state';

let pluginRegistered = false;

/** Space between a bridge and the lower edge of its section, which the thread crosses. */
const chapterEnd = (thread: HTMLElement) =>
  parseFloat(getComputedStyle(thread.closest('section')!).paddingBottom) + 1;

export interface MotionController {
  destroy: () => void;
  refresh: () => void;
}

// Keep a position between two stable landmarks. A rotation can add or remove
// several held screens above them before the browser even fires 'resize'.
function readingPosition(landmarks: NodeListOf<HTMLElement>) {
  const line = readingLine();
  const header = 72;
  let start: HTMLElement | undefined;
  let top = 0;
  for (const end of landmarks) {
    const box = end.getBoundingClientRect();
    if (!box.height) continue;
    if (box.top > line) {
      if (!start) return;
      const first = start;
      // Keep a visible section heading below the floating header. Deeper
      // into a scene, preserve progress even if the sticky stage disappears.
      if (top >= header && line > header) {
        const offset = (top - header) / (line - header);
        return () => first.getBoundingClientRect().top - header - offset * (readingLine() - header);
      }
      const fraction = (line - top) / (box.top - top);
      return () => {
        const from = first.getBoundingClientRect().top;
        const to = end.getBoundingClientRect().top;
        return from + (to - from) * fraction - readingLine();
      };
    }
    start = end;
    top = box.top;
  }
}

/**
 * Single unified GSAP ScrollTrigger director — loaded EXCLUSIVELY on /report/[geo]/ routes.
 * Uses gsap.matchMedia() to respect prefers-reduced-motion and safe viewport bounds
 * (no scroll-jacking, zero idle frames when hidden or paused).
 */
export function createScrollDirector(progressBar: HTMLElement | null): MotionController {
  if (typeof window === 'undefined') {
    return { destroy: () => undefined, refresh: () => undefined };
  }

  if (!pluginRegistered) {
    gsap.registerPlugin(ScrollTrigger, SplitText);
    // Zero idle frames. ScrollTrigger re-reads the scroll position every
    // 250 ms in case a scroll event was missed, which wakes a still page four
    // times a second; scroll events are reliable in the browsers we support,
    // so a check once a minute is enough. Its empty keep-alive loop is parked
    // while the page is still (lib/frame-idle.ts).
    ScrollTrigger.config({ syncInterval: 60_000 });
    parkIdleKeepAlive();
    pluginRegistered = true;
  }

  const clearControls = initReadingControls();
  const mm = gsap.matchMedia();
  let evidenceOpen = false;

  const updateProgressImmediate = (value: number): void => {
    if (progressBar) {
      // The island's ring draws this value (report-island.css: --progress, 0 to 1).
      progressBar.style.setProperty('--progress', Math.max(0, Math.min(1, value)).toFixed(4));
    }
  };

  // The small scrubbed reveals run from 360 × 500 (Safari on a phone shows
  // about 550–750 px). Held scenes and parallax need 640 px.
  mm.add(
    {
      allowMotion:
        '(prefers-reduced-motion: no-preference) and (min-width: 360px) and (min-height: 500px)',
      reduceOrCompact: '(prefers-reduced-motion: reduce), (max-width: 359px), (max-height: 499px)',
    },
    (context) => {
      const conditions = context.conditions;
      const shouldAnimate = Boolean(conditions?.allowMotion) && !isMotionPaused();

      ScrollTrigger.create({
        trigger: document.body,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: (self) => {
          updateProgressImmediate(self.progress);
        },
      });

      if (!shouldAnimate) return;
      const clearConclusion = conclusionScene();
      const clearReading = readingMotion();
      const clearStress = stressScenes();
      // Bind directly to scroll progress. No queued reveal when a reader skips a chapter.
      const reveal = (
        trigger: Element,
        targets: Element[],
        initial: gsap.TweenVars,
        stagger = 0,
      ) => {
        if (!targets.length) return;
        gsap.from(targets, {
          ...initial,
          stagger,
          duration: 0.48,
          ease: 'power2.out',
          scrollTrigger: { trigger, start: 'top 96%', end: 'top 60%', scrub: true },
        });
      };
      // The map's line becomes the top
      // rule of the synthesis, drawn with the scroll and reversible.
      for (const synthesis of document.querySelectorAll('[data-synthesis-rule]')) {
        reveal(synthesis, [synthesis], { '--synthesis-rule': 0 });
      }
      // The in-flow task rails use the shared chart timeline.
      for (const element of document.querySelectorAll('.formula-band,.track i.here')) {
        reveal(element, [element], { scaleY: 0.4, transformOrigin: '50% 50%' });
      }
      // Chapter headlines: words rise with the scroll, reversibly.
      // A word with a digit (EU-27) never moves, so figures read from the first
      // frame. Split only here: no JavaScript, reduced or paused motion keep the
      // plain heading, and the cleanup restores it when motion stops.
      const splits = Array.from(document.querySelectorAll<HTMLElement>('[data-kinetic]'), (h) => {
        const split = SplitText.create(h, {
          type: 'words',
          wordsClass: 'kinetic-word',
          aria: 'auto',
        });
        const words = split.words.filter((word) => !/\d/.test(word.textContent ?? ''));
        if (words.length) {
          gsap.from(words, {
            yPercent: 24,
            opacity: 0.65,
            stagger: 0.07,
            duration: 0.5,
            ease: 'power2.out',
            scrollTrigger: { trigger: h, start: 'top 100%', end: 'top 84%', scrub: true },
          });
        }
        return split;
      });
      // Bridges between chapters: the question's words rise, then its thread
      // follows the reading line through the section edge to the next label.
      for (const question of document.querySelectorAll<HTMLElement>('[data-bridge-question]')) {
        // The question names its link, so the words stay in the accessibility tree.
        const split = SplitText.create(question, {
          type: 'words',
          tag: 'span',
          wordsClass: 'bridge-word',
          aria: 'none',
        });
        gsap.from(split.words, {
          yPercent: 24,
          opacity: 0.65,
          stagger: 0.07,
          duration: 0.5,
          ease: 'power2.out',
          scrollTrigger: { trigger: question, start: 'top 100%', end: 'top 84%', scrub: true },
        });
        splits.push(split);
      }
      for (const thread of document.querySelectorAll<HTMLElement>('[data-bridge-thread]')) {
        gsap.from(thread, {
          '--thread': 0,
          ease: 'none',
          scrollTrigger: {
            trigger: thread.parentElement!,
            start: () => `bottom-=${thread.offsetHeight - chapterEnd(thread)} 72%`,
            end: () => `+=${thread.offsetHeight}`,
            scrub: true,
            invalidateOnRefresh: true,
          },
        });
      }
      for (const section of document.querySelectorAll<HTMLElement>('[data-threaded]')) {
        gsap.from(section, {
          '--thread': 0,
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'top 72%',
            end: () => `+=${parseFloat(getComputedStyle(section).paddingTop)}`,
            scrub: true,
          },
        });
      }
      return () => {
        clearReading();
        clearStress();
        clearConclusion();
        splits.forEach((split) => split.revert());
      };
    },
  );

  // A mobile viewport can resize without crossing a matchMedia breakpoint.
  // Refresh after the responsive layout settles. A collapsing browser toolbar
  // changes the visual viewport but leaves the small viewport unchanged.
  let layoutWidth = innerWidth;
  let layoutHeight = smallViewport();
  let resizeTimer = 0;
  const landmarks = document.querySelectorAll<HTMLElement>(
    readingSections + ', [data-comparison], .report-notes__item, .reasons, .elsewhere',
  );
  let restore: ReturnType<typeof readingPosition>;
  const remember = () => {
    if (!resizeTimer && innerWidth === layoutWidth)
      restore = scrollY > 0 ? readingPosition(landmarks) : undefined;
  };
  const release = () => {
    if (resizeTimer) restore = undefined;
  };
  if ('onscrollend' in document) document.addEventListener('scrollend', remember);
  else ScrollTrigger.addEventListener('scrollEnd', remember);
  window.addEventListener('pageshow', remember);
  window.addEventListener('wheel', release, { passive: true });
  window.addEventListener('touchmove', release, { passive: true });
  const onResize = () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      resizeTimer = 0;
      const height = smallViewport();
      if (layoutWidth === innerWidth && layoutHeight === height) return remember();
      layoutWidth = innerWidth;
      layoutHeight = height;
      // The graphic caps and sticky offsets depend on svh even within a breakpoint.
      gsap.matchMediaRefresh();
      ScrollTrigger.refresh();
      if (restore) {
        scrollBy({ top: restore(), behavior: 'instant' });
        ScrollTrigger.update();
      }
      remember();
    }, 180);
  };
  window.addEventListener('resize', onResize);
  const syncTimeline = () => {
    gsap.globalTimeline.paused(document.hidden || evidenceOpen || isMotionPaused());
  };
  const onEvidence = (event: Event) => {
    evidenceOpen = (event as CustomEvent<{ open: boolean }>).detail.open;
    syncTimeline();
  };
  const onMotionChange = () => {
    // Switching off sticky stages removes whole screens above the reader.
    // Preserve the nearest passage across that deliberate layout change.
    const line = innerHeight * 0.3;
    const passage = Array.from(
      document.querySelectorAll(
        'main :is(h2,h3,p,[data-bridge],.comparison-plate,#conclusion):not(.arrival-stage *)',
      ),
    )
      .map((el) => ({ el, box: el.getBoundingClientRect() }))
      .filter(({ box }) => box.height && box.bottom > 68 && box.top < innerHeight)
      .sort((a, b) => Math.abs(a.box.top - line) - Math.abs(b.box.top - line))[0];
    // Revert incomplete reveals to their readable final state before pausing.
    gsap.matchMediaRefresh();
    syncTimeline();
    ScrollTrigger.refresh();
    if (!passage || !passage.el.getClientRects().length) return;
    const { el, box } = passage;
    const hold = () => {
      scrollBy({ top: el.getBoundingClientRect().top - box.top, behavior: 'instant' });
      ScrollTrigger.update();
    };
    hold();
    // Some figures above settle a frame or two later. Hold the passage until they
    // have, and let go as soon as the reader scrolls.
    let scrolled = scrollY;
    let frames = 6;
    const follow = () => {
      if (scrollY !== scrolled) return;
      if (Math.abs(el.getBoundingClientRect().top - box.top) > 1) hold();
      scrolled = scrollY;
      if (--frames) requestAnimationFrame(follow);
    };
    requestAnimationFrame(follow);
  };
  document.addEventListener('visibilitychange', syncTimeline);
  window.addEventListener('ce:evidence-state', onEvidence);
  window.addEventListener('ce:motion-change', onMotionChange);
  syncTimeline();

  return {
    refresh: () => ScrollTrigger.refresh(),
    destroy: () => {
      document.removeEventListener('visibilitychange', syncTimeline);
      window.removeEventListener('ce:evidence-state', onEvidence);
      window.removeEventListener('ce:motion-change', onMotionChange);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('scrollend', remember);
      ScrollTrigger.removeEventListener('scrollEnd', remember);
      window.removeEventListener('pageshow', remember);
      window.removeEventListener('wheel', release);
      window.removeEventListener('touchmove', release);
      window.clearTimeout(resizeTimer);
      mm.revert();
      clearControls();
    },
  };
}
