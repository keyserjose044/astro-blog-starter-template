import { getYear, type DailyRecord, type DailyMeta } from '../utils/dailyData';

const dayMs = 86400000;
const dateLabel = new Intl.DateTimeFormat('en-US', {
  weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
});
const yearOf = (date: string) => Number(date.slice(0, 4));
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export function mountSnapshotBrowser(panel: HTMLElement, render: (row: DailyRecord) => void) {
  const prev = panel.querySelector<HTMLButtonElement>('[data-prev]')!;
  const next = panel.querySelector<HTMLButtonElement>('[data-next]')!;
  const reset = panel.querySelector<HTMLButtonElement>('[data-latest]')!;
  const picker = panel.querySelector<HTMLInputElement>('input[type=date]')!;
  const slider = panel.querySelector<HTMLInputElement>('input[type=range]')!;
  const date = panel.querySelector('time')!;
  const status = panel.querySelector<HTMLElement>('[data-status]')!;
  const random = panel.querySelector<HTMLAnchorElement>('[data-random]')!;
  const toggle = panel.querySelector<HTMLButtonElement>('[data-toggle]')!;
  const details = panel.querySelector<HTMLElement>('#snapshot-details')!;
  let years: number[] = [];
  let latest: DailyRecord;
  let current: DailyRecord;
  let request = 0;
  let pending = false;
  let firstKnown = '';
  let lastKnown = '';

  function position(row: DailyRecord) {
    const year = yearOf(row.date);
    const start = Date.UTC(year, 0, 1);
    const end = Math.min(Date.parse(picker.max), Date.UTC(year, 11, 31));
    picker.value = row.date;
    slider.max = String((end - start) / dayMs);
    slider.value = String((Date.parse(row.date) - start) / dayMs);
    slider.disabled = slider.max === '0';
    date.dateTime = row.date;
    date.textContent = dateLabel.format(Date.parse(row.date));
    slider.setAttribute('aria-valuetext', date.textContent);
    prev.disabled = row.date <= (firstKnown || picker.min);
    next.disabled = row.date >= (lastKnown || picker.max);
    reset.disabled = row.date === latest.date;
  }

  function show(row: DailyRecord, message = '') {
    pending = false;
    current = row;
    position(row);
    status.textContent = [message, row.status === 'partial' ? 'Partial entry' : ''].filter(Boolean).join(' · ');
    render(row);
  }

  async function browse(target: string | number) {
    if (!current) return;
    const id = ++request;
    if (target === latest.date) return show(latest);
    pending = true;
    // Keep the header and values on the same date while the next year loads.
    date.textContent = dateLabel.format(Date.parse(current.date));
    reset.disabled = false;
    status.textContent = 'Finding a recorded day…';
    const from = current.date;
    const randomDay = target === 'random';
    const backward = target === -1;
    const candidates = typeof target === 'number'
      ? years.filter(y => backward ? y <= yearOf(from) : y >= yearOf(from))
      : randomDay ? [...years] : [yearOf(target)];
    if (backward) candidates.reverse();
    try {
      while (candidates.length) {
        const [year] = candidates.splice(randomDay ? Math.floor(Math.random() * candidates.length) : 0, 1);
        const rows = await getYear(year);
        if (id !== request) return;
        // The year cache can be older than the most recent single-day response.
        const available = yearOf(latest.date) === year
          ? [...rows.filter(row => row.date !== latest.date), latest] : rows;
        const records = available.filter(row => row.date >= picker.min && row.date <= picker.max)
          .sort((a, b) => a.date.localeCompare(b.date));
        if (year === years[0] && records.length) firstKnown = records[0].date;
        const choices = records.filter(row => randomDay ? row.date !== from :
          typeof target === 'string' ? row.date === target : backward ? row.date < from : row.date > from);
        if (!choices.length) continue;
        const index = randomDay ? Math.floor(Math.random() * choices.length) : backward ? choices.length - 1 : 0;
        return show(choices[index]);
      }
      if (backward) firstKnown = from;
      if (target === 1) lastKnown = from;
      show(current, randomDay ? 'No other entries available.' : 'No entry for that date.');
    } catch {
      if (id === request) show(current, 'Couldn’t load that day. Try again.');
    }
  }

  panel.addEventListener('snapshot-date', event => void browse((event as CustomEvent<string>).detail));
  prev.addEventListener('click', () => browse(-1));
  next.addEventListener('click', () => browse(1));
  reset.addEventListener('click', () => browse(latest.date));
  picker.addEventListener('change', () => {
    if (picker.value && picker.validity.valid) void browse(picker.value);
    else position(current);
  });
  const sliderDate = () => iso(Date.UTC(yearOf(current.date), 0, 1) + Number(slider.value) * dayMs);
  slider.addEventListener('input', () => {
    const label = dateLabel.format(Date.parse(sliderDate()));
    slider.setAttribute('aria-valuetext', label);
    date.textContent = label;
  });
  slider.addEventListener('change', () => browse(sliderDate()));
  random.addEventListener('click', event => {
    // Preserve the Stats destination for a new tab and when the feed hasn't loaded.
    if (!current || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    void browse('random');
  });
  toggle.addEventListener('click', () => {
    details.hidden = !details.hidden;
    toggle.setAttribute('aria-expanded', String(!details.hidden));
  });

  return (record: DailyRecord, meta: DailyMeta) => {
    // A slower refresh of the build snapshot must not interrupt archive browsing.
    const following = !current || current.date === latest.date;
    latest = record;
    years = [...new Set([...(meta.availableYears || []).map(Number), yearOf(record.date)])].sort((a, b) => a - b);
    picker.min = years[0] + '-01-01';
    picker.max = meta.dataThrough && meta.dataThrough > record.date ? meta.dataThrough : record.date;
    picker.disabled = toggle.disabled = false;
    lastKnown = '';
    if (!pending && following) show(record);
    else if (!pending) position(current);
  };
}
