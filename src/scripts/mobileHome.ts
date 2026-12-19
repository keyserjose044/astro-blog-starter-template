import { movementMiles } from '../utils/dailyData';
import { bookKey, type MediaIndex } from '../utils/snapshotMedia';
import { mountSnapshotBrowser } from './snapshotBrowser';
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
  const buttons = panel.querySelectorAll('.pick button');
  const mediaRequests = new Map<string, Promise<MediaIndex>>();
  let selected = 0;
  let initialized = false;
  let current: DailyRecord | undefined;
  let mediaVersion = 0;

  function loadMedia(file: string) {
    let task = mediaRequests.get(file);
    if (!task) {
      task = fetch('/data/snapshot/' + file + '.json').then(async response => {
        if (response.status === 404) return {};
        if (!response.ok) throw new Error('Archive unavailable');
        return response.json() as Promise<MediaIndex>;
      });
      mediaRequests.set(file, task);
      task.catch(() => mediaRequests.delete(file));
    }
    return task;
  }

  function preview(title: string, detail: string, href: string, sources: string[]) {
    link.href = href;
    link.querySelector('strong')!.textContent = title;
    link.querySelector('small')!.textContent = detail;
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

  async function showMedia(index: number) {
    const version = ++mediaVersion;
    selected = index;
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    icon.textContent = ['📚', '🎧', '🎨'][index];
    const href = ['/books/', '/music/albums/', '/art/'][index];
    const browse = ['Browse books', 'Browse albums', 'Browse art'][index];
    const recent = [null, media.album, media.art][index];
    const date = current?.date;
    if (recent && (!date || Date.parse(recent.date) === new Date(date + 'T00:00:00').getTime())) {
      return preview(recent.title, [recent.creator, recent.date].filter(Boolean).join(' · '), href, [recent.image, ...recent.fallbacks]);
    }
    if (!date || !current) return preview(browse, '', href, []);
    const audio = current.audiobook;
    const minutes = audio.minutes == null ? '' : value(audio.minutes, 'min');
    const title = audio.title?.trim() || '';
    if (!index) {
      if (!title) return preview(audio.minutes === 0 ? 'No listening recorded' : browse, minutes, href, []);
      if (title === book?.dataset.audiobookTitle && cover) {
        return preview(title, [book.dataset.author, minutes].filter(Boolean).join(' · '), href,
          [cover.src, ...JSON.parse(cover.dataset.coverFallbacks || '[]')]);
      }
    }
    const lookup = index === 0 ? bookKey(title) : (index === 1 ? 'albums:' : 'art:') + date;
    preview(index ? 'Checking the archive…' : title, index ? '' : minutes, href, []);
    try {
      const entries = await loadMedia(index ? date.slice(0, 4) : 'books');
      if (version !== mediaVersion) return;
      const item = Object.hasOwn(entries, lookup) ? entries[lookup] : undefined;
      if (!item) {
        if (index) preview('No ' + (index === 1 ? 'album' : 'artwork') + ' for this date', browse, href, []);
        return;
      }
      preview(index ? item.title : title, [item.creator, index ? '' : minutes].filter(Boolean).join(' · '),
        item.href || href, [item.image]);
    } catch {
      if (version === mediaVersion && index) preview(browse, 'Preview unavailable', href, []);
    }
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

  const updateBrowser = mountSnapshotBrowser(panel, (record) => {
    current = record;
    const { hobbies, weather } = record;
    const values = [
      value(record.sleep.hours, 'hr'), value(record.work.hours, 'hr'), value(hobbies.guitarMinutes, 'min'), value(movementMiles(record), 'mi'),
      value(record.audiobook.minutes, 'min'), value(record.diary.words, 'words'), value(hobbies.danceMinutes, 'min'), value(hobbies.languageMinutes, 'min'),
    ];
    panel.querySelectorAll('.metrics dd').forEach((cell, i) => cell.textContent = values[i]);
    panel.querySelectorAll<HTMLAnchorElement>('.metrics a').forEach(anchor => {
      const url = new URL(anchor.href);
      url.searchParams.set('year', record.date.slice(0, 4));
      anchor.href = url.href;
    });
    panel.querySelector<HTMLAnchorElement>('[data-entry-link]')!.href = '/stats/?date=' + record.date + '#daily';
    const summary = panel.querySelector<HTMLElement>('[data-summary]')!;
    summary.textContent = record.public?.summary || '';
    summary.hidden = !summary.textContent;
    const context = panel.querySelector('[data-context]')!;
    context.replaceChildren();
    function detail(label: string, text?: string | null) {
      if (!text) return;
      const term = document.createElement('dt');
      const description = document.createElement('dd');
      term.textContent = label;
      description.textContent = text;
      context.append(term, description);
    }
    const temp = weather?.lowF != null && weather?.highF != null ? weather.lowF + '–' + weather.highF + '°F' : '';
    detail('Weather', [temp, ...(weather?.flags || [])].filter(Boolean).join(' · '));
    detail('Bedtime', record.public?.sleepTime);
    detail('Wake time', record.public?.wakeTime);
    detail('Work', record.public?.workDescription || record.work.category);
    detail('Breakfast', record.public?.breakfast || record.food?.breakfastType);
    detail('Lunch', record.public?.lunch || record.food?.lunchType);
    detail('Dinner', record.public?.dinner || record.food?.dinnerType);
    if (initialized) void showMedia(selected);
  });

  return {
    update(snapshot: Snapshot) {
      const { record, meta } = snapshot;
      panel.querySelector('[data-total]')!.textContent = meta.recordCount == null ? '' : value(meta.recordCount, 'records');
      drawSleepTrend(snapshot);
      updateBrowser(record, meta);
    },
    offline() {
      panel.querySelector('time')!.textContent = 'Feed unavailable';
      for (const el of panel.querySelectorAll<HTMLElement>('.metrics, .scrub, .date-line button, .date-line svg, [data-toggle]')) el.hidden = true;
    },
  };
}
