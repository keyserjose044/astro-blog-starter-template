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
    entry.setAttribute('aria-label', label(date, { dateStyle: 'long' }) + ', ' + description);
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

  function followSection() {
    if (!root.getClientRects().length) return;
    const anchors: Record<string, string> = {
      '#what-i-track': 'project-tracking', '#track-title': 'project-tracking',
      '#computer-title': 'project-tracking', '#origin-title': 'project-history',
      '#what-i-dont-track': 'project-rules', '#dont-track-title': 'project-rules',
      '#philosophy-title': 'project-rules', '#start-title': 'project-start',
      '#why-title': 'top', '#lifeloggerz-intro-title': 'top',
    };
    const target = anchors[location.hash];
    if (!target) return;
    if (target === 'project-rules') {
      const skip = location.hash !== '#philosophy-title';
      root.querySelector<HTMLButtonElement>(skip ? '[aria-controls="rule-2"]' : '[aria-controls="rule-0"]')!.click();
    }
    document.getElementById(target)?.scrollIntoView({ block: 'start' });
  }
  window.addEventListener('hashchange', followSection);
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
