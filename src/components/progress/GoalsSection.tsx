import { useState, useMemo, type FormEvent } from 'react';
import { Plus, Trash2, Target, CheckCircle2, Calendar } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { EmptyState } from '@/components/ui/EmptyState';
import { LANGUAGES } from '@/utils/constants';
import { formatDate } from '@/utils/dates';
import type { Goal, GoalStatus, Language } from '@/types';
import type { CreateGoalInput } from '@/services/analyticsService';

interface GoalsSectionProps {
  goals: Goal[];
  languages: Language[];
  onCreate: (input: Omit<CreateGoalInput, 'user_id'>) => Promise<void>;
  onUpdate: (
    id: string,
    updates: { current_value?: number; status?: GoalStatus }
  ) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export function GoalsSection({
  goals,
  languages,
  onCreate,
  onUpdate,
  onDelete,
}: GoalsSectionProps) {
  const [showForm, setShowForm] = useState(false);
  const [languageId, setLanguageId] = useState(languages[0]?.id || '');
  const [title, setTitle] = useState('');
  const [goalType, setGoalType] = useState('vocabulary');
  const [targetValue, setTargetValue] = useState('100');
  const [currentValue, setCurrentValue] = useState('0');
  const [deadline, setDeadline] = useState('');
  const [saving, setSaving] = useState(false);

  const langById = useMemo(() => {
    const map: Record<string, Language> = {};
    for (const l of languages) map[l.id] = l;
    return map;
  }, [languages]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const target = parseFloat(targetValue);
    const current = parseFloat(currentValue) || 0;
    if (!title.trim() || !Number.isFinite(target) || target <= 0) return;

    setSaving(true);
    try {
      await onCreate({
        language_id: languageId || languages[0]?.id,
        title: title.trim(),
        goal_type: goalType,
        target_value: target,
        current_value: current,
        deadline: deadline || null,
      });
      setTitle('');
      setTargetValue('100');
      setCurrentValue('0');
      setDeadline('');
      setShowForm(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs text-primary-text-secondary">
          Track personal milestones across your four languages.
        </p>
        <Button size="sm" onClick={() => setShowForm((p) => !p)}>
          <Plus className="w-4 h-4" />
          New Goal
        </Button>
      </div>

      {showForm && (
        <Card>
          <form onSubmit={handleSubmit} className="space-y-4">
            <h3 className="text-sm font-semibold text-primary-text">
              Create Learning Goal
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
                  Goal Type
                </label>
                <select
                  value={goalType}
                  onChange={(e) => setGoalType(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white"
                >
                  <option value="vocabulary">Vocabulary Count</option>
                  <option value="study_time">Study Minutes</option>
                  <option value="exam">Exam Score</option>
                  <option value="milestone">Milestone</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-primary-text mb-1">
                Goal Title <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Master 150 HSK 1 words"
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-primary-text mb-1">
                  Target Value <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  value={targetValue}
                  onChange={(e) => setTargetValue(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-primary-text mb-1">
                  Current Value
                </label>
                <input
                  type="number"
                  min={0}
                  value={currentValue}
                  onChange={(e) => setCurrentValue(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-primary-text mb-1">
                  Deadline (optional)
                </label>
                <input
                  type="date"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg"
                />
              </div>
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
                Create Goal
              </Button>
            </div>
          </form>
        </Card>
      )}

      {goals.length === 0 ? (
        <Card>
          <EmptyState
            icon={Target}
            title="No learning goals yet"
            description="Set clear targets for vocabulary, study hours, or exam milestones."
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {goals.map((goal) => {
            const lang = langById[goal.language_id];
            const langInfo = lang ? LANGUAGES[lang.code] : undefined;
            const isCompleted = goal.status === 'completed';

            return (
              <Card key={goal.id} className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center flex-wrap gap-1.5">
                    {langInfo && (
                      <Badge color={langInfo.color} bgColor={langInfo.bgColor}>
                        {langInfo.icon} {langInfo.name}
                      </Badge>
                    )}
                    <Badge
                      color={isCompleted ? '#15803D' : '#475569'}
                      bgColor={isCompleted ? '#DCFCE7' : '#F1F5F9'}
                    >
                      {isCompleted ? 'Completed' : 'Active'}
                    </Badge>
                  </div>

                  <button
                    type="button"
                    onClick={() => onDelete(goal.id)}
                    className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                    title="Delete goal"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-primary-text">
                    {goal.title}
                  </h3>
                  {goal.deadline && (
                    <p className="text-xs text-primary-text-secondary inline-flex items-center gap-1 mt-0.5">
                      <Calendar className="w-3 h-3" />
                      Target: {formatDate(goal.deadline, 'MMM d, yyyy')}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs text-primary-text-secondary">
                    <span>
                      {goal.current_value} / {goal.target_value}
                    </span>
                    <span className="capitalize">{goal.goal_type}</span>
                  </div>
                  <ProgressBar
                    value={goal.current_value}
                    max={goal.target_value}
                    color={langInfo?.color || '#7C9A82'}
                    showLabel
                  />
                </div>

                {!isCompleted && (
                  <div className="flex items-center gap-2 pt-2 border-t border-gray-50">
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        const nextVal = Math.min(
                          goal.target_value,
                          goal.current_value + 1
                        );
                        onUpdate(goal.id, {
                          current_value: nextVal,
                          status:
                            nextVal >= goal.target_value ? 'completed' : 'active',
                        });
                      }}
                    >
                      +1 Progress
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() =>
                        onUpdate(goal.id, {
                          current_value: goal.target_value,
                          status: 'completed',
                        })
                      }
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-green-600" />
                      Complete
                    </Button>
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
