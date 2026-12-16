import { useState, useEffect, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { LANGUAGES } from '@/utils/constants';
import { getDayName, getDayOfWeek, getTodayLanguage } from '@/utils/dates';
import type { Language, LanguageCode, MasteryStatus, Vocabulary } from '@/types';
import type { CreateVocabularyInput } from '@/services/vocabularyService';

interface VocabularyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: Omit<CreateVocabularyInput, 'user_id'>) => Promise<void>;
  languages: Language[];
  initialData?: Vocabulary | null;
  defaultLanguageId?: string;
}

const LANGUAGE_FIELD_LABELS: Record<
  LanguageCode,
  {
    wordLabel: string;
    wordPlaceholder: string;
    pronunciationLabel: string;
    pronunciationPlaceholder: string;
    examplePlaceholder: string;
  }
> = {
  en: {
    wordLabel: 'Word or Phrase',
    wordPlaceholder: 'e.g., ubiquitous',
    pronunciationLabel: 'Pronunciation / IPA (optional)',
    pronunciationPlaceholder: 'e.g., /juːˈbɪk.wɪ.təs/',
    examplePlaceholder: 'e.g., Smartphones have become ubiquitous in modern life.',
  },
  ar: {
    wordLabel: 'Arabic Script (الكلمة)',
    wordPlaceholder: 'مثال: استدامة',
    pronunciationLabel: 'Transliteration (optional)',
    pronunciationPlaceholder: 'e.g., istidāmah',
    examplePlaceholder: 'مثال: الاستدامة مهمّة لمستقبلنا.',
  },
  zh: {
    wordLabel: 'Simplified Hanzi (汉字)',
    wordPlaceholder: '例如：学习',
    pronunciationLabel: 'Pinyin (拼音)',
    pronunciationPlaceholder: 'e.g., xuéxí',
    examplePlaceholder: '例如：我每天学习中文。',
  },
  ko: {
    wordLabel: 'Hangul (한글)',
    wordPlaceholder: '예: 공부하다',
    pronunciationLabel: 'Romanization (optional)',
    pronunciationPlaceholder: 'e.g., gongbuhada',
    examplePlaceholder: '예: 저는 매일 한국어를 공부해요.',
  },
};

const SUGGESTED_CATEGORIES = [
  'Daily Life',
  'Academic',
  'Conversation',
  'Grammar',
  'HSK 1',
  'TOEFL / IELTS',
  'K-Drama / K-Pop',
  'Nahwu & Sharaf',
  'Fusha',
];

const VOCAB_DRAFT_KEY = 'lj_vocab_draft';

