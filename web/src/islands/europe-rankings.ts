import gsap from 'gsap';
import { isMotionPaused } from '../lib/motion-state';
import { initFold } from './ch04-fold';
import { initRankMorph } from './ch04-morph';
import { initMapDemo } from './map-demo';

/**
 * Interactive controller for Chapter 04 (04A Choropleth key figures, 04B/04C Slopegraph
 * Count <-> EU contribution 160ms cross-fade, map → ranking transition).
 * Loaded ONLY on /report/[geo]/ routes (zero JS added to non-report pages).
 */
export function initEuropeRankings(): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => undefined;
  }

  const root = document.querySelector<HTMLElement>('[data-ch04-root]');
  const cleanups: Array<() => void> = [];

  // 1. 04A Choropleth: a country shows its key figures under the map, in the same report
  if (root) {
    const mapGeos = Array.from(root.querySelectorAll<SVGUseElement>('[data-ch04-map-geo]'));
    const fields = Array.from(root.querySelectorAll<HTMLElement>('[data-map-field]'));
    const home = fields.map((field) => field.textContent ?? '');
    const outline = root.querySelector<SVGUseElement>('[data-ch04-selected]');
    let selected: SVGUseElement | null = null;

    // Without a country, the panel returns to the territory of the report.
    const showFacts = (el: SVGUseElement | null): void => {
      fields.forEach((field, i) => {
        const text = el?.dataset[field.dataset.mapField ?? ''] ?? home[i]!;
        if (field.textContent !== text) field.textContent = text;
      });
    };

    const light = (el: SVGUseElement | null): void => {
      if (el) outline?.setAttribute('href', el.getAttribute('href') ?? '');
      else outline?.removeAttribute('href');
      showFacts(el);
    };

    const toggle = (el: SVGUseElement): void => {
      selected = selected === el ? null : el;
      for (const geo of mapGeos) geo.setAttribute('aria-pressed', String(geo === selected));
      light(selected);
    };

    for (const geoEl of mapGeos) {
      const onFocus = (): void => showFacts(geoEl);
      const onBlur = (): void => showFacts(selected);
      const onEnter = (event: PointerEvent): void => {
        if (event.pointerType !== 'touch') showFacts(geoEl);
      };
      const onLeave = (event: PointerEvent): void => {
        if (event.pointerType !== 'touch') showFacts(selected);
      };
      const onClick = (): void => toggle(geoEl);
      const onKeyDown = (event: KeyboardEvent): void => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          if (!event.repeat) toggle(geoEl);
        }
      };
      geoEl.addEventListener('pointerenter', onEnter);
      geoEl.addEventListener('pointerleave', onLeave);
      geoEl.addEventListener('focus', onFocus);
      geoEl.addEventListener('blur', onBlur);
      geoEl.addEventListener('click', onClick);
      geoEl.addEventListener('keydown', onKeyDown);
      cleanups.push(() => {
        geoEl.removeEventListener('pointerenter', onEnter);
        geoEl.removeEventListener('pointerleave', onLeave);
        geoEl.removeEventListener('focus', onFocus);
        geoEl.removeEventListener('blur', onBlur);
        geoEl.removeEventListener('click', onClick);
        geoEl.removeEventListener('keydown', onKeyDown);
      });
    }

    // Malta, Cyprus and Luxembourg: a wider tap area on touch screens
    for (const area of root.querySelectorAll<SVGCircleElement>('[data-ch04-tap]')) {
      const target = mapGeos.find((el) => el.dataset.ch04MapGeo === area.dataset.ch04Tap);
      if (!target) continue;
      const onTap = (): void => toggle(target);
      area.addEventListener('click', onTap);
      cleanups.push(() => area.removeEventListener('click', onTap));
    }

    cleanups.push(initMapDemo(root, light));

    // 2. 04B/04C Count <-> EU Contribution % reversible labels (IDENTICAL vertical order)
    const metricBtns = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-ch04-metric]'));
    const slopeBox = root.querySelector<HTMLElement>('[data-ch04-slope-box]');
    const rightAxisTitle = root.querySelector<SVGTextElement>('[data-ch04-right-axis-title]');
    const rightLabels = Array.from(
      root.querySelectorAll<SVGTextContentElement | HTMLElement>(
        '.ch04-wire-label--right, [data-rank-value]',
      ),
    );

    const compactTitle = root.querySelector<SVGTextElement>('[data-ch04-compact-title]');
    type Metric = 'count' | 'contribution';
    let metric: Metric = 'count';
    let manual = false;
    let lastStep = 0;
    let fade: gsap.core.Tween | undefined;
    const finishFade = () => {
      fade?.progress(1).kill();
      fade = undefined;
    };
    const applyRightMetric = (mode: Metric, immediate = false): void => {
      if (metric === mode) return;
      finishFade();
      metric = mode;
      const count = metric === 'count';
      for (const btn of metricBtns)
        btn.setAttribute('aria-pressed', String(btn.dataset.ch04Metric === metric));
      if (rightAxisTitle)
        rightAxisTitle.textContent = count ? 'Exposed employees' : 'Share of EU total';
      if (compactTitle) compactTitle.textContent = count ? 'Count rank' : 'EU share rank';
      for (const label of rightLabels) {
        const value = count ? label.dataset.countLabel : label.dataset.contribLabel;
        if (value) label.textContent = value;
      }
      // The order and geometry stay fixed. Only the units and exact labels change.
      if (
        immediate ||
        isMotionPaused() ||
        document.hidden ||
        !slopeBox ||
        gsap.globalTimeline.paused()
      )
        return;
      const rect = slopeBox.getBoundingClientRect();
      if (rect.bottom < 65 || rect.top > innerHeight) return;
      fade = gsap.fromTo(
        rightLabels,
        { opacity: 0.16 },
        { opacity: 1, duration: 0.32, clearProps: 'opacity', ease: 'power1.out' },
      );
    };
    const syncMetric = (progress: number) => {
      lastStep = progress;
      if (manual) return;
      const threshold = metric === 'count' ? 0.91 : 0.81;
      applyRightMetric(progress >= threshold ? 'contribution' : 'count');
    };
    if (slopeBox) {
      const visibility = new IntersectionObserver(([entry]) => {
        if (entry?.isIntersecting) return;
        finishFade();
        if (!manual) return;
        manual = false;
        if (slopeBox.closest('[data-scene-live]'))
          applyRightMetric(lastStep >= 0.91 ? 'contribution' : 'count', true);
      });
      visibility.observe(slopeBox);
      cleanups.push(() => visibility.disconnect());
    }
    window.addEventListener('ce:motion-change', finishFade);
    cleanups.push(() => {
      finishFade();
      window.removeEventListener('ce:motion-change', finishFade);
    });

    for (const btn of metricBtns) {
      const handler = (): void => {
        const mode = btn.dataset.ch04Metric === 'contribution' ? 'contribution' : 'count';
        manual = true;
        applyRightMetric(mode);
      };
      btn.addEventListener('click', handler);
      cleanups.push(() => btn.removeEventListener('click', handler));
    }

    // 3. 04B slopegraph: like the map, a country keeps its line lit and its figures in the caption
    const wireGroups = Array.from(root.querySelectorAll<SVGGElement>('[data-ch04-wire]'));
    const slopeCaption = root.querySelector<HTMLElement>('[data-ch04-slope-caption]');
    const homeCaption = slopeCaption?.textContent ?? '';
    let selectedWire: SVGGElement | null = null;
    const showWire = (wire: SVGGElement | null): void => {
      for (const g of wireGroups) g.classList.toggle('ch04-wire-group--hover', g === wire);
      const text = wire?.getAttribute('aria-label') ?? homeCaption;
      if (slopeCaption && slopeCaption.textContent !== text) slopeCaption.textContent = text;
    };
    for (const g of wireGroups) {
      const onHighlight = (): void => showWire(g);
      const onLeave = (): void => showWire(selectedWire);
      const onSelect = (): void => {
        selectedWire = selectedWire === g ? null : g;
        for (const item of wireGroups)
          item.setAttribute('aria-pressed', String(item === selectedWire));
        showWire(selectedWire);
      };
      const onKey = (event: KeyboardEvent): void => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          if (!event.repeat) onSelect();
        }
      };
      g.addEventListener('pointerenter', onHighlight);
      g.addEventListener('focus', onHighlight);
      g.addEventListener('pointerleave', onLeave);
      g.addEventListener('blur', onLeave);
      g.addEventListener('click', onSelect);
      g.addEventListener('keydown', onKey);
      cleanups.push(() => {
        g.removeEventListener('pointerenter', onHighlight);
        g.removeEventListener('focus', onHighlight);
        g.removeEventListener('pointerleave', onLeave);
        g.removeEventListener('blur', onLeave);
        g.removeEventListener('click', onSelect);
        g.removeEventListener('keydown', onKey);
      });
    }

    // 4. Map → dots → ranking transition (final figure without motion)
    cleanups.push(initRankMorph(root, syncMetric));

    // 5. 04C · Cumulative contributions to the EU total
    cleanups.push(initFold(root));
  }

  return () => {
    for (const fn of cleanups) fn();
  };
}
