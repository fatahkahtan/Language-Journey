import { CalendarCheck, ChevronLeft, ChevronRight, CalendarClock, History } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { LANGUAGES } from '@/utils/constants';
import type { LanguageCode } from '@/types';
import type { CompletionStatus, Occurrence, ScheduleActivity, ScheduleCompletion } from '../types';
import {
  DAY_SHORT,
  addDays,
  dowOfDateStr,
  formatDateLabel,
  formatShortDate,
  formatTime,
  weekDates,
} from '../utils/schedule';
import { OccurrenceCard } from './OccurrenceCard';

interface CommonProps {
  langCodeById: Record<string, LanguageCode>;
  now: number;
  busyKey: string | null;
  onMark: (occ: Occurrence, status: CompletionStatus) => void;
  onUndo: (occ: Occurrence) => void;
}

export const occKey = (o: Occurrence) => `${o.activity.id}|${o.date}`;

// ---------------------------------------------------------------- Today ----
interface TodayViewProps extends CommonProps {
  date: string;
  todayStr: string;
  minDate: string;
  maxDate: string;
  occurrences: Occurrence[];
  highlightKey: string | null;
  hasAnyActivity: boolean;
  onDateChange: (d: string) => void;
  onCreate: () => void;
}

export function TodayView({
  date,
  todayStr,
  minDate,
  maxDate,
  occurrences,
  highlightKey,
  hasAnyActivity,
  onDateChange,
  onCreate,
  langCodeById,
  now,
  busyKey,
  onMark,
  onUndo,
}: TodayViewProps) {
  const done = occurrences.filter((o) => o.completion?.status === 'completed').length;
  const isToday = date === todayStr;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold text-primary-text">
            {isToday ? 'Today' : formatDateLabel(date)}
          </h2>
          <p className="text-sm text-primary-text-secondary">
            {isToday ? `${formatDateLabel(date, true)} · ` : ''}
            {occurrences.length > 0 ? `${done}/${occurrences.length} completed` : 'Nothing planned'}
          </p>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => onDateChange(addDays(date, -1))}
            disabled={date <= minDate}
            className="p-2 rounded-lg text-primary-text-secondary hover:bg-gray-100 disabled:opacity-30"
            aria-label="Previous day"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          {!isToday && (
            <Button size="sm" variant="secondary" onClick={() => onDateChange(todayStr)}>
              Today
            </Button>
          )}
          <button
            onClick={() => onDateChange(addDays(date, 1))}
            disabled={date >= maxDate}
            className="p-2 rounded-lg text-primary-text-secondary hover:bg-gray-100 disabled:opacity-30"
            aria-label="Next day"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {occurrences.length === 0 ? (
        <Card>
          <EmptyState
            icon={CalendarCheck}
            title={hasAnyActivity ? 'Nothing scheduled for this day' : 'No schedule yet'}
            description={
              hasAnyActivity
                ? 'Enjoy the free time, or add something small.'
                : 'Plan your first learning routine — for example, Korean listening every morning.'
            }
            action={<Button onClick={onCreate}>Add activity</Button>}
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {occurrences.map((o) => (
            <OccurrenceCard
              key={occKey(o)}
              occurrence={o}
              langCode={langCodeById[o.activity.language_id]}
              now={now}
              busy={busyKey === occKey(o)}
              highlighted={highlightKey === occKey(o)}
              onMark={onMark}
              onUndo={onUndo}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ----------------------------------------------------------------- Week ----
interface WeekViewProps {
  anchorDate: string;
  todayStr: string;
  occurrences: Occurrence[];
  langCodeById: Record<string, LanguageCode>;
  onSelectDate: (d: string) => void;
}

export function WeekView({ anchorDate, todayStr, occurrences, langCodeById, onSelectDate }: WeekViewProps) {
  const dates = weekDates(anchorDate);
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
      {dates.map((d) => {
        const items = occurrences.filter((o) => o.date === d);
        const isToday = d === todayStr;
        return (
          <div
            key={d}
            className={`rounded-xl border p-3 bg-white ${isToday ? 'border-accent' : 'border-gray-100'}`}
          >
            <button
              onClick={() => onSelectDate(d)}
              className="w-full text-left mb-2"
              aria-label={`Open ${formatDateLabel(d)}`}
            >
              <p className={`text-xs font-semibold uppercase ${isToday ? 'text-accent-hover' : 'text-primary-text-secondary'}`}>
                {DAY_SHORT[dowOfDateStr(d)]}
              </p>
              <p className="text-sm font-medium text-primary-text">{formatShortDate(d).split(', ')[1]}</p>
            </button>
            {items.length === 0 ? (
              <p className="text-xs text-gray-400">—</p>
            ) : (
              <ul className="space-y-1.5">
                {items.map((o) => {
                  const info = LANGUAGES[langCodeById[o.activity.language_id]];
                  const st = o.completion?.status;
                  return (
                    <li
                      key={occKey(o)}
                      className="rounded-lg px-2 py-1.5 text-xs"
                      style={{ backgroundColor: info?.bgColor ?? '#F1F5F9' }}
                    >
                      <p className="font-medium text-primary-text">
                        {formatTime(o.activity.start_time)}{' '}
                        <span className={st ? 'line-through opacity-60' : ''}>{o.activity.title}</span>
                      </p>
                      <p className="text-primary-text-secondary">
                        {info?.name}
                        {st === 'completed' && ' · ✓ done'}
                        {st === 'skipped' && ' · skipped'}
                      </p>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ------------------------------------------------------------- Upcoming ----
interface UpcomingViewProps extends CommonProps {
  occurrences: Occurrence[];
}

export function UpcomingView({ occurrences, langCodeById, now, busyKey, onMark, onUndo }: UpcomingViewProps) {
  if (occurrences.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={CalendarClock}
          title="Nothing coming up"
          description="No pending activities in the next two weeks."
        />
      </Card>
    );
  }
  return (
    <div className="space-y-3">
      {occurrences.map((o) => (
        <OccurrenceCard
          key={occKey(o)}
          occurrence={o}
          langCode={langCodeById[o.activity.language_id]}
          now={now}
          busy={busyKey === occKey(o)}
          showDate={formatShortDate(o.date)}
          onMark={onMark}
          onUndo={onUndo}
        />
      ))}
    </div>
  );
}

// -------------------------------------------------------------- History ----
interface HistoryViewProps {
  completions: ScheduleCompletion[];
  activitiesById: Record<string, ScheduleActivity>;
  langCodeById: Record<string, LanguageCode>;
}

export function HistoryView({ completions, activitiesById, langCodeById }: HistoryViewProps) {
  if (completions.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={History}
          title="No history yet"
          description="Completed and skipped activities will appear here."
        />
      </Card>
    );
  }
  return (
    <Card padding="none">
      <ul className="divide-y divide-gray-50">
        {completions.map((c) => {
          const a = activitiesById[c.activity_id];
          if (!a) return null;
          const info = LANGUAGES[langCodeById[a.language_id]];
          return (
            <li key={c.id} className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-primary-text truncate">{a.title}</p>
                <p className="text-xs text-primary-text-secondary">
                  {formatShortDate(c.occurrence_date)} · {formatTime(a.start_time)} · {info?.name}
                </p>
              </div>
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-medium whitespace-nowrap ${
                  c.status === 'completed' ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-600'
                }`}
              >
                {c.status === 'completed' ? 'Completed' : 'Skipped'}
              </span>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
