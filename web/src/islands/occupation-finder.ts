import { initFinderDemo } from './finder-demo';
import {
  FAMILY_ROWS,
  FAMILY_ROWS_TALL,
  OCCUPATION_FAMILIES,
  byListOrder,
  familyOf,
  windowStart,
} from '../lib/occupation-families';
import { isMotionPaused } from '../lib/motion-state';
import { searchOccupations } from '../lib/occupation-search';

/**
 * "Where do you fit in?" in 03A.
 * The reader picks a family of work or searches the scored ISCO-08 unit groups
 * by job name. The chart above lights the family and names the occupation; a
 * readout, a short list by score and a small card with the tasks and the
 * non-prediction notice follow. A star clicked on the chart comes through the
 * same select, so the chart, the list and the card never disagree. Nothing is
 * stored.
 */
/** ILO/NASK task lists, one file per ISCO major group, fetched on demand. */
type TaskShard = { groups: Record<string, Array<[string, 0 | 1]>> };
const shards = new Map<string, Promise<TaskShard>>();
function loadTasks(code: string): Promise<Array<[string, 0 | 1]> | null> {
  const major = code.charAt(0);
  let shard = shards.get(major);
  if (!shard) {
    shard = fetch(`/data/tasks/${major}.json`).then((res) => {
      if (!res.ok) throw new Error(String(res.status));
      return res.json() as Promise<TaskShard>;
    });
    // A failed request can be tried again with the next choice.
    shard.catch(() => shards.delete(major));
    shards.set(major, shard);
  }
  return shard.then((s) => s.groups[code] ?? null);
}

interface Entry {
  code: string;
  name: string;
  score: string;
  value: number;
  kind: string;
  tasks: [number, number] | null;
  range: [string, string];
  high: boolean;
  noEmployees: boolean;
}

