/**
 * Accessible EvidencePanel Client Island — Pure Vanilla TypeScript (ZERO GSAP / ZERO D3).
 *
 * Implements:
 * - Mobile bottom-sheet (<= 75svh) with Expand/Collapse & handle-only swipe dismiss
 * - Desktop right-side modal (420–520px) over non-blurred dimmed backdrop
 * - Arrow-key tablist (ArrowLeft, ArrowRight, Home, End) skipping omitted Parameters tab
 * - Focus trap + inert background + Escape/backdrop close
 * - Browser History & Back-button contract (pushState on open, replaceState on tab switch)
 * - Exact window.scrollY & invoker focus restoration without replaying scroll animations
 * - Deep-link auto-open on initial load with foreign query param stripping
 * - Client-side UTF-8 semicolon CSV download, Copy citation, and Copy link with aria-live status
 */

import { serializeCsv } from '../lib/csv-export';
import {
  buildEvidenceUrl,
  EVIDENCE_FIGURE_IDS,
  formatCsvCellForDisplay,
  getDefaultAnchorForFigure,
  isEvidenceDetailTab,
  isEvidenceFigureId,
  parseEvidenceUrl,
  type EvidenceCatalog,
  type EvidenceDetailTab,
  type EvidenceFigure,
  type EvidenceFigureId,
} from '../lib/evidence';
import { isMotionPaused } from '../lib/motion-state';

const CLOSE_DURATION_MS = 160;
const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface EvidenceHistoryState {
  evidenceOpen?: boolean;
  figure?: EvidenceFigureId;
  detail?: EvidenceDetailTab;
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function clearNode(node: Element): void {
  while (node.firstChild) {
    node.removeChild(node.firstChild);
  }
}

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (node) => !node.hidden && node.offsetParent !== null && !node.closest('[hidden]'),
  );
}

function renderOverviewTab(container: HTMLElement, fig: EvidenceFigure): void {
  clearNode(container);

  const card = el('div', 'evidence-card');
  card.appendChild(el('p', 'type-meta', `Overview · ${fig.overview.period}`));
  card.appendChild(el('p', 'evidence-lead', fig.overview.summary));

  const dl = el('dl', 'evidence-dl');
  const pairs: Array<[string, string]> = [
    ['Question', fig.overview.question],
    ['Territory', fig.territoryName],
    ['Scope', fig.overview.scope],
    ['Population', fig.overview.population],
    ['Snapshot', fig.snapshotDate],
  ];
  for (const [term, desc] of pairs) {
    const row = el('div', 'evidence-dl__row');
    row.appendChild(el('dt', undefined, term));
    row.appendChild(el('dd', undefined, desc));
    dl.appendChild(row);
  }
  card.appendChild(dl);
  container.appendChild(card);

  container.appendChild(el('p', 'evidence-limit', fig.overview.limit));

  for (const cav of fig.overview.caveats) {
    const box = el('p', 'evidence-caveat');
    box.appendChild(el('span', 'evidence-caveat__label', `${cav.label}: `));
    box.appendChild(document.createTextNode(cav.detail));
    container.appendChild(box);
  }
}

function renderCalculationTab(
  container: HTMLElement,
  fig: EvidenceFigure,
  onViewInputs: () => void,
): void {
  clearNode(container);

  const card = el('div', 'evidence-card');
  card.appendChild(
    el('p', 'type-meta', `${fig.calculation.tabLabel} · ${fig.calculation.versionNote}`),
  );
  card.appendChild(el('p', 'evidence-lead', fig.calculation.formulaWords));
  card.appendChild(el('p', 'evidence-formula-box', fig.calculation.substitution));
  card.appendChild(
    el(
      'p',
      'type-note',
      `${fig.calculation.roundingNote} ${fig.calculation.aggregationRule}`,
    ),
  );
  container.appendChild(card);

  if (fig.calculation.tieNote) {
    const tieBox = el('p', 'evidence-caveat');
    tieBox.appendChild(el('span', 'evidence-caveat__label', 'Two-decimal rank tie: '));
    tieBox.appendChild(document.createTextNode(fig.calculation.tieNote));
    container.appendChild(tieBox);
  }

  const compCard = el('div', 'evidence-card');
  compCard.appendChild(el('p', 'type-meta', 'Inputs and components'));
  const dl = el('dl', 'evidence-dl');
  for (const comp of fig.calculation.components) {
    const row = el('div', 'evidence-dl__row');
    row.appendChild(el('dt', undefined, comp.label));
    const dd = el('dd');
    dd.appendChild(el('strong', undefined, comp.value));
    if (comp.rawValue) {
      dd.appendChild(el('span', 'evidence-dl__sub', `Full precision: ${comp.rawValue}`));
    }
    if (comp.note) {
      dd.appendChild(el('span', 'evidence-dl__sub', comp.note));
    }
    row.appendChild(dd);
    dl.appendChild(row);
  }
  compCard.appendChild(dl);
  container.appendChild(compCard);

  const viewInputsBtn = el(
    'button',
    'touch-target ui-control evidence-inline-action',
    'View inputs',
  );
  viewInputsBtn.type = 'button';
  viewInputsBtn.addEventListener('click', onViewInputs);
  container.appendChild(viewInputsBtn);
}

