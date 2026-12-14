import { supabase } from '@/lib/supabase';
import { inferActivityType } from '../utils/schedule';
import type {
  CompletionStatus,
  ScheduleActivity,
  ScheduleCompletion,
  ScheduleInput,
} from '../types';

function fail(prefix: string, message: string): never {
  throw new Error(`${prefix}: ${message}`);
}

export async function fetchScheduleActivities(userId: string): Promise<ScheduleActivity[]> {
  const { data, error } = await supabase
    .from('schedule_activities')
    .select('*')
    .eq('user_id', userId)
    .order('start_time', { ascending: true });
  if (error) fail('Could not load schedule', error.message);
  return (data ?? []) as ScheduleActivity[];
}

export async function createScheduleActivity(
  userId: string,
  input: ScheduleInput
): Promise<ScheduleActivity> {
  const { data, error } = await supabase
    .from('schedule_activities')
    .insert({ ...input, user_id: userId })
    .select()
    .single();
  if (error) fail('Could not create activity', error.message);
  return data as ScheduleActivity;
}

export async function updateScheduleActivity(
  id: string,
  patch: Partial<ScheduleInput>
): Promise<ScheduleActivity> {
  const { data, error } = await supabase
    .from('schedule_activities')
    .update(patch)
    .eq('id', id)
    .select()
    .single();
  if (error) fail('Could not update activity', error.message);
  return data as ScheduleActivity;
}

/**
 * Deletes the activity and its schedule completions (FK cascade).
 * learning_logs created earlier are intentionally kept (progress history is preserved).
 */
export async function deleteScheduleActivity(id: string): Promise<void> {
  const { error } = await supabase.from('schedule_activities').delete().eq('id', id);
  if (error) fail('Could not delete activity', error.message);
}

export async function fetchCompletions(
  userId: string,
  from: string,
  to: string
): Promise<ScheduleCompletion[]> {
  const { data, error } = await supabase
    .from('schedule_completions')
    .select('*')
    .eq('user_id', userId)
    .gte('occurrence_date', from)
    .lte('occurrence_date', to)
    .order('occurrence_date', { ascending: false });
  if (error) fail('Could not load completions', error.message);
  return (data ?? []) as ScheduleCompletion[];
}

const UNIQUE_VIOLATION = '23505';

async function createLearningLog(
  activity: ScheduleActivity,
  occurrenceDate: string
): Promise<string> {
  // Same shape the Dashboard / Practice Studio write to learning_logs.
  const { data, error } = await supabase
    .from('learning_logs')
    .insert({
      user_id: activity.user_id,
      language_id: activity.language_id,
      activity_type: inferActivityType(activity.title),
      duration_minutes: activity.duration_minutes,
      activity_date: occurrenceDate,
      notes: `My Schedule: ${activity.title}`,
    })
    .select('id')
    .single();
  if (error || !data) fail('Could not record progress', error?.message ?? 'no row returned');
  return (data as { id: string }).id;
}

/**
 * Mark one occurrence completed/skipped.
 *
 * Idempotency: the UNIQUE(activity_id, occurrence_date) constraint on
 * schedule_completions is the lock. A learning log is only created by the
 * request that actually inserted (or transitioned skipped -> completed) the
 * completion row, so one occurrence can never produce two learning logs.
 */
export async function markOccurrence(
  activity: ScheduleActivity,
  occurrenceDate: string,
  status: CompletionStatus,
  existing: ScheduleCompletion | null
): Promise<ScheduleCompletion> {
  const wantLog = status === 'completed' && activity.count_towards_progress;
  const completedAt = status === 'completed' ? new Date().toISOString() : null;

  let row: ScheduleCompletion | null = null;

  if (existing) {
    if (existing.status === status) return existing; // nothing to do
    if (existing.status === 'completed') {
      // completed -> skipped is not offered directly; require undo first
      fail('Could not update', 'Undo the completion first');
    }
    // skipped -> completed : conditional update so only one request wins
    const { data, error } = await supabase
      .from('schedule_completions')
      .update({ status, completed_at: completedAt })
      .eq('id', existing.id)
      .eq('status', 'skipped')
      .select()
      .maybeSingle();
    if (error) fail('Could not update', error.message);
    if (!data) return existing; // lost the race; someone else already changed it
    row = data as ScheduleCompletion;
  } else {
    const { data, error } = await supabase
      .from('schedule_completions')
      .insert({
        user_id: activity.user_id,
        activity_id: activity.id,
        occurrence_date: occurrenceDate,
        status,
        completed_at: completedAt,
      })
      .select()
      .single();
    if (error) {
      if (error.code === UNIQUE_VIOLATION) {
        // Already recorded elsewhere (another tab/device): return it, no new log.
        const { data: found } = await supabase
          .from('schedule_completions')
          .select('*')
          .eq('activity_id', activity.id)
          .eq('occurrence_date', occurrenceDate)
          .single();
        if (found) return found as ScheduleCompletion;
      }
      fail('Could not save', error.message);
    }
    row = data as ScheduleCompletion;
  }

  if (wantLog && row && !row.learning_log_id) {
    try {
      const logId = await createLearningLog(activity, occurrenceDate);
      const { data, error } = await supabase
        .from('schedule_completions')
        .update({ learning_log_id: logId })
        .eq('id', row.id)
        .select()
        .single();
      if (error) {
        // Could not link the log: remove it so progress is not left orphaned/duplicated.
        await supabase.from('learning_logs').delete().eq('id', logId);
        fail('Could not link progress', error.message);
      }
      row = data as ScheduleCompletion;
    } catch (e) {
      // Roll back the completion so the user can simply retry.
      if (existing) {
        await supabase
          .from('schedule_completions')
          .update({ status: 'skipped', completed_at: null })
          .eq('id', row.id);
      } else {
        await supabase.from('schedule_completions').delete().eq('id', row.id);
      }
      throw e;
    }
  }
  return row as ScheduleCompletion;
}

/**
 * Undo a completion/skip (back to "upcoming").
 * If this completion created a learning log, that one log is removed too, so the
 * progress numbers stay consistent. No other learning_logs row is ever touched.
 */
export async function undoOccurrence(completion: ScheduleCompletion): Promise<void> {
  const { error } = await supabase.from('schedule_completions').delete().eq('id', completion.id);
  if (error) fail('Could not undo', error.message);
  if (completion.learning_log_id) {
    await supabase.from('learning_logs').delete().eq('id', completion.learning_log_id);
  }
}
