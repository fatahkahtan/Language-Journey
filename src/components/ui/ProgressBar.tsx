interface ProgressBarProps {
  value: number;
  max?: number;
  color?: string;
  size?: 'sm' | 'md';
  showLabel?: boolean;
}

export function ProgressBar({ value, max = 100, color = '#7C9A82', size = 'sm', showLabel = false }: ProgressBarProps) {
  const percentage = Math.min(Math.round((value / max) * 100), 100);
  const heightClass = size === 'sm' ? 'h-1.5' : 'h-2.5';

  return (
    <div className="flex items-center gap-2">
      <div className={`flex-1 bg-gray-100 rounded-full ${heightClass} overflow-hidden`}>
        <div
          className={`${heightClass} rounded-full transition-all duration-500`}
          style={{ width: `${percentage}%`, backgroundColor: color }}
        />
      </div>
      {showLabel && <span className="text-xs text-primary-text-secondary font-medium min-w-[32px] text-right">{percentage}%</span>}
    </div>
  );
}