function renderParametersTab(container: HTMLElement, fig: EvidenceFigure): void {
  clearNode(container);
  if (!fig.parameters) {
    return;
  }

  const card = el('div', 'evidence-card');
  card.appendChild(el('p', 'type-meta', 'Fixed central model assumptions'));
  card.appendChild(el('p', 'type-note', fig.parameters.intro));

  const dl = el('dl', 'evidence-dl');
  for (const item of fig.parameters.items) {
    const row = el('div', 'evidence-dl__row');
    row.appendChild(el('dt', undefined, item.name));
    const dd = el('dd');
    dd.appendChild(el('strong', undefined, item.value));
    dd.appendChild(el('span', 'evidence-dl__sub', item.rationale));
    row.appendChild(dd);
    dl.appendChild(row);
  }
  card.appendChild(dl);
  container.appendChild(card);

  const scopeCard = el('div', 'evidence-card');
  scopeCard.appendChild(el('p', 'type-meta', 'Scope & boundaries'));
  const scopeDl = el('dl', 'evidence-dl');

  const estRow = el('div', 'evidence-dl__row');
  estRow.appendChild(el('dt', undefined, 'What is estimated'));
  estRow.appendChild(el('dd', undefined, fig.parameters.estimatedScope));
  scopeDl.appendChild(estRow);

  const excRow = el('div', 'evidence-dl__row');
  excRow.appendChild(el('dt', undefined, 'What is excluded'));
  excRow.appendChild(el('dd', undefined, fig.parameters.excludedScope));
  scopeDl.appendChild(excRow);

  if (fig.parameters.sensitivitySummary) {
    const sensRow = el('div', 'evidence-dl__row');
    sensRow.appendChild(el('dt', undefined, 'How the estimate varies with the assumptions'));
    sensRow.appendChild(el('dd', undefined, fig.parameters.sensitivitySummary));
    scopeDl.appendChild(sensRow);
  }

  scopeCard.appendChild(scopeDl);
  container.appendChild(scopeCard);

  const methodLink = el(
    'a',
    'touch-target ui-control evidence-inline-action',
    'Read full method',
  );
  methodLink.href = fig.sources.methodRefs[0]?.projectAnchor ?? '/project/under-the-hood/';
  container.appendChild(methodLink);
}

