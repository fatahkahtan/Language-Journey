import { useState, useMemo } from 'react';
import { format, subMonths } from 'date-fns';
import { Lightbulb, Calendar, Clock, BookOpen, Award, Target, PenTool } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { LANGUAGES } from '@/utils/constants';
import { nowJakarta, todayString } from '@/utils/dates';
import {
  generateRuleBasedSuggestions,
  matchesMonth,
} from '@/services/analyticsService';
import type {
  Assessment,
  Goal,
  Language,
  LearningLog,
  PracticeSession,
  Vocabulary,
} from '@/types';

interface MonthlyReportProps {
  languages: Language[];
  logs: LearningLog[];
  vocabulary: Vocabulary[];
  sessions: PracticeSession[];
  assessments: Assessment[];
  goals: Goal[];
}

export function MonthlyReport({
  languages,
  logs,
  vocabulary,
  sessions,
  assessments,
  goals,
}: MonthlyReportProps) {
  const monthOptions = useMemo(() => {
    const now = nowJakarta();
    return [0, 1, 2, 3, 4, 5].map((offset) => {
      const d = subMonths(now, offset);
      return {
        value: format(d, 'yyyy-MM'),
        label: format(d, 'MMMM yyyy'),
      };
    });
  }, []);

  const [selectedMonth, setSelectedMonth] = useState(monthOptions[0].value);
  const todayStr = todayString();

  const report = useMemo(() => {
    const monthLogs = logs.filter((l) =>
      matchesMonth(l.activity_date, selectedMonth)
    );
    const totalLearningDays = new Set(monthLogs.map((l) => l.activity_date)).size;
    const totalMinutes = monthLogs.reduce((s, l) => s + l.duration_minutes, 0);
    const totalHours = (totalMinutes / 60).toFixed(1);

    // Most consistent language (most distinct days logged, tiebreak by minutes)
    let topLanguage: Language | null = null;
    let topScore = -1;
    for (const lang of languages) {
      const langLogs = monthLogs.filter((l) => l.language_id === lang.id);
      const days = new Set(langLogs.map((l) => l.activity_date)).size;
      const mins = langLogs.reduce((s, l) => s + l.duration_minutes, 0);
      const score = days * 10000 + mins;
      if (days > 0 && score > topScore) {
        topScore = score;
        topLanguage = lang;
      }
    }

    const vocabAdded = vocabulary.filter((v) =>
      matchesMonth(v.created_at, selectedMonth)
    ).length;

    const vocabMastered = vocabulary.filter(
      (v) => v.mastery_status === 'mastered'
    ).length;

    const monthSessions = sessions.filter((s) =>
      matchesMonth(s.practice_date, selectedMonth)
    );

    const monthAssessments = assessments.filter((a) =>
      matchesMonth(a.assessment_date, selectedMonth)
    );

    const goalsCompleted = goals.filter(
      (g) => g.status === 'completed'
    ).length;

    const dueVocabCount = vocabulary.filter(
      (v) =>
        v.mastery_status !== 'mastered' &&
        (!v.next_review_at || v.next_review_at <= todayStr)
    ).length;

    const suggestions = generateRuleBasedSuggestions({
      languages,
      monthLogs,
      monthSessions,
      dueVocabCount,
      totalLearningDays,
    });

    return {
      totalLearningDays,
      totalHours,
      topLanguage,
      vocabAdded,
      vocabMastered,
      practiceCount: monthSessions.length,
      assessmentCount: monthAssessments.length,
      goalsCompleted,
      suggestions,
    };
  }, [
    selectedMonth,
    logs,
    languages,
    vocabulary,
    sessions,
    assessments,
    goals,
    todayStr,
  ]);

  const topLangInfo = report.topLanguage
    ? LANGUAGES[report.topLanguage.code]
    : null;

  return (
    <div className="space-y-6">
      {/* Month selector */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-base font-semibold text-primary-text">
            Monthly Language Report
          </h2>
          <p className="text-xs text-primary-text-secondary">
            Summary generated directly from your recorded study data.
          </p>
        </div>

        <select
          value={selectedMonth}
          onChange={(e) => setSelectedMonth(e.target.value)}
          className="px-3.5 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-accent"
        >
          {monthOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {/* Report Metrics Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card padding="sm">
          <div className="flex items-center gap-2 text-xs text-primary-text-secondary mb-1">
            <Calendar className="w-3.5 h-3.5" />
            <span>Learning Days</span>
          </div>
          <p className="text-2xl font-bold text-primary-text">
            {report.totalLearningDays}
          </p>
        </Card>

        <Card padding="sm">
          <div className="flex items-center gap-2 text-xs text-primary-text-secondary mb-1">
            <Clock className="w-3.5 h-3.5" />
            <span>Total Study Hours</span>
          </div>
          <p className="text-2xl font-bold text-primary-text">
            {report.totalHours}h
          </p>
        </Card>

        <Card padding="sm">
          <div className="flex items-center gap-2 text-xs text-primary-text-secondary mb-1">
            <BookOpen className="w-3.5 h-3.5" />
            <span>Vocab Added / Mastered</span>
          </div>
          <p className="text-2xl font-bold text-primary-text">
            {report.vocabAdded}{' '}
            <span className="text-sm font-normal text-green-600">
              / {report.vocabMastered} mastered
            </span>
          </p>
        </Card>

        <Card padding="sm">
          <div className="flex items-center gap-2 text-xs text-primary-text-secondary mb-1">
            <PenTool className="w-3.5 h-3.5" />
            <span>Practice Sessions</span>
          </div>
          <p className="text-2xl font-bold text-primary-text">
            {report.practiceCount}
          </p>
        </Card>
      </div>

      {/* Highlight Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <p className="text-xs text-primary-text-secondary mb-1">
            Most Consistent Language
          </p>
          {topLangInfo ? (
            <div className="flex items-center gap-2.5 mt-1">
              <span className="text-2xl">{topLangInfo.icon}</span>
              <span className="text-lg font-bold text-primary-text">
                {topLangInfo.name}
              </span>
            </div>
          ) : (
            <p className="text-sm text-primary-text-secondary mt-1">
              No activity recorded yet
            </p>
          )}
        </Card>

        <Card>
          <div className="flex items-center gap-2 text-xs text-primary-text-secondary mb-1">
            <Award className="w-3.5 h-3.5" />
            <span>Assessments Recorded</span>
          </div>
          <p className="text-xl font-bold text-primary-text mt-1">
            {report.assessmentCount}
          </p>
        </Card>

        <Card>
          <div className="flex items-center gap-2 text-xs text-primary-text-secondary mb-1">
            <Target className="w-3.5 h-3.5" />
            <span>Goals Completed</span>
          </div>
          <p className="text-xl font-bold text-primary-text mt-1">
            {report.goalsCompleted}
          </p>
        </Card>
      </div>

      {/* Rule-Based Suggestions */}
      <Card>
        <div className="flex items-center gap-2 mb-3">
          <Lightbulb className="w-4 h-4 text-amber-500" />
          <h3 className="text-sm font-semibold text-primary-text">
            Suggested Areas for Improvement
          </h3>
        </div>
        <ul className="space-y-2">
          {report.suggestions.map((item, idx) => (
            <li
              key={idx}
              className="text-sm text-primary-text-secondary flex items-start gap-2"
            >
              <span className="text-accent font-bold mt-0.5">•</span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
