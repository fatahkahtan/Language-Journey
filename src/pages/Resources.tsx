import { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import {
  fetchResources,
  createResource,
  updateResource,
  deleteResource,
  type CreateResourceInput,
} from '@/services/resourceService';
import {
  createVocabulary,
  type CreateVocabularyInput,
} from '@/services/vocabularyService';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { ResourceList } from '@/components/resources/ResourceList';
import { ResourceModal } from '@/components/resources/ResourceModal';
import { VocabularyModal } from '@/components/vocabulary/VocabularyModal';
import type {
  Language,
  LanguageCode,
  Resource,
  ResourceStatus,
  Vocabulary,
} from '@/types';

export default function ResourcesPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const initialLang = (searchParams.get('lang') as LanguageCode | 'all') || 'all';

  const [languages, setLanguages] = useState<Language[]>([]);
  const [resources, setResources] = useState<Resource[]>([]);
  const [selectedLangCode, setSelectedLangCode] = useState<LanguageCode | 'all'>(
    initialLang
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Resource modal
  const [isResourceModalOpen, setIsResourceModalOpen] = useState(false);
  const [editingResource, setEditingResource] = useState<Resource | null>(null);

  // Save vocabulary from resource modal
  const [vocabModalResource, setVocabModalResource] = useState<Resource | null>(
    null
  );

  const userId = user?.id;

  useEffect(() => {
    if (userId) {
      loadData();
    }
  }, [userId]);

  async function loadData() {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const [{ data: langs, error: langErr }, resList] = await Promise.all([
        supabase.from('languages').select('*').eq('active', true).order('name'),
        fetchResources(user.id),
      ]);

      if (langErr) throw new Error(langErr.message);
      setLanguages((langs ?? []) as Language[]);
      setResources(resList);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load learning resources.'
      );
    } finally {
      setLoading(false);
    }
  }

  const stats = useMemo(() => {
    const total = resources.length;
    const toLearn = resources.filter((r) => r.status === 'to_learn').length;
    const inProgress = resources.filter((r) => r.status === 'in_progress').length;
    const completed = resources.filter((r) => r.status === 'completed').length;
    return { total, toLearn, inProgress, completed };
  }, [resources]);

  const defaultLangId = useMemo(() => {
    if (selectedLangCode === 'all') return languages[0]?.id;
    return languages.find((l) => l.code === selectedLangCode)?.id;
  }, [languages, selectedLangCode]);

  const handleSaveResource = async (
    data: Omit<CreateResourceInput, 'user_id'>
  ) => {
    if (!user) return;
    if (editingResource) {
      const updated = await updateResource(editingResource.id, data);
      setResources((prev) =>
        prev.map((r) => (r.id === updated.id ? updated : r))
      );
    } else {
      const created = await createResource({ ...data, user_id: user.id });
      setResources((prev) => [created, ...prev]);
    }
  };

  const handleStatusChange = async (id: string, status: ResourceStatus) => {
    const updated = await updateResource(id, { status });
    setResources((prev) =>
      prev.map((r) => (r.id === updated.id ? updated : r))
    );
  };

  const handleDeleteResource = async (id: string) => {
    await deleteResource(id);
    setResources((prev) => prev.filter((r) => r.id !== id));
  };

  const handleSaveVocabFromResource = async (
    data: Omit<CreateVocabularyInput, 'user_id'>
  ) => {
    if (!user) return;
    await createVocabulary({
      ...data,
      user_id: user.id,
      source: data.source || vocabModalResource?.title || null,
    });
    setToast('Word saved to Vocabulary Bank!');
    setTimeout(() => setToast(null), 3000);
  };

  // Pre-filled template when saving a word from a resource
  const prefilledVocabTemplate = useMemo<Vocabulary | null>(() => {
    if (!vocabModalResource) return null;
    return {
      id: '',
      user_id: user?.id ?? '',
      language_id: vocabModalResource.language_id,
      word: '',
      pronunciation: null,
      meaning: '',
      example_sentence: null,
      example_translation: null,
      category: null,
      source: vocabModalResource.title,
      mastery_status: 'new',
      review_interval: 0,
      next_review_at: null,
      created_at: '',
      updated_at: '',
    };
  }, [vocabModalResource, user?.id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-primary-text">
            Learning Resources
          </h1>
          <p className="text-sm text-primary-text-secondary mt-1">
            Organize external videos, podcasts, playlists, articles, and study notes.
          </p>
        </div>

        <Button
          onClick={() => {
            setEditingResource(null);
            setIsResourceModalOpen(true);
          }}
        >
          <Plus className="w-4 h-4" />
          Add Resource
        </Button>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {toast && (
        <div className="flex items-center gap-2 rounded-xl bg-accent-light border border-accent/30 px-4 py-3 text-sm text-accent-hover">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-accent" />
          <span>{toast}</span>
        </div>
      )}

      {/* Summary Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card padding="sm">
          <p className="text-xs text-primary-text-secondary">Total Resources</p>
          <p className="text-2xl font-bold text-primary-text mt-0.5">
            {stats.total}
          </p>
        </Card>
        <Card padding="sm">
          <p className="text-xs text-primary-text-secondary">To Learn</p>
          <p className="text-2xl font-bold text-slate-600 mt-0.5">
            {stats.toLearn}
          </p>
        </Card>
        <Card padding="sm">
          <p className="text-xs text-primary-text-secondary">In Progress</p>
          <p className="text-2xl font-bold text-amber-600 mt-0.5">
            {stats.inProgress}
          </p>
        </Card>
        <Card padding="sm">
          <p className="text-xs text-primary-text-secondary">Completed</p>
          <p className="text-2xl font-bold text-green-600 mt-0.5">
            {stats.completed}
          </p>
        </Card>
      </div>

      {/* Resource List */}
      <ResourceList
        resources={resources}
        languages={languages}
        selectedLanguageCode={selectedLangCode}
        onLanguageFilterChange={setSelectedLangCode}
        onEdit={(res) => {
          setEditingResource(res);
          setIsResourceModalOpen(true);
        }}
        onDelete={handleDeleteResource}
        onStatusChange={handleStatusChange}
        onSaveVocabFromResource={(res) => setVocabModalResource(res)}
        onAddClick={() => {
          setEditingResource(null);
          setIsResourceModalOpen(true);
        }}
      />

      {/* Resource Add/Edit Modal */}
      <ResourceModal
        isOpen={isResourceModalOpen}
        onClose={() => {
          setIsResourceModalOpen(false);
          setEditingResource(null);
        }}
        onSave={handleSaveResource}
        languages={languages}
        initialData={editingResource}
        defaultLanguageId={defaultLangId}
      />

      {/* Save Vocabulary from Resource Modal */}
      <VocabularyModal
        isOpen={!!vocabModalResource}
        onClose={() => setVocabModalResource(null)}
        onSave={handleSaveVocabFromResource}
        languages={languages}
        initialData={prefilledVocabTemplate}
        defaultLanguageId={vocabModalResource?.language_id}
      />
    </div>
  );
}