function renderSourcesTab(container: HTMLElement, fig: EvidenceFigure): void {
  clearNode(container);

  const tableCard = el('div', 'evidence-card');
  tableCard.appendChild(
    el(
      'p',
      'type-meta',
      `Filtered data · ${fig.sources.csvDataset.rows.length} rows (semicolon UTF-8 CSV)`,
    ),
  );

  const wrap = el('div', 'evidence-table-wrap');
  wrap.tabIndex = 0;
  wrap.setAttribute('role','region');
  wrap.setAttribute('aria-label',fig.sources.tableCaption);
  const table = el('table', 'evidence-table');
  const caption = el('caption', 'sr-only', fig.sources.tableCaption);
  table.appendChild(caption);

  const thead = el('thead');
  const headRow = el('tr');
  for (const col of fig.sources.csvDataset.columns) {
    const th = el('th', col.align === 'right' ? 'num' : undefined, col.label);
    th.scope = 'col';
    headRow.appendChild(th);
  }
  thead.appendChild(headRow);
  table.appendChild(thead);

  const tbody = el('tbody');
  for (const row of fig.sources.csvDataset.rows) {
    const tr = el('tr');
    for (const col of fig.sources.csvDataset.columns) {
      const text = formatCsvCellForDisplay(row[col.key], col.displayFormat);
      const td = el('td', col.align === 'right' ? 'num' : undefined, text);
      tr.appendChild(td);
    }
    tbody.appendChild(tr);
  }
  table.appendChild(tbody);
  wrap.appendChild(table);
  tableCard.appendChild(wrap);
  container.appendChild(tableCard);

  const linksCard = el('div', 'evidence-card');
  linksCard.appendChild(el('p', 'type-meta', 'Official sources & archived methodology'));

  const list = el('ul', 'evidence-links-list');
  for (const link of fig.sources.officialLinks) {
    const li = el('li');
    const a = el('a', 'evidence-source-link');
    a.href = link.url;
    if (link.external) {
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
    }
    a.appendChild(el('span', undefined, `${link.agency}: ${link.label}${link.external ? ' ↗' : ''}`));
    const metaParts: string[] = [];
    if (link.external) metaParts.push('Opens in a new tab');
    if (link.datasetCode) metaParts.push(link.datasetCode);
    if (link.updatedOrEdition) metaParts.push(link.updatedOrEdition);
    a.appendChild(el('span', 'evidence-source-link__meta', metaParts.join(' · ')));
    li.appendChild(a);
    list.appendChild(li);
  }

  for (const ref of fig.sources.methodRefs) {
    const li = el('li');
    const a = el('a', 'evidence-source-link');
    a.href = ref.projectAnchor;
    a.appendChild(el('span', undefined, `Method: ${ref.title}`));
    a.appendChild(
      el(
        'span',
        'evidence-source-link__meta',
        `Archived: ${ref.archivedPath} · SHA-256 ${ref.sha256Short}…`,
      ),
    );
    li.appendChild(a);
    list.appendChild(li);
  }
  linksCard.appendChild(list);

  if (fig.sources.archivedDatasetRefs.length > 0) {
    linksCard.appendChild(
      el(
        'p',
        'type-note',
        `Archived snapshot tables: ${fig.sources.archivedDatasetRefs.join(', ')}`,
      ),
    );
  }

  linksCard.appendChild(el('p', 'type-note', fig.sources.liveSourceNotice));
  container.prepend(linksCard);

  const citationCard = el('div', 'evidence-card');
  citationCard.appendChild(el('p', 'type-meta', 'Citation'));
  citationCard.appendChild(el('p', 'evidence-citation-box', fig.sources.citation));
  container.appendChild(citationCard);
}

/**
 * Initializes the EvidencePanel interactive dialog on `/report/[geo]/` routes.
 * Returns a cleanup function for deterministic teardown.
 */
