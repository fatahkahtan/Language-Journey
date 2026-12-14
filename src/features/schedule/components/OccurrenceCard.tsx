import { Check, SkipForward, Undo2, ExternalLink, Bell, BellOff, Clock } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { LANGUAGES } from '@/utils/constants';
import type { LanguageCode } from '@/types';
import type { CompletionStatus, Occurrence } from '../types';
import { formatTime } from '../utils/schedule';

interface OccurrenceCardProps {
  occurrence: Occurrence;
  langCode: LanguageCode | undefined;
  now: number;
  busy: boolean;
  highlighted?: boolean;
  showDate?: string;
  onMark: (occ: Occurrence, status: CompletionStatus) => void;
  onUndo: (occ: Occurrence) => void;
}

export function OccurrenceCard({
  occurrence,
  langCode,
  now,
  busy,
  highlighted = false,
  showDate,
  onMark,
  onUndo,
}: OccurrenceCardProps) {
  const { activity, completion } = occurrence;
  const info = langCode ? LANGUAGES[langCode] : undefined;
  const status = completion?.status;
  const passed = occurrence.startsAt <= now;

  let badge: { label: string; cls: string };
  if (status === 'completed') badge = { label: 'Completed', cls: 'bg-green-50 text-green-700' };
  else if (status === 'skipped') badge = { label: 'Skipped', cls: 'bg-gray-100 text-gray-600' };
  else if (passed) badge = { label: 'Not done yet', cls: 'bg-amber-50 text-amber-700' };
  else badge = { label: 'Upcoming', cls: 'bg-accent-light text-accent-hover' };

  return (
    <div id={`occ-${activity.id}-${occurrence.date}`}>
      <Card
        padding="none"
        className={`overflow-hidden transition-shadow ${highlighted ? 'ring-2 ring-accent' : ''}`}
      >
        <div className="flex">
          <div className="w-1.5 flex-shrink-0" style={{ backgroundColor: info?.color ?? '#CBD5E1' }} aria-hidden="true" />
          <div className="flex-1 p-4 min-w-0">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs text-primary-text-secondary mb-1">
                  <Clock className="w-3.5 h-3.5" />
                  <span className="font-medium text-primary-text">{formatTime(activity.start_time)}</span>
                  <span>· {activity.duration_minutes} min</span>
                  {showDate && <span>· {showDate}</span>}
                </div>
                <h3 className={`font-semibold text-primary-text ${status ? 'opacity-70' : ''}`}>
                  {activity.title}
                </h3>
              </div>
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium whitespace-nowrap ${badge.cls}`}>
                {badge.label}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 mt-2">
              {info && (
                <Badge color={info.color} bgColor={info.bgColor}>
                  {info.icon} {info.name}
                </Badge>
              )}
              {activity.reminder_enabled ? (
                <span className="inline-flex items-center gap-1 text-xs text-primary-text-secondary">
                  <Bell className="w-3 h-3" /> Reminder
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-xs text-gray-400">
                  <BellOff className="w-3 h-3" /> No reminder
                </span>
              )}
              {!activity.count_towards_progress && (
                <span className="text-xs text-gray-400">Not counted in progress</span>
              )}
            </div>

            {activity.learning_target && (
              <p className="text-sm text-primary-text mt-2">🎯 {activity.learning_target}</p>
            )}
            {activity.description && (
              <p className="text-sm text-primary-text-secondary mt-1 line-clamp-2">{activity.description}</p>
            )}
            {activity.resource_url && (
              <a
                href={activity.resource_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs text-accent-hover hover:underline mt-2"
              >
                <ExternalLink className="w-3 h-3" /> Open resource
              </a>
            )}

            <div className="flex flex-wrap gap-2 mt-3">
              {!status ? (
                <>
                  <Button size="sm" onClick={() => onMark(occurrence, 'completed')} disabled={busy}>
                    <Check className="w-3.5 h-3.5" /> Complete
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => onMark(occurrence, 'skipped')} disabled={busy}>
                    <SkipForward className="w-3.5 h-3.5" /> Skip
                  </Button>
                </>
              ) : (
                <>
                  {status === 'skipped' && (
                    <Button size="sm" onClick={() => onMark(occurrence, 'completed')} disabled={busy}>
                      <Check className="w-3.5 h-3.5" /> Mark completed
                    </Button>
                  )}
                  <Button size="sm" variant="ghost" onClick={() => onUndo(occurrence)} disabled={busy}>
                    <Undo2 className="w-3.5 h-3.5" /> Undo
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
