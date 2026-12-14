import { Pencil, Trash2, Pause, Play, Bell, BellOff, Calendar, TrendingUp } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { LANGUAGES } from '@/utils/constants';
import type { LanguageCode } from '@/types';
import type { ScheduleActivity } from '../types';
import { describeRecurrence, formatTime } from '../utils/schedule';

interface ManageListProps {
  activities: ScheduleActivity[];
  langCodeById: Record<string, LanguageCode>;
  busyId: string | null;
  onEdit: (a: ScheduleActivity) => void;
  onDelete: (a: ScheduleActivity) => void;
  onPatch: (a: ScheduleActivity, patch: Partial<ScheduleActivity>) => void;
}

export function ManageList({ activities, langCodeById, busyId, onEdit, onDelete, onPatch }: ManageListProps) {
  return (
    <div className="space-y-3">
      {activities.map((a) => {
        const code = langCodeById[a.language_id];
        const info = code ? LANGUAGES[code] : undefined;
        const busy = busyId === a.id;
        return (
          <Card key={a.id} padding="sm" className={a.active ? '' : 'opacity-70'}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-semibold text-primary-text">{a.title}</h3>
                  {info && (
                    <Badge color={info.color} bgColor={info.bgColor}>
                      {info.icon} {info.name}
                    </Badge>
                  )}
                  {!a.active && <Badge>Paused</Badge>}
                </div>
                <p className="flex items-center gap-1.5 text-sm text-primary-text-secondary mt-1">
                  <Calendar className="w-3.5 h-3.5" />
                  {describeRecurrence(a)} · {formatTime(a.start_time)} · {a.duration_minutes} min
                </p>
                {a.learning_target && (
                  <p className="text-sm text-primary-text-secondary mt-0.5">🎯 {a.learning_target}</p>
                )}
              </div>
              <div className="flex items-center gap-1 flex-shrink-0">
                <button
                  onClick={() => onEdit(a)}
                  className="p-2 text-gray-400 hover:text-primary-text hover:bg-gray-100 rounded-lg"
                  aria-label={`Edit ${a.title}`}
                  title="Edit"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  onClick={() => onDelete(a)}
                  className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg"
                  aria-label={`Delete ${a.title}`}
                  title="Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 mt-3">
              <button
                disabled={busy}
                onClick={() => onPatch(a, { active: !a.active })}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded-lg border border-gray-200 text-primary-text-secondary hover:bg-gray-50 disabled:opacity-50"
              >
                {a.active ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {a.active ? 'Pause' : 'Resume'}
              </button>
              <button
                disabled={busy}
                onClick={() => onPatch(a, { reminder_enabled: !a.reminder_enabled })}
                aria-pressed={a.reminder_enabled}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded-lg border border-gray-200 text-primary-text-secondary hover:bg-gray-50 disabled:opacity-50"
              >
                {a.reminder_enabled ? <Bell className="w-3.5 h-3.5" /> : <BellOff className="w-3.5 h-3.5" />}
                Reminder {a.reminder_enabled ? 'on' : 'off'}
              </button>
              <button
                disabled={busy}
                onClick={() => onPatch(a, { count_towards_progress: !a.count_towards_progress })}
                aria-pressed={a.count_towards_progress}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded-lg border border-gray-200 text-primary-text-secondary hover:bg-gray-50 disabled:opacity-50"
              >
                <TrendingUp className="w-3.5 h-3.5" />
                Progress {a.count_towards_progress ? 'on' : 'off'}
              </button>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
