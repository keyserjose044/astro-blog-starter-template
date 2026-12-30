type List = 'songs' | 'library';
type Panel = List | 'practice' | 'skills';

export function initMobileGuitar() {
  const page = document.querySelector<HTMLElement>('.guitar-page')!;
  const compact = window.matchMedia('(max-width: 768px), (max-width: 1024px) and (pointer: coarse)');
  const tabs = page.querySelector<HTMLElement>('.guitar-switch')!;
  const buttons = Array.from(tabs.querySelectorAll<HTMLButtonElement>('[data-guitar-tab]'));
  const stats = page.querySelector<HTMLElement>('.pursuits-live-facts')!;
  const area = page.querySelector<HTMLSelectElement>('#skill-area')!;
  const status = page.querySelector<HTMLSelectElement>('#skill-status')!;
  const streams = Array.from(page.querySelectorAll<HTMLElement>('.stream'));
  const period = page.querySelector<HTMLSelectElement>('[data-pursuit-period]')!;
  const chart = page.querySelector<HTMLElement>('[data-pursuit-chart-host]')!;
  const embedded = !!page.dataset.embeddedPursuit;
  let active: Panel = 'songs';
  let desktopActive: Panel = 'practice';

  // The original search, capo and category filters own the hidden attribute.
  // Pagination only hides matches outside the current mobile page.
  const lists = {
    songs: Array.from(page.querySelectorAll<HTMLElement>('.repertoire-card')),
    library: Array.from(page.querySelectorAll<HTMLElement>('.resource-card')),
  };
  const position = { songs: 0, library: 0 };
  function refresh(key: List, index = 0) {
    if (key === "songs") lists.songs = Array.from(page.querySelectorAll<HTMLElement>(".repertoire-card"));
    if (!compact.matches && !embedded) return;
    const pager = page.querySelector<HTMLElement>(`[data-pager="${key}"]`)!;
    const matches = lists[key].filter((card) => !card.hidden);
    const size = compact.matches ? 6 : 12;
    const count = matches.length;
    position[key] = Math.max(0, Math.min(index, Math.ceil(count / size) - 1));
    const start = position[key] * size;
    const end = Math.min(start + size, count);
    matches.forEach((card, i) => card.toggleAttribute('data-off-page', i < start || i >= end));
    const noun = key === 'songs' ? 'song' : 'resource';
    pager.querySelector('span')!.textContent =
      (count > size ? `${start + 1}–${end} of ` : '') + count + ' ' + noun + (count === 1 ? '' : 's');
    pager.querySelectorAll<HTMLButtonElement>('button').forEach((btn) => {
      btn.disabled = btn.dataset.step === '-1' ? start === 0 : end === count;
    });
  }
  (['songs','library'] as const).forEach((key) => {
    page.querySelectorAll<HTMLButtonElement>(`[data-pager="${key}"] button`).forEach((button) => {
      button.addEventListener('click', () => refresh(key, position[key] + Number(button.dataset.step)));
    });
  });

  function showSkills(reset = false) {
    streams.forEach((stream) => stream.toggleAttribute('data-selected', stream.id === area.value));
    const group = document.getElementById(area.value)!;
    if (reset) status.value = 'all';
    Array.from(status.options).forEach((opt) => {
      opt.disabled = opt.value !== 'all' && !group.querySelector(`[data-status="${opt.value}"]`);
    });
    group.querySelectorAll<HTMLElement>('.node').forEach((node) => {
      node.toggleAttribute('data-excluded', status.value !== 'all' && node.dataset.status !== status.value);
    });
  }

  function selectPath(path: string, target?: string) {
    page.querySelectorAll<HTMLButtonElement>('[data-path-button]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.pathButton === path));
    });
    page.querySelector<HTMLElement>('#guitar-roadmap')!.dataset.view = path;
    const choices = Array.from(area.options);
    choices.forEach((opt) => {
      opt.hidden = opt.dataset.path !== path && opt.dataset.path !== 'both';
      opt.disabled = opt.hidden;
    });
    area.value = target || choices.find((opt) => opt.dataset.path === path)!.value;
    showSkills(true);
  }
  area.addEventListener('change', () => showSkills(true));
  status.addEventListener('change', () => showSkills());
  page.querySelectorAll<HTMLButtonElement>('.skill-tip,.tracking-toggle,#toggle-capo').forEach((button) => {
    button.addEventListener('click', () => {
      const open = button.getAttribute('aria-expanded') !== 'true';
      button.setAttribute('aria-expanded', String(open));
      document.getElementById(button.getAttribute('aria-controls')!)!.toggleAttribute('data-folded', !open);
    });
    if (button.getAttribute('aria-expanded') === 'false') {
      document.getElementById(button.getAttribute('aria-controls')!)!.setAttribute('data-folded', '');
    }
  });

  // The shared practice feed adds the available years asynchronously, newest first.
  let chosePeriod = false;
  function syncPeriod() {
    if (!compact.matches) return;
    if (!chosePeriod && period.options.length > 1) {
      chosePeriod = true;
      period.selectedIndex = 1;
      period.dispatchEvent(new Event('change'));
    }
    chart.toggleAttribute('data-all-years', period.value === 'all');
  }
  new MutationObserver(syncPeriod).observe(period, { childList: true });
  period.addEventListener('change', () => { chosePeriod = true; syncPeriod(); });

  function open(next: Panel, update = true) {
    if (!compact.matches && embedded) {
      desktopActive = next;
      page.dataset.desktopPanel = next;
    } else {
      active = next;
      page.dataset.panel = next;
    }
    buttons.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.guitarTab === next)));
    if (update) {
      const prefix = embedded ? 'guitar/' : '';
      history.replaceState(history.state, '', '#' + prefix + next);
    }
  }
  buttons.forEach((button) => button.addEventListener('click', () => open(button.dataset.guitarTab as Panel)));

  function followLink() {
    if (!compact.matches && !embedded) return;
    const fragment = location.hash.slice(1);
    if (embedded && !fragment.startsWith('guitar') && !page.contains(document.getElementById(fragment))) return;
    const hash = fragment.replace(/^guitar\//, '');
    const target = document.getElementById(fragment) || document.getElementById(hash);
    const group = target?.closest<HTMLElement>('[data-guitar-section]')?.dataset.guitarSection;
    const tab = buttons.find((button) => button.dataset.guitarTab === hash);
    const next = tab?.dataset.guitarTab || group || (target?.closest('[data-pursuits-live]') ? 'practice' : compact.matches ? active : desktopActive);
    open(next as Panel, false);
    const stream = streams.find((entry) => entry.id === hash);
    if (stream) {
      const path = stream.dataset.path === 'electric' ? 'electric' : 'nylon';
      selectPath(path, stream.id);
    }
    if (hash === 'tracking-title' || hash === 'practice-rules') {
      const toggle = page.querySelector<HTMLButtonElement>('.tracking-toggle')!;
      if (toggle.getAttribute('aria-expanded') === 'false') toggle.click();
    }
    if (hash === 'fretboard-title' || hash === 'capo-panel') {
      const toggle = page.querySelector<HTMLButtonElement>('#toggle-capo')!;
      if (toggle.getAttribute('aria-expanded') === 'false') toggle.click();
    }
  }

  const nav = page.querySelector<HTMLElement>('.pursuits-nav')!;
  const songSearch = page.querySelector<HTMLInputElement>('#song-search')!;
  const librarySearch = page.querySelector<HTMLInputElement>('#guitar-search')!;
  const hints = [songSearch.placeholder, librarySearch.placeholder];
  const placeholder = document.createComment('Pursuits navigation');
  nav.before(placeholder);
  function syncLayout() {
    if (!compact.matches) {
      if (!embedded && !page.dataset.panel) return;
      delete page.dataset.panel;
      [songSearch.placeholder, librarySearch.placeholder] = hints;
      placeholder.after(nav);
      page.querySelector('.content')!.before(tabs);
      if (embedded) {
        // Keep the tab strip above the archive content and show practice by default.
        page.querySelector('.pursuits-live-teleport')!.before(tabs);
        open(desktopActive, false);
        refresh('songs', position.songs);
        refresh('library', position.library);
      }
      return;
    }
    // Keep navigation and keyboard order aligned with the visible layout.
    songSearch.placeholder = 'Search songs…';
    librarySearch.placeholder = 'Search lessons…';
    page.append(nav);
    stats.querySelector('article:nth-child(3)')!.after(tabs);
    selectPath(page.querySelector<HTMLElement>('#guitar-roadmap')!.dataset.view!);
    refresh('songs', position.songs);
    refresh('library', position.library);
    syncPeriod();
    if (embedded) open(active, false);
    else followLink();
  }
  if (embedded) {
    page.addEventListener('pursuits:layout', syncLayout);
    page.addEventListener('pursuits:section', followLink);
  } else {
    compact.addEventListener('change', syncLayout);
    window.addEventListener('hashchange', followLink);
  }
  syncLayout();
  return { compact, open, refresh, selectPath, panel: () => compact.matches || !embedded ? active : desktopActive };
}

