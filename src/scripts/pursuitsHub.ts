import { initGuitarPage } from './guitarPage.js';
import { initMobilePursuit } from './mobilePursuit';
import { initDanceClasses } from './mobileDance';
import { loadPursuitData } from './pursuitsLiveRuntime';

type Panel = { node: HTMLElement; video: HTMLVideoElement | null; resume: boolean };

export function initPursuitsHub() {
  const main = document.querySelector<HTMLElement>('main.pursuits-page')!;
  const outlet = main.querySelector<HTMLElement>('[data-pursuit-outlet]')!;
  const overview = main.querySelector<HTMLButtonElement>('[data-hub-overview]')!;
  const compare = main.querySelector<HTMLButtonElement>('[data-hub-compare]')!;
  const calendar = main.querySelector<HTMLElement>('[data-pursuit-calendar]')!;
  const options = calendar.querySelector<HTMLButtonElement>('[data-calendar-options]')!;
  const hero = main.querySelector<HTMLVideoElement>('#hero-guitar-video')!;
  const compact = window.matchMedia('(max-width: 768px), (max-width: 1024px) and (pointer: coarse)');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const cards = Array.from(main.querySelectorAll<HTMLElement>('[data-pursuit-summary]')).map(card => {
    const link = card.querySelector<HTMLAnchorElement>('a')!;
    const key = card.dataset.pursuitSummary!;
    const template = main.querySelector<HTMLTemplateElement>(`template[data-pursuit-template="${key}"]`)!;
    return { key, card, link, href: link.href, template };
  });
  // Older builds or an incomplete document should retain their ordinary links.
  if (cards.length !== 4 || cards.some(item => !item.template?.content)) return;

  const panels = new Map<string, Panel>();
  let current = '';
  const desktop = main.querySelector<HTMLElement>('[data-desktop-pursuits]')!;
  // Only the shared structural IDs repeat. Guitar's legacy song/skill IDs stay intact.
  const sharedIds = ['pursuit-title', 'pursuit-live-detail-title', 'pursuits-context-title'];
  function setMode(node: HTMLElement, key: string, isDesktop: boolean) {
    node.id = isDesktop ? key + '-detail' : 'pursuit-detail';
    for (const id of sharedIds) {
      const oldId = isDesktop ? id : key + '-' + id;
      const nextId = isDesktop ? key + '-' + id : id;
      const element = node.querySelector<HTMLElement>('[id="' + oldId + '"]');
      if (!element) continue;
      element.id = nextId;
      node.querySelectorAll<HTMLElement>('[aria-labelledby="' + oldId + '"]').forEach(el => el.setAttribute('aria-labelledby', nextId));
    }
  }

  function detach(key = current) {
    const panel = panels.get(key);
    if (!panel) return;
    panel.node.querySelectorAll<HTMLDialogElement>('dialog[open]').forEach(dialog => dialog.close());
    if (panel.video) {
      panel.resume = !panel.video.paused && panel.video.muted;
      panel.video.pause();
      panel.video.muted = true;
      const sound = panel.node.querySelector<HTMLButtonElement>('#audio-toggle')!;
      sound.textContent = '🔇';
      sound.setAttribute('aria-label', 'Unmute guitar video');
    }
    panel.node.remove();
    if (key === current) current = '';
  }

  function attach(item: typeof cards[number], host = outlet) {
    const { key, template } = item;
    const cached = panels.get(key);
    if (cached) {
      const changed = (cached.node.id !== 'pursuit-detail') !== (host !== outlet);
      setMode(cached.node, key, host !== outlet);
      host.append(cached.node);
      if (changed) cached.node.dispatchEvent(new Event('pursuits:layout'));
      if (host === outlet && cached.video && cached.resume) cached.video.play().catch(() => {});
      return cached;
    }
    // Reuse the same nodes and controls in both layouts, preserving state.
    const node = template.content.querySelector<HTMLElement>('#pursuit-detail')!;
    node.dataset.embeddedPursuit = key;
    setMode(node, key, host !== outlet);
    host.append(node);
    const video = node.querySelector<HTMLVideoElement>('.hero video');
    if (key === 'guitar') {
      initGuitarPage();
      if (video) {
        const toggle = node.querySelector<HTMLButtonElement>('.hub-play')!;
        const sync = () => {
          toggle.textContent = video.paused ? '▶' : '⏸';
          toggle.setAttribute('aria-label', video.paused ? 'Play guitar clip' : 'Pause guitar clip');
        };
        toggle.addEventListener('click', () => video.paused ? video.play().catch(sync) : video.pause());
        video.addEventListener('play', sync);
        video.addEventListener('pause', sync);
        video.muted = true;
        if (host !== outlet || reduced.matches) { video.autoplay = false; video.pause(); }
        else video.play().catch(sync);
        sync();
      }
    } else {
      initMobilePursuit(node);
      if (key === 'dance') initDanceClasses();
    }
    void loadPursuitData(node.querySelector<HTMLElement>('[data-pursuits-live]')!);
    const panel = { node, video, resume: false };
    panels.set(key, panel);
    return panel;
  }

  function render() {
    if (!compact.matches) return;
    const [key, tab] = location.hash.slice(1).split('/');
    const item = cards.find(candidate => candidate.key === key);
    if (current !== item?.key) detach();
    main.dataset.hub = item?.key || 'overview';
    outlet.hidden = overview.hidden = !item;
    compare.hidden = !!item;
    for (const entry of cards) {
      if (item === entry) entry.link.setAttribute('aria-current', 'page');
      else entry.link.removeAttribute('aria-current');
    }
    if (!item) return;
    try {
      const panel = current ? panels.get(current)! : attach(item);
      current = key;
      if (tab) {
        // The detail view knows its tab names and legacy heading / skill anchors.
        panel.node.dispatchEvent(new Event('pursuits:section'));
      }
    } catch (error) {
      console.error('Could not open pursuit', error);
      // Avoid bouncing between the two URLs if a detail view fails to initialize.
      const fallback = new URL(location.pathname + key + '/', location.origin);
      fallback.search = location.search;
      fallback.searchParams.set('standalone', '1');
      fallback.hash = tab || '';
      location.replace(fallback);
    }
  }

  function visit(url: string, destination: 'detail' | 'overview' | 'calendar') {
    history.pushState(history.state, '', url);
    render();

    if (destination === 'calendar') {
      calendar.dispatchEvent(new Event('pursuits:calendar'));
      calendar.focus({ preventScroll: true });
      calendar.closest('#calendar')?.scrollIntoView({ block: 'start', behavior: 'instant' });
      return;
    }

    const heading = destination === 'detail'
      ? outlet.querySelector<HTMLElement>('.hero h2')
      : main.querySelector<HTMLElement>('#pursuits-title');
    heading?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  cards.forEach(item => item.link.addEventListener('click', event => {
    if (!compact.matches || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    if (current === item.key) return;
    const node = panels.get(item.key)?.node;
    const tab = node?.dataset.panel || node?.dataset.logView;
    visit('#' + item.key + (tab ? '/' + tab : ''), 'detail');
  }));
  overview.addEventListener('click', () => visit(location.pathname + location.search, 'overview'));
  options.addEventListener('click', () => {
    options.setAttribute('aria-expanded', String(calendar.toggleAttribute('data-show-options')));
  });
  compare.addEventListener('click', () => {
    compare.setAttribute('aria-expanded', String(main.toggleAttribute('data-comparing')));
  });
  main.addEventListener('click', event => {
    if (!(event.target instanceof Element) || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    const link = event.target.closest<HTMLAnchorElement>('a[data-calendar-link]');
    if (!link || !link.closest('[data-embedded-pursuit]')) return;
    event.preventDefault();
    const url = new URL(link.href);
    if (new URLSearchParams(location.search).get('heat') === '1') url.searchParams.set('heat', '1');
    visit(url.href, 'calendar');
  });
  function followDesktopHash() {
    let [key, ...parts] = location.hash.slice(1).split('/');
    const direct = document.getElementById(location.hash.slice(1));
    const owner = direct?.closest<HTMLElement>('[data-embedded-pursuit]');
    if (owner && !panels.has(key)) {
      parts = [location.hash.slice(1)];
      key = owner.dataset.embeddedPursuit!;
    }
    const item = panels.get(key);
    const section = desktop.querySelector<HTMLElement>('[data-desktop-pursuit="' + CSS.escape(key) + '"]');
    if (!item || !section) return;
    const suffix = parts.join('/');
    item.node.dispatchEvent(new Event('pursuits:section'));
    const legacy = suffix && (document.getElementById(location.hash.slice(1)) ||
      item.node.querySelector<HTMLElement>('[id="' + CSS.escape(suffix) + '"]') ||
      item.node.querySelector<HTMLElement>('[id="' + CSS.escape(key + '-' + suffix) + '"]'));
    const target = legacy || (suffix && key !== 'guitar' && item.node.querySelector<HTMLElement>(
      suffix === 'calendar' ? '.log-calendar' : ['progress', 'archive-title'].includes(suffix) ? '.pursuits-live-detail' : '.log-skills'
    )) || section;
    requestAnimationFrame(() => target.scrollIntoView({ block: 'start', behavior: 'instant' }));
  }

  window.addEventListener('hashchange', () => {
    if (location.hash === '#top') return;
    if (compact.matches) render(); else followDesktopHash();
  });
  window.addEventListener('popstate', () => {
    if (compact.matches) render();
    else followDesktopHash();
    if (!current) calendar.dispatchEvent(new Event('pursuits:calendar'));
  });
  document.querySelector<HTMLAnchorElement>('footer a[href="#top"]')?.addEventListener('click', event => {
    if (!compact.matches) return;
    event.preventDefault();
    window.scrollTo({ top: 0, behavior: reduced.matches ? 'instant' : 'smooth' });
  });

  function syncLayout() {
    hero.autoplay = false;
    hero.pause();
    if (compact.matches) {
      for (const key of panels.keys()) detach(key);
      desktop.hidden = true;
      delete main.dataset.desktopHub;
      options.hidden = false;
      cards.forEach(item => { item.link.href = '#' + item.key; });
      render();
    } else {
      detach();
      delete main.dataset.hub;
      main.dataset.desktopHub = '';
      options.hidden = outlet.hidden = overview.hidden = compare.hidden = true;
      desktop.hidden = false;
      cards.forEach(item => {
        item.link.href = '#' + item.key;
        item.link.removeAttribute('aria-current');
        const host = desktop.querySelector<HTMLElement>('[data-desktop-pursuit="' + item.key + '"]')!;
        attach(item, host);
        host.dataset.mounted = '';
      });
      followDesktopHash();
    }
  }
  compact.addEventListener('change', syncLayout);
  syncLayout();
}

