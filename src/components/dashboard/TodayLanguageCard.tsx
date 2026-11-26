import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import type { LanguageInfo } from '@/types';
import { Calendar } from 'lucide-react';

interface TodayLanguageCardProps {
  language: LanguageInfo;
}

export function TodayLanguageCard({ language }: TodayLanguageCardProps) {
  return (
    <Card className="relative overflow-hidden">
      <div className="absolute top-0 right-0 w-24 h-24 opacity-10 text-6xl flex items-center justify-center">
        {language.icon}
      </div>
      <div className="flex items-center gap-2 mb-3">
        <Calendar className="w-4 h-4 text-primary-text-secondary" />
        <span className="text-xs font-medium text-primary-text-secondary uppercase tracking-wide">Today's Language</span>
      </div>
      <div className="flex items-center gap-3">
        <span className="text-3xl">{language.icon}</span>
        <div>
          <h2 className="text-xl font-bold text-primary-text">{language.name}</h2>
          <p
            className="text-sm"
            style={{ color: language.color }}
            dir={language.code === 'ar' ? 'rtl' : undefined}
          >
            {language.nativeName}
          </p>
        </div>
      </div>
      <div className="mt-3">
        <Badge color={language.color} bgColor={language.bgColor}>
          {language.name} Day
        </Badge>
      </div>
    </Card>
  );
}
