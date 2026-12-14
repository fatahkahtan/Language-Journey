import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ActivityFormModal } from '@/features/schedule/components/ActivityFormModal';
import { ConfirmDialog } from '@/features/schedule/components/ConfirmDialog';
import { ManageList } from '@/features/schedule/components/ManageList';
import { NotificationSettingsCard } from '@/features/schedule/components/NotificationSettingsCard';
import {
  HistoryView,
  TodayView,
  UpcomingView,
  WeekView,
  occKey,
} from '@/features/schedule/components/ScheduleViews';
import {
  createScheduleActivity,
  deleteScheduleActivity,
  fetchCompletions,
  fetchScheduleActivities,
  markOccurrence,
  undoOccurrence,
  updateScheduleActivity,
} from '@/features/schedule/services/scheduleService';
import type {
  CompletionStatus,
  Occurrence,
  ScheduleActivity,
  ScheduleCompletion,
  ScheduleInput,
} from '@/features/schedule/types';
import { addDays, buildOccurrences, isDateString, today, weekStart } from '@/features/schedule/utils/schedule';
import type { Language, LanguageCode } from '@/types';
import { CalendarClock } from 'lucide-react';

type Tab = 'today' | 'week' | 'upcoming' | 'history' | 'manage' | 'notifications';

const TABS: { id: Tab; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'week', label: 'Week' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'history', label: 'History' },
  { id: 'manage', label: 'Activities' },
  { id: 'notifications', label: 'Notifications' },
];

