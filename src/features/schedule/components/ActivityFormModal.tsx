import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { LANGUAGES, TIMEZONE } from '@/utils/constants';
import type { Language } from '@/types';
import type { ScheduleActivity, ScheduleInput } from '../types';
import { DAY_SHORT, WEEK_ORDER, formatTime, isDateString, toDbTime, today } from '../utils/schedule';

interface ActivityFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (input: ScheduleInput) => Promise<void>;
  languages: Language[];
  initialData?: ScheduleActivity | null;
  defaultDate?: string;
}

const inputCls =
  'w-full px-3.5 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent';
const labelCls = 'block text-sm font-medium text-primary-text mb-1.5';

function isHttpUrl(val: string): boolean {
  try {
    const u = new URL(val);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

export function ActivityFormModal({
  isOpen,
  onClose,
  onSave,
  languages,
  initialData,
  defaultDate,
}: ActivityFormModalProps) {
  const [languageId, setLanguageId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [target, setTarget] = useState('');
  const [duration, setDuration] = useState('15');
  const [startTime, setStartTime] = useState('07:00');
  const [mode, setMode] = useState<'weekly' | 'once'>('weekly');
  const [days, setDays] = useState<number[]>([]);
  const [onceDate, setOnceDate] = useState('');
  const [url, setUrl] = useState('');
  const [reminder, setReminder] = useState(true);
  const [countProgress, setCountProgress] = useState(true);
  const [active, setActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (initialData) {
      setLanguageId(initialData.language_id);
      setTitle(initialData.title);
      setDescription(initialData.description ?? '');
      setTarget(initialData.learning_target ?? '');
      setDuration(String(initialData.duration_minutes));
      setStartTime(formatTime(initialData.start_time));
      setMode(initialData.one_time_date ? 'once' : 'weekly');
      setDays(initialData.recurrence_days ?? []);
      setOnceDate(initialData.one_time_date ?? '');
      setUrl(initialData.resource_url ?? '');
      setReminder(initialData.reminder_enabled);
      setCountProgress(initialData.count_towards_progress);
      setActive(initialData.active);
    } else {
      setLanguageId(languages[0]?.id ?? '');
      setTitle('');
      setDescription('');
      setTarget('');
      setDuration('15');
      setStartTime('07:00');
      setMode('weekly');
      setDays([]);
      setOnceDate(defaultDate ?? today());
      setUrl('');
      setReminder(true);
      setCountProgress(true);
      setActive(true);
    }
    setError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialData?.id]);

  if (!isOpen) return null;

  const toggleDay = (d: number) =>
    setDays((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const mins = parseInt(duration, 10);
    const cleanUrl = url.trim();

    if (!languageId) return setError('Please choose a language.');
    if (!cleanTitle) return setError('Activity title is required.');
    if (!/^\d{2}:\d{2}$/.test(startTime)) return setError('Please choose a start time.');
    if (!Number.isFinite(mins) || mins < 1 || mins > 600)
      return setError('Duration must be between 1 and 600 minutes.');
    if (mode === 'weekly' && days.length === 0) return setError('Pick at least one day of the week.');
    if (mode === 'once' && !isDateString(onceDate)) return setError('Please choose a date.');
    if (cleanUrl && !isHttpUrl(cleanUrl))
      return setError('Resource link must start with http:// or https://');

    setSaving(true);
    setError(null);
    try {
      await onSave({
        language_id: languageId,
        title: cleanTitle,
        description: description.trim() || null,
        learning_target: target.trim() || null,
        duration_minutes: mins,
        start_time: toDbTime(startTime),
        timezone: initialData?.timezone ?? TIMEZONE,
        recurrence_days: mode === 'weekly' ? [...days].sort((a, b) => a - b) : null,
        one_time_date: mode === 'once' ? onceDate : null,
        resource_url: cleanUrl || null,
        reminder_enabled: reminder,
        count_towards_progress: countProgress,
        active,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save activity.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40" role="dialog" aria-modal="true">
      <div className="bg-white rounded-xl border border-gray-100 shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 sticky top-0 bg-white z-10">
          <h2 className="text-lg font-semibold text-primary-text">
            {initialData ? 'Edit Activity' : 'New Activity'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-700" role="alert">
              {error}
            </div>
          )}

          <div>
            <label className={labelCls}>Language</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {languages.map((lang) => {
                const info = LANGUAGES[lang.code];
                const selected = languageId === lang.id;
                return (
                  <button
                    key={lang.id}
                    type="button"
                    onClick={() => setLanguageId(lang.id)}
                    aria-pressed={selected}
                    className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border text-sm font-medium transition-colors ${
                      selected
                        ? 'border-accent bg-accent-light text-accent-hover'
                        : 'border-gray-200 bg-white text-primary-text-secondary hover:bg-gray-50'
                    }`}
                  >
                    <span>{info?.icon}</span>
                    <span>{info?.name ?? lang.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="sa-title" className={labelCls}>
              Activity title <span className="text-red-500">*</span>
            </label>
            <input
              id="sa-title"
              type="text"
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Korean Listening Practice"
              className={inputCls}
            />
          </div>

          <div>
            <label htmlFor="sa-target" className={labelCls}>Learning target</label>
            <input
              id="sa-target"
              type="text"
              maxLength={300}
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              placeholder="e.g., Learn 5 new vocabulary words"
              className={inputCls}
            />
          </div>

          <div>
            <label htmlFor="sa-desc" className={labelCls}>Notes</label>
            <textarea
              id="sa-desc"
              rows={2}
              maxLength={2000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Learning instructions or notes (optional)"
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="sa-time" className={labelCls}>Start time</label>
              <input
                id="sa-time"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className={inputCls}
              />
              <p className="text-xs text-primary-text-secondary mt-1">
                {(initialData?.timezone ?? TIMEZONE).replace('_', ' ')}
              </p>
            </div>
            <div>
              <label htmlFor="sa-dur" className={labelCls}>Duration (min)</label>
              <input
                id="sa-dur"
                type="number"
                min={1}
                max={600}
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label className={labelCls}>Repeat</label>
            <div className="inline-flex rounded-lg border border-gray-200 p-0.5 mb-3">
              {(['weekly', 'once'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  aria-pressed={mode === m}
                  className={`px-3 py-1.5 text-sm rounded-md transition-colors ${
                    mode === m ? 'bg-accent-light text-accent-hover font-medium' : 'text-primary-text-secondary'
                  }`}
                >
                  {m === 'weekly' ? 'Weekly' : 'One time'}
                </button>
              ))}
            </div>

            {mode === 'weekly' ? (
              <div className="flex flex-wrap gap-2" role="group" aria-label="Days of the week">
                {WEEK_ORDER.map((d) => {
                  const on = days.includes(d);
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => toggleDay(d)}
                      aria-pressed={on}
                      className={`w-11 h-11 rounded-full border text-xs font-medium transition-colors ${
                        on
                          ? 'border-accent bg-accent text-white'
                          : 'border-gray-200 bg-white text-primary-text-secondary hover:bg-gray-50'
                      }`}
                    >
                      {DAY_SHORT[d]}
                    </button>
                  );
                })}
              </div>
            ) : (
              <input
                type="date"
                value={onceDate}
                onChange={(e) => setOnceDate(e.target.value)}
                aria-label="Date"
                className={inputCls}
              />
            )}
          </div>

          <div>
            <label htmlFor="sa-url" className={labelCls}>Resource link</label>
            <input
              id="sa-url"
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://... (optional)"
              className={inputCls}
            />
          </div>

          <div className="space-y-2.5 pt-1">
            {[
              { label: 'Remind me 5 minutes before', value: reminder, set: setReminder },
              { label: 'Count towards progress when completed', value: countProgress, set: setCountProgress },
              { label: 'Active', value: active, set: setActive },
            ].map((t) => (
              <label key={t.label} className="flex items-center justify-between gap-3 text-sm text-primary-text cursor-pointer">
                <span>{t.label}</span>
                <input
                  type="checkbox"
                  checked={t.value}
                  onChange={(e) => t.set(e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300 text-accent focus:ring-accent"
                />
              </label>
            ))}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {initialData ? 'Save changes' : 'Add activity'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
