import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { arrivalWindow, type Arrival } from '../lib/arrival';
import { smallViewport } from './scenes';

/** Share of the scroll in which the outline grows; the sentence follows at once. */
const GROW_FROM = 0.07;
const GROW_TO = 0.74;
const QUESTION_LEAVES = 0.17;

/**
 * The report's last scene: the country's outline grows with the scroll until
 * it is the page, and the conclusion appears on it. Reversible, with no timer.
 * Without it (no JavaScript, reduced or paused motion, screens under 360 × 640)
 * the outline, the question and the sentence simply follow one another.
 */
export function conclusionScene(): () => void {
  const scene = document.querySelector<HTMLElement>('[data-arrival]');
  const map = scene?.querySelector<SVGSVGElement>('svg');
  if (!scene || !map || innerWidth < 360 || smallViewport() < 640) return () => undefined;
  const shape = JSON.parse(scene.dataset.arrival!) as Arrival;
  const still = map.getAttribute('viewBox')!;
  scene.dataset.live = '';
  const paint = (progress: number) => {
    const grown = Math.max(0, Math.min(1, (progress - GROW_FROM) / (GROW_TO - GROW_FROM)));
    map.setAttribute(
      'viewBox',
      arrivalWindow(shape, map.clientWidth, map.clientHeight, grown)
        .map((n) => n.toFixed(3))
        .join(' '),
    );
    scene.toggleAttribute('data-left', progress > QUESTION_LEAVES);
    scene.toggleAttribute('data-arrived', grown > 0.86);
  };
  const trigger = ScrollTrigger.create({
    trigger: scene,
    start: 'top top',
    end: 'bottom bottom',
    onUpdate: (self) => paint(self.progress),
    onRefresh: (self) => paint(self.progress),
  });
  paint(trigger.progress);
  return () => {
    trigger.kill();
    for (const name of ['live', 'left', 'arrived']) delete scene.dataset[name];
    map.setAttribute('viewBox', still);
  };
}
