// Language codes
export type LanguageCode = 'en' | 'ar' | 'zh' | 'ko';

// Language info with display names, colors, etc.
export interface LanguageInfo {
  code: LanguageCode;
  name: string;
  nativeName: string;
  color: string;
  bgColor: string;
  icon: string; // emoji flag
}

// Database row types (matching Supabase schema)
export interface Profile {
  id: string;
  display_name: string;
  timezone: string;
  daily_target_minutes: number;
  created_at: string;
  updated_at: string;
}

export interface Language {
  id: string;
  user_id: string;
  name: string;
  code: LanguageCode;
  current_level: string;
  target_level: string;
  learning_objective: string;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface LearningSchedule {
  id: string;
  user_id: string;
  language_id: string;
  day_of_week: number; // 0=Sunday, 1=Monday...6=Saturday
  active: boolean;
}

export interface ScheduledClass {
  id: string;
  user_id: string;
  language_id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  title: string;
  notes: string | null;
  active: boolean;
}

export interface DailyActivity {
  id: string;
  user_id: string;
  language_id: string;
  title: string;
  activity_type: ActivityType;
  scheduled_date: string;
  target_duration: number;
  actual_duration: number | null;
  status: ActivityStatus;
  notes: string | null;
  completed_at: string | null;
  created_at: string;
}

export type ActivityType = 'vocabulary' | 'listening' | 'reading' | 'speaking' | 'writing' | 'grammar' | 'custom';
export type ActivityStatus = 'pending' | 'completed' | 'skipped';

export interface LearningLog {
  id: string;
  user_id: string;
  language_id: string;
  activity_type: ActivityType;
  duration_minutes: number;
  activity_date: string;
  notes: string | null;
  created_at: string;
}

export interface DailyReflection {
  id: string;
  user_id: string;
  language_id: string;
  reflection_date: string;
  what_learned: string;
  difficulties: string | null;
  tomorrow_focus: string | null;
  created_at: string;
}

export interface Vocabulary {
  id: string;
  user_id: string;
  language_id: string;
  word: string;
  pronunciation: string | null;
  meaning: string;
  example_sentence: string | null;
  example_translation: string | null;
  category: string | null;
  source: string | null;
  mastery_status: MasteryStatus;
  review_interval: number;
  next_review_at: string | null;
  created_at: string;
  updated_at: string;
}

export type MasteryStatus = 'new' | 'learning' | 'review' | 'mastered';

export interface VocabularyReview {
  id: string;
  user_id: string;
  vocabulary_id: string;
  review_date: string;
  result: ReviewResult;
  previous_interval: number;
  next_interval: number;
  next_review_at: string;
}

export type ReviewResult = 'again' | 'hard' | 'good' | 'easy';

export interface Resource {
  id: string;
  user_id: string;
  language_id: string;
  title: string;
  url: string;
  category: ResourceCategory;
  difficulty: DifficultyLevel;
  estimated_duration: number | null;
  description: string | null;
  status: ResourceStatus;
  personal_notes: string | null;
  created_at: string;
  updated_at: string;
}

export type ResourceCategory = 'youtube' | 'podcast' | 'music' | 'article' | 'book' | 'grammar' | 'website' | 'other';
export type ResourceStatus = 'to_learn' | 'in_progress' | 'completed' | 'archived';
export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced';

export interface PracticeSession {
  id: string;
  user_id: string;
  language_id: string;
  skill_type: SkillType;
  title: string;
  prompt: string | null;
  written_answer: string | null;
  recording_path: string | null;
  duration_minutes: number | null;
  self_rating: number | null;
  notes: string | null;
  practice_date: string;
  created_at: string;
}

export type SkillType = 'listening' | 'speaking' | 'reading' | 'writing' | 'grammar';

export interface Assessment {
  id: string;
  user_id: string;
  language_id: string;
  assessment_type: string;
  score: number;
  maximum_score: number | null;
  assessment_date: string;
  notes: string | null;
  created_at: string;
}

export interface Goal {
  id: string;
  user_id: string;
  language_id: string;
  title: string;
  goal_type: string;
  target_value: number;
  current_value: number;
  deadline: string | null;
  status: GoalStatus;
  created_at: string;
}

export type GoalStatus = 'active' | 'completed' | 'abandoned';

// UI-specific types
export interface DaySchedule {
  dayOfWeek: number;
  dayName: string;
  language: LanguageInfo | null;
  isToday: boolean;
}

export interface StreakInfo {
  currentStreak: number;
  longestStreak: number;
  totalLearningDays: number;
  lastActivityDate: string | null;
}

export interface DailyProgress {
  totalActivities: number;
  completedActivities: number;
  skippedActivities: number;
  totalTargetMinutes: number;
  actualMinutes: number;
  percentage: number;
}

// Default activities
export interface DefaultActivity {
  title: string;
  type: ActivityType;
  targetDuration: number;
}
