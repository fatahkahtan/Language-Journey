import { supabase } from '@/lib/supabase';
import { todayString } from '@/utils/dates';
import { calculateNextReview } from '@/utils/srs';
import type {
  MasteryStatus,
  ReviewResult,
  Vocabulary,
  VocabularyReview,
} from '@/types';

export interface CreateVocabularyInput {
  user_id: string;
  language_id: string;
  word: string;
  pronunciation?: string | null;
  meaning: string;
  example_sentence?: string | null;
  example_translation?: string | null;
  category?: string | null;
  source?: string | null;
  mastery_status?: MasteryStatus;
}

export interface UpdateVocabularyInput {
  language_id?: string;
  word?: string;
  pronunciation?: string | null;
  meaning?: string;
  example_sentence?: string | null;
  example_translation?: string | null;
  category?: string | null;
  source?: string | null;
  mastery_status?: MasteryStatus;
}

export interface VocabularyReviewWithWord extends VocabularyReview {
  vocabulary?: {
    word: string;
    meaning: string;
    language_id: string;
  } | null;
}

export async function fetchVocabulary(userId: string): Promise<Vocabulary[]> {
  const { data, error } = await supabase
    .from('vocabulary')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as Vocabulary[];
}

export async function createVocabulary(
  input: CreateVocabularyInput
): Promise<Vocabulary> {
  const { data, error } = await supabase
    .from('vocabulary')
    .insert({
      user_id: input.user_id,
      language_id: input.language_id,
      word: input.word.trim(),
      pronunciation: input.pronunciation?.trim() || null,
      meaning: input.meaning.trim(),
      example_sentence: input.example_sentence?.trim() || null,
      example_translation: input.example_translation?.trim() || null,
      category: input.category?.trim() || null,
      source: input.source?.trim() || null,
      mastery_status: input.mastery_status ?? 'new',
      review_interval: 0,
      next_review_at: todayString(),
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as Vocabulary;
}

export async function updateVocabulary(
  id: string,
  updates: UpdateVocabularyInput
): Promise<Vocabulary> {
  const payload: Record<string, unknown> = {};
  if (updates.language_id !== undefined) payload.language_id = updates.language_id;
  if (updates.word !== undefined) payload.word = updates.word.trim();
  if (updates.pronunciation !== undefined)
    payload.pronunciation = updates.pronunciation?.trim() || null;
  if (updates.meaning !== undefined) payload.meaning = updates.meaning.trim();
  if (updates.example_sentence !== undefined)
    payload.example_sentence = updates.example_sentence?.trim() || null;
  if (updates.example_translation !== undefined)
    payload.example_translation = updates.example_translation?.trim() || null;
  if (updates.category !== undefined)
    payload.category = updates.category?.trim() || null;
  if (updates.source !== undefined) payload.source = updates.source?.trim() || null;
  if (updates.mastery_status !== undefined)
    payload.mastery_status = updates.mastery_status;

  const { data, error } = await supabase
    .from('vocabulary')
    .update(payload)
    .eq('id', id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as Vocabulary;
}

export async function deleteVocabulary(id: string): Promise<void> {
  const { error } = await supabase.from('vocabulary').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function recordVocabularyReview(
  userId: string,
  vocab: Vocabulary,
  result: ReviewResult
): Promise<{ updatedVocab: Vocabulary; review: VocabularyReview }> {
  const calc = calculateNextReview(vocab.review_interval, result);
  const reviewDate = todayString();

  const { data: reviewData, error: reviewError } = await supabase
    .from('vocabulary_reviews')
    .insert({
      user_id: userId,
      vocabulary_id: vocab.id,
      review_date: reviewDate,
      result,
      previous_interval: calc.previousInterval,
      next_interval: calc.nextInterval,
      next_review_at: calc.nextReviewAt,
    })
    .select()
    .single();

  if (reviewError) throw new Error(reviewError.message);

  const { data: vocabData, error: vocabError } = await supabase
    .from('vocabulary')
    .update({
      review_interval: calc.nextInterval,
      next_review_at: calc.nextReviewAt,
      mastery_status: calc.nextStatus,
    })
    .eq('id', vocab.id)
    .select()
    .single();

  if (vocabError) throw new Error(vocabError.message);

  return {
    updatedVocab: vocabData as Vocabulary,
    review: reviewData as VocabularyReview,
  };
}

export async function fetchReviewHistory(
  userId: string,
  limit: number = 50
): Promise<VocabularyReviewWithWord[]> {
  const { data, error } = await supabase
    .from('vocabulary_reviews')
    .select('*, vocabulary(word, meaning, language_id)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) throw new Error(error.message);
  return (data ?? []) as VocabularyReviewWithWord[];
}
