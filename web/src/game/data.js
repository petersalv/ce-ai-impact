/** The figures of the 27 reports, projected at build time by lib/game.ts. */
const answer = await fetch('/data/game.json');
if (!answer.ok) throw new Error('The figures could not be loaded.');
export const { EU, D, OCC, MORE, DATE } = await answer.json();
