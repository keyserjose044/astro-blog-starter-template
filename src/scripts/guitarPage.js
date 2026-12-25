import { initMobileGuitar } from './mobileGuitar';

export function initGuitarPage() {
  const page = document.querySelector('.guitar-page');
  const search = document.querySelector('#guitar-search');
  const tagFilter = document.querySelector('#tag-filter');
  const grid = document.querySelector('#guitar-grid');
  const resultLabel = document.querySelector('#guitar-results');
  const roadmap = document.querySelector('#guitar-roadmap');
  const roadmapSection = document.querySelector('#roadmap-section');
  const video = page.querySelector('.hero video');
  const audioToggle = document.querySelector('#audio-toggle');

  const normalize = (value = '') => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  const songSearch = document.querySelector('#song-search');
  const songGenre = document.querySelector('#song-genre');
  const songCapo = document.querySelector('#song-capo');
  const songCapoValue = document.querySelector('#song-capo-value');
  const clearPosition = document.querySelector('#clear-position');
  const capoReset = document.querySelector('#capo-reset');
  const capoLower = document.querySelector('#capo-lower');
  const capoHigher = document.querySelector('#capo-higher');
  const capoClamp = document.querySelector('#capo-clamp');
  const fretboardScroll = document.querySelector('.fretboard-scroll');
  const capoBadge = document.querySelector('#capo-badge');
  const capoSelectionTitle = document.querySelector('#capo-selection-title');
  const songResults = document.querySelector('#song-results');
  const songEmpty = document.querySelector('#song-empty');
  const songCards = [...document.querySelectorAll('.repertoire-card')];
  let capoActive = false;
  const phone = initMobileGuitar();

  const filterSongs = () => {
    const query = normalize(songSearch?.value.trim() || '');
    const genre = songGenre?.value || '';
    const capo = songCapo?.value || '0';
    let visible = 0;
    songCards.forEach((card) => {
      const text = normalize(card.dataset.search || '');
      const matches = (!query || query.split(/\s+/).every((word) => text.includes(word)))
        && (!genre || card.dataset.genre === genre)
        && (!capoActive || card.dataset.capo === capo);
      card.hidden = !matches;
      if (matches) visible += 1;
    });
    phone.refresh('songs');
    if (songResults) songResults.textContent = `${visible} ${visible === 1 ? 'song' : 'songs'}`;
    if (songEmpty) songEmpty.hidden = visible !== 0;
    const position = Number(capo);
    if (songCapoValue) songCapoValue.textContent = !capoActive ? 'Any position' : position === 0 ? 'Open · no capo' : `Fret ${position}`;
    if (capoBadge) capoBadge.textContent = !capoActive ? 'All positions' : position === 0 ? 'Open' : `Capo ${position}`;
    const phoneLabel = document.querySelector('[data-capo-label]');
    if (phoneLabel && songCapoValue) phoneLabel.textContent = capoActive && !position ? 'Open' : songCapoValue.textContent;
    if (capoSelectionTitle) capoSelectionTitle.textContent = !capoActive ? 'All songs' : position === 0 ? 'Open-position songs' : `Songs at fret ${position}`;
    document.querySelectorAll('[data-fret]').forEach((button) => button.setAttribute('aria-pressed', String(capoActive && Number(button.dataset.fret) === position)));
    if (clearPosition) clearPosition.hidden = !capoActive;
    if (capoReset) capoReset.disabled = !capoActive;
    if (capoLower) capoLower.disabled = capoActive && position === 0;
    if (capoHigher) capoHigher.disabled = capoActive && position === 12;
    if (capoClamp) {
      capoClamp.hidden = !capoActive || position === 0;
      if (!capoClamp.hidden) capoClamp.style.left = `${((position - .5) / 12) * 100}%`;
    }
    if (fretboardScroll && fretboardScroll.scrollWidth > fretboardScroll.clientWidth) {
      fretboardScroll.scrollTo({
        left: capoActive ? (position / 12) * (fretboardScroll.scrollWidth - fretboardScroll.clientWidth) : 0,
        behavior: 'smooth',
      });
    }
  };

  const setCapo = (position) => {
    if (!songCapo) return;
    songCapo.value = String(Math.max(0, Math.min(12, position)));
    capoActive = true;
    filterSongs();
  };

  document.querySelectorAll('[data-fret]').forEach((button) => button.addEventListener('click', () => setCapo(Number(button.dataset.fret))));
  document.getElementById('reset-songs')?.addEventListener('click', () => {
    songSearch.value = '';
    songGenre.value = '';
    capoActive = false;
    songCapo.value = '0';
    filterSongs();
  });
  songSearch?.addEventListener('input', filterSongs);
  songGenre?.addEventListener('change', filterSongs);
  songCapo?.addEventListener('input', () => { capoActive = true; filterSongs(); });
  clearPosition?.addEventListener('click', () => capoReset?.click());
  capoReset?.addEventListener('click', () => { capoActive = false; if (songCapo) songCapo.value = '0'; filterSongs(); });
  capoLower?.addEventListener('click', () => setCapo(capoActive ? Number(songCapo?.value) - 1 : 0));
  capoHigher?.addEventListener('click', () => setCapo(capoActive ? Number(songCapo?.value) + 1 : 1));

  document.querySelectorAll('[data-song-open]').forEach((button) => {
    button.addEventListener('click', () => document.getElementById(`song-${button.dataset.songOpen}`)?.showModal());
  });
  document.querySelectorAll('.song-dialog').forEach((dialog) => {
    dialog.querySelector('[data-close-dialog]')?.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener('close', () => {
      const media = dialog.querySelector('[data-song-media]');
      if (media) media.replaceChildren();
      const hint = document.createElement('p');
      hint.textContent = dialog.querySelector('[data-video-id]') ? 'Choose a video below to play it here.' : 'No video has been linked for this song yet.';
      media?.append(hint);
    });
    dialog.querySelectorAll('[data-video-id]').forEach((button) => {
      button.addEventListener('click', () => {
        const id = button.dataset.videoId || '';
        if (!/^[A-Za-z0-9_-]{11}$/.test(id)) return;
        const iframe = document.createElement('iframe');
        iframe.src = `https://www.youtube-nocookie.com/embed/${id}`;
        iframe.title = button.textContent?.trim() || 'Song video';
        iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
        iframe.allowFullscreen = true;
        iframe.referrerPolicy = 'strict-origin-when-cross-origin';
        dialog.querySelector('[data-song-media]')?.replaceChildren(iframe);
      });
    });
  });
  filterSongs();

  const filterCards = () => {
    if (!grid) return;
    const query = normalize(search?.value.trim() || '');
    const tag = normalize(tagFilter?.value || '');
    let visible = 0;

    grid.querySelectorAll('.resource-card').forEach((card) => {
      const text = normalize(card.dataset.search || '');
      const cardTags = normalize(card.dataset.tags || '').split('|');
      const matches = (!query || query.split(/\s+/).every((word) => text.includes(word))) && (!tag || cardTags.includes(tag));
      card.hidden = !matches;
      if (matches) visible += 1;
    });

    phone.refresh('library');
    if (resultLabel) resultLabel.textContent = `Showing ${visible.toLocaleString('en-US')} resources`;
  };

  search?.addEventListener('input', filterCards);
  tagFilter?.addEventListener('change', filterCards);

  document.querySelectorAll('[data-path-button]').forEach((button) => {
    button.addEventListener('click', () => {
      const path = button.dataset.pathButton || 'nylon';
      if (phone.compact.matches) return phone.selectPath(path);
      document.querySelectorAll('[data-path-button]').forEach((candidate) => {
        candidate.setAttribute('aria-pressed', String(candidate === button));
      });
      roadmap?.setAttribute('data-view', path);
      roadmapSection?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  document.querySelectorAll('[data-status-filter]').forEach((button) => {
    button.addEventListener('click', () => {
      const status = button.dataset.statusFilter || 'all';
      document.querySelectorAll('[data-status-filter]').forEach((candidate) => {
        candidate.setAttribute('aria-pressed', String(candidate === button));
      });
      document.querySelectorAll('.node').forEach((node) => {
        node.hidden = status !== 'all' && node.dataset.status !== status;
      });
    });
  });

  audioToggle?.addEventListener('click', () => {
    if (!video) return;
    video.muted = !video.muted;
    audioToggle.textContent = video.muted ? '🔇' : '🔊';
    audioToggle.setAttribute('aria-label', video.muted ? 'Unmute guitar video' : 'Mute guitar video');
    if (video.paused) video.play().catch(() => {});
  });

  window.addEventListener('keydown', (event) => {
    if (!page.isConnected) return;
    if (event.key === '/' && event.target === document.body) {
      event.preventDefault();
      if (phone.compact.matches || page.dataset.embeddedPursuit) phone.open('library');
      search?.focus();
    }
    if (event.key === 'Escape' && search && (!phone.compact.matches || phone.panel() === 'library')) {
      search.value = '';
      if (tagFilter) tagFilter.value = '';
      filterCards();
    }
  });
  return phone;
}

