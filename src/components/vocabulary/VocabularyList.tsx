import { useState, useMemo } from 'react';
import {
  Search,
  Edit2,
  Trash2,
  BookOpen,
  Calendar,
  Tag,
  CheckCircle2,
  Clock,
  Sparkles,
  RotateCw,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { LANGUAGES } from '@/utils/constants';
import { formatDate, todayString } from '@/utils/dates';
import type { Language, LanguageCode, MasteryStatus, Vocabulary } from '@/types';

interface VocabularyListProps {
  vocabulary: Vocabulary[];
  languages: Language[];
  selectedLanguageCode: LanguageCode | 'all';
  onLanguageFilterChange: (code: LanguageCode | 'all') => void;
  onEdit: (vocab: Vocabulary) => void;
  onDelete: (id: string) => Promise<void>;
  onAddClick: () => void;
}

const STATUS_META: Record<
  MasteryStatus,
  { label: string; color: string; bgColor: string; icon: typeof Sparkles }
> = {
  new: {
    label: 'New',
    color: '#475569',
    bgColor: '#F1F5F9',
    icon: Sparkles,
  },
  learning: {
    label: 'Learning',
    color: '#B45309',
    bgColor: '#FEF3C7',
    icon: Clock,
  },
  review: {
    label: 'Review',
    color: '#3B6699',
    bgColor: '#EBF2FA',
    icon: RotateCw,
  },
  mastered: {
    label: 'Mastered',
    color: '#15803D',
    bgColor: '#DCFCE7',
    icon: CheckCircle2,
  },
};

export function VocabularyList({
  vocabulary,
  languages,
  selectedLanguageCode,
  onLanguageFilterChange,
  onEdit,
  onDelete,
  onAddClick,
}: VocabularyListProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<MasteryStatus | 'all'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [dueOnly, setDueOnly] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const todayStr = todayString();

  const langById = useMemo(() => {
    const map: Record<string, Language> = {};
    for (const l of languages) {
      map[l.id] = l;
    }
    return map;
  }, [languages]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const v of vocabulary) {
      if (v.category) set.add(v.category);
    }
    return Array.from(set).sort();
  }, [vocabulary]);

  const filteredVocabulary = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return vocabulary.filter((v) => {
      const lang = langById[v.language_id];
      if (selectedLanguageCode !== 'all' && lang?.code !== selectedLanguageCode) {
        return false;
      }
      if (statusFilter !== 'all' && v.mastery_status !== statusFilter) {
        return false;
      }
      if (categoryFilter !== 'all' && v.category !== categoryFilter) {
        return false;
      }
      if (dueOnly) {
        const isDue =
          v.mastery_status !== 'mastered' &&
          (!v.next_review_at || v.next_review_at <= todayStr);
        if (!isDue) return false;
      }
      if (q) {
        const matchWord = v.word.toLowerCase().includes(q);
        const matchPron = v.pronunciation?.toLowerCase().includes(q) ?? false;
        const matchMean = v.meaning.toLowerCase().includes(q);
        const matchEx = v.example_sentence?.toLowerCase().includes(q) ?? false;
        if (!matchWord && !matchPron && !matchMean && !matchEx) return false;
      }
      return true;
    });
  }, [
    vocabulary,
    langById,
    selectedLanguageCode,
    statusFilter,
    categoryFilter,
    dueOnly,
    todayStr,
    searchQuery,
  ]);

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await onDelete(id);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Filters Bar */}
      <Card padding="sm" className="space-y-3">
        {/* Language pills */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onLanguageFilterChange('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              selectedLanguageCode === 'all'
                ? 'bg-accent text-white'
                : 'bg-gray-100 text-primary-text-secondary hover:bg-gray-200'
            }`}
          >
            All Languages
          </button>
          {(['en', 'ar', 'zh', 'ko'] as LanguageCode[]).map((code) => {
            const info = LANGUAGES[code];
            const active = selectedLanguageCode === code;
            return (
              <button
                key={code}
                type="button"
                onClick={() => onLanguageFilterChange(code)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  active
                    ? 'bg-accent text-white'
                    : 'bg-gray-100 text-primary-text-secondary hover:bg-gray-200'
                }`}
              >
                <span>{info.icon}</span>
                <span>{info.name}</span>
              </button>
            );
          })}
        </div>

        {/* Search + secondary filters */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <div className="sm:col-span-5 relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search words, pinyin, meaning..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent"
            />
          </div>

          <div className="sm:col-span-3">
            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as MasteryStatus | 'all')
              }
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent"
            >
              <option value="all">All Statuses</option>
              <option value="new">New</option>
              <option value="learning">Learning</option>
              <option value="review">Review</option>
              <option value="mastered">Mastered</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent"
            >
              <option value="all">All Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2 flex items-center">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-primary-text cursor-pointer select-none px-2 py-2 rounded-lg hover:bg-gray-50 w-full">
              <input
                type="checkbox"
                checked={dueOnly}
                onChange={(e) => setDueOnly(e.target.checked)}
                className="rounded border-gray-300 text-accent focus:ring-accent"
              />
              <span>Due only</span>
            </label>
          </div>
        </div>
      </Card>

      {/* Results count */}
      <div className="flex items-center justify-between text-xs text-primary-text-secondary px-1">
        <span>
          Showing {filteredVocabulary.length} of {vocabulary.length}{' '}
          {vocabulary.length === 1 ? 'word' : 'words'}
        </span>
      </div>

      {/* Empty State */}
      {filteredVocabulary.length === 0 ? (
        <Card>
          <EmptyState
            icon={BookOpen}
            title={
              vocabulary.length === 0
                ? 'Your vocabulary bank is empty'
                : 'No matching words found'
            }
            description={
              vocabulary.length === 0
                ? 'Start building your personal word bank across English, Arabic, Mandarin, and Korean.'
                : 'Try adjusting your search query or filters.'
            }
            action={
              vocabulary.length === 0 ? (
                <Button onClick={onAddClick}>Add Your First Word</Button>
              ) : undefined
            }
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredVocabulary.map((item) => {
            const lang = langById[item.language_id];
            const langCode = (lang?.code ?? 'en') as LanguageCode;
            const langInfo = LANGUAGES[langCode];
            const isArabic = langCode === 'ar';
            const statusMeta = STATUS_META[item.mastery_status];
            const StatusIcon = statusMeta.icon;
            const isDue =
              item.mastery_status !== 'mastered' &&
              (!item.next_review_at || item.next_review_at <= todayStr);

            return (
              <Card
                key={item.id}
                className="flex flex-col justify-between gap-3 hover:shadow-md transition-shadow"
              >
                <div className="space-y-2.5">
                  {/* Top row: Badges & Actions */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center flex-wrap gap-1.5">
                      {langInfo && (
                        <Badge color={langInfo.color} bgColor={langInfo.bgColor}>
                          {langInfo.icon} {langInfo.name}
                        </Badge>
                      )}
                      <Badge color={statusMeta.color} bgColor={statusMeta.bgColor}>
                        <StatusIcon className="w-3 h-3 mr-1" />
                        {statusMeta.label}
                      </Badge>
                      {isDue && (
                        <Badge color="#B45309" bgColor="#FEF3C7">
                          Due
                        </Badge>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onEdit(item)}
                        className="p-1.5 text-gray-400 hover:text-accent hover:bg-accent-light rounded-lg transition-colors"
                        title="Edit"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={deletingId === item.id}
                        onClick={() => handleDelete(item.id)}
                        className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Word + Pronunciation */}
                  <div>
                    <div className="flex items-baseline justify-between gap-2 flex-wrap">
                      <h3
                        dir={isArabic ? 'rtl' : 'ltr'}
                        className={`text-lg font-bold text-primary-text ${
                          isArabic ? 'font-arabic text-xl' : ''
                        }`}
                      >
                        {item.word}
                      </h3>
                      {item.pronunciation && (
                        <span className="text-xs text-primary-text-secondary font-mono">
                          {item.pronunciation}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-primary-text mt-1">{item.meaning}</p>
                  </div>

                  {/* Example Sentence */}
                  {item.example_sentence && (
                    <div className="bg-primary-bg rounded-lg p-2.5 text-xs space-y-1">
                      <p
                        dir={isArabic ? 'rtl' : 'ltr'}
                        className={`text-primary-text ${
                          isArabic ? 'font-arabic text-sm' : ''
                        }`}
                      >
                        {item.example_sentence}
                      </p>
                      {item.example_translation && (
                        <p className="text-primary-text-secondary">
                          {item.example_translation}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {/* Footer metadata */}
                <div className="flex items-center justify-between flex-wrap gap-2 pt-2 border-t border-gray-50 text-[11px] text-primary-text-secondary">
                  <div className="flex items-center gap-3">
                    {item.category && (
                      <span className="inline-flex items-center gap-1">
                        <Tag className="w-3 h-3" />
                        {item.category}
                      </span>
                    )}
                    {item.source && <span>Source: {item.source}</span>}
                  </div>
                  {item.next_review_at && (
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      Next: {formatDate(item.next_review_at, 'MMM d')}
                    </span>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