export function initEvidencePanel(): () => void {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return () => undefined;
  }

  const payloadEl = document.getElementById('evidence-panel-payload');
  const backdrop = document.querySelector<HTMLElement>('[data-evidence-backdrop]');
  const dialog = document.querySelector<HTMLElement>('[data-evidence-dialog]');

  if (!payloadEl?.textContent || !backdrop || !dialog) {
    return () => undefined;
  }

  let catalog: EvidenceCatalog;
  try {
    catalog = JSON.parse(payloadEl.textContent) as EvidenceCatalog;
  } catch {
    return () => undefined;
  }

  const eyebrowEl = dialog.querySelector<HTMLElement>('[data-evidence-eyebrow]');
  const titleEl = dialog.querySelector<HTMLElement>('[data-evidence-title]');
  const kpiEl = dialog.querySelector<HTMLElement>('[data-evidence-kpi]');
  const natureEl = dialog.querySelector<HTMLElement>('[data-evidence-nature]');
  const unitEl = dialog.querySelector<HTMLElement>('[data-evidence-unit]');
  const bodyEl = dialog.querySelector<HTMLElement>('[data-evidence-body]');
  const handleEl = dialog.querySelector<HTMLElement>('[data-evidence-handle]');
  const expandBtn = dialog.querySelector<HTMLButtonElement>('[data-evidence-expand]');
  const closeBtn = dialog.querySelector<HTMLButtonElement>('[data-evidence-close]');
  const backBtn = dialog.querySelector<HTMLButtonElement>('[data-evidence-back]');
  const downloadBtn = dialog.querySelector<HTMLButtonElement>('[data-evidence-download]');
  const copyCitationBtn = dialog.querySelector<HTMLButtonElement>('[data-evidence-copy-citation]');
  const copyLinkBtn = dialog.querySelector<HTMLButtonElement>('[data-evidence-copy-link]');
  const statusEl = dialog.querySelector<HTMLElement>('[data-evidence-status]');
  const fallbackWrap = dialog.querySelector<HTMLElement>('[data-evidence-copy-fallback]');
  const fallbackLabel = dialog.querySelector<HTMLElement>('[data-evidence-copy-fallback-label]');
  const fallbackInput = dialog.querySelector<HTMLInputElement>('[data-evidence-copy-fallback-input]');

  const tabButtons = Array.from(dialog.querySelectorAll<HTMLButtonElement>('[data-evidence-tab]'));
  const tabPanels = Array.from(dialog.querySelectorAll<HTMLElement>('[data-evidence-tabpanel]'));

  let isOpen = false;
  let activeFigureId: EvidenceFigureId | null = null;
  let activeDetail: EvidenceDetailTab = 'overview';
  let activeAnchor: string = '#across-europe';
  let savedScrollY = 0;
  let savedOffset = 0;
  let lastTrigger: HTMLElement | null = null;
  let openedFromDeepLink = false;
  let openedViaPushState = false;
  let ignoreNextPopstate = false;
  let closeTimer: number | null = null;

  const inertNodes: HTMLElement[] = [];

  const getBackgroundContainers = (): HTMLElement[] => {
    const selectors = ['header.report-topbar', '.report-layout', 'footer', '#territory-picker-modal'];
    const found: HTMLElement[] = [];
    for (const sel of selectors) {
      const nodes = document.querySelectorAll<HTMLElement>(sel);
      for (const n of nodes) {
        if (!n.contains(backdrop) && !backdrop.contains(n)) {
          found.push(n);
        }
      }
    }
    return found;
  };

  const setBackgroundInert = (inert: boolean): void => {
    if (inert) {
      inertNodes.length = 0;
      for (const node of getBackgroundContainers()) {
        node.inert = true;
        node.setAttribute('aria-hidden', 'true');
        inertNodes.push(node);
      }
    } else {
      for (const node of inertNodes) {
        node.inert = false;
        node.removeAttribute('aria-hidden');
      }
      inertNodes.length = 0;
    }
  };

  const setStatus = (message: string): void => {
    if (statusEl) {
      statusEl.textContent = message;
    }
  };

  const hideCopyFallback = (): void => {
    if (fallbackWrap) {
      fallbackWrap.hidden = true;
    }
  };

  const showCopyFallback = (label: string, value: string): void => {
    if (!fallbackWrap || !fallbackInput) return;
    if (fallbackLabel) {
      fallbackLabel.textContent = label;
    }
    fallbackInput.value = value;
    fallbackWrap.hidden = false;
    fallbackInput.focus();
    fallbackInput.select();
  };

  const getVisibleTabs = (): HTMLButtonElement[] => tabButtons.filter((btn) => !btn.hidden);

  const selectTab = (
    detail: EvidenceDetailTab,
    options: { focusTab?: boolean; syncHistory?: boolean } = {},
  ): void => {
    if (!activeFigureId) return;
    const fig = catalog.figures[activeFigureId];
    if (!fig) return;

    const effectiveDetail: EvidenceDetailTab =
      detail === 'parameters' && fig.parameters === null ? 'overview' : detail;
    activeDetail = effectiveDetail;

    for (const btn of tabButtons) {
      const tabId = btn.dataset.evidenceTab as EvidenceDetailTab;
      const isSelected = tabId === effectiveDetail;
      btn.setAttribute('aria-selected', isSelected ? 'true' : 'false');
      btn.tabIndex = isSelected ? 0 : -1;
      if (isSelected && options.focusTab) {
        btn.focus();
      }
    }

    for (const panel of tabPanels) {
      const panelId = panel.dataset.evidenceTabpanel as EvidenceDetailTab;
      panel.hidden = panelId !== effectiveDetail;
    }

    if (bodyEl) {
      bodyEl.scrollTop = 0;
    }

    if (options.syncHistory && isOpen) {
      const nextUrl = buildEvidenceUrl(
        window.location.pathname,
        activeFigureId,
        effectiveDetail,
        activeAnchor,
      );
      const state: EvidenceHistoryState = {
        evidenceOpen: true,
        figure: activeFigureId,
        detail: effectiveDetail,
      };
      window.history.replaceState(state, '', nextUrl);
    }
  };

  const populateFigure = (fig: EvidenceFigure): void => {
    if (eyebrowEl) {
      // 9.6 · The note number ties the panel to the figure and to Notes and sources.
      eyebrowEl.textContent = `Note ${EVIDENCE_FIGURE_IDS.indexOf(fig.id) + 1} · ${fig.snapshotDate}`;
    }
    if (titleEl) {
      titleEl.textContent = fig.title;
    }
    if (kpiEl) {
      kpiEl.textContent = fig.primaryKpi;
    }
    if (natureEl) {
      natureEl.textContent = fig.dataNature;
    }
    if (unitEl) {
      unitEl.textContent = fig.primaryUnit;
    }

    const calcTabBtn = tabButtons.find((b) => b.dataset.evidenceTab === 'calculation');
    if (calcTabBtn) {
      calcTabBtn.textContent = fig.calculation.tabLabel;
    }

    const paramsTabBtn = tabButtons.find((b) => b.dataset.evidenceTab === 'parameters');
    const paramsPanel = tabPanels.find((p) => p.dataset.evidenceTabpanel === 'parameters');
    const hasParams = fig.parameters !== null;
    if (paramsTabBtn) {
      paramsTabBtn.hidden = !hasParams;
    }
    if (paramsPanel && !hasParams) {
      paramsPanel.hidden = true;
    }

    const overviewPanel = tabPanels.find((p) => p.dataset.evidenceTabpanel === 'overview');
    const calcPanel = tabPanels.find((p) => p.dataset.evidenceTabpanel === 'calculation');
    const sourcesPanel = tabPanels.find((p) => p.dataset.evidenceTabpanel === 'sources');

    if (overviewPanel) renderOverviewTab(overviewPanel, fig);
    if (calcPanel) {
      renderCalculationTab(calcPanel, fig, () => {
        selectTab('sources', { focusTab: true, syncHistory: true });
      });
    }
    if (paramsPanel) renderParametersTab(paramsPanel, fig);
    if (sourcesPanel) renderSourcesTab(sourcesPanel, fig);
  };

  const setExpanded = (expanded: boolean): void => {
    dialog.dataset.expanded = expanded ? 'true' : 'false';
    if (expandBtn) {
      expandBtn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
      expandBtn.textContent = expanded ? 'Collapse' : 'Expand';
      expandBtn.setAttribute(
        'aria-label',
        expanded ? 'Collapse evidence sheet' : 'Expand evidence sheet to full screen',
      );
    }
  };

  const detectAnchorForTrigger = (
    trigger: HTMLElement | null,
    figureId: EvidenceFigureId,
  ): string => {
    const section = trigger?.closest<HTMLElement>('[data-story-step],section[id]');
    if (section?.id) {
      return `#${section.id}`;
    }
    const parsedHash = parseEvidenceUrl('', window.location.hash).anchor;
    if (parsedHash) {
      return parsedHash;
    }
    return getDefaultAnchorForFigure(figureId);
  };

  const openPanel = (
    figureId: EvidenceFigureId,
    detail: EvidenceDetailTab = 'overview',
    options: {
      trigger?: HTMLElement | null;
      fromDeepLink?: boolean;
      fromPopstate?: boolean;
      explicitAnchor?: string | null;
    } = {},
  ): void => {
    const fig = catalog.figures[figureId];
    if (!fig) return;

    if (closeTimer !== null) {
      window.clearTimeout(closeTimer);
      closeTimer = null;
    }

    if (!isOpen) {
      savedScrollY = window.scrollY;
      lastTrigger = options.trigger ?? null;
      savedOffset = lastTrigger?.getBoundingClientRect().top ?? 0;
      openedFromDeepLink = Boolean(options.fromDeepLink);
    }

    activeFigureId = figureId;
    activeAnchor =
      options.explicitAnchor ??
      detectAnchorForTrigger(options.trigger ?? lastTrigger, figureId);

    setStatus('');
    hideCopyFallback();
    setExpanded(false);
    populateFigure(fig);

    const effectiveDetail: EvidenceDetailTab =
      detail === 'parameters' && fig.parameters === null ? 'overview' : detail;

    backdrop.hidden = false;
    dialog.hidden = false;
    isOpen = true;

    document.documentElement.classList.add('evidence-scroll-lock');
    setBackgroundInert(true);

    selectTab(effectiveDetail, { focusTab: false, syncHistory: false });

    const nextUrl = buildEvidenceUrl(
      window.location.pathname,
      figureId,
      effectiveDetail,
      activeAnchor,
    );
    const historyState: EvidenceHistoryState = {
      evidenceOpen: true,
      figure: figureId,
      detail: effectiveDetail,
    };

    if (options.fromDeepLink) {
      openedViaPushState = false;
      window.history.replaceState(historyState, '', nextUrl);
    } else if (!options.fromPopstate) {
      if (!openedViaPushState) {
        window.history.pushState(historyState, '', nextUrl);
        openedViaPushState = true;
      } else {
        window.history.replaceState(historyState, '', nextUrl);
      }
    }

    window.dispatchEvent(
      new CustomEvent('ce:evidence-state', {
        detail: { open: true, figure: figureId, detail: effectiveDetail },
      }),
    );

    if (isMotionPaused()) {
      backdrop.dataset.state = 'open';
    } else {
      window.requestAnimationFrame(() => {
        backdrop.dataset.state = 'open';
      });
    }

    // Immediate focus without waiting for motion
    (titleEl ?? closeBtn ?? dialog).focus({ preventScroll: true });
  };

  const restoreScrollAndFocus = (): void => {
    if (openedFromDeepLink) {
      const targetEl = document.querySelector<HTMLElement>(activeAnchor);
      if (targetEl) {
        const disclosure = targetEl.querySelector<HTMLElement>(
          '[data-figure="'+activeFigureId+'"]',
        )?.closest('details');
        if (disclosure) disclosure.open = true;
        (disclosure ?? targetEl).scrollIntoView({ behavior: 'instant', block: 'start' });
        const heading = disclosure?.querySelector('summary') ??
          targetEl.querySelector<HTMLElement>('h1, h2, h3') ??
          targetEl.querySelector<HTMLElement>('[data-evidence-trigger]') ??
          targetEl;
        if (!heading.hasAttribute('tabindex')) {
          heading.setAttribute('tabindex', '-1');
        }
        heading.focus({ preventScroll: true });
      }
      return;
    }

    const top = lastTrigger?.isConnected
      ? window.scrollY + lastTrigger.getBoundingClientRect().top - Math.min(savedOffset,Math.max(58,innerHeight-60))
      : savedScrollY;
    window.scrollTo({ top, behavior: 'instant' });
    if (lastTrigger && document.contains(lastTrigger)) {
      lastTrigger.focus({ preventScroll: true });
    }
  };

  const finalizeClose = (): void => {
    backdrop.hidden = true;
    dialog.hidden = true;
    setExpanded(false);
    document.documentElement.classList.remove('evidence-scroll-lock');
    setBackgroundInert(false);
    restoreScrollAndFocus();

    window.dispatchEvent(
      new CustomEvent('ce:evidence-state', {
        detail: { open: false, figure: activeFigureId, detail: activeDetail },
      }),
    );
  };

  const closePanel = (options: { fromPopstate?: boolean } = {}): void => {
    if (!isOpen) return;
    isOpen = false;
    backdrop.dataset.state = 'closed';

    const shouldStepHistoryBack = !options.fromPopstate && openedViaPushState;
    openedViaPushState = false;

    if (shouldStepHistoryBack) {
      ignoreNextPopstate = true;
      window.history.back();
    } else if (!options.fromPopstate) {
      const cleanUrl = buildEvidenceUrl(window.location.pathname, null, 'overview', activeAnchor);
      window.history.replaceState(null, '', cleanUrl);
    }

    if (isMotionPaused()) {
      finalizeClose();
    } else {
      closeTimer = window.setTimeout(() => {
        closeTimer = null;
        finalizeClose();
      }, CLOSE_DURATION_MS);
    }
  };

  const copyTextWithFallback = async (
    text: string,
    successMessage: string,
    fallbackTitle: string,
  ): Promise<void> => {
    hideCopyFallback();
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(text);
        setStatus(successMessage);
        return;
      }
    } catch {
      // Fall through to selectable input fallback
    }
    setStatus('Clipboard unavailable — select and copy below.');
    showCopyFallback(fallbackTitle, text);
  };

  // --- Event Listeners ---

  const onDocumentClick = (event: MouseEvent): void => {
    const target = event.target as HTMLElement | null;
    const trigger = target?.closest<HTMLElement>('[data-evidence-trigger]');
    if (!trigger) return;

    const rawFigure = trigger.dataset.figure ?? null;
    if (!isEvidenceFigureId(rawFigure)) return;

    const rawDetail = trigger.dataset.detail ?? 'overview';
    const detail: EvidenceDetailTab = isEvidenceDetailTab(rawDetail) ? rawDetail : 'overview';

    event.preventDefault();
    openPanel(rawFigure, detail, { trigger });
  };

  const onBackdropClick = (event: MouseEvent): void => {
    if (event.target === backdrop) {
      closePanel();
    }
  };

  const onCloseClick = (): void => closePanel();

  const onExpandClick = (): void => {
    const expanded = dialog.dataset.expanded === 'true';
    setExpanded(!expanded);
  };

  const onTabClick = (event: Event): void => {
    const btn = event.currentTarget as HTMLButtonElement;
    const rawDetail = btn.dataset.evidenceTab ?? null;
    if (!isEvidenceDetailTab(rawDetail)) return;
    selectTab(rawDetail, { focusTab: true, syncHistory: true });
  };

  const onTabKeyDown = (event: KeyboardEvent): void => {
    const visible = getVisibleTabs();
    if (visible.length === 0) return;
    const currentIndex = visible.indexOf(event.currentTarget as HTMLButtonElement);
    if (currentIndex === -1) return;

    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight') {
      nextIndex = (currentIndex + 1) % visible.length;
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (currentIndex - 1 + visible.length) % visible.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = visible.length - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      const targetTab = visible[nextIndex]!;
      const rawDetail = targetTab.dataset.evidenceTab ?? null;
      if (isEvidenceDetailTab(rawDetail)) {
        selectTab(rawDetail, { focusTab: true, syncHistory: true });
      }
    }
  };

  const onKeyDown = (event: KeyboardEvent): void => {
    if (!isOpen) return;

    if (event.key === 'Escape') {
      event.preventDefault();
      closePanel();
      return;
    }

    if (event.key === 'Tab') {
      const focusables = getFocusableElements(dialog);
      if (focusables.length === 0) {
        event.preventDefault();
        return;
      }
      const first = focusables[0]!;
      const last = focusables[focusables.length - 1]!;
      const active = document.activeElement as HTMLElement | null;

      if (event.shiftKey) {
        if (!active || active === first || !dialog.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (!active || active === last || !dialog.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    }
  };

  const onPopState = (event: PopStateEvent): void => {
    if (ignoreNextPopstate) {
      ignoreNextPopstate = false;
      window.requestAnimationFrame(() => {
        if (!isOpen && !openedFromDeepLink) {
          restoreScrollAndFocus();
        }
      });
      return;
    }

    const state = (event.state ?? null) as EvidenceHistoryState | null;
    const parsed = parseEvidenceUrl(window.location.search, window.location.hash);

    if (state?.evidenceOpen && state.figure && isEvidenceFigureId(state.figure)) {
      openPanel(state.figure, state.detail ?? parsed.detail, {
        fromPopstate: true,
        explicitAnchor: parsed.anchor,
      });
      return;
    }

    if (parsed.figure) {
      openPanel(parsed.figure, parsed.detail, {
        fromPopstate: true,
        explicitAnchor: parsed.anchor,
      });
      return;
    }

    if (isOpen) {
      closePanel({ fromPopstate: true });
      // During history traversal Chrome can refocus the original fragment after popstate.
      if (isMotionPaused()) window.requestAnimationFrame(() => {
        if (!isOpen) restoreScrollAndFocus();
      });
    }
  };

  const onDownloadCsv = (): void => {
    if (!activeFigureId) return;
    const fig = catalog.figures[activeFigureId];
    if (!fig) return;

    try {
      const csv = serializeCsv(fig.sources.csvDataset, { includeBom: true });
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = fig.sources.csvDataset.filename;
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(objectUrl);
      setStatus(`CSV downloaded: ${fig.sources.csvDataset.filename}`);
    } catch {
      setStatus('Unable to generate CSV export for this figure.');
    }
  };

  const onCopyCitation = (): void => {
    if (!activeFigureId) return;
    const fig = catalog.figures[activeFigureId];
    if (!fig) return;
    void copyTextWithFallback(fig.sources.citation, 'Citation copied', 'Copy citation manually');
  };

  const onCopyLink = (): void => {
    if (!activeFigureId) return;
    const canonicalPath = buildEvidenceUrl(
      window.location.pathname,
      activeFigureId,
      activeDetail,
      activeAnchor,
    );
    const fullUrl = `${window.location.origin}${canonicalPath}`;
    void copyTextWithFallback(fullUrl, 'Link copied', 'Copy share link manually');
  };

  // Handle-only touch swipe down to dismiss on mobile bottom-sheet
  let touchStartY: number | null = null;
  const onHandleTouchStart = (event: TouchEvent): void => {
    if (event.touches.length !== 1) return;
    touchStartY = event.touches[0]!.clientY;
  };
  const onHandleTouchEnd = (event: TouchEvent): void => {
    if (touchStartY === null || event.changedTouches.length === 0) return;
    const deltaY = event.changedTouches[0]!.clientY - touchStartY;
    touchStartY = null;
    if (deltaY > 64) {
      closePanel();
    }
  };

  document.addEventListener('click', onDocumentClick);
  backdrop.addEventListener('click', onBackdropClick);
  closeBtn?.addEventListener('click', onCloseClick);
  backBtn?.addEventListener('click', onCloseClick);
  expandBtn?.addEventListener('click', onExpandClick);
  downloadBtn?.addEventListener('click', onDownloadCsv);
  copyCitationBtn?.addEventListener('click', onCopyCitation);
  copyLinkBtn?.addEventListener('click', onCopyLink);
  handleEl?.addEventListener('touchstart', onHandleTouchStart, { passive: true });
  handleEl?.addEventListener('touchend', onHandleTouchEnd, { passive: true });
  document.addEventListener('keydown', onKeyDown);
  window.addEventListener('popstate', onPopState);

  for (const btn of tabButtons) {
    btn.addEventListener('click', onTabClick);
    btn.addEventListener('keydown', onTabKeyDown);
  }

  // Auto-open on initial load if URL carries valid ?figure=...&detail=...
  const initialParsed = parseEvidenceUrl(window.location.search, window.location.hash);
  if (initialParsed.figure) {
    openPanel(initialParsed.figure, initialParsed.detail, {
      fromDeepLink: true,
      explicitAnchor: initialParsed.anchor ?? getDefaultAnchorForFigure(initialParsed.figure),
    });
  } else if (initialParsed.hadForeignParams) {
    const cleanUrl = buildEvidenceUrl(
      window.location.pathname,
      null,
      'overview',
      initialParsed.anchor,
    );
    window.history.replaceState(null, '', cleanUrl);
  }

  return () => {
    if (closeTimer !== null) {
      window.clearTimeout(closeTimer);
    }
    document.removeEventListener('click', onDocumentClick);
    backdrop.removeEventListener('click', onBackdropClick);
    closeBtn?.removeEventListener('click', onCloseClick);
    backBtn?.removeEventListener('click', onCloseClick);
    expandBtn?.removeEventListener('click', onExpandClick);
    downloadBtn?.removeEventListener('click', onDownloadCsv);
    copyCitationBtn?.removeEventListener('click', onCopyCitation);
    copyLinkBtn?.removeEventListener('click', onCopyLink);
    handleEl?.removeEventListener('touchstart', onHandleTouchStart);
    handleEl?.removeEventListener('touchend', onHandleTouchEnd);
    document.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('popstate', onPopState);
    for (const btn of tabButtons) {
      btn.removeEventListener('click', onTabClick);
      btn.removeEventListener('keydown', onTabKeyDown);
    }
    document.documentElement.classList.remove('evidence-scroll-lock');
    setBackgroundInert(false);
  };
}
