import { useState, useMemo, type FormEvent } from 'react';
import { Plus, Trash2, Award, Calendar } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { LANGUAGES } from '@/utils/constants';
import { formatDate, todayString } from '@/utils/dates';
import type { Assessment, Language, LanguageCode } from '@/types';
import type { CreateAssessmentInput } from '@/services/analyticsService';

interface AssessmentsSectionProps {
  assessments: Assessment[];
  languages: Language[];
  onCreate: (input: Omit<CreateAssessmentInput, 'user_id'>) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

const PRESET_TYPES = [
  'TOEFL',
  'IELTS',
  'HSK 1',
  'HSK 2',
  'HSK 3',
  'TOPIK',
  'Arabic Self-Assessment',
  'Custom',
];

export function AssessmentsSection({
  assessments,
  languages,
  onCreate,
  onDelete,
}: AssessmentsSectionProps) {
  const [showForm, setShowForm] = useState(false);
  const [languageId, setLanguageId] = useState(languages[0]?.id || '');
  const [assessmentType, setAssessmentType] = useState('TOEFL');
  const [score, setScore] = useState('');
  const [maxScore, setMaxScore] = useState('');
  const [assessmentDate, setAssessmentDate] = useState(todayString());
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [filterLang, setFilterLang] = useState<LanguageCode | 'all'>('all');

  const langById = useMemo(() => {
    const map: Record<string, Language> = {};
    for (const l of languages) map[l.id] = l;
    return map;
  }, [languages]);

  const filtered = useMemo(() => {
    return assessments.filter((a) => {
      if (filterLang === 'all') return true;
      return langById[a.language_id]?.code === filterLang;
    });
  }, [assessments, filterLang, langById]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const numScore = parseFloat(score);
    if (!languageId || !assessmentType.trim() || !Number.isFinite(numScore)) {
      return;
    }
    const numMax = maxScore ? parseFloat(maxScore) : null;

    setSaving(true);
    try {
      await onCreate({
        language_id: languageId || languages[0]?.id,
        assessment_type: assessmentType.trim(),
        score: numScore,
        maximum_score: numMax && Number.isFinite(numMax) ? numMax : null,
        assessment_date: assessmentDate,
        notes: notes.trim() || null,
      });
      setScore('');
      setMaxScore('');
      setNotes('');
      setShowForm(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setFilterLang('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              filterLang === 'all'
                ? 'bg-accent text-white'
                : 'bg-white border border-gray-200 text-primary-text-secondary'
            }`}
          >
            All
          </button>
          {(['en', 'ar', 'zh', 'ko'] as LanguageCode[]).map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => setFilterLang(code)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                filterLang === code
                  ? 'bg-accent text-white'
                  : 'bg-white border border-gray-200 text-primary-text-secondary'
              }`}
            >
              {LANGUAGES[code].icon} {LANGUAGES[code].name}
            </button>
          ))}
        </div>

        <Button size="sm" onClick={() => setShowForm((p) => !p)}>
          <Plus className="w-4 h-4" />
          Record Assessment
        </Button>
      </div>

      {showForm && (
        <Card>
          <form onSubmit={handleSubmit} className="space-y-4">
            <h3 className="text-sm font-semibold text-primary-text">
              New Assessment Record
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-primary-text mb-1">
                  Language
                </label>
                <select
                  value={languageId || languages[0]?.id || ''}
                  onChange={(e) => setLanguageId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white"
                >
                  {languages.map((l) => (
                    <option key={l.id} value={l.id}>
                      {LANGUAGES[l.code]?.icon} {l.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-primary-text mb-1">
                  Assessment Type
                </label>
                <input
                  type="text"
                  list="assessment-types"
                  required
                  value={assessmentType}
                  onChange={(e) => setAssessmentType(e.target.value)}
                  placeholder="e.g., TOEFL, IELTS, HSK 1"
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg"
                />
                <datalist id="assessment-types">
                  {PRESET_TYPES.map((t) => (
                    <option key={t} value={t} />
                  ))}
                </datalist>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-primary-text mb-1">
                  Score <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  step="any"
                  required
                  value={score}
                  onChange={(e) => setScore(e.target.value)}
                  placeholder="e.g., 570 or 7.0"
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-primary-text mb-1">
                  Max Score (optional)
                </label>
                <input
                  type="number"
                  step="any"
                  value={maxScore}
                  onChange={(e) => setMaxScore(e.target.value)}
                  placeholder="e.g., 800 or 9.0"
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-primary-text mb-1">
                  Date
                </label>
                <input
                  type="date"
                  required
                  value={assessmentDate}
                  onChange={(e) => setAssessmentDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-primary-text mb-1">
                Notes
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Section scores, strengths, or areas to improve..."
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg"
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => setShowForm(false)}
              >
                Cancel
              </Button>
              <Button type="submit" size="sm" loading={saving}>
                Save Assessment
              </Button>
            </div>
          </form>
        </Card>
      )}

      {filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={Award}
            title="No assessments recorded"
            description="Record TOEFL, IELTS, HSK, TOPIK, or personal evaluation scores here."
          />
        </Card>
      ) : (
        <Card padding="none">
          <div className="divide-y divide-gray-50">
            {filtered.map((a) => {
              const lang = langById[a.language_id];
              const langInfo = lang ? LANGUAGES[lang.code] : undefined;
              return (
                <div
                  key={a.id}
                  className="px-5 py-4 flex items-center justify-between gap-4 flex-wrap"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      {langInfo && (
                        <Badge color={langInfo.color} bgColor={langInfo.bgColor}>
                          {langInfo.icon} {langInfo.name}
                        </Badge>
                      )}
                      <span className="text-sm font-semibold text-primary-text">
                        {a.assessment_type}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs text-primary-text-secondary">
                        <Calendar className="w-3 h-3" />
                        {formatDate(a.assessment_date, 'MMM d, yyyy')}
                      </span>
                    </div>
                    {a.notes && (
                      <p className="text-xs text-primary-text-secondary">
                        {a.notes}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-4 ml-auto">
                    <div className="text-right">
                      <span className="text-xl font-bold text-primary-text">
                        {a.score}
                      </span>
                      {a.maximum_score && (
                        <span className="text-xs text-primary-text-secondary">
                          {' '}
                          / {a.maximum_score}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      disabled={deletingId === a.id}
                      onClick={async () => {
                        setDeletingId(a.id);
                        try {
                          await onDelete(a.id);
                        } finally {
                          setDeletingId(null);
                        }
                      }}
                      className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                      title="Delete assessment"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
}
