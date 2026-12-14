import { useState } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import type { DailyActivity } from '@/types';
import { Check, SkipForward, Clock, MessageSquare, ChevronDown, ChevronUp, Undo2 } from 'lucide-react';
import { formatDuration } from '@/utils/dates';

interface DailyChecklistProps {
  activities: DailyActivity[];
  onUpdate: (id: string, updates: Partial<DailyActivity>) => Promise<void>;
  languageColor: string;
}

export function DailyChecklist({ activities, onUpdate, languageColor }: DailyChecklistProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [durationInput, setDurationInput] = useState<Record<string, string>>({});
  const [noteInput, setNoteInput] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const handleComplete = async (activity: DailyActivity) => {
    if (busyId) return;
    const parsedDuration = durationInput[activity.id]
      ? parseInt(durationInput[activity.id], 10)
      : NaN;
    const duration = Number.isFinite(parsedDuration) && parsedDuration > 0
      ? parsedDuration
      : activity.target_duration;

    setBusyId(activity.id);
    try {
      await onUpdate(activity.id, {
        status: 'completed',
        actual_duration: duration,
        notes: noteInput[activity.id] || null,
      });
      setExpandedId((prev) => (prev === activity.id ? null : prev));
    } finally {
      setBusyId(null);
    }
  };

  const handleSkip = async (activityId: string) => {
    if (busyId) return;
    setBusyId(activityId);
    try {
      await onUpdate(activityId, { status: 'skipped' });
    } finally {
      setBusyId(null);
    }
  };

  const handleUndo = async (activity: DailyActivity) => {
    if (busyId) return;
    setBusyId(activity.id);
    try {
      if (activity.status === 'completed') {
        setDurationInput((prev) => ({
          ...prev,
          [activity.id]: String(activity.actual_duration ?? activity.target_duration),
        }));
        setNoteInput((prev) => ({
          ...prev,
          [activity.id]: activity.notes ?? '',
        }));
      }
      await onUpdate(activity.id, {
        status: 'pending',
        actual_duration: null,
        notes: null,
        completed_at: null,
      });
      if (activity.status === 'completed') {
        setExpandedId(activity.id);
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Card padding="none">
      <div className="p-5 border-b border-gray-50">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span
              className="w-2.5 h-2.5 rounded-full flex-shrink-0"
              style={{ backgroundColor: languageColor }}
            />
            <h2 className="font-semibold text-primary-text">Today's Activities</h2>
          </div>
          <span className="text-xs text-primary-text-secondary">
            {activities.filter(a => a.status === 'completed').length}/{activities.length} completed
          </span>
        </div>
      </div>

      <div className="divide-y divide-gray-50">
        {activities.map((activity) => {
          const isExpanded = expandedId === activity.id;
          const isCompleted = activity.status === 'completed';
          const isSkipped = activity.status === 'skipped';

          return (
            <div key={activity.id} className="px-5 py-3">
              <div className="flex items-center gap-3">
                {/* Status indicator */}
                <button
                  onClick={() => !isCompleted && !isSkipped && handleComplete(activity)}
                  disabled={isCompleted || isSkipped}
                  className={`w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-colors ${
                    isCompleted
                      ? 'border-green-500 bg-green-500'
                      : isSkipped
                      ? 'border-gray-300 bg-gray-100'
                      : 'border-gray-300 hover:border-accent'
                  }`}
                >
                  {isCompleted && <Check className="w-3.5 h-3.5 text-white" />}
                  {isSkipped && <SkipForward className="w-3 h-3 text-gray-400" />}
                </button>

                {/* Activity info */}
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-medium ${
                    isCompleted ? 'text-green-600 line-through' :
                    isSkipped ? 'text-gray-400 line-through' :
                    'text-primary-text'
                  }`}>
                    {activity.title}
                  </p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <Clock className="w-3 h-3 text-primary-text-secondary" />
                    <span className="text-xs text-primary-text-secondary">
                      {isCompleted && activity.actual_duration
                        ? `${formatDuration(activity.actual_duration)} (target: ${formatDuration(activity.target_duration)})`
                        : formatDuration(activity.target_duration)}
                    </span>
                  </div>
                  {activity.notes && (
                    <div className="flex items-center gap-1.5 mt-1 text-xs text-primary-text-secondary">
                      <MessageSquare className="w-3 h-3 flex-shrink-0" />
                      <span className="truncate">{activity.notes}</span>
                    </div>
                  )}
                </div>

                {/* Actions */}
                {!isCompleted && !isSkipped ? (
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleSkip(activity.id)}
                      disabled={busyId === activity.id}
                      className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-50 rounded-lg transition-colors disabled:opacity-50"
                      title="Skip"
                    >
                      <SkipForward className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setExpandedId(isExpanded ? null : activity.id)}
                      className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-50 rounded-lg transition-colors"
                    >
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => handleUndo(activity)}
                    disabled={busyId === activity.id}
                    className="inline-flex items-center gap-1 px-2 py-1 text-xs text-primary-text-secondary hover:text-primary-text hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-50"
                    title="Undo & re-record"
                  >
                    <Undo2 className="w-3.5 h-3.5" />
                    <span>Undo</span>
                  </button>
                )}
              </div>

              {/* Expanded section */}
              {isExpanded && !isCompleted && !isSkipped && (
                <div className="mt-3 ml-9 space-y-3">
                  <div>
                    <label className="text-xs text-primary-text-secondary block mb-1">Actual duration (minutes)</label>
                    <input
                      type="number"
                      value={durationInput[activity.id] || ''}
                      onChange={(e) => setDurationInput(prev => ({ ...prev, [activity.id]: e.target.value }))}
                      placeholder={String(activity.target_duration)}
                      className="w-24 px-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-primary-text-secondary block mb-1">Notes (optional)</label>
                    <input
                      type="text"
                      value={noteInput[activity.id] || ''}
                      onChange={(e) => setNoteInput(prev => ({ ...prev, [activity.id]: e.target.value }))}
                      placeholder="What did you learn?"
                      className="w-full px-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent"
                    />
                  </div>
                  <Button size="sm" onClick={() => handleComplete(activity)}>
                    <Check className="w-3.5 h-3.5" />
                    Complete
                  </Button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </Card>
  );
}