export function initOccupationFinder(): void {
  const root = document.querySelector<HTMLElement>('[data-occupation-finder]');
  const select = document.querySelector<HTMLSelectElement>('#occupation-choice');
  if (!root || !select) return;
  const input = root.querySelector<HTMLInputElement>('[data-finder-input]')!;
  const list = root.querySelector<HTMLUListElement>('[data-finder-list]')!;
  const status = root.querySelector<HTMLElement>('[data-finder-status]')!;
  const card = root.querySelector<HTMLElement>('[data-finder-card]')!;
  const field = (name: string) => root.querySelector<HTMLElement>(`[data-finder-${name}]`)!;
  const readout = field('readout');
  const rows = field('rows');
  const more = field('more');
  const none = field('none');
  const tries = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-try]'));
  const families = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-family]'));
  const scene = root.closest<HTMLElement>('[data-scene]');
  const chart = scene?.querySelector<HTMLElement>('[data-swarm]');
  const touch = window.matchMedia('(pointer: coarse)');
  /** Beside the search the whole list scrolls in its own box; on phones it runs down the page. */
  const beside = window.matchMedia('(min-width: 900px)');
  const tall = window.matchMedia('(min-width: 900px) and (min-height: 800px)');
  const threshold = root.dataset.threshold ?? '60';
  const taskCut = root.dataset.taskCut ?? '50';

  const entries: Entry[] = Array.from(select.options, (o) => {
    const tasks = o.dataset.tasks?.split(' ').map(Number);
    const [min = o.dataset.score ?? '', max = min] = (o.dataset.range ?? '').split(' ');
    return {
      code: o.value,
      name: o.dataset.name ?? o.text,
      score: o.dataset.score ?? '',
      value: Number(o.dataset.score),
      kind: o.dataset.kind ?? 'direct',
      tasks: tasks && tasks.length === 2 ? [tasks[0]!, tasks[1]!] : null,
      range: [min, max],
      high: 'high' in o.dataset,
      noEmployees: 'noEmployees' in o.dataset,
    };
  });
  const byCode = new Map(entries.map((e) => [e.code, e]));
  let matches: Entry[] = [];
  let active = -1;

  const close = (): void => {
    list.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
    active = -1;
  };
  const mark = (index: number): void => {
    active = index;
    list.querySelectorAll('[role="option"]').forEach((li, i) => {
      li.setAttribute('aria-selected', String(i === index));
      if (i === index) (li as HTMLElement).scrollIntoView({ block: 'nearest' });
    });
    if (index >= 0) input.setAttribute('aria-activedescendant', `occupation-option-${index}`);
    else input.removeAttribute('aria-activedescendant');
  };
  const render = (): void => {
    matches = searchOccupations(entries, input.value);
    list.replaceChildren(
      ...matches.map((entry, i) => {
        const li = document.createElement('li');
        li.id = `occupation-option-${i}`;
        li.setAttribute('role', 'option');
        li.setAttribute('aria-selected', 'false');
        li.dataset.code = entry.code;
        const name = document.createElement('span');
        name.textContent = entry.name;
        const code = document.createElement('small');
        code.textContent = entry.code;
        li.append(name, ' ', code);
        return li;
      }),
    );
    const open = matches.length > 0;
    list.hidden = !open;
    input.setAttribute('aria-expanded', String(open));
    active = -1;
    input.removeAttribute('aria-activedescendant');
    none.hidden = open || !input.value.trim();
    status.textContent = input.value.trim()
      ? open
        ? `${matches.length} ${matches.length === 1 ? 'match' : 'matches'}`
        : 'No scored occupation matches. Try a broader word, or pick a dot on the chart.'
      : '';
  };

  // The list under the chart: the family's occupations by score, or all those above the line.
  const ranked = [...entries].sort(byListOrder);
  let family = '';
  let chosen: Entry | null = null;
  let start = 0;
  let expanded = false;
  const draw = (): void => {
    const all = ranked.filter((e) => (family ? familyOf(e.code) === family : e.high));
    const above = all.filter((e) => e.high).length;
    for (const b of families) b.setAttribute('aria-pressed', String(b.dataset.family === family));
    readout.querySelector('strong')!.textContent =
      OCCUPATION_FAMILIES.find(([key]) => key === family)?.[1] ?? 'Highest scores';
    const figure = document.createElement('b');
    figure.textContent = String(above);
    readout
      .querySelector('span')!
      .replaceChildren(figure, ` of ${family ? all.length : entries.length} above ${threshold}`);
    readout.toggleAttribute('data-high', above > 0);
    const shown = tall.matches ? FAMILY_ROWS_TALL : FAMILY_ROWS;
    start = windowStart(all.length, chosen ? all.indexOf(chosen) : -1, start, shown);
    rows.replaceChildren(
      ...(expanded ? all : all.slice(start, start + shown)).map((entry) => {
        const li = document.createElement('li');
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.code = entry.code;
        button.toggleAttribute('data-high', entry.high);
        button.setAttribute('aria-pressed', String(entry === chosen));
        const name = document.createElement('span');
        name.textContent = entry.name;
        if (entry.noEmployees) {
          const note = document.createElement('small');
          note.textContent = 'No employees in the EU estimate';
          name.append(' ', note);
        }
        const score = document.createElement('b');
        score.textContent = entry.score;
        button.append(name, ' ', score);
        li.append(button);
        return li;
      }),
    );
    more.hidden = all.length <= shown;
    more.textContent = expanded ? 'Show fewer' : `Show all ${all.length}`;
    rows.toggleAttribute('data-expanded', expanded);
    // In its own box, the whole list keeps the chosen row in view without moving the page.
    const row = rows.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!expanded || !beside.matches || !row) return;
    const box = rows.getBoundingClientRect();
    const at = row.getBoundingClientRect();
    if (at.top < box.top || at.bottom > box.bottom)
      rows.scrollTop += at.top - box.top - (box.height - at.height) / 2;
  };
  tall.addEventListener('change', draw);
  if (tall.matches) draw();
  /** On phones the families run sideways: bring the pressed one into the row. */
  const reveal = (): void => {
    const row = root.querySelector<HTMLElement>('.finder-families');
    const pressed = families.find((b) => b.dataset.family === family);
    if (!row || !pressed) return;
    row.scrollLeft += pressed.getBoundingClientRect().left - row.getBoundingClientRect().left - 24;
  };

  const show = (entry: Entry): void => {
    if (familyOf(entry.code) !== family) {
      family = familyOf(entry.code);
      expanded = false;
      start = 0;
    }
    chosen = entry;
    draw();
    reveal();
    field('name').textContent = entry.name;
    const score = field('score');
    score.querySelector('strong')!.textContent = entry.score;
    score.querySelector('span')!.textContent = `${entry.high ? '' : 'not '}above ${threshold}`;
    score.toggleAttribute('data-high', entry.high);
    const lower = entries.filter((e) => e.value < entry.value).length;
    field('rank').textContent = !lower
      ? `The lowest score of the ${entries.length} occupations.`
      : entries.some((e) => e.value > entry.value)
        ? `Scores higher than ${lower} of the ${entries.length} occupations.`
        : `The highest score of the ${entries.length} occupations.`;
    // An example already tried keeps its score.
    for (const b of tries) {
      const tried = b.dataset.try === entry.code;
      b.setAttribute('aria-pressed', String(tried));
      if (!tried) continue;
      const value = b.querySelector('b')!;
      value.textContent = entry.score;
      value.removeAttribute('aria-hidden');
      value.toggleAttribute('data-high', entry.high);
    }
    const inherited = field('inherited');
    inherited.hidden = Boolean(entry.tasks);
    if (entry.tasks)
      field('tasks').textContent =
        `${entry.tasks[0]} of its ${entry.tasks[1]} tasks ${entry.tasks[0] === 1 ? 'scores' : 'score'} at least ${taskCut}`;
    else
      inherited.textContent = `Inherited score: the mean of directly scored occupations in ISCO group ${entry.code.slice(0, 3)}.`;
    field('range').textContent =
      entry.range[0] === entry.range[1]
        ? 'The same score in every sensitivity case.'
        : `Sensitivity range ${entry.range[0]} to ${entry.range[1]}.`;
    card.hidden = false;
    showTasks(entry);
  };

  // The task texts of the chosen occupation. The latest choice wins.
  const taskBox = root.querySelector<HTMLDetailsElement>('[data-finder-tasklist]');
  const taskList = taskBox?.querySelector('ol');
  let taskRequest = 0;
  const showTasks = (entry: Entry): void => {
    if (!taskBox || !taskList) return;
    const request = ++taskRequest;
    if (entry.kind === 'inherited' || !entry.tasks) {
      taskBox.hidden = true;
      return;
    }
    taskBox.hidden = false;
    // The texts load once the reader opens the list.
    if (!taskBox.open) return;
    taskBox.setAttribute('aria-busy', 'true');
    const note = document.createElement('li');
    note.className = 'finder-tasks-note';
    note.textContent = 'Loading the tasks…';
    taskList.replaceChildren(note);
    loadTasks(entry.code)
      .then((tasks) => {
        if (request !== taskRequest) return;
        if (!tasks) {
          taskBox.hidden = true;
          return;
        }
        taskList.replaceChildren(
          ...tasks.map(([text, reached]) => {
            const li = document.createElement('li');
            li.classList.toggle('reached', reached === 1);
            const flag = document.createElement('span');
            flag.className = 'sr-only';
            flag.textContent = reached ? `Reaches ${taskCut}. ` : `Below ${taskCut}. `;
            li.append(flag, text);
            return li;
          }),
        );
      })
      .catch(() => {
        if (request !== taskRequest) return;
        note.textContent = 'The tasks could not be loaded. Choose the occupation again to retry.';
      })
      .finally(() => {
        if (request === taskRequest) taskBox.removeAttribute('aria-busy');
      });
  };

  taskBox?.addEventListener('toggle', () => {
    if (taskBox.open && chosen) showTasks(chosen);
  });

  const choose = (entry: Entry): void => {
    input.value = entry.name;
    none.hidden = true;
    close();
    select.value = entry.code;
    select.dispatchEvent(new Event('change'));
    status.textContent = `${entry.name}: ${entry.score} out of 100, ${entry.high ? '' : 'not '}above ${threshold}.`;
    // Put the keyboard away, so the chart comes back into view.
    if (touch.matches) input.blur();
  };
  /** After a search or an example, bring the result into sight, by no more than it needs. */
  const present = (): void => {
    const move = (): void => {
      const plate = scene?.hasAttribute('data-scene-live')
        ? chart?.querySelector('[data-constellation]')
        : null;
      const from = (plate?.getBoundingClientRect().bottom ?? 0) + 12;
      const { top, bottom } = card.getBoundingClientRect();
      const behavior = isMotionPaused() ? 'instant' : 'smooth';
      if (top < from) root.scrollIntoView({ block: 'start', behavior });
      else if (bottom + 12 > window.innerHeight)
        window.scrollBy({ top: Math.min(bottom + 12 - window.innerHeight, top - from), behavior });
    };
    // One frame later the scenes have measured the taller finder, which would cut the scroll short.
    requestAnimationFrame(() => requestAnimationFrame(move));
  };

  for (const button of tries)
    button.addEventListener('click', () => {
      const entry = byCode.get(button.dataset.try ?? '');
      if (!entry) return;
      choose(entry);
      present();
    });
  field('surprise').addEventListener('click', () => {
    const others = entries.filter((e) => e !== chosen && !e.noEmployees);
    choose(others[Math.floor(Math.random() * others.length)]!);
    present();
  });

  for (const button of families)
    button.addEventListener('click', () => {
      family = button.dataset.family ?? '';
      chosen = null;
      start = 0;
      expanded = false;
      input.value = '';
      none.hidden = true;
      for (const b of tries) b.setAttribute('aria-pressed', 'false');
      close();
      card.hidden = true;
      draw();
      reveal();
      status.textContent = readout.textContent!.trim().replace(/\s+/g, ' ');
      chart?.dispatchEvent(new CustomEvent('family', { detail: family }));
    });
  rows.addEventListener('click', (event) => {
    const code = (event.target as Element).closest<HTMLElement>('[data-code]')?.dataset.code;
    const entry = code ? byCode.get(code) : undefined;
    if (!entry) return;
    const row = () => rows.querySelector<HTMLElement>(`[data-code="${code}"]`);
    const before = row()?.getBoundingClientRect().top ?? 0;
    choose(entry);
    row()?.focus({ preventScroll: true });
    // Beside the list, the result takes no room from it: the page stays still.
    if (beside.matches) return;
    // The result above may have grown: the row stays under the finger.
    window.scrollBy({
      top: (row()?.getBoundingClientRect().top ?? before) - before,
      behavior: 'instant',
    });
  });
  more.addEventListener('click', () => {
    expanded = !expanded;
    draw();
    if (!expanded && !beside.matches)
      readout.scrollIntoView({ block: 'start', behavior: 'instant' });
  });
  // A phone keyboard and a held chart leave no room for the field: let the chart go meanwhile.
  input.addEventListener('focus', () => {
    scene?.toggleAttribute('data-typing', touch.matches);
    // The last occupation gives way to the next word typed.
    input.select();
  });
  input.addEventListener('blur', () => scene?.removeAttribute('data-typing'));

  // A dot on the chart, the list or this search: one card for the current choice.
  select.addEventListener('change', () => {
    const entry = byCode.get(select.value);
    if (!entry) return;
    input.value = entry.name;
    show(entry);
  });

  if (chart) initFinderDemo(root, chart, select);
  const restored = byCode.get(new URLSearchParams(location.search).get('occupation') ?? '');
  if (restored) choose(restored);
  input.addEventListener('input', render);
  input.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (list.hidden) render();
      if (!matches.length) return;
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      mark((active + step + matches.length) % matches.length);
    } else if (event.key === 'Enter') {
      if (list.hidden || !matches.length) return;
      event.preventDefault();
      choose(matches[Math.max(0, active)]!);
      present();
    } else if (event.key === 'Escape') {
      if (!list.hidden) {
        event.preventDefault();
        close();
      }
    }
  });
  // Keep focus in the field while a pointer picks an option.
  list.addEventListener('pointerdown', (event) => event.preventDefault());
  list.addEventListener('click', (event) => {
    const li = (event.target as Element).closest<HTMLElement>('[role="option"]');
    const entry = li?.dataset.code ? byCode.get(li.dataset.code) : undefined;
    if (!entry) return;
    choose(entry);
    present();
  });
  root.addEventListener('focusout', (event) => {
    if (!root.contains(event.relatedTarget as Node | null)) close();
  });
}
