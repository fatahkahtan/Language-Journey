-- ============================================================================
-- Language Journey - Initial Database Schema Migration
-- ============================================================================
-- Timezone: Asia/Jakarta (UTC+7)
-- Primary keys: UUID using gen_random_uuid()
-- Security: Row Level Security (RLS) on all tables
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================================================
-- 1. Auto-update updated_at trigger function
-- ============================================================================
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- ============================================================================
-- 2. Tables
-- ============================================================================

-- profiles
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT,
  timezone TEXT NOT NULL DEFAULT 'Asia/Jakarta',
  daily_target_minutes INTEGER NOT NULL DEFAULT 60 CHECK (daily_target_minutes > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- languages
CREATE TABLE public.languages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  code TEXT NOT NULL CHECK (code IN ('en', 'ar', 'zh', 'ko')),
  current_level TEXT NOT NULL DEFAULT 'Beginner',
  target_level TEXT NOT NULL DEFAULT 'Intermediate',
  learning_objective TEXT NOT NULL DEFAULT '',
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, code)
);

-- learning_schedule
CREATE TABLE public.learning_schedule (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  language_id UUID NOT NULL REFERENCES public.languages(id) ON DELETE CASCADE,
  day_of_week INTEGER NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, day_of_week)
);

-- scheduled_classes
CREATE TABLE public.scheduled_classes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  language_id UUID NOT NULL REFERENCES public.languages(id) ON DELETE CASCADE,
  day_of_week INTEGER NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  start_time TIME NOT NULL,
  end_time TIME,
  title TEXT NOT NULL,
  notes TEXT,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- daily_activities
CREATE TABLE public.daily_activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  language_id UUID NOT NULL REFERENCES public.languages(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  activity_type TEXT NOT NULL CHECK (activity_type IN ('vocabulary', 'listening', 'reading', 'speaking', 'writing', 'grammar', 'custom')),
  scheduled_date DATE NOT NULL,
  target_duration INTEGER NOT NULL DEFAULT 10 CHECK (target_duration > 0),
  actual_duration INTEGER,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'skipped')),
  notes TEXT,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- learning_logs
CREATE TABLE public.learning_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  language_id UUID NOT NULL REFERENCES public.languages(id) ON DELETE CASCADE,
  activity_type TEXT NOT NULL CHECK (activity_type IN ('vocabulary', 'listening', 'reading', 'speaking', 'writing', 'grammar', 'custom')),
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0),
  activity_date DATE NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- daily_reflections
CREATE TABLE public.daily_reflections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  language_id UUID NOT NULL REFERENCES public.languages(id) ON DELETE SET NULL,
  reflection_date DATE NOT NULL,
  what_learned TEXT,
  difficulties TEXT,
  tomorrow_focus TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, reflection_date)
);

