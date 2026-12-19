import type { DailyRecord, DailyMeta } from '../utils/dailyData';

type Snapshot = { record: DailyRecord; meta: DailyMeta; sameDateRecords: DailyRecord[] };
type Collection = { title: string; creator: string; image: string; fallbacks: string[]; date: string };
type Media = { album: Collection; art: Collection; albums: string[] };

const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
const value = (amount: number | null, unit: string) =>
  amount == null || !Number.isFinite(amount) ? '—' : number.format(amount) + ' ' + unit;

function previewStack(key: string, sources: string[]) {
  const tile = document.querySelector<HTMLElement>(`[data-covers="${key}"]`);
  if (!tile || !sources.length) return;
  const fallback = tile.textContent;
  tile.replaceChildren();
  for (const src of sources) {
    const img = new Image();
    img.alt = '';
    img.loading = 'lazy';
    img.onerror = () => {
      img.remove();
      if (!tile.childElementCount) tile.textContent = fallback;
    };
    img.src = src;
    tile.append(img);
  }
}

// Reuse the public same-date series already loaded by the desktop comparison.
function drawSleepTrend(snapshot: Snapshot) {
  const path = document.querySelector<SVGPathElement>('[data-spark]');
  if (!path) return;
  const rows = snapshot.sameDateRecords.filter(day => day.date < snapshot.record.date);
  rows.sort((a, b) => a.date.localeCompare(b.date));
  const hours = [...rows, snapshot.record].map(day => day.sleep.hours).filter((n): n is number => n != null && Number.isFinite(n));
  if (hours.length < 2) return;
  const max = Math.max(...hours);
  const range = Math.max(1, max - Math.min(...hours));
  const points = hours.map((n, i) => [6 + 68 * i / (hours.length - 1), 11 + 34 * (max - n) / range]);
  path.setAttribute('d', 'M' + points.join(' L'));
  path.closest('a')!.title = 'Hours slept on this date across years';
}

export function initMobileHome(pulse: HTMLElement) {
  const panel = document.querySelector<HTMLElement>('[data-mobile-snapshot]');
  if (!panel) return;
  const viewport = matchMedia('(max-width: 700px)');
  const media: Media = JSON.parse(pulse.dataset.mobileMedia || '{}');
  const book = document.querySelector<HTMLTemplateElement>('[data-pulse-audiobook-cover-template]');
  const cover = book?.content.querySelector('img');
  const link = panel.querySelector<HTMLAnchorElement>('#media-preview')!;
  const img = link.querySelector('img')!;
  const icon = link.querySelector<HTMLElement>('.cover span')!;
  const buttons = panel.querySelectorAll('button');
  const random = panel.querySelector<HTMLAnchorElement>('[data-random]')!;
  let selected = 0;
  let initialized = false;
  let current: Snapshot | undefined;

  function showMedia(index: number) {
    selected = index;
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    const audio = current?.record.audiobook;
    const match = audio?.title && audio.title.trim() === book?.dataset.audiobookTitle;
    const item = [null, media.album, media.art][index];
    const title = item?.title || audio?.title || (audio?.minutes === 0 ? 'No listening recorded' : 'Browse books');
    const detail = item ? [item.creator, item.date] : [
      match ? book?.dataset.author : '',
      audio?.minutes != null ? value(audio.minutes, 'min') : '',
    ];
    link.href = ['/books/', '/albums/', '/art/'][index];
    link.querySelector('strong')!.textContent = title;
    link.querySelector('small')!.textContent = detail.filter(Boolean).join(' · ');
    icon.textContent = ['📚', '🎧', '🎨'][index];
    const sources = item ? [item.image, ...item.fallbacks] :
      match && cover ? [cover.src, ...JSON.parse(cover.dataset.coverFallbacks || '[]')] : [];
    const nextImage = () => {
      const src = sources.shift();
      img.hidden = !src;
      icon.hidden = !!src;
      if (src) img.src = src;
      else img.removeAttribute('src');
    };
    img.onerror = nextImage;
    nextImage();
  }

  function activate() {
    document.querySelector('.home-footer')?.classList.toggle('stats-footer', viewport.matches);
    if (!viewport.matches || initialized) return;
    initialized = true;
    previewStack('books', JSON.parse(book?.dataset.bookPreviews || '[]'));
    previewStack('albums', media.albums);
    previewStack('art', [media.art.image]);
    buttons.forEach((button, i) => button.addEventListener('click', () => showMedia(i)));
    showMedia(selected);
  }
  viewport.addEventListener('change', activate);
  activate();

  random.addEventListener('click', () => {
    if (!current) return;
    const end = Date.parse(current.record.date);
    const start = Date.UTC(2023, 0, 1);
    const days = Math.max(1, 1 + (end - start) / 86400000);
    const chosen = new Date(start + Math.floor(Math.random() * days) * 86400000);
    random.href = '/day/?date=' + chosen.toISOString().slice(0, 10);
  });

  return {
    update(snapshot: Snapshot, miles: number | null) {
      current = snapshot;
      const { record, meta } = snapshot;
      const { hobbies } = record;
      const date = panel.querySelector('time')!;
      date.dateTime = record.date;
      date.textContent = new Date(record.date + 'T12:00:00').toLocaleDateString('en-US', {
        month: 'long', day: 'numeric', year: 'numeric',
      });
      panel.querySelector<HTMLAnchorElement>('[data-entry-link]')!.href = '/day/?date=' + record.date;
      panel.querySelector('[data-entry-label]')!.textContent = record.status === 'complete' ? 'Latest entry' : 'Partial entry';
      const values = [
        value(record.sleep.hours, 'hr'), value(record.work.hours, 'hr'), value(hobbies.guitarMinutes, 'min'), value(miles, 'mi'),
        value(record.audiobook.minutes, 'min'), value(record.diary.words, 'words'), value(hobbies.danceMinutes, 'min'), value(hobbies.languageMinutes, 'min'),
      ];
      panel.querySelectorAll('dd').forEach((cell, i) => cell.textContent = values[i]);
      panel.querySelector('[data-total]')!.textContent = meta.recordCount == null ? '' : value(meta.recordCount, 'public records');
      drawSleepTrend(snapshot);
      if (initialized && selected === 0) showMedia(0);
    },
    offline() {
      panel.querySelector('[data-entry-label]')!.textContent = 'Feed unavailable';
      panel.querySelector('time')!.textContent = 'Day Explorer →';
      panel.querySelector('dl')!.hidden = true;
      random.hidden = true;
      panel.querySelector<HTMLElement>('.record-line')!.hidden = true;
    },
  };
}
