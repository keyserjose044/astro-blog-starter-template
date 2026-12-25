import { getDailyMeta, getYears } from '../utils/dailyData';

const tracking = {
  running: { firstDay: '2023-09-26', field: 'runningMiles', name: 'running' },
  languages: { firstDay: '2023-02-08', field: 'languageMinutes', name: 'language study' },
  dance: { firstDay: '2026-06-02', field: 'danceMinutes', name: 'dance' },
} as const;
const miles = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
const monthName = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' });
const dayName = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
const pad = (n: number) => String(n).padStart(2, '0');
const duration = (minutes: number) => {
  const tenths = Math.round(minutes * 10);
  const hours = Math.floor(tenths / 600);
  const rest = (tenths % 600) / 10;
  return hours ? hours + ' hr' + (rest ? ' ' + rest + ' min' : '') : rest + ' min';
};

type Week = {
  first: number; last: number; total: number; measured: number;
  days: { date: string; label: string }[];
};

// Clip each Sunday–Saturday row to the displayed month and archive boundaries.
function renderWeeks(host: HTMLElement, weeks: Week[], format: (n: number) => string, stats: string) {
  host.replaceChildren();
  host.hidden = false;
  const peak = Math.max(0, ...weeks.map(w => w.total));
  for (const week of weeks) {
    const row = document.createElement(week.days.length ? 'details' : 'div');
    const heading = document.createElement(week.days.length ? 'summary' : 'div');
    heading.className = 'week-summary';
    const range = document.createElement('span');
    range.textContent = week.first === week.last ? String(week.first) : week.first + '–' + week.last;
    const bar = document.createElement('i');
    bar.setAttribute('aria-hidden', 'true');
    bar.style.setProperty('--fill', (peak ? week.total / peak * 100 : 0) + '%');
    const total = document.createElement('strong');
    total.textContent = week.measured ? format(week.total) : 'No data';
    heading.append(range, bar, total);
    row.append(heading);
    for (const day of week.days) {
      const link = document.createElement('a');
      link.href = stats + '?date=' + day.date + '#daily';
      link.textContent = day.label + ' →';
      row.append(link);
    }
    host.append(row);
  }
}

