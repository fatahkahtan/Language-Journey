import {
  startOfDay,
  differenceInDays,
  parseISO,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameDay,
} from 'date-fns';
import { toZonedTime, formatInTimeZone } from 'date-fns-tz';
import { TIMEZONE, DEFAULT_SCHEDULE } from './constants';
import type { LanguageCode } from '@/types';

// Get current time in Jakarta
export function nowJakarta(): Date {
  return toZonedTime(new Date(), TIMEZONE);
}

// Format a date for display
export function formatDate(date: Date | string, pattern: string = 'MMMM d, yyyy'): string {
  const d = typeof date === 'string' ? parseISO(date) : date;
  return formatInTimeZone(d, TIMEZONE, pattern);
}

// Format date for database storage (ISO string)
export function toISODate(date: Date): string {
  return formatInTimeZone(date, TIMEZONE, 'yyyy-MM-dd');
}

// Get today's date string in Jakarta timezone
export function todayString(): string {
  return toISODate(nowJakarta());
}

// Get day of week (0=Sunday, 6=Saturday) in Jakarta timezone
export function getDayOfWeek(date?: Date): number {
  const d = date ? toZonedTime(date, TIMEZONE) : nowJakarta();
  return d.getDay();
}

// Get today's language based on schedule
export function getTodayLanguage(schedule?: Record<number, LanguageCode>): LanguageCode {
  const s = schedule ?? DEFAULT_SCHEDULE;
  const dow = getDayOfWeek();
  return s[dow] ?? 'en';
}

// Get the language for a specific day
export function getLanguageForDay(dayOfWeek: number, schedule?: Record<number, LanguageCode>): LanguageCode {
  const s = schedule ?? DEFAULT_SCHEDULE;
  return s[dayOfWeek] ?? 'en';
}

// Check if a date is today in Jakarta timezone
export function isToday(date: Date | string): boolean {
  const d = typeof date === 'string' ? parseISO(date) : date;
  const jakartaDate = toZonedTime(d, TIMEZONE);
  const jakartaNow = nowJakarta();
  return isSameDay(jakartaDate, jakartaNow);
}

// Get the start of today in Jakarta timezone
export function startOfToday(): Date {
  return startOfDay(nowJakarta());
}

// Get week days for the weekly calendar
export function getWeekDays(date?: Date): Date[] {
  const d = date ?? nowJakarta();
  const start = startOfWeek(d, { weekStartsOn: 1 }); // Monday start
  return eachDayOfInterval({ start, end: endOfWeek(d, { weekStartsOn: 1 }) });
}

// Get greeting based on time of day
export function getGreeting(): string {
  const hour = nowJakarta().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

// Get time period
export function getTimePeriod(): 'morning' | 'afternoon' | 'evening' {
  const hour = nowJakarta().getHours();
  if (hour < 12) return 'morning';
  if (hour < 17) return 'afternoon';
  return 'evening';
}

// Calculate streak
export function calculateStreak(dates: string[]): { current: number; longest: number } {
  if (dates.length === 0) return { current: 0, longest: 0 };

  const sortedDates = [...new Set(dates)].sort().reverse();
  const today = todayString();

  let current = 0;

  // Check if the most recent date is today or yesterday
  const mostRecent = sortedDates[0];
  const daysDiff = differenceInDays(parseISO(today), parseISO(mostRecent));
  if (daysDiff > 1) {
    current = 0;
  } else {
    current = 1;
    for (let i = 1; i < sortedDates.length; i++) {
      const diff = differenceInDays(parseISO(sortedDates[i - 1]), parseISO(sortedDates[i]));
      if (diff === 1) {
        current++;
      } else {
        break;
      }
    }
  }

  // Calculate longest streak
  let tempStreak = 1;
  let longest = 1;
  for (let i = 1; i < sortedDates.length; i++) {
    const diff = differenceInDays(parseISO(sortedDates[i - 1]), parseISO(sortedDates[i]));
    if (diff === 1) {
      tempStreak++;
      longest = Math.max(longest, tempStreak);
    } else {
      tempStreak = 1;
    }
  }
  longest = Math.max(longest, current);

  return { current, longest };
}

// Format duration in minutes to readable string
export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

// Get day name from day of week number
export function getDayName(dayOfWeek: number, short: boolean = false): string {
  const days = short
    ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
    : ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  return days[dayOfWeek] ?? '';
}
