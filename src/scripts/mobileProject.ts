import { dailyMetricValue, getDailyMeta, getYears, type DailyRecord } from '../utils/dailyData';

const day = 86400000;
const label = (iso: string, options: Intl.DateTimeFormatOptions) =>
  new Date(iso + 'T00:00:00Z').toLocaleDateString('en-US', { ...options, timeZone: 'UTC' });

// Use calendar dates, including gaps. An absent record is different from a recorded zero.
export function weekEnding(iso: string) {
  const end = Date.parse(iso + 'T00:00:00Z');
  return Array.from({ length: 7 }, (_, i) => new Date(end - (6 - i) * day).toISOString().slice(0, 10));
}

function showWeek(host: HTMLElement, dates: string[], rows: Map<string, DailyRecord>) {
  const values = dates.map(date => {
    const row = rows.get(date);
    const value = row && dailyMetricValue(row, host.dataset.week!);
    return typeof value === 'number' && Number.isFinite(value) ? value : null;
  });
  if (values.every(value => value === null)) return;

  const max = Math.max(...values.map(value => value ?? 0));
  const unit = host.dataset.unit;
  const range = document.createElement('small');
  const format = { month: 'short', day: 'numeric' } as const;
  range.textContent = label(dates[0], format) + ' – ' + label(dates[6], { ...format, year: 'numeric' }) + ' · ' + unit;
  const chart = document.createElement('div');
  chart.className = 'project-week';
  dates.forEach((date, i) => {
    const value = values[i];
    const entry = document.createElement(rows.has(date) ? 'a' : 'span');
    if (entry instanceof HTMLAnchorElement) entry.href = '/stats/?date=' + date + '#daily';
    const amount = value === null ? '—' : String(Number(value.toFixed(1)));
    const description = value === null ? 'No value recorded' : amount + ' ' + unit;
    entry.setAttribute('aria-description', label(date, { dateStyle: 'long' }) + ', ' + description);
    const bar = document.createElement('i');
    bar.style.height = value && max ? Math.max(2, value / max * 55) + 'px' : '0px';
    entry.append(amount, bar, label(date, { weekday: 'short' }));
    chart.append(entry);
  });
  host.replaceChildren(range, chart);
}

async function loadWeeks(root: HTMLElement) {
  const meta = await getDailyMeta();
  const last = meta.latestCompleteDate || meta.dataThrough;
  if (!last) return;
  const dates = weekEnding(last);
  const years = [...new Set(dates.map(date => Number(date.slice(0, 4))))].filter(year => meta.availableYears.includes(year));
  const rows = new Map((await getYears(years)).map(record => [record.date, record]));
  root.querySelectorAll<HTMLElement>('[data-week]').forEach(host => showWeek(host, dates, rows));
}

export function initMobileProject(root: HTMLElement) {
  root.querySelectorAll('[data-project-switch]').forEach(section => {
    const buttons = section.querySelectorAll<HTMLButtonElement>('button[aria-pressed]');
    buttons.forEach(button => button.addEventListener('click', () => {
      buttons.forEach(other => {
        const active = button === other;
        other.setAttribute('aria-pressed', String(active));
        document.getElementById(other.getAttribute('aria-controls')!)!.hidden = !active;
      });
    }));
  });

  const tabs = root.querySelector<HTMLElement>('[data-project-tabs]');
  const buttons = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-project-view]'));
  const panels = Array.from(root.querySelectorAll<HTMLElement>('[data-project-panel]'));
  const compact = window.matchMedia('(max-width: 768px), (max-width: 1024px) and (pointer: coarse)');
  type View = 'guide' | 'timeline' | 'faq';
  const anchors: Record<string, string> = {
    '#what-i-track': 'project-tracking', '#track-title': 'project-tracking',
    '#computer-title': 'project-tracking', '#origin-title': 'project-history',
    '#what-i-dont-track': 'project-rules', '#dont-track-title': 'project-rules',
    '#philosophy-title': 'project-rules', '#start-title': 'project-start',
    '#why-title': 'top', '#lifeloggerz-intro-title': 'top',
  };
  const faqKeys = new Set(Array.from(root.querySelectorAll<HTMLElement>('[data-faq-key]'), element => element.dataset.faqKey));
  const isTimeline = (hash: string) => /^(#project-history|#origin-title|#year-20\d{2}(?:-[a-z]+)?|#horz-panel-[a-z]+|#archive-\d+)$/.test(hash);
  function resolveView(): View {
    const requested = new URL(location.href).searchParams.get('view');
    if (requested === 'guide' || requested === 'timeline' || requested === 'faq') return requested;
    const hash = location.hash;
    if (isTimeline(hash)) return 'timeline';
    if (hash === '#faq-top' || (hash && !anchors[hash] && faqKeys.has(hash.slice(1)))) return 'faq';
    if (hash.startsWith('#faq-') && faqKeys.has(hash.slice(5))) return 'faq';
    return 'guide';
  }
  function show(view: View) {
    if (!tabs) return;
    tabs.hidden = false;
    root.dataset.currentView = view;
    // The mobile FAQ and project guide share a document, including on Back/Forward.
    const menu = document.querySelector('.mobile-nav .menu-links a[href$="/faq/"]');
    const guide = document.querySelector('.mobile-nav .menu-links a[href$="/about/lifeloggerz/"]');
    for (const link of [menu, guide]) {
      const current = link === (view === 'faq' ? menu : guide);
      link?.classList.toggle('active', current);
      if (current) link?.setAttribute('aria-current', 'page');
      else link?.removeAttribute('aria-current');
    }
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.projectView === view)));
    panels.forEach(panel => { panel.hidden = panel.dataset.projectPanel !== view; });
  }
  function followSection() {
    if (!compact.matches) return;
    const view = resolveView();
    show(view);
    const hash = location.hash;
    if (view === 'faq') {
      root.dispatchEvent(new CustomEvent('llz:faq-link'));
      return;
    }
    const target = anchors[hash] ?? (isTimeline(hash) ? 'project-history' : undefined);
    if (!target || !hash) return;
    if (target === 'project-rules' && view === 'guide') {
      const skip = hash !== '#philosophy-title';
      root.querySelector<HTMLButtonElement>(skip ? '[aria-controls="rule-2"]' : '[aria-controls="rule-0"]')?.click();
    }
    requestAnimationFrame(() => document.getElementById(target)?.scrollIntoView({ block: 'start' }));
  }
  function changeView(view: View) {
    if (!compact.matches) return;
    const href = new URL(location.href);
    href.searchParams.set('view', view);
    href.hash = '';
    if (root.dataset.currentView !== view || location.hash) history.pushState(history.state, '', href);
    show(view);
    // Preserve the parent's header and do not move focus on tab changes.
    if (root.getBoundingClientRect().top < 0) root.scrollIntoView({ block: 'start' });
  }
  buttons.forEach(button => button.addEventListener('click', () => changeView(button.dataset.projectView as View)));
  root.querySelectorAll<HTMLAnchorElement>('[data-project-link]').forEach(link => link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    changeView(link.dataset.projectLink as View);
  }));
  window.addEventListener('hashchange', followSection);
  window.addEventListener('popstate', followSection);
  compact.addEventListener('change', followSection);
  followSection();

  // The hidden desktop version makes no daily archive requests.
  const preview = root.querySelector('[data-project-week]')!;
  const observer = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    observer.disconnect();
    // Static category descriptions and links are usable even if the feed is offline.
    void loadWeeks(root).catch(() => {});
  }, { rootMargin: '350px' });
  observer.observe(preview);
}
