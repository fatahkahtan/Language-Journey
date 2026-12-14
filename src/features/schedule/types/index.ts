import type { LanguageCode } from '@/types';

export type CompletionStatus = 'completed' | 'skipped';

/** Row of public.schedule_activities */
export interface ScheduleActivity {
  id: string;
  user_id: string;
  language_id: string;
  title: string;
  description: string | null;
  learning_target: string | null;
  duration_minutes: number;
  /** Postgres TIME, e.g. "19:00:00" */
  start_time: string;
  timezone: string;
  /** 0 = Sunday ... 6 = Saturday; null for one-time activities */
  recurrence_days: number[] | null;
  /** yyyy-MM-dd; null for recurring activities */
  one_time_date: string | null;
  resource_url: string | null;
  reminder_enabled: boolean;
  count_towards_progress: boolean;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export type ScheduleInput = Omit<
  ScheduleActivity,
  'id' | 'user_id' | 'created_at' | 'updated_at'
>;

/** Row of public.schedule_completions */
export interface ScheduleCompletion {
  id: string;
  user_id: string;
  activity_id: string;
  occurrence_date: string;
  status: CompletionStatus;
  completed_at: string | null;
  learning_log_id: string | null;
  created_at: string;
  updated_at: string;
}

/** Row of public.notification_settings */
export interface NotificationSettings {
  id: string;
  user_id: string;
  push_enabled: boolean;
  lead_minutes: number;
}

/** One planned occurrence of an activity on a date, with its current state. */
export interface Occurrence {
  activity: ScheduleActivity;
  date: string; // yyyy-MM-dd
  completion: ScheduleCompletion | null;
  /** Epoch ms of the local start time in the activity's timezone */
  startsAt: number;
}

export type ScheduleLanguageCode = LanguageCode;
