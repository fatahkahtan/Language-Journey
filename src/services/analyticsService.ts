import { supabase } from '@/lib/supabase';
import { subDays, format, parseISO } from 'date-fns';
import { nowJakarta, toISODate, calculateStreak } from '@/utils/dates';
import type {
  Assessment,
  DailyActivity,
  Goal,
  GoalStatus,
  Language,
  LearningLog,
  PracticeSession,
  Vocabulary,
} from '@/types';

export interface CreateAssessmentInput {
  user_id: string;
  language_id: string;
  assessment_type: string;
  score: number;
  maximum_score?: number | null;
  assessment_date: string;
  notes?: string | null;
}

export interface CreateGoalInput {
  user_id: string;
  language_id: string;
  title: string;
  goal_type: string;
  target_value: number;
  current_value?: number;
  deadline?: string | null;
}

export interface AnalyticsBundle {
  languages: Language[];
  logs: LearningLog[];
  activities: DailyActivity[];
  vocabulary: Vocabulary[];
  sessions: PracticeSession[];
  assessments: Assessment[];
  goals: Goal[];
}

export async function fetchAnalyticsBundle(
  userId: string
): Promise<AnalyticsBundle> {
  const [langsRes, logsRes, actsRes, vocabRes, sessionsRes, assessRes, goalsRes] =
    await Promise.all([
      supabase.from('languages').select('*').eq('active', true).order('name'),
      supabase
        .from('learning_logs')
        .select('*')
        .eq('user_id', userId)
        .order('activity_date', { ascending: false }),
      supabase
        .from('daily_activities')
        .select('*')
        .eq('user_id', userId)
        .order('scheduled_date', { ascending: false }),
      supabase.from('vocabulary').select('*').eq('user_id', userId),
      supabase
        .from('practice_sessions')
        .select('*')
        .eq('user_id', userId)
        .order('practice_date', { ascending: false }),
      supabase
        .from('assessments')
        .select('*')
        .eq('user_id', userId)
        .order('assessment_date', { ascending: false }),
      supabase
        .from('goals')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false }),
    ]);

  if (langsRes.error) throw new Error(langsRes.error.message);
  if (logsRes.error) throw new Error(logsRes.error.message);
  if (actsRes.error) throw new Error(actsRes.error.message);
  if (vocabRes.error) throw new Error(vocabRes.error.message);
  if (sessionsRes.error) throw new Error(sessionsRes.error.message);
  if (assessRes.error) throw new Error(assessRes.error.message);
  if (goalsRes.error) throw new Error(goalsRes.error.message);

  return {
    languages: (langsRes.data ?? []) as Language[],
    logs: (logsRes.data ?? []) as LearningLog[],
    activities: (actsRes.data ?? []) as DailyActivity[],
    vocabulary: (vocabRes.data ?? []) as Vocabulary[],
    sessions: (sessionsRes.data ?? []) as PracticeSession[],
    assessments: (assessRes.data ?? []) as Assessment[],
    goals: (goalsRes.data ?? []) as Goal[],
  };
}

