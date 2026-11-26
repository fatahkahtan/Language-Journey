import { supabase } from '@/lib/supabase';
import type {
  DifficultyLevel,
  Resource,
  ResourceCategory,
  ResourceStatus,
} from '@/types';

export interface CreateResourceInput {
  user_id: string;
  language_id: string;
  title: string;
  url: string;
  category: ResourceCategory;
  difficulty: DifficultyLevel;
  estimated_duration?: number | null;
  description?: string | null;
  status?: ResourceStatus;
  personal_notes?: string | null;
}

export interface UpdateResourceInput {
  language_id?: string;
  title?: string;
  url?: string;
  category?: ResourceCategory;
  difficulty?: DifficultyLevel;
  estimated_duration?: number | null;
  description?: string | null;
  status?: ResourceStatus;
  personal_notes?: string | null;
}

export async function fetchResources(userId: string): Promise<Resource[]> {
  const { data, error } = await supabase
    .from('resources')
    .select('*')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as Resource[];
}

export async function fetchRecentResources(
  userId: string,
  limit: number = 4
): Promise<Resource[]> {
  const { data, error } = await supabase
    .from('resources')
    .select('*')
    .eq('user_id', userId)
    .neq('status', 'archived')
    .order('updated_at', { ascending: false })
    .limit(limit);

  if (error) throw new Error(error.message);
  return (data ?? []) as Resource[];
}

export async function createResource(
  input: CreateResourceInput
): Promise<Resource> {
  const { data, error } = await supabase
    .from('resources')
    .insert({
      user_id: input.user_id,
      language_id: input.language_id,
      title: input.title.trim(),
      url: input.url.trim(),
      category: input.category,
      difficulty: input.difficulty,
      estimated_duration: input.estimated_duration ?? null,
      description: input.description?.trim() || null,
      status: input.status ?? 'to_learn',
      personal_notes: input.personal_notes?.trim() || null,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as Resource;
}

export async function updateResource(
  id: string,
  updates: UpdateResourceInput
): Promise<Resource> {
  const payload: Record<string, unknown> = {};
  if (updates.language_id !== undefined) payload.language_id = updates.language_id;
  if (updates.title !== undefined) payload.title = updates.title.trim();
  if (updates.url !== undefined) payload.url = updates.url.trim();
  if (updates.category !== undefined) payload.category = updates.category;
  if (updates.difficulty !== undefined) payload.difficulty = updates.difficulty;
  if (updates.estimated_duration !== undefined)
    payload.estimated_duration = updates.estimated_duration;
  if (updates.description !== undefined)
    payload.description = updates.description?.trim() || null;
  if (updates.status !== undefined) payload.status = updates.status;
  if (updates.personal_notes !== undefined)
    payload.personal_notes = updates.personal_notes?.trim() || null;

  const { data, error } = await supabase
    .from('resources')
    .update(payload)
    .eq('id', id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as Resource;
}

export async function deleteResource(id: string): Promise<void> {
  const { error } = await supabase.from('resources').delete().eq('id', id);
  if (error) throw new Error(error.message);
}
