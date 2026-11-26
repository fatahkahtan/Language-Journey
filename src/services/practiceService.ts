import { supabase } from '@/lib/supabase';
import { todayString } from '@/utils/dates';
import type { ActivityType, PracticeSession, SkillType } from '@/types';

export interface CreatePracticeSessionInput {
  user_id: string;
  language_id: string;
  skill_type: SkillType;
  title: string;
  prompt?: string | null;
  written_answer?: string | null;
  recording_path?: string | null;
  duration_minutes?: number | null;
  self_rating?: number | null;
  notes?: string | null;
  practice_date?: string;
}

export interface UpdatePracticeSessionInput {
  title?: string;
  prompt?: string | null;
  written_answer?: string | null;
  recording_path?: string | null;
  duration_minutes?: number | null;
  self_rating?: number | null;
  notes?: string | null;
}

export const RECORDINGS_BUCKET = 'practice-recordings';

export async function fetchPracticeSessions(
  userId: string
): Promise<PracticeSession[]> {
  const { data, error } = await supabase
    .from('practice_sessions')
    .select('*')
    .eq('user_id', userId)
    .order('practice_date', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as PracticeSession[];
}

export async function createPracticeSession(
  input: CreatePracticeSessionInput
): Promise<PracticeSession> {
  const practiceDate = input.practice_date ?? todayString();

  const { data, error } = await supabase
    .from('practice_sessions')
    .insert({
      user_id: input.user_id,
      language_id: input.language_id,
      skill_type: input.skill_type,
      title: input.title.trim(),
      prompt: input.prompt?.trim() || null,
      written_answer: input.written_answer?.trim() || null,
      recording_path: input.recording_path || null,
      duration_minutes: input.duration_minutes ?? null,
      self_rating: input.self_rating ?? null,
      notes: input.notes?.trim() || null,
      practice_date: practiceDate,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);

  // Also log duration to learning_logs so practice sessions contribute to streaks & analytics
  if (input.duration_minutes && input.duration_minutes > 0) {
    const activityType: ActivityType = input.skill_type;
    await supabase.from('learning_logs').insert({
      user_id: input.user_id,
      language_id: input.language_id,
      activity_type: activityType,
      duration_minutes: input.duration_minutes,
      activity_date: practiceDate,
      notes: `Practice Studio: ${input.title.trim()}`,
    });
  }

  return data as PracticeSession;
}

export async function updatePracticeSession(
  id: string,
  updates: UpdatePracticeSessionInput
): Promise<PracticeSession> {
  const payload: Record<string, unknown> = {};
  if (updates.title !== undefined) payload.title = updates.title.trim();
  if (updates.prompt !== undefined)
    payload.prompt = updates.prompt?.trim() || null;
  if (updates.written_answer !== undefined)
    payload.written_answer = updates.written_answer?.trim() || null;
  if (updates.recording_path !== undefined)
    payload.recording_path = updates.recording_path;
  if (updates.duration_minutes !== undefined)
    payload.duration_minutes = updates.duration_minutes;
  if (updates.self_rating !== undefined)
    payload.self_rating = updates.self_rating;
  if (updates.notes !== undefined) payload.notes = updates.notes?.trim() || null;

  const { data, error } = await supabase
    .from('practice_sessions')
    .update(payload)
    .eq('id', id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as PracticeSession;
}

export async function deletePracticeSession(id: string): Promise<void> {
  const { error } = await supabase
    .from('practice_sessions')
    .delete()
    .eq('id', id);
  if (error) throw new Error(error.message);
}

/**
 * Upload audio blob to Supabase Storage private bucket.
 * Returns { path, error } so callers can gracefully handle missing bucket without losing session data.
 */
export async function uploadSpeakingRecording(
  userId: string,
  blob: Blob
): Promise<{ path: string | null; warning: string | null }> {
  const ext = blob.type.includes('mp4') ? 'm4a' : 'webm';
  const filePath = `${userId}/${Date.now()}.${ext}`;

  const { error } = await supabase.storage
    .from(RECORDINGS_BUCKET)
    .upload(filePath, blob, {
      contentType: blob.type || 'audio/webm',
      upsert: false,
    });

  if (error) {
    return {
      path: null,
      warning: `Session saved without cloud audio (${error.message}). Create a private "${RECORDINGS_BUCKET}" bucket in Supabase Storage to persist audio.`,
    };
  }

  return { path: filePath, warning: null };
}

export async function getRecordingSignedUrl(
  path: string
): Promise<string | null> {
  const { data, error } = await supabase.storage
    .from(RECORDINGS_BUCKET)
    .createSignedUrl(path, 3600);

  if (error || !data?.signedUrl) return null;
  return data.signedUrl;
}
