import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { getTodayLanguage, formatDate, nowJakarta, getGreeting, getTimePeriod, todayString } from '@/utils/dates';
import { LANGUAGES, DEFAULT_ACTIVITIES } from '@/utils/constants';
import { Card } from '@/components/ui/Card';
import { TodayLanguageCard } from '@/components/dashboard/TodayLanguageCard';
import { DailyChecklist } from '@/components/dashboard/DailyChecklist';
import { StreakCounter } from '@/components/dashboard/StreakCounter';
import { WeeklyCalendar } from '@/components/dashboard/WeeklyCalendar';
import { DailyProgressCard } from '@/components/dashboard/DailyProgressCard';
import type { DailyActivity, Language, Resource, LanguageCode } from '@/types';
import { fetchRecentResources } from '@/services/resourceService';
import { BookOpen, Sun, Sunset, Moon, ExternalLink, Library } from 'lucide-react';

const periodIcons = {
  morning: Sun,
  afternoon: Sunset,
  evening: Moon,
};

const periodSuggestions = {
  morning: 'Time to learn — vocabulary, grammar, reading.',
  afternoon: 'Time to immerse — music, podcasts, videos.',
  evening: 'Time to practice — speaking, writing, review.',
};

export default function Dashboard() {
  const { user } = useAuth();
  const [activities, setActivities] = useState<DailyActivity[]>([]);
  const [languages, setLanguages] = useState<Language[]>([]);
  const [vocabDueCount, setVocabDueCount] = useState(0);
  const [recentResources, setRecentResources] = useState<Resource[]>([]);
  const [loading, setLoading] = useState(true);

  const todayLangCode = getTodayLanguage();
  const todayLang = LANGUAGES[todayLangCode];
  const today = nowJakarta();
  const dateStr = formatDate(today, 'EEEE, MMMM d, yyyy');
  const greeting = getGreeting();
  const period = getTimePeriod();
  const PeriodIcon = periodIcons[period];
  const displayName = user?.user_metadata?.display_name || 'Learner';

  const userId = user?.id;

  useEffect(() => {
    if (userId) {
      loadDashboardData();
    } else {
      setLoading(false);
    }
  }, [userId]);

  async function loadDashboardData() {
    if (!user) return;

    try {
      const todayStr = todayString();

      // Load languages
      const { data: langs } = await supabase
        .from('languages')
        .select('*')
        .eq('active', true);

      if (langs) setLanguages(langs);

      // Find the language record for today
      const todayLangRecord = langs?.find(l => l.code === todayLangCode);

      // Load today's activities
      if (todayLangRecord) {
        const { data: acts } = await supabase
          .from('daily_activities')
          .select('*')
          .eq('scheduled_date', todayStr)
          .eq('language_id', todayLangRecord.id);

        if (acts && acts.length > 0) {
          setActivities(acts);
        } else {
          // Create default activities for today
          const defaultActs = DEFAULT_ACTIVITIES.map(a => ({
            user_id: user.id,
            language_id: todayLangRecord.id,
            title: a.title,
            activity_type: a.type,
            scheduled_date: todayStr,
            target_duration: a.targetDuration,
            status: 'pending' as const,
          }));

          const { data: newActs } = await supabase
            .from('daily_activities')
            .insert(defaultActs)
            .select();

          if (newActs) setActivities(newActs);
        }
      }

      // Count vocabulary due for review
      const { count } = await supabase
        .from('vocabulary')
        .select('*', { count: 'exact', head: true })
        .lte('next_review_at', todayStr)
        .neq('mastery_status', 'mastered');

      setVocabDueCount(count || 0);

      // Load recent resources
      const recentRes = await fetchRecentResources(user.id, 3);
      setRecentResources(recentRes);
    } catch (err) {
      console.error('Error loading dashboard:', err);
    } finally {
      setLoading(false);
    }
  }

  async function handleActivityUpdate(activityId: string, updates: Partial<DailyActivity>) {
    const prevActivity = activities.find(a => a.id === activityId);

    const { data } = await supabase
      .from('daily_activities')
      .update({
        ...updates,
        ...(updates.status === 'completed'
          ? { completed_at: new Date().toISOString() }
          : updates.status === 'pending'
          ? { completed_at: null }
          : {}),
      })
      .eq('id', activityId)
      .select()
      .single();

    if (data) {
      setActivities(prev => prev.map(a => a.id === activityId ? data : a));

      // If completing an activity, also create a learning log
      if (updates.status === 'completed' && prevActivity?.status !== 'completed' && user) {
        const todayLangRecord = languages.find(l => l.code === todayLangCode);
        if (prevActivity && todayLangRecord) {
          await supabase.from('learning_logs').insert({
            user_id: user.id,
            language_id: todayLangRecord.id,
            activity_type: prevActivity.activity_type,
            duration_minutes: updates.actual_duration || prevActivity.target_duration,
            activity_date: todayString(),
            notes: updates.notes || null,
          });
        }
      }

      // If undoing a completed activity, remove its single matching learning log to avoid double-counting
      if (updates.status === 'pending' && prevActivity?.status === 'completed' && user) {
        const prevDuration = prevActivity.actual_duration || prevActivity.target_duration;
        let query = supabase
          .from('learning_logs')
          .select('id')
          .eq('user_id', user.id)
          .eq('language_id', prevActivity.language_id)
          .eq('activity_type', prevActivity.activity_type)
          .eq('activity_date', prevActivity.scheduled_date)
          .eq('duration_minutes', prevDuration)
          .order('created_at', { ascending: false })
          .limit(1);

        query = prevActivity.notes ? query.eq('notes', prevActivity.notes) : query.is('notes', null);

        const { data: matchingLog } = await query.maybeSingle();
        if (matchingLog?.id) {
          await supabase.from('learning_logs').delete().eq('id', matchingLog.id);
        }
      }
    }
  }

  const completedCount = activities.filter(a => a.status === 'completed').length;
  const totalMinutes = activities
    .filter(a => a.status === 'completed')
    .reduce((sum, a) => sum + (a.actual_duration || a.target_duration), 0);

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
      <div>
        <div className="flex items-center gap-2 text-primary-text-secondary text-sm mb-1">
          <PeriodIcon className="w-4 h-4" />
          <span>{periodSuggestions[period]}</span>
        </div>
        <h1 className="text-2xl lg:text-3xl font-bold text-primary-text">
          {greeting}, {displayName} 👋
        </h1>
        <p className="text-primary-text-secondary mt-1">{dateStr}</p>
      </div>

      {/* Top row: Today's language + Progress + Streak */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <TodayLanguageCard language={todayLang} />
        <DailyProgressCard
          completed={completedCount}
          total={activities.length}
          minutes={totalMinutes}
          targetMinutes={activities.reduce((s, a) => s + a.target_duration, 0)}
        />
        <StreakCounter />
      </div>

      {/* Main content: Checklist + Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Checklist */}
        <div className="lg:col-span-2">
          <DailyChecklist
            activities={activities}
            onUpdate={handleActivityUpdate}
            languageColor={todayLang.color}
          />
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Vocab due */}
          <Link to="/vocabulary?tab=review" className="block group">
            <Card className="hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-amber-50 rounded-lg flex items-center justify-center">
                    <BookOpen className="w-5 h-5 text-amber-500" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-primary-text group-hover:text-accent transition-colors">
                      Vocabulary Review
                    </p>
                    <p className="text-xs text-primary-text-secondary">
                      {vocabDueCount > 0 ? 'Tap to start review →' : 'All caught up'}
                    </p>
                  </div>
                </div>
                <span className="text-2xl font-bold text-primary-text">{vocabDueCount}</span>
              </div>
            </Card>
          </Link>

          {/* Weekly Calendar */}
          <WeeklyCalendar />

          {/* Recent Resources */}
          <Card>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Library className="w-4 h-4 text-primary-text-secondary" />
                <h3 className="text-sm font-semibold text-primary-text">Recent Resources</h3>
              </div>
              <Link
                to="/resources"
                className="text-xs font-medium text-accent hover:text-accent-hover"
              >
                View all →
              </Link>
            </div>
            {recentResources.length === 0 ? (
              <p className="text-xs text-primary-text-secondary">
                No resources added yet.{' '}
                <Link to="/resources" className="text-accent hover:underline">
                  Add one
                </Link>
              </p>
            ) : (
              <div className="space-y-2">
                {recentResources.map((res) => {
                  const lang = languages.find((l) => l.id === res.language_id);
                  const langInfo = lang ? LANGUAGES[lang.code as LanguageCode] : undefined;
                  return (
                    <a
                      key={res.id}
                      href={res.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between gap-2 p-2 rounded-lg hover:bg-gray-50 transition-colors group"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {langInfo && <span className="text-sm flex-shrink-0">{langInfo.icon}</span>}
                        <span className="text-xs font-medium text-primary-text truncate group-hover:text-accent">
                          {res.title}
                        </span>
                      </div>
                      <ExternalLink className="w-3.5 h-3.5 text-gray-400 group-hover:text-accent flex-shrink-0" />
                    </a>
                  );
                })}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
