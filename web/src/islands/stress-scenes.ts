import gsap from 'gsap';

/**
 * Chapters 05 to 07: the year, the workforce and the two flows of pay move with
 * the reader's finger, forwards and backwards. Each figure is one or two custom
 * properties from 0 to 1; styles/context.css turns them into marks and holds the
 * finished drawing at 1, for pages without motion. Amounts never move.
 *
 * Invoked from the director's matchMedia context, which reverts every property.
 */
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/** The date under the clock: the first of each month, then the last day. */
export function clockDate(progress: number): string {
  if (progress >= 1) return '31 December 2027';
  return `1 ${MONTHS[Math.max(0, Math.floor(progress * 12))]!} 2027`;
}

export function stressScenes(): () => void {
  const cleanups: (() => void)[] = [];
  /** Tie a property to the travel of a figure's top edge, in % of the screen. */
  const follow = (
    figure: Element,
    property: string,
    from: number,
    to: number,
    onUpdate?: (progress: number) => void,
  ) => {
    gsap.from(figure, {
      [property]: 0,
      ease: 'none',
      scrollTrigger: {
        trigger: figure,
        start: `top ${from}%`,
        end: `top ${to}%`,
        scrub: true,
        onUpdate: onUpdate && ((self) => onUpdate(self.progress)),
        onRefresh: onUpdate && ((self) => onUpdate(self.progress)),
      },
    });
  };
  for (const clock of document.querySelectorAll('[data-year-clock]')) {
    const date = clock.querySelector('[data-clock-date]')!;
    const year = date.textContent;
    follow(clock, '--year', 72, 12, (progress) => {
      const text = clockDate(progress);
      if (date.textContent !== text) date.textContent = text;
    });
    cleanups.push(() => (date.textContent = year));
  }
  for (const dots of document.querySelectorAll('[data-workforce]'))
    follow(dots, '--filled', 88, 48);
  for (const split of document.querySelectorAll('[data-pay-split]')) {
    follow(split, '--drawn', 84, 48);
    // Then benefits take their threads back.
    follow(split, '--covered', 44, 16);
  }
  for (const join of document.querySelectorAll('[data-pay-join]')) follow(join, '--drawn', 74, 22);
  return () => cleanups.forEach((clean) => clean());
}
