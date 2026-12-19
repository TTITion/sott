export type TabId = 'overview' | 'mixer' | 'library' | 'tools';

export const TAB_CHANGE_EVENT = 'rainzen:tabchange';

const TAB_IDS: ReadonlyArray<TabId> = ['overview', 'mixer', 'library', 'tools'];

export function isTabId(value: unknown): value is TabId {
  return (
    typeof value === 'string' && (TAB_IDS as Array<string>).includes(value)
  );
}

/**
 * Switches the visible view panel and keeps the top tabs in sync. Works from
 * Astro-rendered markup as well as from any React island.
 */
export function switchTab(tab: TabId, options: { scroll?: boolean } = {}) {
  const { scroll = true } = options;

  const tabs = document.querySelectorAll<HTMLButtonElement>('[data-tab]');

  tabs.forEach(button => {
    const active = button.dataset.tab === tab;

    button.classList.toggle('active', active);
    button.setAttribute('aria-selected', String(active));
    button.tabIndex = active ? 0 : -1;
  });

  const panels = document.querySelectorAll<HTMLElement>('[data-tab-panel]');

  panels.forEach(panel => {
    const active = panel.dataset.tabPanel === tab;

    panel.hidden = !active;
    panel.classList.toggle('active', active);
  });

  if (scroll) window.scrollTo({ behavior: 'auto', top: 0 });

  window.dispatchEvent(new CustomEvent(TAB_CHANGE_EVENT, { detail: tab }));
}

/** Reads the tab requested in the URL hash (`#mixer`, `#library`, `#tools`). */
export function initialTabFromHash(): TabId {
  if (typeof window === 'undefined') return 'overview';

  const hash = window.location.hash.replace('#', '');

  return isTabId(hash) ? hash : 'overview';
}