export default function MySchedule() {
  const { user } = useAuth();
  const userId = user?.id;
  const [params, setParams] = useSearchParams();

  const todayStr = today();
  const minDate = addDays(todayStr, -60);
  const maxDate = addDays(todayStr, 30);

  const [languages, setLanguages] = useState<Language[]>([]);
  const [activities, setActivities] = useState<ScheduleActivity[]>([]);
  const [completions, setCompletions] = useState<ScheduleCompletion[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [tab, setTab] = useState<Tab>('today');
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [now, setNow] = useState(() => Date.now());
  const [highlightKey, setHighlightKey] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ScheduleActivity | null>(null);
  const [toDelete, setToDelete] = useState<ScheduleActivity | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Keep "now" fresh so statuses (Upcoming / Not done yet) stay accurate
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  const load = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    setLoadError(null);
    try {
      const [langRes, acts, comps] = await Promise.all([
        supabase.from('languages').select('*').eq('active', true).order('name'),
        fetchScheduleActivities(userId),
        fetchCompletions(userId, minDate, maxDate),
      ]);
      if (langRes.error) throw new Error(`Could not load languages: ${langRes.error.message}`);
      setLanguages((langRes.data ?? []) as Language[]);
      setActivities(acts);
      setCompletions(comps);
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : 'Something went wrong while loading your schedule.');
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  useEffect(() => {
    void load();
  }, [load]);

  // Deep link from a notification: /schedule?activity=<id>&date=<yyyy-MM-dd>
  useEffect(() => {
    const activity = params.get('activity');
    const date = params.get('date');
    if (!activity) return;
    const target = isDateString(date) ? (date < minDate ? minDate : date > maxDate ? maxDate : date) : todayStr;
    setTab('today');
    setSelectedDate(target);
    setHighlightKey(`${activity}|${target}`);
    setParams({}, { replace: true });
    const t = setTimeout(() => setHighlightKey(null), 6000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!highlightKey || loading) return;
    const [activityId, date] = highlightKey.split('|');
    document.getElementById(`occ-${activityId}-${date}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [highlightKey, loading]);

  const langCodeById = useMemo(() => {
    const m: Record<string, LanguageCode> = {};
    languages.forEach((l) => (m[l.id] = l.code));
    return m;
  }, [languages]);

  const activitiesById = useMemo(() => {
    const m: Record<string, ScheduleActivity> = {};
    activities.forEach((a) => (m[a.id] = a));
    return m;
  }, [activities]);

  const dayOccurrences = useMemo(
    () => buildOccurrences(activities, completions, selectedDate, selectedDate),
    [activities, completions, selectedDate]
  );

  const weekOccurrences = useMemo(() => {
    const start = weekStart(selectedDate);
    return buildOccurrences(activities, completions, start, addDays(start, 6));
  }, [activities, completions, selectedDate]);

  const upcoming = useMemo(
    () =>
      buildOccurrences(activities, completions, todayStr, addDays(todayStr, 14)).filter(
        (o) => !o.completion && o.startsAt >= now
      ),
    [activities, completions, todayStr, now]
  );

  const history = useMemo(
    () =>
      [...completions]
        .filter((c) => activitiesById[c.activity_id])
        .sort((a, b) => (a.occurrence_date < b.occurrence_date ? 1 : a.occurrence_date > b.occurrence_date ? -1 : 0))
        .slice(0, 100),
    [completions, activitiesById]
  );

  const openCreate = () => {
    setEditing(null);
    setModalOpen(true);
  };

  const handleSave = async (input: ScheduleInput) => {
    if (!userId) return;
    if (editing) {
      const updated = await updateScheduleActivity(editing.id, input);
      setActivities((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      setToast({ type: 'ok', text: 'Activity updated.' });
    } else {
      const created = await createScheduleActivity(userId, input);
      setActivities((prev) => [...prev, created].sort((a, b) => a.start_time.localeCompare(b.start_time)));
      setToast({ type: 'ok', text: 'Activity added to your schedule.' });
    }
  };

  const handlePatch = async (a: ScheduleActivity, patch: Partial<ScheduleActivity>) => {
    setBusyId(a.id);
    try {
      const updated = await updateScheduleActivity(a.id, patch);
      setActivities((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
    } catch (e) {
      setToast({ type: 'err', text: e instanceof Error ? e.message : 'Could not update activity.' });
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await deleteScheduleActivity(toDelete.id);
      setActivities((prev) => prev.filter((a) => a.id !== toDelete.id));
      setCompletions((prev) => prev.filter((c) => c.activity_id !== toDelete.id));
      setToast({ type: 'ok', text: 'Activity deleted. Your learning progress was not affected.' });
      setToDelete(null);
    } catch (e) {
      setToast({ type: 'err', text: e instanceof Error ? e.message : 'Could not delete activity.' });
    } finally {
      setDeleting(false);
    }
  };

  const handleMark = async (occ: Occurrence, status: CompletionStatus) => {
    const key = occKey(occ);
    setBusyKey(key);
    try {
      const saved = await markOccurrence(occ.activity, occ.date, status, occ.completion);
      setCompletions((prev) => [...prev.filter((c) => c.id !== saved.id), saved]);
      setToast({
        type: 'ok',
        text:
          saved.status === 'completed'
            ? occ.activity.count_towards_progress
              ? 'Nice work! Completed and added to your progress.'
              : 'Nice work! Marked as completed.'
            : 'Skipped. See you next time.',
      });
    } catch (e) {
      setToast({ type: 'err', text: e instanceof Error ? e.message : 'Could not save.' });
    } finally {
      setBusyKey(null);
    }
  };

  const handleUndo = async (occ: Occurrence) => {
    if (!occ.completion) return;
    const completion = occ.completion;
    setBusyKey(occKey(occ));
    try {
      await undoOccurrence(completion);
      setCompletions((prev) => prev.filter((c) => c.id !== completion.id));
    } catch (e) {
      setToast({ type: 'err', text: e instanceof Error ? e.message : 'Could not undo.' });
    } finally {
      setBusyKey(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (loadError) {
    return (
      <Card>
        <EmptyState
          icon={CalendarClock}
          title="We couldn't load your schedule"
          description={loadError}
          action={<Button onClick={() => void load()}>Try again</Button>}
        />
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-primary-text">My Schedule</h1>
          <p className="text-sm text-primary-text-secondary mt-1">
            Plan your routines, get a nudge 5 minutes before, and keep your journey consistent.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="w-4 h-4" /> <span className="hidden sm:inline">New activity</span>
          <span className="sm:hidden">New</span>
        </Button>
      </div>

      {toast && (
        <div
          role="status"
          className={`rounded-lg px-3.5 py-2.5 text-sm border ${
            toast.type === 'ok'
              ? 'bg-green-50 border-green-200 text-green-700'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          {toast.text}
        </div>
      )}

      <div className="flex gap-1 overflow-x-auto border-b border-gray-100" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2.5 text-sm font-medium whitespace-nowrap border-b-2 -mb-px transition-colors ${
              tab === t.id
                ? 'border-accent text-accent-hover'
                : 'border-transparent text-primary-text-secondary hover:text-primary-text'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'today' && (
        <TodayView
          date={selectedDate}
          todayStr={todayStr}
          minDate={minDate}
          maxDate={maxDate}
          occurrences={dayOccurrences}
          highlightKey={highlightKey}
          hasAnyActivity={activities.length > 0}
          onDateChange={setSelectedDate}
          onCreate={openCreate}
          langCodeById={langCodeById}
          now={now}
          busyKey={busyKey}
          onMark={handleMark}
          onUndo={handleUndo}
        />
      )}

      {tab === 'week' && (
        <WeekView
          anchorDate={selectedDate}
          todayStr={todayStr}
          occurrences={weekOccurrences}
          langCodeById={langCodeById}
          onSelectDate={(d) => {
            setSelectedDate(d);
            setTab('today');
          }}
        />
      )}

      {tab === 'upcoming' && (
        <UpcomingView
          occurrences={upcoming}
          langCodeById={langCodeById}
          now={now}
          busyKey={busyKey}
          onMark={handleMark}
          onUndo={handleUndo}
        />
      )}

      {tab === 'history' && (
        <HistoryView completions={history} activitiesById={activitiesById} langCodeById={langCodeById} />
      )}

      {tab === 'manage' &&
        (activities.length === 0 ? (
          <Card>
            <EmptyState
              icon={CalendarClock}
              title="No activities yet"
              description="Create a routine like “Mandarin Vocabulary — Sundays at 12:00”."
              action={<Button onClick={openCreate}>Add activity</Button>}
            />
          </Card>
        ) : (
          <ManageList
            activities={activities}
            langCodeById={langCodeById}
            busyId={busyId}
            onEdit={(a) => {
              setEditing(a);
              setModalOpen(true);
            }}
            onDelete={setToDelete}
            onPatch={handlePatch}
          />
        ))}

      {tab === 'notifications' && <NotificationSettingsCard />}

      <ActivityFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleSave}
        languages={languages}
        initialData={editing}
        defaultDate={selectedDate}
      />

      <ConfirmDialog
        isOpen={!!toDelete}
        title="Delete this activity?"
        message={
          <>
            “{toDelete?.title}” and its completion history in My Schedule will be removed. Your learning progress
            (streaks and analytics) stays untouched.
          </>
        }
        loading={deleting}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
