import type { LanguageInfo, LanguageCode, DefaultActivity } from '@/types';

export const LANGUAGES: Record<LanguageCode, LanguageInfo> = {
  en: {
    code: 'en',
    name: 'English',
    nativeName: 'English',
    color: '#8BA4C4',
    bgColor: '#EDF2F7',
    icon: '🇬🇧',
  },
  ar: {
    code: 'ar',
    name: 'Arabic',
    nativeName: 'العربية',
    color: '#D4C5A9',
    bgColor: '#FAF5EB',
    icon: '🇸🇦',
  },
  zh: {
    code: 'zh',
    name: 'Mandarin',
    nativeName: '中文',
    color: '#E8837C',
    bgColor: '#FDF2F1',
    icon: '🇨🇳',
  },
  ko: {
    code: 'ko',
    name: 'Korean',
    nativeName: '한국어',
    color: '#A594C8',
    bgColor: '#F3F0F9',
    icon: '🇰🇷',
  },
};

export const DEFAULT_SCHEDULE: Record<number, LanguageCode> = {
  0: 'zh', // Sunday
  1: 'ko', // Monday
  2: 'ko', // Tuesday
  3: 'en', // Wednesday
  4: 'en', // Thursday
  5: 'ar', // Friday
  6: 'zh', // Saturday
};

export const DEFAULT_ACTIVITIES: DefaultActivity[] = [
  { title: 'Vocabulary', type: 'vocabulary', targetDuration: 10 },
  { title: 'Listening', type: 'listening', targetDuration: 15 },
  { title: 'Reading', type: 'reading', targetDuration: 10 },
  { title: 'Speaking', type: 'speaking', targetDuration: 15 },
  { title: 'Writing', type: 'writing', targetDuration: 10 },
];

export const TIMEZONE = 'Asia/Jakarta';

export const REVIEW_INTERVALS = [0, 1, 3, 7, 14, 30];

export const MASTERY_COLORS = {
  new: '#94A3B8',
  learning: '#F59E0B',
  review: '#8BA4C4',
  mastered: '#22C55E',
};

export const SKILL_TYPES = ['listening', 'speaking', 'reading', 'writing', 'grammar'] as const;

export const DAILY_TARGET_MINUTES = 60;
