import { Card } from '@/components/ui/Card';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Target, Clock } from 'lucide-react';
import { formatDuration } from '@/utils/dates';

interface DailyProgressCardProps {
  completed: number;
  total: number;
  minutes: number;
  targetMinutes: number;
}

export function DailyProgressCard({ completed, total, minutes, targetMinutes }: DailyProgressCardProps) {
  const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;

  return (
    <Card>
      <div className="flex items-center gap-2 mb-3">
        <Target className="w-4 h-4 text-primary-text-secondary" />
        <span className="text-xs font-medium text-primary-text-secondary uppercase tracking-wide">Daily Progress</span>
      </div>
      <div className="flex items-baseline gap-2 mb-3">
        <span className="text-3xl font-bold text-primary-text">{percentage}%</span>
        <span className="text-sm text-primary-text-secondary">{completed}/{total} activities</span>
      </div>
      <ProgressBar value={completed} max={total > 0 ? total : 1} size="md" />
      <div className="flex items-center gap-1 mt-3 text-xs text-primary-text-secondary">
        <Clock className="w-3.5 h-3.5" />
        <span>{formatDuration(minutes)} / {formatDuration(targetMinutes)}</span>
      </div>
    </Card>
  );
}
