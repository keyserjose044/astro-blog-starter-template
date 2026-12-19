import type { DailyRecord } from '../utils/dailyData';

type Measure = {
  mode: 'sum' | 'average';
  value: (record: DailyRecord) => number | null;
};

const DAY_MS = 86_400_000;
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const parseIso = (value: string) => new Date(`${value}T12:00:00`);
const iso = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const addDays = (value: string, days: number) => iso(new Date(parseIso(value).getTime() + days * DAY_MS));

function validValues(records: DailyRecord[], metric: Measure) {
  return records.map(metric.value).filter((value): value is number => value !== null && Number.isFinite(value));
}
export function aggregate(records: DailyRecord[], metric: Measure) {
  const values = validValues(records, metric);
  if (!values.length) return null;
  const total = values.reduce((sum, value) => sum + value, 0);
  return metric.mode === 'average' ? total / values.length : total;
}
function dailyAverage(records: DailyRecord[], metric: Measure) {
  const values = validValues(records, metric);
  if (!values.length) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}
export function recordsBetween(records: DailyRecord[], start: string, end: string) {
  return records.filter((record) => record.date >= start && record.date <= end);
}
export function delta(current: number | null, previous: number | null) {
  if (current === null || previous === null) return { label: 'Not enough data', className: 'is-neutral' };
  if (previous === 0) return current === 0 ? { label: 'No change', className: 'is-neutral' } : { label: 'New activity', className: 'is-up' };
  const change = ((current - previous) / Math.abs(previous)) * 100;
  if (Math.abs(change) < 0.5) return { label: 'No change', className: 'is-neutral' };
  return { label: `${change > 0 ? '↑' : '↓'} ${Math.abs(Math.round(change))}%`, className: change > 0 ? 'is-up' : 'is-down' };
}

export function recentWindows(records: DailyRecord[], dataThrough: string) {
  const currentStart = addDays(dataThrough, -29);
  const previousEnd = addDays(currentStart, -1);
  const previousStart = addDays(previousEnd, -29);
  const currentRecords = recordsBetween(records, currentStart, dataThrough);
  const previousRecords = recordsBetween(records, previousStart, previousEnd);
  return { currentStart, previousStart, previousEnd, currentRecords, previousRecords };
}

export function sameDateEnd(year: number, dataThrough: string) {
  const month = Number(dataThrough.slice(5, 7));
  const day = Number(dataThrough.slice(8, 10));
  const candidate = new Date(year, month - 1, day, 12, 0, 0);
  if (candidate.getMonth() === month - 1 && candidate.getDate() === day) return iso(candidate);
  return iso(new Date(year, month, 0, 12, 0, 0));
}

export function weekdayValues(records: DailyRecord[], metric: Measure) {
  return WEEKDAYS.map((label, day) => {
    const matching = records.filter((record) => parseIso(record.date).getDay() === day);
    return { label, value: dailyAverage(matching, metric), measured: validValues(matching, metric).length };
  });
}
