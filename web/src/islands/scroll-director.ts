import { createScrollDirector, type MotionController } from '../lib/motion';

let activeController: MotionController | null = null;

export function initScrollDirector(): void {
  if (activeController) {
    activeController.destroy();
  }
  const progressBar = document.querySelector<HTMLElement>('[data-scroll-progress]');
  activeController = createScrollDirector(progressBar);
}