export async function createAssessment(
  input: CreateAssessmentInput
): Promise<Assessment> {
  const { data, error } = await supabase
    .from('assessments')
    .insert({
      user_id: input.user_id,
      language_id: input.language_id,
      assessment_type: input.assessment_type.trim(),
      score: input.score,
      maximum_score: input.maximum_score ?? null,
      assessment_date: input.assessment_date,
      notes: input.notes?.trim() || null,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as Assessment;
}

export async function deleteAssessment(id: string): Promise<void> {
  const { error } = await supabase.from('assessments').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function createGoal(input: CreateGoalInput): Promise<Goal> {
  const { data, error } = await supabase
    .from('goals')
    .insert({
      user_id: input.user_id,
      language_id: input.language_id,
      title: input.title.trim(),
      goal_type: input.goal_type,
      target_value: input.target_value,
      current_value: input.current_value ?? 0,
      deadline: input.deadline || null,
      status: 'active',
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as Goal;
}

export async function updateGoal(
  id: string,
  updates: { current_value?: number; status?: GoalStatus }
): Promise<Goal> {
  const { data, error } = await supabase
    .from('goals')
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as Goal;
}

export async function deleteGoal(id: string): Promise<void> {
  const { error } = await supabase.from('goals').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

/**
 * Compute consistency metrics from learning_logs.
 */
export function computeConsistencyMetrics(logs: LearningLog[]) {
  const uniqueDates = Array.from(new Set(logs.map((l) => l.activity_date)));
  const streak = calculateStreak(uniqueDates);
  const totalMinutes = logs.reduce((sum, l) => sum + l.duration_minutes, 0);

  return {
    currentStreak: streak.current,
    longestStreak: streak.longest,
    totalLearningDays: uniqueDates.length,
    totalMinutes,
  };
}

/**
 * Build last 7 days study duration series for Recharts.
 */
export function buildLast7DaysSeries(logs: LearningLog[]) {
  const today = nowJakarta();
  const minutesByDate: Record<string, number> = {};
  for (const log of logs) {
    minutesByDate[log.activity_date] =
      (minutesByDate[log.activity_date] || 0) + log.duration_minutes;
  }

  const result: { date: string; label: string; minutes: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = subDays(today, i);
    const iso = toISODate(d);
    result.push({
      date: iso,
      label: format(d, 'EEE'),
      minutes: minutesByDate[iso] || 0,
    });
  }
  return result;
}

/**
 * Rule-based improvement suggestions for a monthly report (no AI).
 */
export function generateRuleBasedSuggestions(params: {
  languages: Language[];
  monthLogs: LearningLog[];
  monthSessions: PracticeSession[];
  dueVocabCount: number;
  totalLearningDays: number;
}): string[] {
  const suggestions: string[] = [];
  const { languages, monthLogs, monthSessions, dueVocabCount, totalLearningDays } =
    params;

  if (totalLearningDays === 0) {
    suggestions.push(
      'No study sessions logged for this month yet. Complete at least one daily activity to start your streak.'
    );
    return suggestions;
  }

  for (const lang of languages) {
    const langMinutes = monthLogs
      .filter((l) => l.language_id === lang.id)
      .reduce((s, l) => s + l.duration_minutes, 0);
    if (langMinutes === 0) {
      suggestions.push(
        `${lang.name} has 0 study minutes recorded this month — try completing its scheduled day activities.`
      );
    }
  }

  const speakingCount = monthSessions.filter(
    (s) => s.skill_type === 'speaking'
  ).length;
  if (speakingCount === 0) {
    suggestions.push(
      'No speaking practice sessions recorded this month. Try a short 2–5 minute speaking prompt in Practice Studio.'
    );
  }

  const writingCount = monthSessions.filter(
    (s) => s.skill_type === 'writing'
  ).length;
  if (writingCount === 0) {
    suggestions.push(
      'No writing exercises logged this month. Writing a short daily paragraph helps reinforce vocabulary and grammar.'
    );
  }

  if (dueVocabCount >= 10) {
    suggestions.push(
      `You have ${dueVocabCount} vocabulary cards due for review. Clearing your review queue will strengthen retention.`
    );
  }

  if (suggestions.length === 0) {
    suggestions.push(
      'Great balance across all languages and skills this month! Keep maintaining your daily consistency.'
    );
  }

  return suggestions;
}

/**
 * Filter YYYY-MM prefix safely.
 */
export function matchesMonth(dateStr: string, monthPrefix: string): boolean {
  if (!dateStr) return false;
  if (dateStr.startsWith(monthPrefix)) return true;
  try {
    return format(parseISO(dateStr), 'yyyy-MM') === monthPrefix;
  } catch {
    return false;
  }
}
