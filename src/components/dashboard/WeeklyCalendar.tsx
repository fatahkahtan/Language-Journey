import { Card } from '@/components/ui/Card';
import { LANGUAGES, DEFAULT_SCHEDULE } from '@/utils/constants';
import { getWeekDays, formatDate, getDayOfWeek } from '@/utils/dates';
import { isSameDay } from 'date-fns';
import type { LanguageCode } from '@/types';

export function WeeklyCalendar() {
  const weekDays = getWeekDays();
  const todayDow = getDayOfWeek();

  return (
    <Card>
      <h3 className="text-sm font-semibold text-primary-text mb-3">This Week</h3>
      <div className="space-y-1.5">
        {weekDays.map((day) => {
          const dow = day.getDay();
          const langCode = DEFAULT_SCHEDULE[dow] as LanguageCode;
          const lang = LANGUAGES[langCode];
          const isToday = dow === todayDow && isSameDay(day, new Date());

          return (
            <div
              key={dow}
              className={`flex items-center gap-3 px-3 py-2 rounded-lg ${
                isToday ? 'bg-accent-light' : ''
              }`}
            >
              <span className={`text-xs font-medium w-8 ${isToday ? 'text-accent' : 'text-primary-text-secondary'}`}>
                {formatDate(day, 'EEE')}
              </span>
              <span className="text-sm">{lang.icon}</span>
              <span className={`text-sm ${isToday ? 'font-medium text-accent' : 'text-primary-text'}`}>
                {lang.name}
              </span>
              {isToday && (
                <span className="ml-auto text-[10px] font-medium text-accent bg-white px-2 py-0.5 rounded-full">
                  Today
                </span>
              )}
            </div>
          );
        })}
      </div>
    </Card>
  );
}
