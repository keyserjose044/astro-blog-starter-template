import { movementMiles } from '../utils/dailyData';
import { bookKey, type MediaIndex } from '../utils/snapshotMedia';
import { mountSnapshotBrowser } from './snapshotBrowser';
import type { DailyRecord, DailyMeta } from '../utils/dailyData';

type Snapshot = { record: DailyRecord; meta: DailyMeta };
type Collection = { title: string; creator: string; image: string; fallbacks: string[]; date: string };
type Media = { album: Collection; art: Collection };

const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
const value = (amount: number | null, unit: string) =>
  amount == null || !Number.isFinite(amount) ? '—' : number.format(amount) + ' ' + unit;

export function initMobileHome(pulse: HTMLElement) {
  const panel = document.querySelector<HTMLElement>('[data-mobile-snapshot]');
  if (!panel) return;
  const viewport = matchMedia('(max-width: 700px)');
  const media: Media = JSON.parse(pulse.dataset.mobileMedia || '{}');
  const book = document.querySelector<HTMLTemplateElement>('[data-pulse-audiobook-cover-template]');
  const cover = book?.content.querySelector('img');
  const link = panel.querySelector<HTMLAnchorElement>('#media-preview')!;
  const desktopLinks = Array.from(panel.querySelectorAll<HTMLAnchorElement>('[data-desktop-media]'));
  const buttons = panel.querySelectorAll('.pick button');
  const mediaRequests = new Map<string, Promise<MediaIndex>>();
  let selected = 0;
  let initialized = false;
  let current: DailyRecord | undefined;
  const mediaVersions = new WeakMap<HTMLAnchorElement, number>();

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const running = new WeakMap<Element, Animation>();
  const toggle = panel.querySelector<HTMLButtonElement>('[data-snapshot-motion]')!;
  const motionOff = () => reduced.matches && !document.documentElement.hasAttribute('data-motion-enabled');
  let paused = motionOff();
  new MutationObserver(() => {
    paused = motionOff();
    syncMotion();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion-enabled'] });
  let visible = true;
  function syncMotion() {
    const awake = !paused && visible && !document.hidden;
    panel!.classList.toggle('awake', awake);
    // Explicitly control the timeline even if a browser has resumed a CSS animation.
    panel!.querySelectorAll('.scene').forEach(scene => {
      scene.getAnimations?.({ subtree:true }).forEach(animation => {
        if (!awake) animation.pause();
        else if (animation.playState === 'paused') animation.play();
      });
    });
    if (!awake) panel!.querySelectorAll('*').forEach(node => running.get(node)?.cancel());
    toggle.innerHTML = paused ? '<span aria-hidden="true">▶</span> Play' : '<span aria-hidden="true">⏸</span> Pause';
    toggle.setAttribute('aria-label', (paused ? 'Play' : 'Pause') + ' snapshot animations');
  }
  toggle.addEventListener('click', () => { paused = !paused; syncMotion(); });
  document.addEventListener('visibilitychange', syncMotion);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      syncMotion();
    }).observe(panel);
  }
  syncMotion();
  let direction = 1;
  function motion(node: Element, frames: Keyframe[], duration = 540) {
    running.get(node)?.cancel();
    if (paused || document.hidden || !node.animate) return;
    if (reduced.matches) {
      frames = [{ opacity:.5 }, { opacity:1 }];
      duration = 310;
    }
    running.set(node, node.animate(frames, { duration, easing:'cubic-bezier(.2,.72,.28,1)' }));
  }
  panel.querySelector('[data-random]')!.addEventListener('click', () => {
    motion(panel.querySelector('[data-random] span')!, [
      { transform:'rotate(0)' },
      { transform:'translateY(-7px) rotate(220deg)', offset:.5 },
      { transform:'rotate(360deg)' },
    ], 660);
  });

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

  function preview(target: HTMLAnchorElement, title: string, detail: string, href: string, sources: string[]) {
    target.href = href;
    target.querySelector('strong')!.textContent = title;
    target.querySelector('small')!.textContent = detail;
    const img = target.querySelector('img')!;
    const icon = target.querySelector<HTMLElement>('.cover span')!;
    const version = mediaVersions.get(target);
    const nextImage = () => {
      if (version !== mediaVersions.get(target)) return;
      const src = sources.shift();
      img.hidden = !src;
      icon.hidden = !!src;
      if (src) img.src = src;
      else img.removeAttribute('src');
    };
    img.onload = () => {
      if (version !== mediaVersions.get(target) || img.hidden) return;
      const kind = target.dataset.kind;
      const start = kind === '0' ? 'perspective(300px) rotateY(' + direction * 70 + 'deg)'
        : kind === '1' ? 'translateX(' + direction * 14 + 'px) rotate(' + direction * 9 + 'deg)'
        : 'scale(.88)';
      motion(target.querySelector('.cover')!, [
        { opacity:.35, transform:start, transformOrigin:kind === '0' ? 'left center' : 'center' },
        { opacity:1, transform:'none' },
      ], 560);
    };
    img.onerror = nextImage;
    nextImage();
  }

  async function showMedia(index: number, target: HTMLAnchorElement) {
    const version = (mediaVersions.get(target) ?? 0) + 1;
    mediaVersions.set(target, version);
    target.dataset.kind = String(index);
    if (target === link) {
      selected = index;
      buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    }
    target.querySelector<HTMLElement>('.cover span')!.textContent = ['📚', '🎧', '🎨'][index];
    const href = ['/books/', '/music/albums/', '/art/'][index];
    const browse = ['Browse books', 'Browse albums', 'Browse art'][index];
    const recent = [null, media.album, media.art][index];
    const date = current?.date;
    if (recent && (!date || Date.parse(recent.date) === new Date(date + 'T00:00:00').getTime())) {
      return preview(target, recent.title, [recent.creator, recent.date].filter(Boolean).join(' · '), href, [recent.image, ...recent.fallbacks]);
    }
    if (!date || !current) return preview(target, browse, '', href, []);
    const audio = current.audiobook;
    const minutes = audio.minutes == null ? '' : value(audio.minutes, 'min');
    const title = audio.title?.trim() || '';
    if (!index) {
      if (!title) return preview(target, audio.minutes === 0 ? 'No listening recorded' : browse, minutes, href, []);
      if (title === book?.dataset.audiobookTitle && cover) {
        return preview(target, title, [book.dataset.author, minutes].filter(Boolean).join(' · '), href,
          [cover.src, ...JSON.parse(cover.dataset.coverFallbacks || '[]')]);
      }
    }
    const lookup = index === 0 ? bookKey(title) : (index === 1 ? 'albums:' : 'art:') + date;
    preview(target, index ? 'Checking the archive…' : title, index ? '' : minutes, href, []);
    try {
      const entries = await loadMedia(index ? date.slice(0, 4) : 'books');
      if (version !== mediaVersions.get(target)) return;
      const item = Object.hasOwn(entries, lookup) ? entries[lookup] : undefined;
      if (!item) {
        if (index) preview(target, 'No ' + (index === 1 ? 'album' : 'artwork') + ' for this date', browse, href, []);
        return;
      }
      preview(target, index ? item.title : title, [item.creator, index ? '' : minutes].filter(Boolean).join(' · '),
        item.href || href, [item.image]);
    } catch {
      if (version === mediaVersions.get(target) && index) preview(target, browse, 'Preview unavailable', href, []);
    }
  }

  function refreshMedia() {
    // Request all three previews only on desktop; mobile retains its lazy tab behavior.
    if (viewport.matches) void showMedia(selected, link);
    else desktopLinks.forEach((target, index) => void showMedia(index, target));
  }

  function activate() {
    document.querySelector('.home-footer')?.classList.toggle('stats-footer', viewport.matches);
    if (!initialized) {
      initialized = true;
      buttons.forEach((button, i) => button.addEventListener('click', () => showMedia(i, link)));
    }
    refreshMedia();
  }
  viewport.addEventListener('change', activate);
  activate();

  const updateBrowser = mountSnapshotBrowser(panel, (record) => {
    const changed = current && current.date !== record.date;
    if (changed) {
      direction = record.date > current!.date ? 1 : -1;
      motion(panel.querySelector('time')!, [
        { opacity:.4, transform:'perspective(220px) rotateX(' + direction * -70 + 'deg) translateY(' + direction * 6 + 'px)' },
        { opacity:1, transform:'none' },
      ]);
    }
    current = record;
    const { hobbies, weather } = record;
    const values = [
      value(record.sleep.hours, 'hr'), value(record.work.hours, 'hr'), value(hobbies.guitarMinutes, 'min'), value(movementMiles(record), 'mi'),
      value(record.audiobook.minutes, 'min'), value(record.diary.words, 'words'), value(hobbies.danceMinutes, 'min'), value(hobbies.languageMinutes, 'min'),
    ];
    panel.querySelectorAll('.metrics dd').forEach((cell, i) => {
      if (cell.textContent === values[i]) return;
      cell.textContent = values[i];
      if (changed) motion(cell, [
        { opacity:.45, transform:'translateY(' + direction * 7 + 'px)', color:'#1649c9' },
        { opacity:1, transform:'none', color:'inherit' },
      ], 430);
    });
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
    if (initialized) refreshMedia();
  });

  return {
    update(snapshot: Snapshot) {
      const { record, meta } = snapshot;
      panel.querySelector('[data-total]')!.textContent = meta.recordCount == null ? '' : value(meta.recordCount, 'records');
      updateBrowser(record, meta);
    },
    offline() {
      panel.querySelector('time')!.textContent = 'Feed unavailable';
      for (const el of panel.querySelectorAll<HTMLElement>('.metrics, .scrub, .date-line button, .date-line svg, [data-toggle]')) el.hidden = true;
    },
  };
}