-- vocabulary
CREATE TABLE public.vocabulary (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  language_id UUID NOT NULL REFERENCES public.languages(id) ON DELETE CASCADE,
  word TEXT NOT NULL,
  pronunciation TEXT,
  meaning TEXT NOT NULL,
  example_sentence TEXT,
  example_translation TEXT,
  category TEXT,
  source TEXT,
  mastery_status TEXT NOT NULL DEFAULT 'new' CHECK (mastery_status IN ('new', 'learning', 'review', 'mastered')),
  review_interval INTEGER NOT NULL DEFAULT 0,
  next_review_at DATE DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- vocabulary_reviews
CREATE TABLE public.vocabulary_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  vocabulary_id UUID NOT NULL REFERENCES public.vocabulary(id) ON DELETE CASCADE,
  review_date DATE NOT NULL DEFAULT CURRENT_DATE,
  result TEXT NOT NULL CHECK (result IN ('again', 'hard', 'good', 'easy')),
  previous_interval INTEGER NOT NULL DEFAULT 0,
  next_interval INTEGER NOT NULL DEFAULT 0,
  next_review_at DATE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- resources
CREATE TABLE public.resources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  language_id UUID NOT NULL REFERENCES public.languages(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  url TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'other' CHECK (category IN ('youtube', 'podcast', 'music', 'article', 'book', 'grammar', 'website', 'other')),
  difficulty TEXT NOT NULL DEFAULT 'beginner' CHECK (difficulty IN ('beginner', 'intermediate', 'advanced')),
  estimated_duration INTEGER,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'to_learn' CHECK (status IN ('to_learn', 'in_progress', 'completed', 'archived')),
  personal_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- practice_sessions
CREATE TABLE public.practice_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  language_id UUID NOT NULL REFERENCES public.languages(id) ON DELETE CASCADE,
  skill_type TEXT NOT NULL CHECK (skill_type IN ('listening', 'speaking', 'reading', 'writing', 'grammar')),
  title TEXT NOT NULL,
  prompt TEXT,
  written_answer TEXT,
  recording_path TEXT,
  duration_minutes INTEGER,
  self_rating INTEGER CHECK (self_rating IS NULL OR self_rating BETWEEN 1 AND 5),
  notes TEXT,
  practice_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- assessments
CREATE TABLE public.assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  language_id UUID NOT NULL REFERENCES public.languages(id) ON DELETE CASCADE,
  assessment_type TEXT NOT NULL,
  score NUMERIC(8,2) NOT NULL,
  maximum_score NUMERIC(8,2),
  assessment_date DATE NOT NULL DEFAULT CURRENT_DATE,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- goals
CREATE TABLE public.goals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  language_id UUID NOT NULL REFERENCES public.languages(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  goal_type TEXT NOT NULL DEFAULT 'milestone',
  target_value NUMERIC(10,2) NOT NULL DEFAULT 0,
  current_value NUMERIC(10,2) NOT NULL DEFAULT 0,
  deadline DATE,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'abandoned')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 3. Indexes
-- ============================================================================

CREATE INDEX idx_languages_user_id ON public.languages(user_id);
CREATE INDEX idx_languages_user_active ON public.languages(user_id, active);
CREATE INDEX idx_learning_schedule_user_id ON public.learning_schedule(user_id);
CREATE INDEX idx_learning_schedule_user_day ON public.learning_schedule(user_id, day_of_week);
CREATE INDEX idx_scheduled_classes_user_id ON public.scheduled_classes(user_id);
CREATE INDEX idx_daily_activities_user_date ON public.daily_activities(user_id, scheduled_date);
CREATE INDEX idx_daily_activities_lang_date ON public.daily_activities(language_id, scheduled_date);
CREATE INDEX idx_learning_logs_user_date ON public.learning_logs(user_id, activity_date DESC);
CREATE INDEX idx_learning_logs_lang_date ON public.learning_logs(language_id, activity_date DESC);
CREATE INDEX idx_daily_reflections_user_date ON public.daily_reflections(user_id, reflection_date DESC);
CREATE INDEX idx_vocabulary_user_id ON public.vocabulary(user_id);
CREATE INDEX idx_vocabulary_lang_id ON public.vocabulary(language_id);
CREATE INDEX idx_vocabulary_next_review ON public.vocabulary(user_id, next_review_at);
CREATE INDEX idx_vocabulary_lang_mastery ON public.vocabulary(language_id, mastery_status);
CREATE INDEX idx_vocabulary_reviews_vocab_id ON public.vocabulary_reviews(vocabulary_id);
CREATE INDEX idx_resources_user_lang ON public.resources(user_id, language_id);
CREATE INDEX idx_practice_sessions_user_date ON public.practice_sessions(user_id, practice_date DESC);
CREATE INDEX idx_assessments_user_date ON public.assessments(user_id, assessment_date DESC);
CREATE INDEX idx_goals_user_id ON public.goals(user_id);

-- ============================================================================
-- 4. Updated_at Triggers
-- ============================================================================

CREATE TRIGGER trg_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_languages_updated_at BEFORE UPDATE ON public.languages FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_learning_schedule_updated_at BEFORE UPDATE ON public.learning_schedule FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_scheduled_classes_updated_at BEFORE UPDATE ON public.scheduled_classes FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_daily_activities_updated_at BEFORE UPDATE ON public.daily_activities FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_daily_reflections_updated_at BEFORE UPDATE ON public.daily_reflections FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_vocabulary_updated_at BEFORE UPDATE ON public.vocabulary FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_resources_updated_at BEFORE UPDATE ON public.resources FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_goals_updated_at BEFORE UPDATE ON public.goals FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================================================
-- 5. Row Level Security (RLS)
-- ============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.languages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_schedule ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scheduled_classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_reflections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vocabulary ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vocabulary_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.practice_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.goals ENABLE ROW LEVEL SECURITY;

-- profiles (id = auth.uid())
CREATE POLICY "profiles_select" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "profiles_insert" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "profiles_update" ON public.profiles FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
CREATE POLICY "profiles_delete" ON public.profiles FOR DELETE USING (auth.uid() = id);

-- languages
CREATE POLICY "languages_select" ON public.languages FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "languages_insert" ON public.languages FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "languages_update" ON public.languages FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "languages_delete" ON public.languages FOR DELETE USING (auth.uid() = user_id);

-- learning_schedule
CREATE POLICY "schedule_select" ON public.learning_schedule FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "schedule_insert" ON public.learning_schedule FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "schedule_update" ON public.learning_schedule FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "schedule_delete" ON public.learning_schedule FOR DELETE USING (auth.uid() = user_id);

-- scheduled_classes
CREATE POLICY "classes_select" ON public.scheduled_classes FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "classes_insert" ON public.scheduled_classes FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "classes_update" ON public.scheduled_classes FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "classes_delete" ON public.scheduled_classes FOR DELETE USING (auth.uid() = user_id);

-- daily_activities
CREATE POLICY "activities_select" ON public.daily_activities FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "activities_insert" ON public.daily_activities FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "activities_update" ON public.daily_activities FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "activities_delete" ON public.daily_activities FOR DELETE USING (auth.uid() = user_id);

-- learning_logs
CREATE POLICY "logs_select" ON public.learning_logs FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "logs_insert" ON public.learning_logs FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "logs_update" ON public.learning_logs FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "logs_delete" ON public.learning_logs FOR DELETE USING (auth.uid() = user_id);

-- daily_reflections
CREATE POLICY "reflections_select" ON public.daily_reflections FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "reflections_insert" ON public.daily_reflections FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "reflections_update" ON public.daily_reflections FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "reflections_delete" ON public.daily_reflections FOR DELETE USING (auth.uid() = user_id);

-- vocabulary
CREATE POLICY "vocab_select" ON public.vocabulary FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "vocab_insert" ON public.vocabulary FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "vocab_update" ON public.vocabulary FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "vocab_delete" ON public.vocabulary FOR DELETE USING (auth.uid() = user_id);

-- vocabulary_reviews
CREATE POLICY "reviews_select" ON public.vocabulary_reviews FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "reviews_insert" ON public.vocabulary_reviews FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "reviews_update" ON public.vocabulary_reviews FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "reviews_delete" ON public.vocabulary_reviews FOR DELETE USING (auth.uid() = user_id);

-- resources
CREATE POLICY "resources_select" ON public.resources FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "resources_insert" ON public.resources FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "resources_update" ON public.resources FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "resources_delete" ON public.resources FOR DELETE USING (auth.uid() = user_id);

-- practice_sessions
CREATE POLICY "practice_select" ON public.practice_sessions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "practice_insert" ON public.practice_sessions FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "practice_update" ON public.practice_sessions FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "practice_delete" ON public.practice_sessions FOR DELETE USING (auth.uid() = user_id);

-- assessments
CREATE POLICY "assessments_select" ON public.assessments FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "assessments_insert" ON public.assessments FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "assessments_update" ON public.assessments FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "assessments_delete" ON public.assessments FOR DELETE USING (auth.uid() = user_id);

-- goals
CREATE POLICY "goals_select" ON public.goals FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "goals_insert" ON public.goals FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "goals_update" ON public.goals FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "goals_delete" ON public.goals FOR DELETE USING (auth.uid() = user_id);

-- ============================================================================
-- 6. New user initialization
-- ============================================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_en_id UUID;
  v_ar_id UUID;
  v_zh_id UUID;
  v_ko_id UUID;
BEGIN
  -- Create profile
  INSERT INTO public.profiles (id, display_name)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'display_name', NEW.raw_user_meta_data ->> 'name', split_part(NEW.email, '@', 1))
  ) ON CONFLICT (id) DO NOTHING;

  -- Create 4 languages
  INSERT INTO public.languages (user_id, code, name, current_level, target_level, learning_objective)
  VALUES (NEW.id, 'en', 'English', 'Intermediate', 'Advanced', 'Achieve TOEFL 700-800 or IELTS Band 7')
  ON CONFLICT (user_id, code) DO NOTHING
  RETURNING id INTO v_en_id;
  IF v_en_id IS NULL THEN SELECT id INTO v_en_id FROM public.languages WHERE user_id = NEW.id AND code = 'en'; END IF;

  INSERT INTO public.languages (user_id, code, name, current_level, target_level, learning_objective)
  VALUES (NEW.id, 'ar', 'Arabic', 'Intermediate', 'Advanced', 'Restore previous Arabic proficiency within 1-2 years')
  ON CONFLICT (user_id, code) DO NOTHING
  RETURNING id INTO v_ar_id;
  IF v_ar_id IS NULL THEN SELECT id INTO v_ar_id FROM public.languages WHERE user_id = NEW.id AND code = 'ar'; END IF;

  INSERT INTO public.languages (user_id, code, name, current_level, target_level, learning_objective)
  VALUES (NEW.id, 'zh', 'Mandarin', 'Beginner', 'Intermediate', 'Reach HSK 3 within two years')
  ON CONFLICT (user_id, code) DO NOTHING
  RETURNING id INTO v_zh_id;
  IF v_zh_id IS NULL THEN SELECT id INTO v_zh_id FROM public.languages WHERE user_id = NEW.id AND code = 'zh'; END IF;

  INSERT INTO public.languages (user_id, code, name, current_level, target_level, learning_objective)
  VALUES (NEW.id, 'ko', 'Korean', 'Beginner', 'Intermediate', 'Progress from passive familiarity to functional proficiency')
  ON CONFLICT (user_id, code) DO NOTHING
  RETURNING id INTO v_ko_id;
  IF v_ko_id IS NULL THEN SELECT id INTO v_ko_id FROM public.languages WHERE user_id = NEW.id AND code = 'ko'; END IF;

  -- Create default weekly schedule
  -- Mon=Korean, Tue=Korean, Wed=English, Thu=English, Fri=Arabic, Sat=Mandarin, Sun=Mandarin
  INSERT INTO public.learning_schedule (user_id, language_id, day_of_week) VALUES
    (NEW.id, v_zh_id, 0),  -- Sunday = Mandarin
    (NEW.id, v_ko_id, 1),  -- Monday = Korean
    (NEW.id, v_ko_id, 2),  -- Tuesday = Korean
    (NEW.id, v_en_id, 3),  -- Wednesday = English
    (NEW.id, v_en_id, 4),  -- Thursday = English
    (NEW.id, v_ar_id, 5),  -- Friday = Arabic
    (NEW.id, v_zh_id, 6)   -- Saturday = Mandarin
  ON CONFLICT (user_id, day_of_week) DO NOTHING;

  RETURN NEW;
END;
$$;

-- Trigger on new user creation
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
