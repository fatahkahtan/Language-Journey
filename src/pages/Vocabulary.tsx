import { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, BookOpen, Layers, History, AlertCircle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { getTodayLanguage, todayString } from '@/utils/dates';
import {
  fetchVocabulary,
  createVocabulary,
  updateVocabulary,
  deleteVocabulary,
  recordVocabularyReview,
  fetchReviewHistory,
  type CreateVocabularyInput,
  type VocabularyReviewWithWord,
} from '@/services/vocabularyService';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { VocabularyList } from '@/components/vocabulary/VocabularyList';
import { VocabularyModal } from '@/components/vocabulary/VocabularyModal';
import { PracticeModes } from '@/components/vocabulary/PracticeModes';
import { ReviewHistory } from '@/components/vocabulary/ReviewHistory';
import type { Language, LanguageCode, ReviewResult, Vocabulary } from '@/types';

type TabKey = 'bank' | 'review' | 'history';

export default function VocabularyPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialTab = (searchParams.get('tab') as TabKey) || 'bank';
  const initialLang = (searchParams.get('lang') as LanguageCode | 'all') || 'all';

  const [activeTab, setActiveTab] = useState<TabKey>(initialTab);
  const [selectedLangCode, setSelectedLangCode] = useState<LanguageCode | 'all'>(
    initialLang
  );

  const [languages, setLanguages] = useState<Language[]>([]);
  const [vocabulary, setVocabulary] = useState<Vocabulary[]>([]);
  const [reviews, setReviews] = useState<VocabularyReviewWithWord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingVocab, setEditingVocab] = useState<Vocabulary | null>(null);

  useEffect(() => {
    const tabParam = searchParams.get('tab') as TabKey | null;
    if (tabParam && ['bank', 'review', 'history'].includes(tabParam)) {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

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
      const [{ data: langs, error: langErr }, vocabList, reviewList] =
        await Promise.all([
          supabase.from('languages').select('*').eq('active', true).order('name'),
          fetchVocabulary(user.id),
          fetchReviewHistory(user.id, 50),
        ]);

      if (langErr) throw new Error(langErr.message);
      setLanguages((langs ?? []) as Language[]);
      setVocabulary(vocabList);
      setReviews(reviewList);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load vocabulary data.'
      );
    } finally {
      setLoading(false);
    }
  }

  const todayStr = todayString();

  const stats = useMemo(() => {
    const total = vocabulary.length;
    const due = vocabulary.filter(
      (v) =>
        v.mastery_status !== 'mastered' &&
        (!v.next_review_at || v.next_review_at <= todayStr)
    ).length;
    const mastered = vocabulary.filter(
      (v) => v.mastery_status === 'mastered'
    ).length;
    return { total, due, mastered };
  }, [vocabulary, todayStr]);

  const handleTabChange = (tab: TabKey) => {
    setActiveTab(tab);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('tab', tab);
      return next;
    });
  };

  const handleSaveVocab = async (
    data: Omit<CreateVocabularyInput, 'user_id'>
  ) => {
    if (!user) return;
    if (editingVocab) {
      const updated = await updateVocabulary(editingVocab.id, data);
      setVocabulary((prev) =>
        prev.map((v) => (v.id === updated.id ? updated : v))
      );
    } else {
      const created = await createVocabulary({ ...data, user_id: user.id });
      setVocabulary((prev) => [created, ...prev]);
    }
  };

  const handleDeleteVocab = async (id: string) => {
    await deleteVocabulary(id);
    setVocabulary((prev) => prev.filter((v) => v.id !== id));
  };

  const handleRecordReview = async (vocab: Vocabulary, result: ReviewResult) => {
    if (!user) return;
    const { updatedVocab, review } = await recordVocabularyReview(
      user.id,
      vocab,
      result
    );
    setVocabulary((prev) =>
      prev.map((v) => (v.id === updatedVocab.id ? updatedVocab : v))
    );
    const enrichedReview: VocabularyReviewWithWord = {
      ...review,
      vocabulary: {
        word: vocab.word,
        meaning: vocab.meaning,
        language_id: vocab.language_id,
      },
    };
    setReviews((prev) => [enrichedReview, ...prev]);
  };

  const todayLangCode = getTodayLanguage();

  const defaultLangId = useMemo(() => {
    const targetCode =
      selectedLangCode === 'all' ? todayLangCode : selectedLangCode;
    return (
      languages.find((l) => l.code === targetCode)?.id ??
      languages.find((l) => l.code === todayLangCode)?.id ??
      languages[0]?.id
    );
  }, [languages, selectedLangCode, todayLangCode]);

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
          <h1 className="text-2xl font-bold text-primary-text">Vocabulary Bank</h1>
          <p className="text-sm text-primary-text-secondary mt-1">
            Organize words, practice with flashcards, and retain with spaced repetition.
          </p>
        </div>

        <Button
          onClick={() => {
            setEditingVocab(null);
            setIsModalOpen(true);
          }}
        >
          <Plus className="w-4 h-4" />
          Add Word
        </Button>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Summary Stats */}
      <div className="grid grid-cols-3 gap-3">
        <Card padding="sm">
          <p className="text-xs text-primary-text-secondary">Total Words</p>
          <p className="text-2xl font-bold text-primary-text mt-0.5">
            {stats.total}
          </p>
        </Card>
        <Card padding="sm">
          <p className="text-xs text-primary-text-secondary">Due for Review</p>
          <p className="text-2xl font-bold text-amber-600 mt-0.5">{stats.due}</p>
        </Card>
        <Card padding="sm">
          <p className="text-xs text-primary-text-secondary">Mastered</p>
          <p className="text-2xl font-bold text-green-600 mt-0.5">
            {stats.mastered}
          </p>
        </Card>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-1 border-b border-gray-200 overflow-x-auto">
        <button
          type="button"
          onClick={() => handleTabChange('bank')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
            activeTab === 'bank'
              ? 'border-accent text-accent-hover'
              : 'border-transparent text-primary-text-secondary hover:text-primary-text'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          Word Bank
        </button>
        <button
          type="button"
          onClick={() => handleTabChange('review')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
            activeTab === 'review'
              ? 'border-accent text-accent-hover'
              : 'border-transparent text-primary-text-secondary hover:text-primary-text'
          }`}
        >
          <Layers className="w-4 h-4" />
          Practice & Review
          {stats.due > 0 && (
            <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded-full bg-amber-100 text-amber-800">
              {stats.due}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => handleTabChange('history')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
            activeTab === 'history'
              ? 'border-accent text-accent-hover'
              : 'border-transparent text-primary-text-secondary hover:text-primary-text'
          }`}
        >
          <History className="w-4 h-4" />
          Review History
        </button>
      </div>

      {/* Tab Content */}
      {activeTab === 'bank' && (
        <VocabularyList
          vocabulary={vocabulary}
          languages={languages}
          selectedLanguageCode={selectedLangCode}
          onLanguageFilterChange={setSelectedLangCode}
          onEdit={(vocab) => {
            setEditingVocab(vocab);
            setIsModalOpen(true);
          }}
          onDelete={handleDeleteVocab}
          onAddClick={() => {
            setEditingVocab(null);
            setIsModalOpen(true);
          }}
        />
      )}

      {activeTab === 'review' && (
        <PracticeModes
          vocabulary={vocabulary}
          languages={languages}
          selectedLanguageCode={selectedLangCode}
          onLanguageFilterChange={setSelectedLangCode}
          onRecordReview={handleRecordReview}
        />
      )}

      {activeTab === 'history' && (
        <ReviewHistory reviews={reviews} languages={languages} />
      )}

      {/* Add / Edit Modal */}
      <VocabularyModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingVocab(null);
        }}
        onSave={handleSaveVocab}
        languages={languages}
        initialData={editingVocab}
        defaultLanguageId={defaultLangId}
      />
    </div>
  );
}
