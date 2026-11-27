import { useState, useEffect, useMemo, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  Headphones,
  Mic,
  BookOpen,
  PenTool,
  GraduationCap,
  History,
  Plus,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  ArrowRight,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { LANGUAGES } from '@/utils/constants';
import { getTodayLanguage } from '@/utils/dates';
import { fetchResources } from '@/services/resourceService';
import {
  fetchPracticeSessions,
  createPracticeSession,
  updatePracticeSession,
  deletePracticeSession,
  uploadSpeakingRecording,
} from '@/services/practiceService';
import {
  createVocabulary,
  type CreateVocabularyInput,
} from '@/services/vocabularyService';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { SpeakingRecorder } from '@/components/practice/SpeakingRecorder';
import { PracticeHistory } from '@/components/practice/PracticeHistory';
import { VocabularyModal } from '@/components/vocabulary/VocabularyModal';
import type {
  Language,
  LanguageCode,
  PracticeSession,
  Resource,
  SkillType,
} from '@/types';

type StudioTab = SkillType | 'history';

const SKILL_TABS: { id: StudioTab; label: string; icon: typeof Headphones }[] = [
  { id: 'listening', label: 'Listening', icon: Headphones },
  { id: 'speaking', label: 'Speaking', icon: Mic },
  { id: 'reading', label: 'Reading', icon: BookOpen },
  { id: 'writing', label: 'Writing', icon: PenTool },
  { id: 'grammar', label: 'Grammar', icon: GraduationCap },
  { id: 'history', label: 'History', icon: History },
];

const SPEAKING_PROMPTS: Record<LanguageCode, string[]> = {
  en: [
    'Describe a challenging project you completed and what you learned from it.',
    'Do you think technology brings people closer or isolates them? Explain your view.',
    'Summarize an article or podcast you listened to recently.',
  ],
  ar: [
    'تحدث عن روتينك اليومي وكيف تنظم وقتك لتعلم اللغات.',
    'صف مكاناً زرته وأثر فيك ولماذا تنصح بزيارته.',
    'ما أهمية القراءة اليومية في استعادة المفردات العربية؟',
  ],
  zh: [
    '请介绍一下你的每天生活和学习中文的原因。',
    '你最喜欢什么食物？请用中文描述一下。',
    '周末你通常会做什么？',
  ],
  ko: [
    '오늘 하루 동안 무엇을 했는지 한국어로 이야기해 보세요.',
    '최근에 본 한국 드라마나 들은 노래에 대해 소개해 주세요.',
    '한국어를 배우면서 가장 재미있었던 경험은 무엇인가요?',
  ],
};

const SELF_ASSESSMENT_DIMS = [
  'Fluency',
  'Pronunciation',
  'Vocabulary',
  'Grammar',
  'Confidence',
] as const;

export default function PracticeStudio() {
  const { user } = useAuth();
  const todayLangCode = getTodayLanguage();

  const [languages, setLanguages] = useState<Language[]>([]);
  const [resources, setResources] = useState<Resource[]>([]);
  const [sessions, setSessions] = useState<PracticeSession[]>([]);
  const [selectedLangCode, setSelectedLangCode] =
    useState<LanguageCode>(todayLangCode);
  const [activeTab, setActiveTab] = useState<StudioTab>('listening');

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Shared form fields
  const [title, setTitle] = useState('');
  const [prompt, setPrompt] = useState('');
  const [writtenAnswer, setWrittenAnswer] = useState('');
  const [durationMinutes, setDurationMinutes] = useState('15');
  const [selfRating, setSelfRating] = useState<number>(3);
  const [notes, setNotes] = useState('');

  // Speaking specific
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [speakingDims, setSpeakingDims] = useState<Record<string, number>>({
    Fluency: 3,
    Pronunciation: 3,
    Vocabulary: 3,
    Grammar: 3,
    Confidence: 3,
  });

  // Vocab modal for saving unfamiliar words during Listening / Reading
  const [isVocabModalOpen, setIsVocabModalOpen] = useState(false);

  const userId = user?.id;

  useEffect(() => {
    if (userId) loadData();
  }, [userId]);

  async function loadData() {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const [{ data: langs, error: langErr }, resList, sessionList] =
        await Promise.all([
          supabase.from('languages').select('*').eq('active', true).order('name'),
          fetchResources(user.id),
          fetchPracticeSessions(user.id),
        ]);

      if (langErr) throw new Error(langErr.message);
      setLanguages((langs ?? []) as Language[]);
      setResources(resList);
      setSessions(sessionList);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load Practice Studio.'
      );
    } finally {
      setLoading(false);
    }
  }

  const activeLanguage = useMemo(
    () => languages.find((l) => l.code === selectedLangCode) ?? languages[0],
    [languages, selectedLangCode]
  );

  const langResources = useMemo(() => {
    if (!activeLanguage) return [];
    return resources.filter((r) => r.language_id === activeLanguage.id);
  }, [resources, activeLanguage]);

  const isArabic = selectedLangCode === 'ar';

  const resetForm = () => {
    setTitle('');
    setPrompt('');
    setWrittenAnswer('');
    setDurationMinutes('15');
    setSelfRating(3);
    setNotes('');
    setRecordedBlob(null);
  };

  const handleTabChange = (tab: StudioTab) => {
    setActiveTab(tab);
    resetForm();
    setError(null);
  };

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  const wordCount = useMemo(() => {
    const trimmed = writtenAnswer.trim();
    if (!trimmed) return 0;
    return trimmed.split(/\s+/).length;
  }, [writtenAnswer]);

  const handleSaveSession = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !activeLanguage || activeTab === 'history') return;

    if (!title.trim()) {
      setError('Please enter a title or topic for this practice session.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      let recordingPath: string | null = null;
      let storageWarning: string | null = null;

      if (activeTab === 'speaking' && recordedBlob) {
        const uploadRes = await uploadSpeakingRecording(user.id, recordedBlob);
        recordingPath = uploadRes.path;
        storageWarning = uploadRes.warning;
      }

      let finalRating: number | null = selfRating;
      let finalNotes = notes.trim();

      if (activeTab === 'speaking') {
        const dimValues = Object.values(speakingDims);
        const avg = Math.round(
          dimValues.reduce((a, b) => a + b, 0) / dimValues.length
        );
        finalRating = avg;
        const dimSummary = SELF_ASSESSMENT_DIMS.map(
          (d) => `${d}: ${speakingDims[d]}/5`
        ).join(' · ');
        finalNotes = finalNotes
          ? `${dimSummary}\n\n${finalNotes}`
          : dimSummary;
      }

      const parsedDuration = durationMinutes
        ? parseInt(durationMinutes, 10)
        : null;

      const created = await createPracticeSession({
        user_id: user.id,
        language_id: activeLanguage.id,
        skill_type: activeTab,
        title: title.trim(),
        prompt: prompt.trim() || null,
        written_answer: writtenAnswer.trim() || null,
        recording_path: recordingPath,
        duration_minutes:
          parsedDuration && parsedDuration > 0 ? parsedDuration : null,
        self_rating: finalRating,
        notes: finalNotes || null,
      });

      setSessions((prev) => [created, ...prev]);
      resetForm();
      showToast(
        storageWarning || 'Practice session saved and logged to your progress!'
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to save practice session.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveVocab = async (
    data: Omit<CreateVocabularyInput, 'user_id'>
  ) => {
    if (!user) return;
    await createVocabulary({
      ...data,
      user_id: user.id,
      source: data.source || title.trim() || 'Practice Studio',
    });
    showToast('Word saved to Vocabulary Bank!');
  };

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
          <h1 className="text-2xl font-bold text-primary-text">Practice Studio</h1>
          <p className="text-sm text-primary-text-secondary mt-1">
            Active practice across Listening, Speaking, Reading, Writing, and Grammar.
          </p>
        </div>

        {/* Language Selector */}
        <div className="flex flex-wrap gap-1.5">
          {(['en', 'ar', 'zh', 'ko'] as LanguageCode[]).map((code) => {
            const info = LANGUAGES[code];
            const active = selectedLangCode === code;
            return (
              <button
                key={code}
                type="button"
                onClick={() => setSelectedLangCode(code)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  active
                    ? 'bg-accent text-white'
                    : 'bg-white border border-gray-200 text-primary-text-secondary hover:bg-gray-50'
                }`}
              >
                <span>{info.icon}</span>
                <span>{info.name}</span>
              </button>
            );
          })}
        </div>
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

      {/* Skill Tabs */}
      <div className="flex items-center gap-1 border-b border-gray-200 overflow-x-auto">
        {SKILL_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleTabChange(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                active
                  ? 'border-accent text-accent-hover'
                  : 'border-transparent text-primary-text-secondary hover:text-primary-text'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* History Tab */}
      {activeTab === 'history' ? (
        <PracticeHistory
          sessions={sessions}
          languages={languages}
          onUpdate={async (id, updates) => {
            const updated = await updatePracticeSession(id, updates);
            setSessions((prev) =>
              prev.map((s) => (s.id === updated.id ? updated : s))
            );
            showToast('Practice session updated.');
          }}
          onDelete={async (id) => {
            await deletePracticeSession(id);
            setSessions((prev) => prev.filter((s) => s.id !== id));
          }}
        />
      ) : (
        <form onSubmit={handleSaveSession}>
          <Card className="space-y-5">
            {/* LISTENING WORKSPACE */}
            {activeTab === 'listening' && (
              <>
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <h2 className="text-base font-semibold text-primary-text">
                    Listening Practice
                  </h2>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => setIsVocabModalOpen(true)}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Save Unfamiliar Word
                  </Button>
                </div>

                {langResources.length > 0 && (
                  <div>
                    <label className="block text-xs font-medium text-primary-text-secondary mb-1.5">
                      Quick-fill from your {LANGUAGES[selectedLangCode].name} resources
                    </label>
                    <select
                      value=""
                      onChange={(e) => {
                        const res = langResources.find((r) => r.id === e.target.value);
                        if (res) {
                          setTitle(res.title);
                          if (res.estimated_duration) {
                            setDurationMinutes(String(res.estimated_duration));
                          }
                        }
                      }}
                      className="w-full px-3.5 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-accent"
                    >
                      <option value="">Select a saved resource (optional)...</option>
                      {langResources.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.title} ({r.category})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium text-primary-text mb-1.5">
                      Audio / Video Title <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g., BBC Learning English Podcast Ep. 12"
                      className="w-full px-3.5 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-primary-text mb-1.5">
                      Duration (min)
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={durationMinutes}
                      onChange={(e) => setDurationMinutes(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-primary-text mb-1.5">
                    Comprehension Notes
                  </label>
                  <textarea
                    rows={4}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="What did you understand? What parts were difficult?"
                    className="w-full px-3.5 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                  />
                </div>
              </>
            )}

            {/* SPEAKING WORKSPACE */}
            {activeTab === 'speaking' && (
              <>
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <h2 className="text-base font-semibold text-primary-text">
                    Speaking Studio
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      const prompts = SPEAKING_PROMPTS[selectedLangCode];
                      const random =
                        prompts[Math.floor(Math.random() * prompts.length)];
                      setPrompt(random);
                      if (!title) setTitle('Daily Speaking Practice');
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-accent hover:text-accent-hover"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Load Sample Prompt
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium text-primary-text mb-1.5">
                      Topic Title <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g., Self-introduction / Daily routine"
                      className="w-full px-3.5 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-primary-text mb-1.5">
                      Duration (min)
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={durationMinutes}
                      onChange={(e) => setDurationMinutes(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-primary-text mb-1.5">
                    Speaking Prompt
                  </label>
                  <textarea
                    rows={2}
                    dir={isArabic ? 'rtl' : 'ltr'}
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder="Enter your speaking prompt or question..."
                    className={`w-full px-3.5 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent ${
                      isArabic ? 'font-arabic text-base' : ''
                    }`}
                  />
                </div>

                <SpeakingRecorder
                  onRecordingComplete={(blob, secs) => {
                    setRecordedBlob(blob);
                    if (secs >= 60) {
                      setDurationMinutes(String(Math.ceil(secs / 60)));
                    }
                  }}
                />

                {/* 5 Self-Assessment Dimensions */}
                <div className="space-y-2.5">
                  <label className="block text-sm font-medium text-primary-text">
                    Self-Assessment (1–5)
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
                    {SELF_ASSESSMENT_DIMS.map((dim) => (
                      <div
                        key={dim}
                        className="bg-primary-bg rounded-lg p-2.5 text-center space-y-1.5"
                      >
                        <p className="text-xs font-medium text-primary-text">{dim}</p>
                        <div className="flex justify-center gap-1">
                          {[1, 2, 3, 4, 5].map((val) => (
                            <button
                              key={val}
                              type="button"
                              onClick={() =>
                                setSpeakingDims((prev) => ({ ...prev, [dim]: val }))
                              }
                              className={`w-6 h-6 rounded text-xs font-medium transition-colors ${
                                speakingDims[dim] >= val
                                  ? 'bg-accent text-white'
                                  : 'bg-white text-gray-400 border border-gray-200'
                              }`}
                            >
                              {val}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-primary-text mb-1.5">
                    Speaking Notes & Reflection
                  </label>
                  <textarea
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Words you struggled to recall, pronunciation notes..."
                    className="w-full px-3.5 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                  />
                </div>
              </>
            )}

            {/* READING WORKSPACE */}
            {activeTab === 'reading' && (
              <>
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <h2 className="text-base font-semibold text-primary-text">
                    Reading Practice
                  </h2>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => setIsVocabModalOpen(true)}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Save Unfamiliar Word
                  </Button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium text-primary-text mb-1.5">
                      Passage / Article Title <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g., News article or graded reader chapter"
                      className="w-full px-3.5 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-primary-text mb-1.5">
                      Duration (min)
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={durationMinutes}
                      onChange={(e) => setDurationMinutes(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-primary-text mb-1.5">
                    Reading Passage / Excerpt (optional)
                  </label>
                  <textarea
                    rows={3}
                    dir={isArabic ? 'rtl' : 'ltr'}
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder="Paste a short passage or note the section you read..."
                    className={`w-full px-3.5 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent ${
                      isArabic ? 'font-arabic text-base' : ''
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-primary-text mb-1.5">
                    Your Summary
                  </label>
                  <textarea
                    rows={3}
                    dir={isArabic ? 'rtl' : 'ltr'}
                    value={writtenAnswer}
                    onChange={(e) => setWrittenAnswer(e.target.value)}
                    placeholder="Summarize what you read in your own words..."
                    className={`w-full px-3.5 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent ${
                      isArabic ? 'font-arabic text-base' : ''
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-primary-text mb-1.5">
                    Comprehension Rating (1–5)
                  </label>
                  <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map((val) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setSelfRating(val)}
                        className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                          selfRating === val
                            ? 'bg-accent text-white'
                            : 'bg-gray-100 text-primary-text-secondary hover:bg-gray-200'
                        }`}
                      >
                        {val}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* WRITING WORKSPACE */}
            {activeTab === 'writing' && (
              <>
                <h2 className="text-base font-semibold text-primary-text">
                  Writing Journal & Essays
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium text-primary-text mb-1.5">
                      Exercise Title <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g., TOEFL Independent Essay #4 or Daily Journal"
                      className="w-full px-3.5 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-primary-text mb-1.5">
                      Duration (min)
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={durationMinutes}
                      onChange={(e) => setDurationMinutes(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-primary-text mb-1.5">
                    Writing Prompt (optional)
                  </label>
                  <input
                    type="text"
                    dir={isArabic ? 'rtl' : 'ltr'}
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder="Topic or essay question..."
                    className={`w-full px-3.5 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent ${
                      isArabic ? 'font-arabic text-base' : ''
                    }`}
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-sm font-medium text-primary-text">
                      Your Writing
                    </label>
                    <span className="text-xs text-primary-text-secondary">
                      {wordCount} {wordCount === 1 ? 'word' : 'words'} ·{' '}
                      {writtenAnswer.length} chars
                    </span>
                  </div>
                  <textarea
                    rows={8}
                    dir={isArabic ? 'rtl' : 'ltr'}
                    value={writtenAnswer}
                    onChange={(e) => setWrittenAnswer(e.target.value)}
                    placeholder="Write your sentences, paragraphs, or essay here..."
                    className={`w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent ${
                      isArabic ? 'font-arabic text-base leading-relaxed' : ''
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-primary-text mb-1.5">
                    Personal Feedback & Notes
                  </label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Self-corrections, grammar points to check later..."
                    className="w-full px-3.5 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                  />
                </div>
              </>
            )}

            {/* GRAMMAR WORKSPACE */}
            {activeTab === 'grammar' && (
              <>
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <h2 className="text-base font-semibold text-primary-text">
                    Grammar Notes & Pattern Practice
                  </h2>
                  <Link
                    to="/vocabulary?tab=review"
                    className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:text-accent-hover"
                  >
                    Review Vocabulary
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium text-primary-text mb-1.5">
                      Grammar Topic / Pattern <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g., Nahwu: Mubtada & Khabar / Korean -고 싶다"
                      className="w-full px-3.5 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-primary-text mb-1.5">
                      Duration (min)
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={durationMinutes}
                      onChange={(e) => setDurationMinutes(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-primary-text mb-1.5">
                    Rule / Pattern Structure
                  </label>
                  <textarea
                    rows={2}
                    dir={isArabic ? 'rtl' : 'ltr'}
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder="Explain the grammar rule or sentence pattern..."
                    className={`w-full px-3.5 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent ${
                      isArabic ? 'font-arabic text-base' : ''
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-primary-text mb-1.5">
                    Practice Sentences & Exercises
                  </label>
                  <textarea
                    rows={5}
                    dir={isArabic ? 'rtl' : 'ltr'}
                    value={writtenAnswer}
                    onChange={(e) => setWrittenAnswer(e.target.value)}
                    placeholder="Write example sentences using this grammar pattern..."
                    className={`w-full px-3.5 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent ${
                      isArabic ? 'font-arabic text-base' : ''
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-primary-text mb-1.5">
                    Notes
                  </label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Exceptions, reminders, or source reference..."
                    className="w-full px-3.5 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                  />
                </div>
              </>
            )}

            <div className="flex justify-end pt-3 border-t border-gray-100">
              <Button type="submit" loading={submitting} size="lg">
                <CheckCircle2 className="w-4 h-4" />
                Save Practice Session
              </Button>
            </div>
          </Card>
        </form>
      )}

      {/* Quick Save Vocabulary Modal */}
      <VocabularyModal
        isOpen={isVocabModalOpen}
        onClose={() => setIsVocabModalOpen(false)}
        onSave={handleSaveVocab}
        languages={languages}
        defaultLanguageId={activeLanguage?.id}
      />
    </div>
  );
}
