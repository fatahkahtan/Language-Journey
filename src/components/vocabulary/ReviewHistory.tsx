import { useMemo } from 'react';
import { History, ArrowRight } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { LANGUAGES } from '@/utils/constants';
import { formatDate } from '@/utils/dates';
import { formatIntervalLabel } from '@/utils/srs';
import type { Language, LanguageCode, ReviewResult } from '@/types';
import type { VocabularyReviewWithWord } from '@/services/vocabularyService';

interface ReviewHistoryProps {
  reviews: VocabularyReviewWithWord[];
  languages: Language[];
}

const RESULT_BADGE: Record<
  ReviewResult,
  { label: string; color: string; bgColor: string }
> = {
  again: { label: 'Again', color: '#B91C1C', bgColor: '#FEE2E2' },
  hard: { label: 'Hard', color: '#B45309', bgColor: '#FEF3C7' },
  good: { label: 'Good', color: '#1D4ED8', bgColor: '#DBEAFE' },
  easy: { label: 'Easy', color: '#15803D', bgColor: '#DCFCE7' },
};

export function ReviewHistory({ reviews, languages }: ReviewHistoryProps) {
  const langById = useMemo(() => {
    const map: Record<string, Language> = {};
    for (const l of languages) map[l.id] = l;
    return map;
  }, [languages]);

  if (reviews.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={History}
          title="No review history yet"
          description="Complete a practice session to see your spaced repetition review history here."
        />
      </Card>
    );
  }

  return (
    <Card padding="none">
      <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-primary-text">
          Recent Reviews ({reviews.length})
        </h2>
      </div>
      <div className="divide-y divide-gray-50">
        {reviews.map((rev) => {
          const vocab = rev.vocabulary;
          const lang = vocab?.language_id ? langById[vocab.language_id] : undefined;
          const langCode = (lang?.code ?? 'en') as LanguageCode;
          const langInfo = lang ? LANGUAGES[langCode] : undefined;
          const isArabic = langCode === 'ar';
          const resultMeta = RESULT_BADGE[rev.result];

          return (
            <div
              key={rev.id}
              className="px-5 py-3.5 flex items-center justify-between gap-4 flex-wrap"
            >
              <div className="flex items-center gap-3 min-w-0">
                {langInfo && (
                  <span className="text-lg flex-shrink-0" title={langInfo.name}>
                    {langInfo.icon}
                  </span>
                )}
                <div className="min-w-0">
                  <p
                    dir={isArabic ? 'rtl' : 'ltr'}
                    className={`text-sm font-semibold text-primary-text truncate ${
                      isArabic ? 'font-arabic text-base' : ''
                    }`}
                  >
                    {vocab?.word ?? 'Deleted word'}
                  </p>
                  {vocab?.meaning && (
                    <p className="text-xs text-primary-text-secondary truncate">
                      {vocab.meaning}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-3 ml-auto">
                <div className="hidden sm:flex items-center gap-1 text-xs text-primary-text-secondary">
                  <span>{formatIntervalLabel(rev.previous_interval)}</span>
                  <ArrowRight className="w-3 h-3" />
                  <span className="font-medium text-primary-text">
                    {formatIntervalLabel(rev.next_interval)}
                  </span>
                </div>

                <Badge color={resultMeta.color} bgColor={resultMeta.bgColor}>
                  {resultMeta.label}
                </Badge>

                <span className="text-xs text-primary-text-secondary min-w-[70px] text-right">
                  {formatDate(rev.review_date, 'MMM d, yyyy')}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
