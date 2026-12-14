import { fromZonedTime } from 'date-fns-tz';
import { TIMEZONE } from '@/utils/constants';
import { todayString } from '@/utils/dates';
import type { ActivityType } from '@/types';
import type { Occurrence, ScheduleActivity, ScheduleCompletion } from '../types';

export const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const DAY_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
/** Display order Monday..Sunday (values are JS day numbers) */
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isDateString(s: string | null | undefined): s is string {
  return !!s && DATE_RE.test(s);
}

function utcDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

/** Day of week (0=Sunday) of a calendar date string, timezone-independent. */
export function dowOfDateStr(dateStr: string): number {
  return utcDate(dateStr).getUTCDay();
}

export function addDays(dateStr: string, n: number): string {
  const d = utcDate(dateStr);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Monday of the week containing dateStr */
export function weekStart(dateStr: string): string {
  const dow = dowOfDateStr(dateStr);
  return addDays(dateStr, -((dow + 6) % 7));
}

export function weekDates(dateStr: string): string[] {
  const start = weekStart(dateStr);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

export function formatDateLabel(dateStr: string, withYear = false): string {
  return utcDate(dateStr).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    ...(withYear ? { year: 'numeric' } : {}),
    timeZone: 'UTC',
  });
}

export function formatShortDate(dateStr: string): string {
  return utcDate(dateStr).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

/** "19:00:00" -> "19:00" */
export function formatTime(t: string): string {
  return t.slice(0, 5);
}

/** Normalise an <input type="time"> value to HH:MM:SS */
export function toDbTime(t: string): string {
  return t.length === 5 ? `${t}:00` : t;
}

export function occursOn(a: ScheduleActivity, dateStr: string): boolean {
  if (a.one_time_date) return a.one_time_date === dateStr;
  if (a.recurrence_days) return a.recurrence_days.includes(dowOfDateStr(dateStr));
  return false;
}

/** Epoch ms of a local date+time in the given IANA timezone (DST-aware). */
export function startInstant(dateStr: string, time: string, tz: string): number {
  return fromZonedTime(`${dateStr}T${formatTime(time)}:00`, tz || TIMEZONE).getTime();
}

export function describeRecurrence(a: ScheduleActivity): string {
  if (a.one_time_date) return `Once · ${formatShortDate(a.one_time_date)}`;
  const days = a.recurrence_days ?? [];
  if (days.length === 7) return 'Every day';
  const ordered = WEEK_ORDER.filter((d) => days.includes(d));
  const key = ordered.join(',');
  if (key === '1,2,3,4,5') return 'Weekdays';
  if (key === '6,0') return 'Weekends';
  return ordered.map((d) => DAY_SHORT[d]).join(', ');
}

/** Build occurrences of all active activities for [from, to] (inclusive). */
export function buildOccurrences(
  activities: ScheduleActivity[],
  completions: ScheduleCompletion[],
  from: string,
  to: string,
  includeInactive = false
): Occurrence[] {
  const byKey = new Map<string, ScheduleCompletion>();
  completions.forEach((c) => byKey.set(`${c.activity_id}|${c.occurrence_date}`, c));

  const out: Occurrence[] = [];
  for (let date = from; date <= to; date = addDays(date, 1)) {
    for (const a of activities) {
      if (!includeInactive && !a.active) continue;
      if (!occursOn(a, date)) continue;
      out.push({
        activity: a,
        date,
        completion: byKey.get(`${a.id}|${date}`) ?? null,
        startsAt: startInstant(date, a.start_time, a.timezone),
      });
    }
  }
  return out.sort((x, y) => x.startsAt - y.startsAt);
}

export function today(): string {
  return todayString();
}

/** Best-effort mapping of a free-text title to the existing learning_logs activity_type. */
export function inferActivityType(title: string): ActivityType {
  const t = title.toLowerCase();
  if (/(listen|song|music|podcast)/.test(t)) return 'listening';
  if (/(speak|conversation|pronunc)/.test(t)) return 'speaking';
  if (/(read|article|book)/.test(t)) return 'reading';
  if (/(writ|essay|journal)/.test(t)) return 'writing';
  if (/(vocab|word|flashcard)/.test(t)) return 'vocabulary';
  if (/(grammar)/.test(t)) return 'grammar';
  return 'custom';
}
