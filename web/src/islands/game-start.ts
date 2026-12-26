/**
 * Opens the game as soon as its page does. The page's own script stays tiny: the figures and the world are
 * fetched here, and the 3D library by the world itself. If that fails, the visitor can try again.
 */
export function initGameStart(): void {
  const door = document.getElementById('intro');
  const status = document.querySelector<HTMLElement>('[data-game-status]');
  const retry = document.querySelector<HTMLButtonElement>('[data-game-retry]');

  const load = async (): Promise<void> => {
    if (retry) retry.hidden = true;
    if (status) status.textContent = 'Loading the 27 countries…';
    try {
      await import('../game/walk-europe.js');
      if (door) door.hidden = true;
    } catch {
      if (status)
        status.textContent = 'The game could not be loaded. Check your connection and try again.';
      if (retry) retry.hidden = false;
    }
  };

  retry?.addEventListener('click', () => void load());
  void load();
}