async function loadCalendar(root: HTMLElement, active: keyof typeof tracking) {
  const { firstDay, field, name } = tracking[active];
  const format = active === 'running'
    ? (value: number) => value > 0 && value < 0.005 ? '<0.01 mi' : miles.format(value) + ' mi'
    : duration;
  const weeksHost = root.querySelector<HTMLElement>('[data-weeks]');
  const jump = root.querySelector<HTMLSelectElement>('[data-jump]');
  const box = root.querySelector<HTMLElement>('.log-month')!;
  const message = box.querySelector<HTMLElement>('[data-loading]')!;
  const body = box.querySelector<HTMLElement>('[data-month-body]')!;
  const days = box.querySelector<HTMLElement>('[data-days]')!;
  const previous = box.querySelector<HTMLButtonElement>('[data-prev]')!;
  const next = box.querySelector<HTMLButtonElement>('[data-next]')!;
  const readout = box.querySelector<HTMLElement>('[data-selection]')!;
  const openDay = box.querySelector<HTMLAnchorElement>('[data-open-day]')!;
  const full = root.querySelector<HTMLAnchorElement>('[data-calendar-link]')!;
  const calendarUrl = new URL(full.href);
  const values = new Map<string, number | null>();
  let through: string;
  try {
    // The live graph shares these cached requests.
    const meta = await getDailyMeta();
    const records = await getYears(meta.availableYears.filter(year => year >= Number(firstDay.slice(0, 4))));
    through = meta.dataThrough || records.at(-1)?.date || '';
    for (const record of records) {
      if (record.date < firstDay || record.date > through) continue;
      const value = record.hobbies[field];
      values.set(record.date, value !== null && Number.isFinite(value) && value >= 0 ? value : null);
    }
    if (!values.size) {
      message.textContent = 'No ' + name + ' records are available yet.';
      return;
    }
  } catch {
    message.textContent = 'The archive is temporarily unavailable.';
    return;
  }

  const month = new Date(Number(through.slice(0, 4)), Number(through.slice(5, 7)) - 1, 1, 12);
  if (jump) {
    const cursor = new Date(month.getTime());
    while (cursor.getFullYear() + '-' + pad(cursor.getMonth() + 1) >= firstDay.slice(0, 7)) {
      const opt = document.createElement('option');
      opt.value = cursor.getFullYear() + '-' + pad(cursor.getMonth() + 1);
      opt.textContent = monthName.format(cursor);
      jump.append(opt);
      cursor.setMonth(cursor.getMonth() - 1);
    }
    jump.addEventListener('change', () => {
      const [y, m] = jump.value.split('-').map(Number);
      month.setFullYear(y, m - 1);
      render();
    });
  }

  function select(button: HTMLButtonElement) {
    days.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-pressed', 'true');
    const date = button.dataset.date!;
    readout.textContent = button.getAttribute('aria-label');
    openDay.href = box.dataset.stats + '?date=' + date + '#daily';
    openDay.hidden = !values.has(date);
  }

  function render() {
    const y = month.getFullYear();
    const m = month.getMonth();
    const key = y + '-' + pad(m + 1);
    const length = new Date(y, m + 1, 0).getDate();
    if (jump) jump.value = key;
    const weeks: Week[] = [];
    previous.disabled = key <= firstDay.slice(0, 7);
    next.disabled = key >= through.slice(0, 7);
    calendarUrl.searchParams.set('year', String(y));
    calendarUrl.searchParams.set('month', String(m + 1));
    full.href = calendarUrl.href;
    box.querySelector('[data-month]')!.textContent = monthName.format(month);
    days.replaceChildren();
    let total = 0;
    let count = 0;
    let recorded = 0;
    let last: HTMLButtonElement | undefined;
    let lastActive: HTMLButtonElement | undefined;
    for (let day = 1; day <= length; day++) {
      const date = key + '-' + pad(day);
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.date = date;
      button.textContent = String(day);
      if (day === 1) button.style.gridColumnStart = String(month.getDay() + 1);
      const value = values.get(date);
      const inRange = date >= firstDay && date <= through;
      const label = dayName.format(new Date(y, m, day));
      button.disabled = !inRange || !values.has(date);
      const amount = !inRange ? 'Outside tracking' : value == null ? 'No data' : format(value);
      button.setAttribute('aria-label', label + ' · ' + amount);
      if (!button.disabled) {
        button.setAttribute('aria-pressed', 'false');
        button.addEventListener('click', () => select(button));
        last = button;
      }
      if (value != null) {
        recorded++;
        total += value;
        if (value > 0) {
          count++;
          button.dataset.practiced = '';
          lastActive = button;
        }
      } else if (inRange) button.dataset.missing = '';
      if (weeksHost && inRange) {
        if (!weeks.length || (month.getDay() + day - 1) % 7 === 0) {
          weeks.push({ first: day, last: day, total: 0, measured: 0, days: [] });
        }
        const week = weeks[weeks.length - 1];
        week.last = day;
        if (value != null) {
          week.total += value;
          week.measured++;
          if (value > 0) week.days.push({ date, label: label + ' · ' + amount });
        }
      }
      days.append(button);
    }
    box.querySelector('[data-total]')!.textContent = recorded
      ? format(total) + ' · ' + count + (count === 1 ? ' active day' : ' active days')
      : 'No ' + name + ' data this month';
    if (weeksHost) renderWeeks(weeksHost, weeks, format, box.dataset.stats!);
    const selected = lastActive || last;
    if (selected) select(selected);
    else {
      readout.textContent = 'No daily entries';
      openDay.hidden = true;
    }
  }
  previous.addEventListener('click', () => { month.setMonth(month.getMonth() - 1); render(); });
  next.addEventListener('click', () => { month.setMonth(month.getMonth() + 1); render(); });
  render();
  message.hidden = true;
  body.hidden = false;
}

