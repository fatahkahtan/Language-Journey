import { useState, useMemo } from 'react';
import {
  RotateCcw,
  Shuffle,
  CheckCircle2,
  XCircle,
  Eye,
  BookOpen,
  Sparkles,
  ArrowRight,
  Layers,
  ListChecks,
  Keyboard,
  FileText,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { LANGUAGES } from '@/utils/constants';
import { todayString } from '@/utils/dates';
import { calculateNextReview, formatIntervalLabel } from '@/utils/srs';
import type { Language, LanguageCode, ReviewResult, Vocabulary } from '@/types';

type PracticeMode =
  | 'word_to_meaning'
  | 'meaning_to_word'
  | 'multiple_choice'
  | 'fill_blank'
  | 'sentence_completion';

interface PracticeModesProps {
  vocabulary: Vocabulary[];
  languages: Language[];
  selectedLanguageCode: LanguageCode | 'all';
  onLanguageFilterChange: (code: LanguageCode | 'all') => void;
  onRecordReview: (vocab: Vocabulary, result: ReviewResult) => Promise<void>;
}

const MODES: { id: PracticeMode; label: string; icon: typeof Layers; desc: string }[] = [
  {
    id: 'word_to_meaning',
    label: 'Word → Meaning',
    icon: Layers,
    desc: 'See word, recall meaning',
  },
  {
    id: 'meaning_to_word',
    label: 'Meaning → Word',
    icon: RotateCcw,
    desc: 'See meaning, recall word',
  },
  {
    id: 'multiple_choice',
    label: 'Multiple Choice',
    icon: ListChecks,
    desc: 'Pick the right meaning',
  },
  {
    id: 'fill_blank',
    label: 'Fill in the Blank',
    icon: Keyboard,
    desc: 'Type the word from meaning',
  },
  {
    id: 'sentence_completion',
    label: 'Sentence Completion',
    icon: FileText,
    desc: 'Complete the example sentence',
  },
];

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function PracticeModes({
  vocabulary,
  languages,
  selectedLanguageCode,
  onLanguageFilterChange,
  onRecordReview,
}: PracticeModesProps) {
  const [mode, setMode] = useState<PracticeMode>('word_to_meaning');
  const [scope, setScope] = useState<'due' | 'all'>('due');
  const [randomize, setRandomize] = useState(true);

  // Active session state
  const [sessionDeck, setSessionDeck] = useState<Vocabulary[] | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [userAnswer, setUserAnswer] = useState('');
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [checkedAnswer, setCheckedAnswer] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [sessionStats, setSessionStats] = useState<Record<ReviewResult, number>>({
    again: 0,
    hard: 0,
    good: 0,
    easy: 0,
  });

  const todayStr = todayString();

  const langById = useMemo(() => {
    const map: Record<string, Language> = {};
    for (const l of languages) map[l.id] = l;
    return map;
  }, [languages]);

  const availablePool = useMemo(() => {
    return vocabulary.filter((v) => {
      const lang = langById[v.language_id];
      if (selectedLanguageCode !== 'all' && lang?.code !== selectedLanguageCode) {
        return false;
      }
      if (scope === 'due') {
        const isDue =
          v.mastery_status !== 'mastered' &&
          (!v.next_review_at || v.next_review_at <= todayStr);
        if (!isDue) return false;
      }
      if (mode === 'sentence_completion') {
        if (!v.example_sentence || !v.example_sentence.trim()) return false;
      }
      return true;
    });
  }, [vocabulary, langById, selectedLanguageCode, scope, mode, todayStr]);

  const startSession = () => {
    const deck = randomize ? shuffleArray(availablePool) : [...availablePool];
    setSessionDeck(deck);
    setCurrentIndex(0);
    resetCardState();
    setSessionStats({ again: 0, hard: 0, good: 0, easy: 0 });
  };

  const resetCardState = () => {
    setIsFlipped(false);
    setUserAnswer('');
    setSelectedChoice(null);
    setCheckedAnswer(false);
  };

  const endSession = () => {
    setSessionDeck(null);
    resetCardState();
  };

  const currentCard =
    sessionDeck && currentIndex < sessionDeck.length ? sessionDeck[currentIndex] : null;

  // Generate 4 multiple choice options for currentCard
  const multipleChoiceOptions = useMemo(() => {
    if (!currentCard || mode !== 'multiple_choice') return [];
    const sameLangOthers = vocabulary.filter(
      (v) => v.id !== currentCard.id && v.language_id === currentCard.language_id
    );
    const fallbackOthers = vocabulary.filter((v) => v.id !== currentCard.id);
    const distractorSource = sameLangOthers.length >= 3 ? sameLangOthers : fallbackOthers;
    const distractors = shuffleArray(distractorSource).slice(0, 3);
    return shuffleArray([currentCard, ...distractors]);
  }, [currentCard, mode, vocabulary]);

  const handleRate = async (result: ReviewResult) => {
    if (!currentCard || submitting) return;
    setSubmitting(true);
    try {
      await onRecordReview(currentCard, result);
      setSessionStats((prev) => ({ ...prev, [result]: prev[result] + 1 }));
      setCurrentIndex((prev) => prev + 1);
      resetCardState();
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheckTypedAnswer = () => {
    setCheckedAnswer(true);
    setIsFlipped(true);
  };

  const isTypedCorrect = useMemo(() => {
    if (!currentCard || !checkedAnswer) return false;
    return (
      userAnswer.trim().toLowerCase() === currentCard.word.trim().toLowerCase()
    );
  }, [currentCard, checkedAnswer, userAnswer]);

  const maskedSentence = useMemo(() => {
    if (!currentCard?.example_sentence) return '';
    const escaped = currentCard.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'gi');
    if (regex.test(currentCard.example_sentence)) {
      return currentCard.example_sentence.replace(regex, '_____');
    }
    return currentCard.example_sentence;
  }, [currentCard]);

  // ------------------------------------------------------------------
  // 1. Setup Screen (when no active session)
  // ------------------------------------------------------------------
  if (!sessionDeck) {
    return (
      <div className="space-y-6">
        <Card className="space-y-5">
          <div>
            <h2 className="text-base font-semibold text-primary-text mb-1">
              Configure Practice Session
            </h2>
            <p className="text-xs text-primary-text-secondary">
              Choose a language, practice mode, and review scope.
            </p>
          </div>

          {/* Language Filter */}
          <div>
            <label className="block text-xs font-medium text-primary-text-secondary uppercase tracking-wide mb-2">
              Language
            </label>
            <div className="flex flex-wrap gap-2">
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
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => onLanguageFilterChange(code)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      selectedLanguageCode === code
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
          </div>

          {/* Practice Mode */}
          <div>
            <label className="block text-xs font-medium text-primary-text-secondary uppercase tracking-wide mb-2">
              Practice Mode
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {MODES.map((m) => {
                const Icon = m.icon;
                const active = mode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMode(m.id)}
                    className={`flex items-start gap-3 p-3 rounded-xl border text-left transition-colors ${
                      active
                        ? 'border-accent bg-accent-light/60'
                        : 'border-gray-200 bg-white hover:bg-gray-50'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 mt-0.5 flex-shrink-0 ${
                        active ? 'text-accent' : 'text-primary-text-secondary'
                      }`}
                    />
                    <div>
                      <p
                        className={`text-sm font-medium ${
                          active ? 'text-accent-hover' : 'text-primary-text'
                        }`}
                      >
                        {m.label}
                      </p>
                      <p className="text-xs text-primary-text-secondary">{m.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Scope & Randomize */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-gray-100">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setScope('due')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  scope === 'due'
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-gray-100 text-primary-text-secondary hover:bg-gray-200'
                }`}
              >
                Due for Review
              </button>
              <button
                type="button"
                onClick={() => setScope('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  scope === 'all'
                    ? 'bg-accent-light text-accent-hover'
                    : 'bg-gray-100 text-primary-text-secondary hover:bg-gray-200'
                }`}
              >
                All Words
              </button>
            </div>

            <button
              type="button"
              onClick={() => setRandomize((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                randomize
                  ? 'bg-accent-light text-accent-hover'
                  : 'bg-gray-100 text-primary-text-secondary'
              }`}
            >
              <Shuffle className="w-3.5 h-3.5" />
              Randomize: {randomize ? 'On' : 'Off'}
            </button>
          </div>

          {/* Start Action */}
          <div className="flex items-center justify-between pt-2">
            <span className="text-sm text-primary-text-secondary">
              <strong className="text-primary-text">{availablePool.length}</strong>{' '}
              {availablePool.length === 1 ? 'card' : 'cards'} ready
            </span>
            <Button
              onClick={startSession}
              disabled={availablePool.length === 0}
              size="lg"
            >
              Start Practice
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </Card>

        {availablePool.length === 0 && (
          <Card>
            <EmptyState
              icon={BookOpen}
              title={
                scope === 'due'
                  ? 'No cards due for review right now'
                  : 'No matching vocabulary cards'
              }
              description={
                mode === 'sentence_completion'
                  ? 'Add example sentences to your words to use Sentence Completion mode, or switch to All Words.'
                  : scope === 'due'
                  ? 'Switch to "All Words" above to practice ahead, or add new vocabulary.'
                  : 'Add words in the Word Bank tab first.'
              }
              action={
                scope === 'due' ? (
                  <Button variant="secondary" onClick={() => setScope('all')}>
                    Practice All Words Instead
                  </Button>
                ) : undefined
              }
            />
          </Card>
        )}
      </div>
    );
  }

  // ------------------------------------------------------------------
  // 2. Session Summary Screen
  // ------------------------------------------------------------------
  if (!currentCard) {
    const totalReviewed =
      sessionStats.again +
      sessionStats.hard +
      sessionStats.good +
      sessionStats.easy;

    return (
      <Card className="max-w-lg mx-auto text-center py-8 space-y-6">
        <div className="w-14 h-14 bg-accent-light rounded-full flex items-center justify-center mx-auto">
          <Sparkles className="w-7 h-7 text-accent" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-primary-text">Session Complete!</h2>
          <p className="text-sm text-primary-text-secondary mt-1">
            You reviewed {totalReviewed} {totalReviewed === 1 ? 'word' : 'words'}.
          </p>
        </div>

        <div className="grid grid-cols-4 gap-2 text-center">
          <div className="p-3 rounded-lg bg-red-50">
            <p className="text-lg font-bold text-red-600">{sessionStats.again}</p>
            <p className="text-xs text-red-700">Again</p>
          </div>
          <div className="p-3 rounded-lg bg-amber-50">
            <p className="text-lg font-bold text-amber-600">{sessionStats.hard}</p>
            <p className="text-xs text-amber-700">Hard</p>
          </div>
          <div className="p-3 rounded-lg bg-blue-50">
            <p className="text-lg font-bold text-blue-600">{sessionStats.good}</p>
            <p className="text-xs text-blue-700">Good</p>
          </div>
          <div className="p-3 rounded-lg bg-green-50">
            <p className="text-lg font-bold text-green-600">{sessionStats.easy}</p>
            <p className="text-xs text-green-700">Easy</p>
          </div>
        </div>

        <div className="flex items-center justify-center gap-3">
          <Button variant="secondary" onClick={endSession}>
            Back to Setup
          </Button>
          {availablePool.length > 0 && (
            <Button onClick={startSession}>Practice Again</Button>
          )}
        </div>
      </Card>
    );
  }

  // ------------------------------------------------------------------
  // 3. Active Card View
  // ------------------------------------------------------------------
  const cardLang = langById[currentCard.language_id];
  const cardLangCode = (cardLang?.code ?? 'en') as LanguageCode;
  const cardLangInfo = LANGUAGES[cardLangCode];
  const isArabic = cardLangCode === 'ar';

  const againPreview = formatIntervalLabel(
    calculateNextReview(currentCard.review_interval, 'again').nextInterval
  );
  const hardPreview = formatIntervalLabel(
    calculateNextReview(currentCard.review_interval, 'hard').nextInterval
  );
  const goodPreview = formatIntervalLabel(
    calculateNextReview(currentCard.review_interval, 'good').nextInterval
  );
  const easyPreview = formatIntervalLabel(
    calculateNextReview(currentCard.review_interval, 'easy').nextInterval
  );

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      {/* Progress Header */}
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={endSession}
          className="text-xs font-medium text-primary-text-secondary hover:text-primary-text"
        >
          ← End Session
        </button>
        <div className="flex-1 max-w-xs">
          <ProgressBar
            value={currentIndex + 1}
            max={sessionDeck.length}
            size="sm"
          />
        </div>
        <span className="text-xs font-medium text-primary-text-secondary">
          {currentIndex + 1} / {sessionDeck.length}
        </span>
      </div>

      {/* Main Flashcard / Practice Card */}
      <Card padding="lg" className="space-y-6">
        <div className="flex items-center justify-between">
          {cardLangInfo && (
            <Badge color={cardLangInfo.color} bgColor={cardLangInfo.bgColor}>
              {cardLangInfo.icon} {cardLangInfo.name}
            </Badge>
          )}
          <span className="text-xs text-primary-text-secondary">
            {MODES.find((m) => m.id === mode)?.label}
          </span>
        </div>

        {/* Mode 1 & 2: Flashcards */}
        {(mode === 'word_to_meaning' || mode === 'meaning_to_word') && (
          <div className="py-6 text-center space-y-4">
            {mode === 'word_to_meaning' ? (
              <>
                <h3
                  dir={isArabic ? 'rtl' : 'ltr'}
                  className={`text-3xl sm:text-4xl font-bold text-primary-text ${
                    isArabic ? 'font-arabic' : ''
                  }`}
                >
                  {currentCard.word}
                </h3>
                {currentCard.pronunciation && (
                  <p className="text-sm text-primary-text-secondary font-mono">
                    {currentCard.pronunciation}
                  </p>
                )}
              </>
            ) : (
              <h3 className="text-2xl sm:text-3xl font-bold text-primary-text">
                {currentCard.meaning}
              </h3>
            )}

            {!isFlipped ? (
              <div className="pt-4">
                <Button variant="secondary" onClick={() => setIsFlipped(true)}>
                  <Eye className="w-4 h-4" />
                  Show Answer
                </Button>
              </div>
            ) : (
              <div className="pt-4 border-t border-gray-100 space-y-3 text-center">
                {mode === 'word_to_meaning' ? (
                  <p className="text-xl font-semibold text-accent-hover">
                    {currentCard.meaning}
                  </p>
                ) : (
                  <>
                    <p
                      dir={isArabic ? 'rtl' : 'ltr'}
                      className={`text-2xl font-bold text-accent-hover ${
                        isArabic ? 'font-arabic' : ''
                      }`}
                    >
                      {currentCard.word}
                    </p>
                    {currentCard.pronunciation && (
                      <p className="text-sm text-primary-text-secondary font-mono">
                        {currentCard.pronunciation}
                      </p>
                    )}
                  </>
                )}

                {currentCard.example_sentence && (
                  <div className="bg-primary-bg rounded-lg p-3 text-sm max-w-md mx-auto">
                    <p
                      dir={isArabic ? 'rtl' : 'ltr'}
                      className={`text-primary-text ${
                        isArabic ? 'font-arabic text-base' : ''
                      }`}
                    >
                      {currentCard.example_sentence}
                    </p>
                    {currentCard.example_translation && (
                      <p className="text-xs text-primary-text-secondary mt-1">
                        {currentCard.example_translation}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Mode 3: Multiple Choice */}
        {mode === 'multiple_choice' && (
          <div className="space-y-5">
            <div className="text-center py-2">
              <h3
                dir={isArabic ? 'rtl' : 'ltr'}
                className={`text-3xl font-bold text-primary-text ${
                  isArabic ? 'font-arabic' : ''
                }`}
              >
                {currentCard.word}
              </h3>
              {currentCard.pronunciation && (
                <p className="text-sm text-primary-text-secondary font-mono mt-1">
                  {currentCard.pronunciation}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {multipleChoiceOptions.map((option) => {
                const isSelected = selectedChoice === option.id;
                const isCorrect = option.id === currentCard.id;
                let btnStyle =
                  'border-gray-200 bg-white hover:bg-gray-50 text-primary-text';
                if (selectedChoice) {
                  if (isCorrect) {
                    btnStyle = 'border-green-500 bg-green-50 text-green-800';
                  } else if (isSelected && !isCorrect) {
                    btnStyle = 'border-red-400 bg-red-50 text-red-700';
                  } else {
                    btnStyle = 'border-gray-100 bg-gray-50 text-gray-400';
                  }
                }

                return (
                  <button
                    key={option.id}
                    type="button"
                    disabled={!!selectedChoice}
                    onClick={() => {
                      setSelectedChoice(option.id);
                      setIsFlipped(true);
                    }}
                    className={`p-3.5 rounded-xl border text-sm font-medium text-left transition-colors flex items-center justify-between gap-2 ${btnStyle}`}
                  >
                    <span>{option.meaning}</span>
                    {selectedChoice && isCorrect && (
                      <CheckCircle2 className="w-4 h-4 text-green-600 flex-shrink-0" />
                    )}
                    {selectedChoice && isSelected && !isCorrect && (
                      <XCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Mode 4 & 5: Fill in the Blank / Example Sentence Completion */}
        {(mode === 'fill_blank' || mode === 'sentence_completion') && (
          <div className="space-y-4">
            <div className="text-center space-y-2 py-2">
              {mode === 'sentence_completion' ? (
                <>
                  <p
                    dir={isArabic ? 'rtl' : 'ltr'}
                    className={`text-xl font-medium text-primary-text ${
                      isArabic ? 'font-arabic text-2xl' : ''
                    }`}
                  >
                    {maskedSentence}
                  </p>
                  {currentCard.example_translation && (
                    <p className="text-xs text-primary-text-secondary">
                      {currentCard.example_translation}
                    </p>
                  )}
                  <p className="text-xs text-accent-hover font-medium">
                    Hint: {currentCard.meaning}
                  </p>
                </>
              ) : (
                <>
                  <h3 className="text-2xl font-bold text-primary-text">
                    {currentCard.meaning}
                  </h3>
                  {currentCard.pronunciation && (
                    <p className="text-xs text-primary-text-secondary font-mono">
                      Pronunciation: {currentCard.pronunciation}
                    </p>
                  )}
                </>
              )}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                dir={isArabic ? 'rtl' : 'ltr'}
                disabled={checkedAnswer}
                value={userAnswer}
                onChange={(e) => setUserAnswer(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !checkedAnswer && userAnswer.trim()) {
                    handleCheckTypedAnswer();
                  }
                }}
                placeholder="Type your answer..."
                className={`flex-1 px-4 py-2.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent ${
                  isArabic ? 'font-arabic text-base' : ''
                }`}
              />
              {!checkedAnswer && (
                <Button
                  onClick={handleCheckTypedAnswer}
                  disabled={!userAnswer.trim()}
                >
                  Check
                </Button>
              )}
            </div>

            {checkedAnswer && (
              <div
                className={`p-3.5 rounded-xl border flex items-center justify-between ${
                  isTypedCorrect
                    ? 'bg-green-50 border-green-200 text-green-800'
                    : 'bg-red-50 border-red-200 text-red-800'
                }`}
              >
                <div className="flex items-center gap-2">
                  {isTypedCorrect ? (
                    <CheckCircle2 className="w-5 h-5 text-green-600" />
                  ) : (
                    <XCircle className="w-5 h-5 text-red-500" />
                  )}
                  <div>
                    <p className="text-sm font-medium">
                      {isTypedCorrect ? 'Correct!' : 'Not quite'}
                    </p>
                    {!isTypedCorrect && (
                      <p className="text-xs mt-0.5">
                        Answer:{' '}
                        <strong
                          dir={isArabic ? 'rtl' : 'ltr'}
                          className={isArabic ? 'font-arabic text-sm' : ''}
                        >
                          {currentCard.word}
                        </strong>
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* SRS Rating Buttons */}
        {isFlipped && (
          <div className="pt-4 border-t border-gray-100 space-y-2">
            <p className="text-xs text-center text-primary-text-secondary">
              How well did you remember this word?
            </p>
            <div className="grid grid-cols-4 gap-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleRate('again')}
                className="flex flex-col items-center py-2.5 px-2 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 transition-colors disabled:opacity-50"
              >
                <span className="text-xs font-semibold">Again</span>
                <span className="text-[10px] opacity-80">{againPreview}</span>
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleRate('hard')}
                className="flex flex-col items-center py-2.5 px-2 rounded-xl border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-700 transition-colors disabled:opacity-50"
              >
                <span className="text-xs font-semibold">Hard</span>
                <span className="text-[10px] opacity-80">{hardPreview}</span>
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleRate('good')}
                className="flex flex-col items-center py-2.5 px-2 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 transition-colors disabled:opacity-50"
              >
                <span className="text-xs font-semibold">Good</span>
                <span className="text-[10px] opacity-80">{goodPreview}</span>
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleRate('easy')}
                className="flex flex-col items-center py-2.5 px-2 rounded-xl border border-green-200 bg-green-50 hover:bg-green-100 text-green-700 transition-colors disabled:opacity-50"
              >
                <span className="text-xs font-semibold">Easy</span>
                <span className="text-[10px] opacity-80">{easyPreview}</span>
              </button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
