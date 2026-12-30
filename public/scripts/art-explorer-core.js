import { installArtExpansionShell, renderArtMapSelection, renderArtSelectionShelf } from './art-expansion-shell.js?v=20260801-2302';

const ASSET_VERSION = '20260801-2302';
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
const collator = new Intl.Collator(undefined, { sensitivity: 'base', numeric: true });
const norm = (value) => String(value || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ');
const split = (value) => String(value || '').split(/\s*(?:\/|;|\||\+)\s*|\s*,\s*/).map((item) => item.trim()).filter(Boolean);
const numberOrNull = (value) => value === '' || value == null ? null : (Number.isFinite(Number(value)) ? Number(value) : null);

const parseDateValue = (value) => {
  const cleaned = String(value || '').replace(/(\d)(st|nd|rd|th)\b/gi, '$1').trim();
  const numeric = cleaned.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{2}|\d{4})$/);
  if (numeric) {
    const year = numeric[3].length === 2 ? 2000 + Number(numeric[3]) : Number(numeric[3]);
    const timestamp = Date.UTC(year, Number(numeric[1]) - 1, Number(numeric[2]));
    return Number.isNaN(timestamp) ? null : timestamp;
  }
  const timestamp = Date.parse(cleaned);
  return Number.isNaN(timestamp) ? null : timestamp;
};

const compareNullable = (a, b, direction) => {
  if (a == null && b == null) return 0;
  if (a == null) return 1;
  if (b == null) return -1;
  return direction === 'asc' ? a - b : b - a;
};

