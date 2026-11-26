import { useState, useMemo } from 'react';
import {
  Headphones,
  Mic,
  BookOpen,
  PenTool,
  GraduationCap,
  Trash2,
  Edit2,
  Star,
  Clock,
  Volume2,
  Check,
  X,
  History,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { LANGUAGES } from '@/utils/constants';
import { formatDate, formatDuration } from '@/utils/dates';
import { getRecordingSignedUrl } from '@/services/practiceService';
import type { Language, LanguageCode, PracticeSession, SkillType } from '@/types';

interface PracticeHistoryProps {
  sessions: PracticeSession[];
  languages: Language[];
  onUpdate: (
    id: string,
    updates: { title?: string; written_answer?: string | null; notes?: string | null }
  ) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

const SKILL_META: Record<
  SkillType,
  { label: string; icon: typeof Headphones; color: string; bgColor: string }
> = {
  listening: {
    label: 'Listening',
    icon: Headphones,
    color: '#2563EB',
    bgColor: '#EFF6FF',
  },
  speaking: {
    label: 'Speaking',
    icon: Mic,
    color: '#7C3AED',
    bgColor: '#F5F3FF',
  },
  reading: {
    label: 'Reading',
    icon: BookOpen,
    color: '#0D9488',
    bgColor: '#F0FDFA',
  },
  writing: {
    label: 'Writing',
    icon: PenTool,
    color: '#D97706',
    bgColor: '#FFFBEB',
  },
  grammar: {
    label: 'Grammar',
    icon: GraduationCap,
    color: '#15803D',
    bgColor: '#F0FDF4',
  },
};

export function PracticeHistory({
  sessions,
  languages,
  onUpdate,
  onDelete,
}: PracticeHistoryProps) {
  const [skillFilter, setSkillFilter] = useState<SkillType | 'all'>('all');
  const [langFilter, setLangFilter] = useState<LanguageCode | 'all'>('all');
  const [audioUrls, setAudioUrls] = useState<Record<string, string>>({});
  const [loadingAudioId, setLoadingAudioId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editAnswer, setEditAnswer] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [savingId, setSavingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const langById = useMemo(() => {
    const map: Record<string, Language> = {};
    for (const l of languages) map[l.id] = l;
    return map;
  }, [languages]);

  const filtered = useMemo(() => {
    return sessions.filter((s) => {
      const lang = langById[s.language_id];
      if (langFilter !== 'all' && lang?.code !== langFilter) return false;
      if (skillFilter !== 'all' && s.skill_type !== skillFilter) return false;
      return true;
    });
  }, [sessions, langById, langFilter, skillFilter]);

  const handleLoadAudio = async (session: PracticeSession) => {
    if (!session.recording_path || audioUrls[session.id]) return;
    setLoadingAudioId(session.id);
    try {
      const url = await getRecordingSignedUrl(session.recording_path);
      if (url) {
        setAudioUrls((prev) => ({ ...prev, [session.id]: url }));
      }
    } finally {
      setLoadingAudioId(null);
    }
  };

  const startEdit = (session: PracticeSession) => {
    setEditingId(session.id);
    setEditTitle(session.title);
    setEditAnswer(session.written_answer ?? '');
    setEditNotes(session.notes ?? '');
  };

  const saveEdit = async (id: string) => {
    setSavingId(id);
    try {
      await onUpdate(id, {
        title: editTitle,
        written_answer: editAnswer || null,
        notes: editNotes || null,
      });
      setEditingId(null);
    } finally {
      setSavingId(null);
    }
  };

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
      {/* Filters */}
      <Card padding="sm" className="flex flex-wrap items-center gap-3">
        <select
          value={langFilter}
          onChange={(e) => setLangFilter(e.target.value as LanguageCode | 'all')}
          className="px-3 py-1.5 text-xs border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-accent"
        >
          <option value="all">All Languages</option>
          {(['en', 'ar', 'zh', 'ko'] as LanguageCode[]).map((code) => (
            <option key={code} value={code}>
              {LANGUAGES[code].icon} {LANGUAGES[code].name}
            </option>
          ))}
        </select>

        <select
          value={skillFilter}
          onChange={(e) => setSkillFilter(e.target.value as SkillType | 'all')}
          className="px-3 py-1.5 text-xs border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-accent"
        >
          <option value="all">All Skills</option>
          {(Object.keys(SKILL_META) as SkillType[]).map((sk) => (
            <option key={sk} value={sk}>
              {SKILL_META[sk].label}
            </option>
          ))}
        </select>

        <span className="text-xs text-primary-text-secondary ml-auto">
          {filtered.length} {filtered.length === 1 ? 'session' : 'sessions'}
        </span>
      </Card>

      {filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={History}
            title="No practice sessions yet"
            description="Complete a Listening, Speaking, Reading, Writing, or Grammar exercise to see it here."
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((session) => {
            const lang = langById[session.language_id];
            const langCode = (lang?.code ?? 'en') as LanguageCode;
            const langInfo = LANGUAGES[langCode];
            const isArabic = langCode === 'ar';
            const skillMeta = SKILL_META[session.skill_type];
            const SkillIcon = skillMeta.icon;
            const isEditing = editingId === session.id;

            return (
              <Card key={session.id} className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center flex-wrap gap-1.5">
                    {langInfo && (
                      <Badge color={langInfo.color} bgColor={langInfo.bgColor}>
                        {langInfo.icon} {langInfo.name}
                      </Badge>
                    )}
                    <Badge color={skillMeta.color} bgColor={skillMeta.bgColor}>
                      <SkillIcon className="w-3 h-3 mr-1" />
                      {skillMeta.label}
                    </Badge>
                    {session.duration_minutes && (
                      <span className="inline-flex items-center gap-1 text-xs text-primary-text-secondary">
                        <Clock className="w-3 h-3" />
                        {formatDuration(session.duration_minutes)}
                      </span>
                    )}
                    {session.self_rating && (
                      <span className="inline-flex items-center gap-1 text-xs text-amber-600 font-medium">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        {session.self_rating}/5
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <span className="text-xs text-primary-text-secondary mr-2">
                      {formatDate(session.practice_date, 'MMM d, yyyy')}
                    </span>
                    {!isEditing && (
                      <button
                        type="button"
                        onClick={() => startEdit(session)}
                        className="p-1.5 text-gray-400 hover:text-accent hover:bg-accent-light rounded-lg transition-colors"
                        title="Edit"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={deletingId === session.id}
                      onClick={() => handleDelete(session.id)}
                      className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {isEditing ? (
                  <div className="space-y-3 pt-1">
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="w-full px-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                    />
                    <textarea
                      rows={4}
                      dir={isArabic ? 'rtl' : 'ltr'}
                      value={editAnswer}
                      onChange={(e) => setEditAnswer(e.target.value)}
                      placeholder="Written content..."
                      className={`w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent ${
                        isArabic ? 'font-arabic text-base' : ''
                      }`}
                    />
                    <textarea
                      rows={2}
                      value={editNotes}
                      onChange={(e) => setEditNotes(e.target.value)}
                      placeholder="Notes..."
                      className="w-full px-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                    />
                    <div className="flex justify-end gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() => setEditingId(null)}
                      >
                        <X className="w-3.5 h-3.5" />
                        Cancel
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        loading={savingId === session.id}
                        onClick={() => saveEdit(session.id)}
                      >
                        <Check className="w-3.5 h-3.5" />
                        Save
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <h3 className="text-sm font-semibold text-primary-text">
                      {session.title}
                    </h3>

                    {session.prompt && (
                      <p className="text-xs text-primary-text-secondary bg-primary-bg px-3 py-2 rounded-lg">
                        <strong>Prompt:</strong> {session.prompt}
                      </p>
                    )}

                    {session.written_answer && (
                      <p
                        dir={isArabic ? 'rtl' : 'ltr'}
                        className={`text-sm text-primary-text whitespace-pre-wrap bg-gray-50 px-3 py-2.5 rounded-lg ${
                          isArabic ? 'font-arabic text-base' : ''
                        }`}
                      >
                        {session.written_answer}
                      </p>
                    )}

                    {session.recording_path && (
                      <div>
                        {audioUrls[session.id] ? (
                          <audio
                            controls
                            src={audioUrls[session.id]}
                            className="w-full h-9"
                          />
                        ) : (
                          <Button
                            type="button"
                            size="sm"
                            variant="secondary"
                            loading={loadingAudioId === session.id}
                            onClick={() => handleLoadAudio(session)}
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                            Load Audio Recording
                          </Button>
                        )}
                      </div>
                    )}

                    {session.notes && (
                      <p className="text-xs text-primary-text-secondary whitespace-pre-wrap">
                        <strong>Notes:</strong> {session.notes}
                      </p>
                    )}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
