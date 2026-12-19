import type { DailyMeta, DailyRecord } from '../utils/dailyData';
import { METRICS, fmt, shortDate } from './statsExplorerV2Core';
import type { Metric, MetricKey } from './statsExplorerV2Core';
import { aggregate, delta, recentWindows, recordsBetween, sameDateEnd, weekdayValues } from './statsPatternData';

export const activityViews = { timeline: 'Timeline', changes: 'Changes', years: 'By year', weekdays: 'Weekdays' };
export type ActivityView = keyof typeof activityViews;

const measure = (metric: Metric) => ({ mode: metric.aggregate, value: metric.value });
const amount = (metric: Metric, value: number | null) =>
  value === null ? '—' : `${fmt(value, metric.digits)} ${metric.unit}`;

function comparison(records: DailyRecord[], through: string, metric: Metric) {
  const { currentStart, previousStart, previousEnd, currentRecords, previousRecords } = recentWindows(records, through);
  const current = aggregate(currentRecords, measure(metric));
  const previous = aggregate(previousRecords, measure(metric));
  const change = delta(current, previous);
  return { current, previous, currentStart, previousStart, previousEnd, change };
}

function changeSummary(records: DailyRecord[], through: string, metric: Metric) {
  const { current, previous, currentStart, previousStart, previousEnd, change } = comparison(records, through, metric);
  return `<div class="sev2-heading"><strong>${metric.icon} ${metric.label}</strong><b class="${change.className}">${change.label}</b></div>
    <div class="sev2-periods">
      <div><small>Last 30 days</small><strong>${amount(metric, current)}</strong><small>${shortDate(currentStart)} – ${shortDate(through)}</small></div>
      <div><small>Previous 30 days</small><strong>${amount(metric, previous)}</strong><small>${shortDate(previousStart)} – ${shortDate(previousEnd)}</small></div>
    </div>`;
}

function byYear(records: DailyRecord[], through: string, years: number[], metric: Metric) {
  const rows = years.filter(year => year <= Number(through.slice(0, 4))).map(year => ({
    year, value: aggregate(recordsBetween(records, `${year}-01-01`, sameDateEnd(year, through)), measure(metric)),
  }));
  const max = Math.max(0, ...rows.map(row => row.value ?? 0));
  return `<div class="sev2-heading"><strong>${metric.icon} ${metric.label}</strong><small>Jan 1 – ${shortDate(through)}</small></div>
    ${rows.map(({ year, value }) => `<div class="sev2-year-row">
      <b>${year}</b><span aria-hidden="true"><i style="width:${max && value !== null ? value / max * 100 : 0}%"></i></span>
      <strong>${amount(metric, value)}</strong></div>`).join('')}
    <small>${metric.aggregate === 'average' ? 'Nightly average' : 'Total'} through the same date each year · — unavailable</small>`;
}

function weekdays(host: HTMLElement, records: DailyRecord[], metric: Metric) {
  const days = weekdayValues(records, measure(metric));
  const max = Math.max(0, ...days.map(day => day.value ?? 0));
  const unit = metric.unit === 'hours/night' ? 'hours' : metric.unit;
  const display = (value: number | null) => value !== null && value >= 1000 ? `${fmt(value / 1000, 1)}k` : fmt(value, metric.digits);
  host.innerHTML = `<div class="sev2-heading"><strong>${metric.icon} ${metric.label}</strong><small>All years · avg. ${unit}</small></div>
    <div class="sev2-week" role="group" aria-label="Average by weekday">
      ${days.map(day => `<button type="button" aria-label="${day.label}, ${day.value === null ? 'unavailable' : amount(metric, day.value)}, ${day.measured} measured days">
        <b>${display(day.value)}</b><span aria-hidden="true"><i style="height:${max && day.value !== null ? day.value / max * 100 : 0}%"></i></span>
        ${day.label}</button>`).join('')}
    </div><div class="sev2-week-detail"></div>`;
  const buttons = host.querySelectorAll<HTMLButtonElement>('.sev2-week button');
  const select = (index: number) => {
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(index === i)));
    const day = days[index];
    host.querySelector('.sev2-week-detail')!.textContent = !day ? 'No weekday data available' :
      day.value === null ? `${day.label} · No recorded days` :
      `${day.label} · ${amount(metric, day.value)} · ${day.measured} measured ${day.measured === 1 ? 'day' : 'days'}`;
  };
  buttons.forEach((button, index) => button.addEventListener('click', () => select(index)));
  select(days.findIndex(day => day.value === max));
}

export function mountActivityViews(shell: HTMLElement, records: DailyRecord[], meta: DailyMeta) {
  const host = shell.querySelector<HTMLElement>('.sev2-pattern')!;
  const through = meta.dataThrough;
  const buttons = shell.querySelectorAll<HTMLButtonElement>('[data-sev2-metric]');
  for (const button of buttons) {
    const metric = METRICS[button.dataset.sev2Metric as MetricKey];
    const badge = document.createElement('small');
    if (through) {
      const { change } = comparison(records, through, metric);
      badge.className = change.className;
      badge.textContent = change.label === 'No change' ? '0%' : change.label === 'New activity' ? 'New' :
        change.label === 'Not enough data' ? '—' : change.label.replace(' ', '');
      button.dataset.change = change.label;
    }
    button.append(badge);
  }
  return (view: ActivityView, metric: Metric) => {
    shell.dataset.activity = view;
    shell.querySelectorAll<HTMLButtonElement>('[data-activity-view]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.activityView === view));
    });
    for (const button of buttons) {
      const label = METRICS[button.dataset.sev2Metric as MetricKey].label;
      button.setAttribute('aria-label', view === 'changes' && button.dataset.change ? `${label}, ${button.dataset.change}` : label);
    }
    if (view === 'timeline') return;
    if (!through) { host.textContent = 'Archive comparisons are unavailable.'; return; }
    if (view === 'changes') host.innerHTML = changeSummary(records, through, metric);
    if (view === 'years') host.innerHTML = byYear(records, through, meta.availableYears, metric);
    if (view === 'weekdays') weekdays(host, records, metric);
  };
}
