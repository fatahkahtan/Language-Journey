import { useState, useEffect, useMemo } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Cell,
} from 'recharts';
import {
  Flame,
  Trophy,
  Calendar,
  Clock,
  BarChart3,
  FileText,
  Award,
  Target,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { LANGUAGES } from '@/utils/constants';
import { formatDuration } from '@/utils/dates';
import {
  fetchAnalyticsBundle,
  computeConsistencyMetrics,
  buildLast7DaysSeries,
  createAssessment,
  deleteAssessment,
  createGoal,
  updateGoal,
  deleteGoal,
  type AnalyticsBundle,
} from '@/services/analyticsService';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { MonthlyReport } from '@/components/progress/MonthlyReport';
import { AssessmentsSection } from '@/components/progress/AssessmentsSection';
import { GoalsSection } from '@/components/progress/GoalsSection';
import type { LanguageCode, SkillType } from '@/types';

type ProgressTab = 'overview' | 'report' | 'assessments' | 'goals';

const TABS: { id: ProgressTab; label: string; icon: typeof BarChart3 }[] = [
  { id: 'overview', label: 'Overview & Charts', icon: BarChart3 },
  { id: 'report', label: 'Monthly Report', icon: FileText },
  { id: 'assessments', label: 'Assessments', icon: Award },
  { id: 'goals', label: 'Goals', icon: Target },
];

const SKILL_LIST: SkillType[] = [
  'listening',
  'speaking',
  'reading',
  'writing',
  'grammar',
];

export default function ProgressPage() {
  const { user } = useAuth();
  const [bundle, setBundle] = useState<AnalyticsBundle | null>(null);
  const [activeTab, setActiveTab] = useState<ProgressTab>('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const userId = user?.id;

  useEffect(() => {
    if (userId) loadAnalytics();
  }, [userId]);

  async function loadAnalytics() {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAnalyticsBundle(user.id);
      setBundle(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load progress analytics.'
      );
    } finally {
      setLoading(false);
    }
  }

  const consistency = useMemo(() => {
    if (!bundle) {
      return {
        currentStreak: 0,
        longestStreak: 0,
        totalLearningDays: 0,
        totalMinutes: 0,
      };
    }
    return computeConsistencyMetrics(bundle.logs);
  }, [bundle]);

  const weeklyChartData = useMemo(() => {
    if (!bundle) return [];
    return buildLast7DaysSeries(bundle.logs);
  }, [bundle]);

  const languageChartData = useMemo(() => {
    if (!bundle) return [];
    return bundle.languages.map((lang) => {
      const info = LANGUAGES[lang.code as LanguageCode];
      const minutes = bundle.logs
        .filter((l) => l.language_id === lang.id)
        .reduce((s, l) => s + l.duration_minutes, 0);
      return {
        name: info?.name ?? lang.name,
        minutes,
        color: info?.color ?? '#7C9A82',
      };
    });
  }, [bundle]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!bundle) {
    return (
      <div className="rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-700">
        {error || 'Unable to load analytics.'}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-primary-text">
          Progress & Analytics
        </h1>
        <p className="text-sm text-primary-text-secondary mt-1">
          Measure consistency, skill practice, assessments, and personal milestones.
        </p>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-1 border-b border-gray-200 overflow-x-auto">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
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

      {/* TAB 1: Overview & Charts */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Consistency Metrics */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <div className="flex items-center gap-2 text-xs text-primary-text-secondary mb-2">
                <Flame className="w-4 h-4 text-orange-500" />
                <span>Current Streak</span>
              </div>
              <p className="text-2xl font-bold text-primary-text">
                {consistency.currentStreak}{' '}
                <span className="text-sm font-normal text-primary-text-secondary">
                  {consistency.currentStreak === 1 ? 'day' : 'days'}
                </span>
              </p>
            </Card>

            <Card>
              <div className="flex items-center gap-2 text-xs text-primary-text-secondary mb-2">
                <Trophy className="w-4 h-4 text-amber-500" />
                <span>Longest Streak</span>
              </div>
              <p className="text-2xl font-bold text-primary-text">
                {consistency.longestStreak}{' '}
                <span className="text-sm font-normal text-primary-text-secondary">
                  {consistency.longestStreak === 1 ? 'day' : 'days'}
                </span>
              </p>
            </Card>

            <Card>
              <div className="flex items-center gap-2 text-xs text-primary-text-secondary mb-2">
                <Calendar className="w-4 h-4 text-accent" />
                <span>Total Learning Days</span>
              </div>
              <p className="text-2xl font-bold text-primary-text">
                {consistency.totalLearningDays}
              </p>
            </Card>

            <Card>
              <div className="flex items-center gap-2 text-xs text-primary-text-secondary mb-2">
                <Clock className="w-4 h-4 text-soft-blue" />
                <span>Total Study Time</span>
              </div>
              <p className="text-2xl font-bold text-primary-text">
                {formatDuration(consistency.totalMinutes)}
              </p>
            </Card>
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Last 7 Days Study Duration */}
            <Card>
              <h2 className="text-sm font-semibold text-primary-text mb-4">
                Last 7 Days (Minutes)
              </h2>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={weeklyChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 12, fill: '#64748B' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 12, fill: '#64748B' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      formatter={(value) => [`${value} min`, 'Study Time']}
                      contentStyle={{
                        borderRadius: '8px',
                        border: '1px solid #E2E8F0',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="minutes" fill="#7C9A82" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            {/* Study Duration by Language */}
            <Card>
              <h2 className="text-sm font-semibold text-primary-text mb-4">
                Study Duration by Language (Minutes)
              </h2>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={languageChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 12, fill: '#64748B' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 12, fill: '#64748B' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      formatter={(value) => [`${value} min`, 'Total']}
                      contentStyle={{
                        borderRadius: '8px',
                        border: '1px solid #E2E8F0',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="minutes" radius={[6, 6, 0, 0]}>
                      {languageChartData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          {/* Skill Metrics per Language (based on real practice & vocab data, no arbitrary %) */}
          <div>
            <h2 className="text-base font-semibold text-primary-text mb-3">
              Skill Practice Breakdown by Language
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {bundle.languages.map((lang) => {
                const info = LANGUAGES[lang.code as LanguageCode];
                const langVocab = bundle.vocabulary.filter(
                  (v) => v.language_id === lang.id
                );
                const masteredVocab = langVocab.filter(
                  (v) => v.mastery_status === 'mastered'
                ).length;
                const langSessions = bundle.sessions.filter(
                  (s) => s.language_id === lang.id
                );

                return (
                  <Card key={lang.id} className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-xl">{info?.icon}</span>
                        <h3 className="text-sm font-semibold text-primary-text">
                          {info?.name ?? lang.name}
                        </h3>
                      </div>
                      <Badge color={info?.color} bgColor={info?.bgColor}>
                        {lang.current_level}
                      </Badge>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-center bg-primary-bg rounded-lg p-2.5">
                      <div>
                        <p className="text-xs text-primary-text-secondary">
                          Vocabulary
                        </p>
                        <p className="text-sm font-bold text-primary-text">
                          {langVocab.length}{' '}
                          <span className="text-[11px] font-normal text-green-600">
                            ({masteredVocab} mastered)
                          </span>
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-primary-text-secondary">
                          Practice
                        </p>
                        <p className="text-sm font-bold text-primary-text">
                          {langSessions.length} sessions
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-primary-text-secondary">
                          Assessments
                        </p>
                        <p className="text-sm font-bold text-primary-text">
                          {
                            bundle.assessments.filter(
                              (a) => a.language_id === lang.id
                            ).length
                          }
                        </p>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      {SKILL_LIST.map((skill) => {
                        const skillSessions = langSessions.filter(
                          (s) => s.skill_type === skill
                        );
                        const mins = skillSessions.reduce(
                          (sum, s) => sum + (s.duration_minutes || 0),
                          0
                        );
                        return (
                          <div
                            key={skill}
                            className="flex items-center justify-between text-xs py-1 border-b border-gray-50 last:border-0"
                          >
                            <span className="capitalize text-primary-text">
                              {skill}
                            </span>
                            <span className="text-primary-text-secondary">
                              {skillSessions.length} sessions ·{' '}
                              {formatDuration(mins)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Monthly Report */}
      {activeTab === 'report' && (
        <MonthlyReport
          languages={bundle.languages}
          logs={bundle.logs}
          vocabulary={bundle.vocabulary}
          sessions={bundle.sessions}
          assessments={bundle.assessments}
          goals={bundle.goals}
        />
      )}

      {/* TAB 3: Assessments */}
      {activeTab === 'assessments' && (
        <AssessmentsSection
          assessments={bundle.assessments}
          languages={bundle.languages}
          onCreate={async (input) => {
            if (!user) return;
            const created = await createAssessment({ ...input, user_id: user.id });
            setBundle((prev) =>
              prev
                ? { ...prev, assessments: [created, ...prev.assessments] }
                : prev
            );
          }}
          onDelete={async (id) => {
            await deleteAssessment(id);
            setBundle((prev) =>
              prev
                ? {
                    ...prev,
                    assessments: prev.assessments.filter((a) => a.id !== id),
                  }
                : prev
            );
          }}
        />
      )}

      {/* TAB 4: Goals */}
      {activeTab === 'goals' && (
        <GoalsSection
          goals={bundle.goals}
          languages={bundle.languages}
          onCreate={async (input) => {
            if (!user) return;
            const created = await createGoal({ ...input, user_id: user.id });
            setBundle((prev) =>
              prev ? { ...prev, goals: [created, ...prev.goals] } : prev
            );
          }}
          onUpdate={async (id, updates) => {
            const updated = await updateGoal(id, updates);
            setBundle((prev) =>
              prev
                ? {
                    ...prev,
                    goals: prev.goals.map((g) => (g.id === id ? updated : g)),
                  }
                : prev
            );
          }}
          onDelete={async (id) => {
            await deleteGoal(id);
            setBundle((prev) =>
              prev
                ? { ...prev, goals: prev.goals.filter((g) => g.id !== id) }
                : prev
            );
          }}
        />
      )}
    </div>
  );
}