function bootArtExplorer() {
  const grid = $('#art-grid');
  const explorer = $('#art-explorer');
  if (!grid || !explorer) return;

  installArtExpansionShell();

  const cards = $$('.art-card', grid);
  const phone = matchMedia('(max-width: 900px)');
  let orderedCards = cards;
  const viewButtons = $$('.art-view-button');
  const controls = {
    search: $('#art-search'), filtersToggle: $('#art-filters-toggle'), filtersPanel: $('#art-filters-panel'), filtersCount: $('#art-filters-count'),
    artist: $('#art-artist-filter'), movement: $('#art-movement-filter'), medium: $('#art-medium-filter'), country: $('#art-country-filter'), year: $('#art-viewed-year-filter'), period: $('#art-period-filter'),
    sort: $('#art-sort'), results: $('#art-results-summary'), clear: $('#art-clear-filters'), empty: $('#art-filter-empty'),
    artistsView: $('#art-artists-view'), timelineView: $('#art-timeline-view'), calendarView: $('#art-calendar-view'), movementsView: $('#art-movements-view'), mapView: $('#art-map-view'),
    artistsMetrics: $('#art-artists-metrics'), artistsContent: $('#art-artists-content'), timelineMetrics: $('#art-timeline-metrics'), timelineContent: $('#art-timeline-content'), timelineHelp: $('#art-timeline-help'), timelineZoom: $('#art-timeline-zoom'), timelineSelection: $('#art-timeline-selection'),
    calendarMetrics: $('#art-calendar-metrics'), calendarContent: $('#art-calendar-content'), calendarAgenda: $('#art-calendar-agenda'), calendarMonth: $('[data-art-calendar-month]'), calendarEmpty: $('#art-calendar-empty'),
    movementsMetrics: $('#art-movements-metrics'), movementsContent: $('#art-movements-content'),
    mapMetrics: $('#art-map-metrics'), mapStage: $('#art-map-stage'), mapStatus: $('#art-map-status'), mapTooltip: $('#art-map-tooltip'), countryPanel: $('#art-country-panel'), mapNote: $('#art-map-note'), mapSelection: $('#art-map-selection'),
  };
  const state = {
    activeView: 'gallery', collectionView: 'gallery', selectedMapCountryId: '',
    artistsModule: null, timelineModule: null, calendarModule: null, movementsModule: null, mapModule: null, viewerCard: null,
    last: { artwork: null, artist: null, movement: null, country: null, period: null, year: null },
  };
  const filterControls = [controls.artist, controls.movement, controls.medium, controls.country, controls.year, controls.period];
  const haystack = new Map(cards.map((card) => [card, norm([card.dataset.title, card.dataset.artist, card.dataset.country, card.dataset.medium, card.dataset.movement, card.dataset.artworkLabel, card.dataset.noteRaw].join(' '))]));

  cards.forEach((card) => {
    card._countryTokens = split(card.dataset.country).map(norm);
    card._movementTokens = split(card.dataset.movement).map(norm);
    card._mediumTokens = split(card.dataset.medium).map(norm);
  });

  function populate(select, values, sorter = (a, b) => collator.compare(a, b)) {
    if (!select) return;
    const firstLabel = select.options[0]?.textContent || 'All';
    select.innerHTML = '';
    select.add(new Option(firstLabel, ''));
    [...new Set(values.filter(Boolean))].sort(sorter).forEach((value) => select.add(new Option(value, value)));
  }

  populate(controls.artist, cards.map((card) => card.dataset.artist));
  populate(controls.movement, cards.flatMap((card) => split(card.dataset.movement)));
  populate(controls.medium, cards.flatMap((card) => split(card.dataset.medium)));
  populate(controls.country, cards.flatMap((card) => split(card.dataset.country)));
  populate(controls.year, cards.map((card) => card.dataset.viewedYear), (a, b) => Number(b) - Number(a));

  const periods = new Map();
  cards.forEach((card) => {
    const key = card.dataset.artworkPeriod;
    if (key) periods.set(key, { key, label: card.dataset.artworkPeriodLabel || key, order: Number(card.dataset.artworkPeriodOrder || 100000) });
  });
  if (controls.period) {
    controls.period.innerHTML = '<option value="">All periods</option>';
    [...periods.values()].sort((a, b) => a.order - b.order || collator.compare(a.label, b.label)).forEach((period) => controls.period.add(new Option(period.label, period.key)));
  }

  function baseMatch(card) {
    const words = norm(controls.search?.value).split(/\s+/).filter(Boolean);
    if (words.length && !words.every((word) => haystack.get(card).includes(word))) return false;
    if (controls.artist?.value && norm(card.dataset.artist) !== norm(controls.artist.value)) return false;
    if (controls.movement?.value && !card._movementTokens.includes(norm(controls.movement.value))) return false;
    if (controls.medium?.value && !card._mediumTokens.includes(norm(controls.medium.value))) return false;
    if (controls.country?.value && !card._countryTokens.includes(norm(controls.country.value))) return false;
    if (controls.year?.value && card.dataset.viewedYear !== controls.year.value) return false;
    if (controls.period?.value && card.dataset.artworkPeriod !== controls.period.value) return false;
    return true;
  }

  function mapMatch(card) {
    return !state.selectedMapCountryId || String(card.dataset.artCountryIds || '').split(' ').includes(state.selectedMapCountryId);
  }

  const getBaseCards = () => cards.filter(baseMatch);
  const getVisibleCards = () => cards.filter((card) => baseMatch(card) && mapMatch(card));

  function updateResults() {
    const visible = getVisibleCards();
    const visibleSet = new Set(visible);
    cards.forEach((card) => { card.style.display = visibleSet.has(card) ? '' : 'none'; });
    if (controls.results) controls.results.textContent = `Showing ${visible.length.toLocaleString()} of ${cards.length.toLocaleString()} artworks`;
    if (controls.empty) controls.empty.hidden = visible.length !== 0;
    const active = filterControls.filter((control) => control?.value).length + Number(Boolean(state.selectedMapCountryId));
    if (controls.filtersCount) { controls.filtersCount.textContent = String(active); controls.filtersCount.hidden = active === 0; }
    controls.filtersToggle?.classList.toggle('has-active-filters', active > 0);
    if (controls.clear) controls.clear.hidden = !(active || controls.search?.value.trim());
  }

  async function refreshExplorer() {
    if (state.activeView === 'artists' && state.artistsModule) state.artistsModule.renderArtArtists(api);
    if (state.activeView === 'timeline' && state.timelineModule) state.timelineModule.renderArtTimeline(api);
    if (state.activeView === 'calendar' && state.calendarModule) state.calendarModule.renderArtCalendar(api);
    if (state.activeView === 'movements' && state.movementsModule) state.movementsModule.renderArtMovements(api);
    if (state.activeView === 'map' && state.mapModule) {
      await state.mapModule.renderArtMap(api);
      renderArtMapSelection(api);
    }
  }

  // The month shelf and map use the complete DOM. Only Gallery needs a partial grid.
  function syncMobileCollection() {
    if (!phone.matches) return;
    grid.dispatchEvent(new CustomEvent('art:collection', { detail: orderedCards }));
  }

  function applyFilters() {
    updateResults();
    syncMobileCollection();
    refreshExplorer();
  }
  function clearFilters() {
    if (controls.search) controls.search.value = '';
    filterControls.forEach((control) => { if (control) control.value = ''; });
    state.selectedMapCountryId = '';
    applyFilters();
  }

  function sortCards() {
    const mode = controls.sort?.value || 'date-desc';
    orderedCards = [...cards].sort((a, b) => {
      let comparison = 0;
      if (mode.startsWith('date-')) comparison = compareNullable(parseDateValue(a.dataset.dateViewed), parseDateValue(b.dataset.dateViewed), mode.endsWith('asc') ? 'asc' : 'desc');
      else if (mode === 'title-asc') comparison = collator.compare(a.dataset.title || '', b.dataset.title || '');
      else if (mode === 'artist-asc') comparison = collator.compare(a.dataset.artist || '', b.dataset.artist || '');
      else if (mode.startsWith('artwork-')) comparison = compareNullable(numberOrNull(a.dataset.artworkSort), numberOrNull(b.dataset.artworkSort), mode.endsWith('asc') ? 'asc' : 'desc');
      return comparison || Number(a.dataset.originalIndex || 0) - Number(b.dataset.originalIndex || 0);
    });
    if (!phone.matches || !grid.classList.contains('art-masonry-ready')) {
      orderedCards.forEach((card) => grid.append(card));
    }
    syncMobileCollection();
    refreshExplorer();
  }

  function pressView(view) { viewButtons.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.artView === view))); }
  const explorerViews = () => $$('.art-explorer-view', explorer);

  function setCollectionView(view, persist = true) {
    const next = view === 'list' ? 'list' : 'gallery';
    state.activeView = next; state.collectionView = next;
    explorer.hidden = true;
    explorerViews().forEach((candidate) => { candidate.hidden = true; });
    grid.hidden = false; grid.dataset.artView = next; pressView(next);
    syncMobileCollection();
    if (persist) {
      try { localStorage.setItem(matchMedia('(max-width:900px)').matches ? 'lifeloggerz-art-mobile-view' : 'lifeloggerz-art-desktop-view', next); } catch (_error) {}
    }
  }

  async function showView(view) {
    if (view === 'gallery' || view === 'list') return setCollectionView(view);
    const viewMap = {
      artists: controls.artistsView,
      timeline: controls.timelineView,
      calendar: controls.calendarView,
      movements: controls.movementsView,
      map: controls.mapView,
    };
    if (!viewMap[view]) return setCollectionView(state.collectionView);

    state.activeView = view; explorer.hidden = false; grid.hidden = true;
    explorerViews().forEach((candidate) => { candidate.hidden = candidate !== viewMap[view]; });
    pressView(view);
    syncMobileCollection();

    if (view === 'artists') {
      state.artistsModule ??= await import(`./art-artists.js?v=${ASSET_VERSION}`);
      state.artistsModule.renderArtArtists(api);
    } else if (view === 'timeline') {
      state.timelineModule ??= await import(`./art-timeline.js?v=${ASSET_VERSION}`);
      state.timelineModule.renderArtTimeline(api);
    } else if (view === 'calendar') {
      state.calendarModule ??= await import(`./art-calendar.js?v=${ASSET_VERSION}`);
      state.calendarModule.renderArtCalendar(api);
    } else if (view === 'movements') {
      state.movementsModule ??= await import(`./art-movements.js?v=${ASSET_VERSION}`);
      state.movementsModule.renderArtMovements(api);
    } else {
      state.mapModule ??= await import(`./art-map.js?v=${ASSET_VERSION}`);
      await state.mapModule.renderArtMap(api);
      renderArtMapSelection(api);
    }
    explorer.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function restoreView() {
    const mobile = matchMedia('(max-width:900px)').matches;
    let view = 'gallery';
    try { view = localStorage.getItem(mobile ? 'lifeloggerz-art-mobile-view' : 'lifeloggerz-art-desktop-view') || view; } catch (_error) {}
    setCollectionView(view, false);
  }

  const originalPlaceholder = controls.search.placeholder;
  const sortLabels = {
    'date-desc': 'Newest', 'date-asc': 'Oldest', 'title-asc': 'Title A–Z',
    'artist-asc': 'Artist A–Z', 'artwork-desc': 'Created ↓', 'artwork-asc': 'Created ↑',
  };
  function adaptToolbar() {
    controls.search.placeholder = phone.matches ? 'Search art, artists, notes…' : originalPlaceholder;
    for (const option of controls.sort.options) {
      if (phone.matches && sortLabels[option.value]) option.label = sortLabels[option.value];
      else option.removeAttribute('label');
    }
  }
  phone.addEventListener('change', () => {
    adaptToolbar();
    if (!grid.hidden) restoreView();
    else syncMobileCollection();
  });
  adaptToolbar();

  controls.filtersToggle?.addEventListener('click', () => {
    const open = controls.filtersPanel.hidden; controls.filtersPanel.hidden = !open; controls.filtersToggle.setAttribute('aria-expanded', String(open));
  });
  controls.search?.addEventListener('input', applyFilters);
  filterControls.forEach((control) => control?.addEventListener('change', () => { if (control === controls.country) state.selectedMapCountryId = ''; applyFilters(); }));
  controls.sort?.addEventListener('change', sortCards);
  controls.clear?.addEventListener('click', clearFilters);
  viewButtons.forEach((button) => button.addEventListener('click', () => showView(button.dataset.artView)));
  $$('[data-close-explorer]').forEach((button) => button.addEventListener('click', () => setCollectionView(state.collectionView)));

  const infoButton = $('#art-info-toggle');
  const infoPanel = $('#art-info');
  infoButton?.addEventListener('click', () => {
    const open = infoPanel.hidden; infoPanel.hidden = !open; infoButton.setAttribute('aria-expanded', String(open)); infoButton.setAttribute('aria-pressed', String(open));
  });

  const viewer = $('#art-viewer');
  const viewerImage = $('#art-viewer-image');
  const viewerTitle = $('#art-viewer-title');
  const viewerArtist = $('#art-viewer-artist');
  const viewerDetails = $('#art-viewer-details');
  const viewerNote = $('#art-viewer-note');
  const noteToggle = $('#art-note-toggle');
  noteToggle.addEventListener('click', () => {
    const show = noteToggle.getAttribute('aria-expanded') !== 'true';
    noteToggle.setAttribute('aria-expanded', String(show));
    noteToggle.textContent = show ? 'Hide note ⌃' : 'Original note ⌄';
  });
  const viewerSource = $('#art-viewer-source');
  const viewerCards = () => {
    if (phone.matches) return orderedCards.filter((card) => card.style.display !== 'none');
    const visible = getVisibleCards();
    return visible.length ? visible : cards;
  };

  function syncViewer(card) {
    if (!card) return;
    const available = phone.matches ? viewerCards() : [];
    const position = available.indexOf(card);
    $('#art-position').textContent = position < 0 ? '' : [position + 1, available.length].map(n => n.toLocaleString()).join(' / ');
    for (const button of $$('.art-viewer-actions button', viewer)) {
      button.disabled = phone.matches && available.length < 2;
    }
    if (phone.matches) viewer.scrollTop = 0;
  }
  phone.addEventListener('change', () => syncViewer(state.viewerCard));

  function openViewer(card) {
    if (!card || !viewer) return;
    state.viewerCard = card;
    syncViewer(card);
    // Use the same fallback chain for works reached before their thumbnail loads.
    const full = card.dataset.fullCover;
    const cover = card.dataset.cover || card.querySelector('.art-cover')?.src || '';
    viewerImage.classList.add('art-derived-cover');
    const alternatives = JSON.parse(card.dataset.coverFallbacks || '[]');
    viewerImage.dataset.coverFallbacks = JSON.stringify(
      full ? [...new Set([cover, ...alternatives])].filter(url => url && url !== full) : alternatives
    );
    viewerImage.dataset.fallbackExhausted = 'false';
    viewerImage.src = full || cover;
    viewerImage.alt = card.dataset.title || 'Artwork';
    viewerTitle.textContent = card.dataset.title || 'Untitled';
    viewerArtist.textContent = card.dataset.artist || 'Artist not recorded';
    const details = [['Date', card.dataset.artworkLabel], ['Movement', card.dataset.movement], ['Medium', card.dataset.medium], ['Country / origin', card.dataset.country], ['Viewed', card.dataset.dateViewed], ['Source note', card.dataset.source]].filter(([, value]) => value && value !== 'Unknown');
    viewerDetails.innerHTML = '';
    details.forEach(([label, value]) => {
      const term = document.createElement('dt'); const description = document.createElement('dd');
      term.textContent = label; description.textContent = value; viewerDetails.append(term, description);
    });
    viewerNote.textContent = card.dataset.noteRaw || '';
    noteToggle.hidden = !viewerNote.textContent.trim();
    noteToggle.setAttribute('aria-expanded', 'false');
    noteToggle.textContent = 'Original note ⌄';
    viewerSource.href = card.dataset.href || card.href;
    if (!viewer.open) {
      if (typeof viewer.showModal === 'function') viewer.showModal();
      else viewer.setAttribute('open', '');
    }
  }

  function moveViewer(direction) {
    const available = viewerCards();
    if (available.length < 2 && phone.matches) return;
    const index = Math.max(0, available.indexOf(state.viewerCard));
    openViewer(available[(index + direction + available.length) % available.length]);
  }

  let origin;
  viewer?.addEventListener('touchstart', (event) => {
    origin = phone.matches && event.touches.length === 1 && !(window.visualViewport?.scale > 1)
      ? event.touches[0] : null;
  }, { passive: true });
  viewer?.addEventListener('touchcancel', () => { origin = null; }, { passive: true });
  viewer?.addEventListener('touchend', (event) => {
    const start = origin;
    origin = null;
    if (!start || event.touches.length || !phone.matches || window.visualViewport?.scale > 1) return;
    const end = event.changedTouches[0];
    const dx = end.clientX - start.clientX;
    const dy = end.clientY - start.clientY;
    if (Math.abs(dx) >= 48 && Math.abs(dx) > 1.5 * Math.abs(dy)) moveViewer(dx < 0 ? 1 : -1);
  }, { passive: true });

  grid.addEventListener('click', (event) => { const card = event.target.closest('.art-card'); if (card) { event.preventDefault(); openViewer(card); } });
  $('#art-viewer-close')?.addEventListener('click', () => viewer.close());
  $('#art-viewer-prev')?.addEventListener('click', () => moveViewer(-1));
  $('#art-viewer-next')?.addEventListener('click', () => moveViewer(1));
  $('#art-viewer-random')?.addEventListener('click', () => {
    const available = viewerCards().filter((card) => card !== state.viewerCard); openViewer(available[Math.floor(Math.random() * available.length)] || state.viewerCard);
  });
  viewer?.addEventListener('click', (event) => { if (event.target === viewer) viewer.close(); });

  const surprise = $('#art-surprise');
  const surpriseTrigger = $('#art-surprise-trigger');
  const surpriseMenu = $('#art-surprise-menu');
  const surpriseToast = $('#art-surprise-toast');
  let toastTimer;
  const randomChoice = (items, previous) => {
    const pool = items.length > 1 ? items.filter((item) => item !== previous) : items;
    return pool[Math.floor(Math.random() * pool.length)] || items[0];
  };
  function say(message) { clearTimeout(toastTimer); surpriseToast.textContent = message; surpriseToast.hidden = false; toastTimer = setTimeout(() => { surpriseToast.hidden = true; }, 3200); }
  function closeSurprise() { surpriseMenu.hidden = true; surpriseTrigger.setAttribute('aria-expanded', 'false'); }

  async function runSurprise(action) {
    const current = viewerCards();
    if (action === 'artwork') {
      const choice = randomChoice(current, state.last.artwork);
      if (!choice) return say('No artwork matches the current filters.');
      state.last.artwork = choice; openViewer(choice); return say(`Selected: ${choice.dataset.title}`);
    }
    let values = []; let control;
    if (action === 'artist') { values = [...new Set(current.map((card) => card.dataset.artist).filter(Boolean))]; control = controls.artist; }
    if (action === 'movement') { values = [...new Set(current.flatMap((card) => split(card.dataset.movement)))]; control = controls.movement; }
    if (action === 'country') { values = [...new Set(current.flatMap((card) => split(card.dataset.country)))]; control = controls.country; }
    if (action === 'period') { values = [...new Set(current.map((card) => card.dataset.artworkPeriod).filter((value) => value && value !== 'unknown'))]; control = controls.period; }
    if (action === 'year') { values = [...new Set(current.map((card) => card.dataset.viewedYear).filter(Boolean))]; control = controls.year; }
    const choice = randomChoice(values, state.last[action]);
    if (!choice || !control) return say('Not enough metadata is available for that surprise.');
    state.last[action] = choice; state.selectedMapCountryId = ''; control.value = choice; applyFilters();
    if (action === 'artist') await showView('artists');
    else if (action === 'movement') await showView('movements');
    else if (action === 'country') await showView('map');
    else if (action === 'period' || action === 'year') {
      await showView('timeline');
      setTimeout(() => document.querySelector(`[data-timeline-mode="${action === 'year' ? 'viewing' : 'history'}"]`)?.click(), 0);
    } else setCollectionView('gallery');
    say(action === 'year' ? `Revisiting ${choice}` : `Exploring ${control.selectedOptions[0]?.textContent || choice}`);
  }

  surpriseTrigger?.addEventListener('click', () => {
    const open = surpriseMenu.hidden; surpriseMenu.hidden = !open; surpriseTrigger.setAttribute('aria-expanded', String(open)); if (open) $('button', surpriseMenu)?.focus();
  });
  $$('[data-surprise]', surpriseMenu).forEach((button) => button.addEventListener('click', () => { closeSurprise(); surpriseTrigger.focus(); runSurprise(button.dataset.surprise); }));
  document.addEventListener('click', (event) => { if (surprise && !surprise.contains(event.target)) closeSurprise(); });

  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeSurprise();
      if (viewer?.open || $('#art-view-picker')?.open) return;
      if (['artists', 'timeline', 'calendar', 'movements', 'map'].includes(state.activeView)) setCollectionView(state.collectionView);
    } else if (event.key === '/' && event.target === document.body) { event.preventDefault(); controls.search?.focus(); }
    else if (viewer?.open && event.key === 'ArrowLeft') moveViewer(-1);
    else if (viewer?.open && event.key === 'ArrowRight') moveViewer(1);
  });

  const api = {
    cards, controls, state, norm, split, getBaseCards, getVisibleCards, applyFilters, updateResults, openViewer,
    renderSelectionShelf(host, shelfCards, options) { renderArtSelectionShelf(host, shelfCards, options, api); },
    setMapCountryId(id) { state.selectedMapCountryId = state.selectedMapCountryId === id ? '' : id; if (id && controls.country) controls.country.value = ''; applyFilters(); },
    setFilter(name, value) { const control = controls[name]; if (control) { state.selectedMapCountryId = ''; control.value = value; applyFilters(); } },
    showView,
  };

  restoreView(); sortCards(); applyFilters();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootArtExplorer, { once: true });
else bootArtExplorer();