export function VocabularyModal({
  isOpen,
  onClose,
  onSave,
  languages,
  initialData,
  defaultLanguageId,
}: VocabularyModalProps) {
  const [languageId, setLanguageId] = useState('');
  const [word, setWord] = useState('');
  const [pronunciation, setPronunciation] = useState('');
  const [meaning, setMeaning] = useState('');
  const [exampleSentence, setExampleSentence] = useState('');
  const [exampleTranslation, setExampleTranslation] = useState('');
  const [category, setCategory] = useState('');
  const [source, setSource] = useState('');
  const [masteryStatus, setMasteryStatus] = useState<MasteryStatus>('new');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const todayLangCode = getTodayLanguage();
  const todayLangInfo = LANGUAGES[todayLangCode];
  const todayDayShort = getDayName(getDayOfWeek(), true);
  const fallbackLanguageId =
    defaultLanguageId ||
    languages.find((l) => l.code === todayLangCode)?.id ||
    languages[0]?.id ||
    '';

  useEffect(() => {
    if (!isOpen) return;

    if (initialData) {
      setLanguageId(initialData.language_id);
      setWord(initialData.word);
      setPronunciation(initialData.pronunciation ?? '');
      setMeaning(initialData.meaning);
      setExampleSentence(initialData.example_sentence ?? '');
      setExampleTranslation(initialData.example_translation ?? '');
      setCategory(initialData.category ?? '');
      setSource(initialData.source ?? '');
      setMasteryStatus(initialData.mastery_status);
    } else {
      try {
        const rawDraft = sessionStorage.getItem(VOCAB_DRAFT_KEY);
        if (rawDraft) {
          const draft = JSON.parse(rawDraft);
          setLanguageId(draft.languageId || fallbackLanguageId);
          setWord(draft.word ?? '');
          setPronunciation(draft.pronunciation ?? '');
          setMeaning(draft.meaning ?? '');
          setExampleSentence(draft.exampleSentence ?? '');
          setExampleTranslation(draft.exampleTranslation ?? '');
          setCategory(draft.category ?? '');
          setSource(draft.source ?? '');
          setMasteryStatus('new');
          setError(null);
          return;
        }
      } catch {
        // ignore storage errors
      }

      setLanguageId(fallbackLanguageId);
      setWord('');
      setPronunciation('');
      setMeaning('');
      setExampleSentence('');
      setExampleTranslation('');
      setCategory('');
      setSource('');
      setMasteryStatus('new');
    }
    setError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialData?.id]);

  // Persist draft while typing a new word so tab switches/split screen never lose input
  useEffect(() => {
    if (!isOpen || initialData) return;
    try {
      sessionStorage.setItem(
        VOCAB_DRAFT_KEY,
        JSON.stringify({
          languageId,
          word,
          pronunciation,
          meaning,
          exampleSentence,
          exampleTranslation,
          category,
          source,
        })
      );
    } catch {
      // ignore storage errors
    }
  }, [
    isOpen,
    initialData,
    languageId,
    word,
    pronunciation,
    meaning,
    exampleSentence,
    exampleTranslation,
    category,
    source,
  ]);

  const clearDraftAndClose = () => {
    if (!initialData) {
      try {
        sessionStorage.removeItem(VOCAB_DRAFT_KEY);
      } catch {
        // ignore
      }
    }
    onClose();
  };

  if (!isOpen) return null;

  const isEditing = Boolean(initialData && initialData.id);
  const selectedLang = languages.find((l) => l.id === languageId);
  const langCode = (selectedLang?.code ?? 'en') as LanguageCode;
  const labels = LANGUAGE_FIELD_LABELS[langCode] ?? LANGUAGE_FIELD_LABELS.en;
  const isArabic = langCode === 'ar';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!languageId) {
      setError('Please select a language.');
      return;
    }
    if (!word.trim() || !meaning.trim()) {
      setError('Word and meaning are required.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onSave({
        language_id: languageId,
        word: word.trim(),
        pronunciation: pronunciation.trim() || null,
        meaning: meaning.trim(),
        example_sentence: exampleSentence.trim() || null,
        example_translation: exampleTranslation.trim() || null,
        category: category.trim() || null,
        source: source.trim() || null,
        mastery_status: masteryStatus,
      });
      clearDraftAndClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save vocabulary.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
      <div className="bg-white rounded-xl border border-gray-100 shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 sticky top-0 bg-white z-10">
          <h2 className="text-lg font-semibold text-primary-text">
            {isEditing ? 'Edit Vocabulary' : 'Add New Vocabulary'}
          </h2>
          <button
            type="button"
            onClick={clearDraftAndClose}
            className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-700">
              {error}
            </div>
          )}

          {/* Language Selector */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-sm font-medium text-primary-text">
                Language
              </label>
              <span className="text-xs text-primary-text-secondary">
                Today ({todayDayShort}):{' '}
                <span className="font-medium text-primary-text">
                  {todayLangInfo.icon} {todayLangInfo.name}
                </span>
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {languages.map((lang) => {
                const info = LANGUAGES[lang.code];
                const selected = languageId === lang.id;
                return (
                  <button
                    key={lang.id}
                    type="button"
                    onClick={() => setLanguageId(lang.id)}
                    className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border text-sm font-medium transition-colors ${
                      selected
                        ? 'border-accent bg-accent-light text-accent-hover'
                        : 'border-gray-200 bg-white text-primary-text-secondary hover:bg-gray-50'
                    }`}
                  >
                    <span>{info?.icon}</span>
                    <span>{info?.name ?? lang.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Word & Pronunciation */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-primary-text mb-1.5">
                {labels.wordLabel} <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                dir={isArabic ? 'rtl' : 'ltr'}
                value={word}
                onChange={(e) => setWord(e.target.value)}
                placeholder={labels.wordPlaceholder}
                className={`w-full px-3.5 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent ${
                  isArabic ? 'font-arabic text-base' : ''
                }`}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-primary-text mb-1.5">
                {labels.pronunciationLabel}
              </label>
              <input
                type="text"
                value={pronunciation}
                onChange={(e) => setPronunciation(e.target.value)}
                placeholder={labels.pronunciationPlaceholder}
                className="w-full px-3.5 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent"
              />
            </div>
          </div>

          {/* Meaning */}
          <div>
            <label className="block text-sm font-medium text-primary-text mb-1.5">
              Meaning / Translation <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={meaning}
              onChange={(e) => setMeaning(e.target.value)}
              placeholder="e.g., present everywhere; to study"
              className="w-full px-3.5 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent"
            />
          </div>

          {/* Example Sentence */}
          <div>
            <label className="block text-sm font-medium text-primary-text mb-1.5">
              Example Sentence
            </label>
            <textarea
              rows={2}
              dir={isArabic ? 'rtl' : 'ltr'}
              value={exampleSentence}
              onChange={(e) => setExampleSentence(e.target.value)}
              placeholder={labels.examplePlaceholder}
              className={`w-full px-3.5 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent ${
                isArabic ? 'font-arabic text-base' : ''
              }`}
            />
          </div>

          {/* Example Translation */}
          <div>
            <label className="block text-sm font-medium text-primary-text mb-1.5">
              Example Translation
            </label>
            <input
              type="text"
              value={exampleTranslation}
              onChange={(e) => setExampleTranslation(e.target.value)}
              placeholder="Translation of the example sentence"
              className="w-full px-3.5 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent"
            />
          </div>

          {/* Category & Source */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-primary-text mb-1.5">
                Category
              </label>
              <input
                type="text"
                list="vocab-categories"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="e.g., Academic, HSK 1"
                className="w-full px-3.5 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent"
              />
              <datalist id="vocab-categories">
                {SUGGESTED_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-sm font-medium text-primary-text mb-1.5">
                Source
              </label>
              <input
                type="text"
                value={source}
                onChange={(e) => setSource(e.target.value)}
                placeholder="e.g., Duolingo, K-Drama, Class"
                className="w-full px-3.5 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent"
              />
            </div>
          </div>

          {/* Learning Status */}
          {isEditing && (
            <div>
              <label className="block text-sm font-medium text-primary-text mb-1.5">
                Learning Status
              </label>
              <select
                value={masteryStatus}
                onChange={(e) => setMasteryStatus(e.target.value as MasteryStatus)}
                className="w-full px-3.5 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent"
              >
                <option value="new">New</option>
                <option value="learning">Learning</option>
                <option value="review">Review</option>
                <option value="mastered">Mastered</option>
              </select>
            </div>
          )}

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
            <Button type="button" variant="secondary" onClick={clearDraftAndClose} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {isEditing ? 'Save Changes' : 'Add Word'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
