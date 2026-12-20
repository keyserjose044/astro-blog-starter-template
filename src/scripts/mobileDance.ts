import { getDailyMeta, getYears } from '../utils/dailyData';

const firstDay = '2026-06-02';
const monthName = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' });
const dayName = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
const pad = (n: number) => String(n).padStart(2, '0');
const duration = (minutes: number) => {
  const hours = Math.floor(minutes / 60);
  const rest = Math.round((minutes % 60) * 10) / 10;
  return hours ? hours + ' hr' + (rest ? ' ' + rest + ' min' : '') : rest + ' min';
};

// Only use recorded dance minutes. The weekly class schedule is independent.
async function loadCalendar(root: HTMLElement) {
  const box = root.querySelector<HTMLElement>('.dance-month')!;
  const message = box.querySelector<HTMLElement>('[data-loading]')!;
  const body = box.querySelector<HTMLElement>('[data-month-body]')!;
  const days = box.querySelector<HTMLElement>('[data-days]')!;
  const previous = box.querySelector<HTMLButtonElement>('[data-prev]')!;
  const next = box.querySelector<HTMLButtonElement>('[data-next]')!;
  const readout = box.querySelector<HTMLElement>('[data-selection]')!;
  const openDay = box.querySelector<HTMLAnchorElement>('[data-open-day]')!;
  const full = root.querySelector<HTMLAnchorElement>('[data-calendar-link]')!;
  const calendarUrl = new URL(full.href);
  const minutes = new Map<string, number | null>();
  let through: string;
  try {
    // The live graph shares these cached requests.
    const meta = await getDailyMeta();
    const records = await getYears(meta.availableYears.filter(year => year >= Number(firstDay.slice(0, 4))));
    through = meta.dataThrough || records.at(-1)?.date || '';
    for (const record of records) {
      if (record.date < firstDay || record.date > through) continue;
      const value = record.hobbies.danceMinutes;
      minutes.set(record.date, value !== null && Number.isFinite(value) && value >= 0 ? value : null);
    }
    if (!minutes.size) {
      message.textContent = 'No dance records are available yet.';
      return;
    }
  } catch {
    message.textContent = 'Dance history is temporarily unavailable.';
    return;
  }

  const month = new Date(Number(through.slice(0, 4)), Number(through.slice(5, 7)) - 1, 1, 12);
  function select(button: HTMLButtonElement) {
    days.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-pressed', 'true');
    const date = button.dataset.date!;
    readout.textContent = button.getAttribute('aria-label');
    openDay.href = box.dataset.stats + '?date=' + date + '#daily';
    openDay.hidden = !minutes.has(date);
  }

  function render() {
    const y = month.getFullYear();
    const m = month.getMonth();
    const key = y + '-' + pad(m + 1);
    const length = new Date(y, m + 1, 0).getDate();
    previous.disabled = key <= firstDay.slice(0, 7);
    next.disabled = key >= through.slice(0, 7);
    calendarUrl.searchParams.set('year', String(y));
    calendarUrl.searchParams.set('month', String(m + 1));
    full.href = calendarUrl.href;
    box.querySelector('[data-month]')!.textContent = monthName.format(month);
    days.replaceChildren();
    let total = 0;
    let active = 0;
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
      const value = minutes.get(date);
      const inRange = date >= firstDay && date <= through;
      const label = dayName.format(new Date(y, m, day));
      button.disabled = !inRange || !minutes.has(date);
      const amount = !inRange ? 'Outside tracking' : value == null ? 'No data' : duration(value);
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
          active++;
          button.dataset.practiced = '';
          lastActive = button;
        }
      } else if (inRange) button.dataset.missing = '';
      days.append(button);
    }
    box.querySelector('[data-total]')!.textContent = recorded
      ? duration(total) + ' · ' + active + (active === 1 ? ' active day' : ' active days')
      : 'No dance data this month';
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

export function initMobileDance() {
  const page = document.querySelector<HTMLElement>('.pursuit-page--dance');
  if (!page) return;
  const compact = window.matchMedia('(max-width: 768px), (max-width: 1024px) and (pointer: coarse)');
  const mobile = page.querySelector<HTMLElement>('.dance-mobile')!;
  const tabs = Array.from(mobile.querySelectorAll<HTMLButtonElement>('[data-dance-tab]'));
  const nav = page.querySelector<HTMLElement>('.pursuits-nav')!;
  const facts = page.querySelector<HTMLElement>('.pursuits-live-facts')!;
  const chart = page.querySelector<HTMLElement>('[data-pursuit-chart-host]')!;
  const period = page.querySelector<HTMLSelectElement>('[data-pursuit-period]')!;
  const context = page.querySelector<HTMLElement>('.pursuits-context')!;
  let ready = false;

  function show(view: string, update = false) {
    page.dataset.danceView = view;
    tabs.forEach(tab => tab.setAttribute('aria-pressed', String(tab.dataset.danceTab === view)));
    if (update) history.replaceState(history.state, '', '#' + view);
  }
  function follow() {
    if (!compact.matches) return;
    const hash = location.hash.slice(1);
    if (hash === 'top') return;
    if (hash === 'roadmap' || hash === 'roadmap-title' || hash === 'chapters-title') show('skills');
    else if (hash === 'pursuit-live-detail-title' || hash === 'archive-title') show('progress');
    else show(tabs.find(t => t.dataset.danceTab === hash)?.dataset.danceTab || 'calendar');
  }
  function sync() {
    if (!compact.matches) {
      if (!ready) return;
      delete page.dataset.danceView;
      mobile.hidden = true;
      page.prepend(nav);
      return;
    }
    if (!ready) {
      ready = true;
      facts.after(mobile);
      tabs.forEach(tab => tab.addEventListener('click', () => show(tab.dataset.danceTab!, true)));
      // Keep the shared class descriptions and their desktop layout intact.
      context.querySelectorAll('article').forEach((card, i) => {
        const note = card.querySelector('p')!;
        note.id = 'dance-class-' + i;
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'dance-class-toggle';
        button.setAttribute('aria-label', card.querySelector('span')!.textContent + ' ' + card.querySelector('h3')!.textContent);
        button.setAttribute('aria-controls', note.id);
        button.setAttribute('aria-expanded', 'false');
        button.addEventListener('click', () => {
          button.setAttribute('aria-expanded', String(button.getAttribute('aria-expanded') !== 'true'));
        });
        note.before(button);
      });
      function adjustChart() {
        const wide = period.value === 'all' && chart.querySelectorAll('.pursuits-live-axis-title').length > 2;
        chart.toggleAttribute('data-wide', wide);
      }
      new MutationObserver(adjustChart).observe(chart, { childList: true });
      adjustChart();
      void loadCalendar(mobile);
    }
    page.append(nav);
    mobile.hidden = false;
    show('calendar');
    follow();
  }
  compact.addEventListener('change', sync);
  window.addEventListener('hashchange', follow);
  sync();
}