export function initMobilePursuit(page = document.querySelector<HTMLElement>('main[data-mobile-pursuit]')) {
  if (!page) return;
  const compact = window.matchMedia('(max-width: 768px), (max-width: 1024px) and (pointer: coarse)');
  const mobile = page.querySelector<HTMLElement>('.log-mobile')!;
  const tabs = Array.from(mobile.querySelectorAll<HTMLButtonElement>('[data-log-tab]'));
  const nav = page.querySelector<HTMLElement>('.pursuits-nav')!;
  const facts = page.querySelector<HTMLElement>('.pursuits-live-facts')!;
  const chart = page.querySelector<HTMLElement>('[data-pursuit-chart-host]')!;
  const period = page.querySelector<HTMLSelectElement>('[data-pursuit-period]')!;
  const active = page.dataset.mobilePursuit as keyof typeof tracking;
  const embedded = !!page.dataset.embeddedPursuit;
  const goalNotes = Array.from(mobile.querySelectorAll<HTMLDetailsElement>('.log-steps details'));
  const mobileNotes = new WeakMap<HTMLDetailsElement, boolean>();
  let ready = false;
  let appliedYear = '';
  const newestYear = () => {
    if (active === 'dance' || !compact.matches || appliedYear || period.value !== 'all') return;
    // The shared feed appends years newest first. Keep the whole year visible on mobile.
    const latest = period.options[1]?.value;
    if (!latest) return;
    appliedYear = latest;
    period.value = latest;
    period.dispatchEvent(new Event('change'));
  };

  function show(view: string, update = false) {
    page.dataset.logView = view;
    tabs.forEach(tab => tab.setAttribute('aria-pressed', String(tab.dataset.logTab === view)));
    if (update) {
      const prefix = page.id === 'pursuit-detail' ? active + '/' : '';
      history.replaceState(history.state, '', '#' + prefix + view);
    }
  }
  function follow() {
    if (!compact.matches) return;
    const hash = location.hash.slice(1).split('/').pop();
    if (hash === 'top') return;
    if (hash === 'roadmap' || hash === 'roadmap-title' || hash === 'chapters-title') show(tabs[2].dataset.logTab!);
    else if (hash === 'pursuit-live-detail-title' || hash === 'archive-title') show('progress');
    else show(tabs.find(t => t.dataset.logTab === hash)?.dataset.logTab || 'calendar');
  }
  function sync() {
    if (!compact.matches && !embedded) {
      if (!ready) return;
      delete page.dataset.logView;
      mobile.hidden = true;
      page.prepend(nav);
      if (appliedYear && period.value === appliedYear) {
        period.value = 'all';
        period.dispatchEvent(new Event('change'));
      }
      appliedYear = '';
      return;
    }
    if (!ready) {
      ready = true;
      facts.after(mobile);
      tabs.forEach(tab => tab.addEventListener('click', () => show(tab.dataset.logTab!, true)));
      new MutationObserver(newestYear).observe(period, { childList: true });
      function adjustChart() {
        const wide = period.value === 'all' && chart.querySelectorAll('.pursuits-live-axis-title').length > 2;
        chart.toggleAttribute('data-wide', wide);
      }
      new MutationObserver(adjustChart).observe(chart, { childList: true });
      adjustChart();
      void loadCalendar(mobile, active);
    }
    if (!compact.matches) {
      delete page.dataset.logView;
      goalNotes.forEach(note => { mobileNotes.set(note, note.open); note.open = true; });
      page.prepend(nav);
      mobile.hidden = false;
      if (appliedYear && period.value === appliedYear) {
        period.value = 'all';
        period.dispatchEvent(new Event('change'));
      }
      appliedYear = '';
      return;
    }
    goalNotes.forEach(note => { if (mobileNotes.has(note)) note.open = !!mobileNotes.get(note); });
    newestYear();
    page.append(nav);
    mobile.hidden = false;
    show('calendar');
    if (page.id !== 'pursuit-detail') follow();
  }
  if (embedded) {
    page.addEventListener('pursuits:layout', sync);
    page.addEventListener('pursuits:section', follow);
  } else {
    compact.addEventListener('change', sync);
    window.addEventListener('hashchange', follow);
  }
  sync();
  return { show, panel: () => page.dataset.logView };
}
