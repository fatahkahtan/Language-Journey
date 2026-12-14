-- ============================================================================
-- Language Journey - Migration 002: My Schedule & Push Notifications
-- ============================================================================
-- ADDITIVE ONLY. Does not alter any object created in 001_initial_schema.sql.
-- New tables: schedule_activities, schedule_completions, push_subscriptions,
--             notification_settings, notification_logs
-- New functions: validate_schedule_timezone, register_push_subscription,
--                claim_due_reminders (service_role only)
-- Rollback: supabase/rollbacks/002_my_schedule_down.sql
-- Timezone default: Asia/Jakarta. Local time is stored as TIME + IANA timezone;
-- UTC instants are computed at send time (DST-safe).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. schedule_activities
-- ----------------------------------------------------------------------------
CREATE TABLE public.schedule_activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  language_id UUID NOT NULL REFERENCES public.languages(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 120),
  description TEXT CHECK (description IS NULL OR char_length(description) <= 2000),
  learning_target TEXT CHECK (learning_target IS NULL OR char_length(learning_target) <= 300),
  duration_minutes INTEGER NOT NULL DEFAULT 15 CHECK (duration_minutes BETWEEN 1 AND 600),
  start_time TIME NOT NULL,
  timezone TEXT NOT NULL DEFAULT 'Asia/Jakarta',
  -- Day numbers follow JS/Postgres dow: 0 = Sunday ... 6 = Saturday
  recurrence_days SMALLINT[],
  one_time_date DATE,
  resource_url TEXT CHECK (resource_url IS NULL OR resource_url ~* '^https?://'),
  reminder_enabled BOOLEAN NOT NULL DEFAULT true,
  count_towards_progress BOOLEAN NOT NULL DEFAULT true,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  -- Exactly one scheduling mode: recurring (days) XOR one-time (date)
  CONSTRAINT schedule_activities_mode_chk CHECK (
    (one_time_date IS NOT NULL AND recurrence_days IS NULL)
    OR
    (
      one_time_date IS NULL
      AND recurrence_days IS NOT NULL
      AND cardinality(recurrence_days) BETWEEN 1 AND 7
      AND recurrence_days <@ ARRAY[0,1,2,3,4,5,6]::SMALLINT[]
    )
  )
);

CREATE OR REPLACE FUNCTION public.validate_schedule_timezone()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public, pg_catalog AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_catalog.pg_timezone_names WHERE name = NEW.timezone) THEN
    RAISE EXCEPTION 'Invalid timezone: %', NEW.timezone USING ERRCODE = '22023';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_schedule_activities_tz
  BEFORE INSERT OR UPDATE OF timezone ON public.schedule_activities
  FOR EACH ROW EXECUTE FUNCTION public.validate_schedule_timezone();

CREATE TRIGGER trg_schedule_activities_updated_at
  BEFORE UPDATE ON public.schedule_activities
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX idx_schedule_activities_user ON public.schedule_activities(user_id);
CREATE INDEX idx_schedule_activities_reminders
  ON public.schedule_activities(user_id) WHERE active AND reminder_enabled;

-- ----------------------------------------------------------------------------
-- 2. schedule_completions  (one record per activity per occurrence date)
-- ----------------------------------------------------------------------------
CREATE TABLE public.schedule_completions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  activity_id UUID NOT NULL REFERENCES public.schedule_activities(id) ON DELETE CASCADE,
  occurrence_date DATE NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('completed', 'skipped')),
  completed_at TIMESTAMPTZ,
  learning_log_id UUID REFERENCES public.learning_logs(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT schedule_completions_unique_occurrence UNIQUE (activity_id, occurrence_date)
);

CREATE TRIGGER trg_schedule_completions_updated_at
  BEFORE UPDATE ON public.schedule_completions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX idx_schedule_completions_user_date
  ON public.schedule_completions(user_id, occurrence_date DESC);

-- ----------------------------------------------------------------------------
-- 3. push_subscriptions  (multi-device; endpoint globally unique)
-- ----------------------------------------------------------------------------
CREATE TABLE public.push_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  endpoint TEXT NOT NULL UNIQUE,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  user_agent TEXT,
  last_success_at TIMESTAMPTZ,
  failed_count INTEGER NOT NULL DEFAULT 0,
  disabled_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_push_subscriptions_updated_at
  BEFORE UPDATE ON public.push_subscriptions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX idx_push_subscriptions_user_active
  ON public.push_subscriptions(user_id) WHERE disabled_at IS NULL;

-- ----------------------------------------------------------------------------
-- 4. notification_settings  (one row per user)
-- ----------------------------------------------------------------------------
CREATE TABLE public.notification_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  push_enabled BOOLEAN NOT NULL DEFAULT false,
  lead_minutes INTEGER NOT NULL DEFAULT 5 CHECK (lead_minutes BETWEEN 0 AND 120),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_notification_settings_updated_at
  BEFORE UPDATE ON public.notification_settings
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ----------------------------------------------------------------------------
-- 5. notification_logs  (backend-managed; unique key = idempotency)
-- ----------------------------------------------------------------------------
CREATE TABLE public.notification_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  activity_id UUID NOT NULL REFERENCES public.schedule_activities(id) ON DELETE CASCADE,
  occurrence_date DATE NOT NULL,
  subscription_id UUID NOT NULL REFERENCES public.push_subscriptions(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'failed', 'expired')),
  http_status INTEGER,
  error_message TEXT,
  attempts INTEGER NOT NULL DEFAULT 1,
  sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT notification_logs_unique_delivery UNIQUE (activity_id, occurrence_date, subscription_id)
);

CREATE INDEX idx_notification_logs_created ON public.notification_logs(created_at);

-- ----------------------------------------------------------------------------
-- 6. Row Level Security
-- ----------------------------------------------------------------------------
ALTER TABLE public.schedule_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schedule_completions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_logs ENABLE ROW LEVEL SECURITY;

-- schedule_activities (language must belong to the same user)
CREATE POLICY "sched_act_select" ON public.schedule_activities FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "sched_act_insert" ON public.schedule_activities FOR INSERT WITH CHECK (
  auth.uid() = user_id
  AND EXISTS (SELECT 1 FROM public.languages l WHERE l.id = language_id AND l.user_id = auth.uid())
);
CREATE POLICY "sched_act_update" ON public.schedule_activities FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (
  auth.uid() = user_id
  AND EXISTS (SELECT 1 FROM public.languages l WHERE l.id = language_id AND l.user_id = auth.uid())
);
CREATE POLICY "sched_act_delete" ON public.schedule_activities FOR DELETE USING (auth.uid() = user_id);

-- schedule_completions (activity and optional log must belong to the same user)
CREATE POLICY "sched_comp_select" ON public.schedule_completions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "sched_comp_insert" ON public.schedule_completions FOR INSERT WITH CHECK (
  auth.uid() = user_id
  AND EXISTS (SELECT 1 FROM public.schedule_activities a WHERE a.id = activity_id AND a.user_id = auth.uid())
  AND (learning_log_id IS NULL OR EXISTS (SELECT 1 FROM public.learning_logs g WHERE g.id = learning_log_id AND g.user_id = auth.uid()))
);
CREATE POLICY "sched_comp_update" ON public.schedule_completions FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (
  auth.uid() = user_id
  AND EXISTS (SELECT 1 FROM public.schedule_activities a WHERE a.id = activity_id AND a.user_id = auth.uid())
  AND (learning_log_id IS NULL OR EXISTS (SELECT 1 FROM public.learning_logs g WHERE g.id = learning_log_id AND g.user_id = auth.uid()))
);
CREATE POLICY "sched_comp_delete" ON public.schedule_completions FOR DELETE USING (auth.uid() = user_id);

-- push_subscriptions (inserts/re-assignments go through register_push_subscription)
CREATE POLICY "push_sub_select" ON public.push_subscriptions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "push_sub_update" ON public.push_subscriptions FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "push_sub_delete" ON public.push_subscriptions FOR DELETE USING (auth.uid() = user_id);

-- notification_settings
CREATE POLICY "notif_set_select" ON public.notification_settings FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "notif_set_insert" ON public.notification_settings FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "notif_set_update" ON public.notification_settings FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "notif_set_delete" ON public.notification_settings FOR DELETE USING (auth.uid() = user_id);

-- notification_logs: RLS enabled with NO policies => no client access at all.
-- Only the service role (Edge Function) bypasses RLS.

-- ----------------------------------------------------------------------------
-- 7. register_push_subscription: upsert a device subscription for auth.uid()
--    (SECURITY DEFINER so a device that switches account can be re-assigned)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.register_push_subscription(
  p_endpoint TEXT,
  p_p256dh TEXT,
  p_auth TEXT,
  p_user_agent TEXT DEFAULT NULL
) RETURNS UUID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_catalog AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_id UUID;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated' USING ERRCODE = '28000';
  END IF;
  IF p_endpoint !~* '^https://' OR coalesce(p_p256dh, '') = '' OR coalesce(p_auth, '') = '' THEN
    RAISE EXCEPTION 'Invalid push subscription' USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.push_subscriptions AS ps (user_id, endpoint, p256dh, auth, user_agent)
  VALUES (v_uid, p_endpoint, p_p256dh, p_auth, left(p_user_agent, 400))
  ON CONFLICT (endpoint) DO UPDATE
    SET user_id = EXCLUDED.user_id,
        p256dh = EXCLUDED.p256dh,
        auth = EXCLUDED.auth,
        user_agent = EXCLUDED.user_agent,
        failed_count = 0,
        disabled_at = NULL
  RETURNING ps.id INTO v_id;

  RETURN v_id;
END;
$$;

REVOKE ALL ON FUNCTION public.register_push_subscription(TEXT, TEXT, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.register_push_subscription(TEXT, TEXT, TEXT, TEXT) TO authenticated;

-- ----------------------------------------------------------------------------
-- 8. claim_due_reminders: atomically select + claim reminders due now.
--    * reminder instant = start (in activity timezone) - lead_minutes
--    * due when reminder instant is within (now - window, now] and start > now
--    * skips inactive / reminder-off / push-off / completed or skipped / disabled subs
--    * the unique notification_logs row is the idempotency lock:
--        new          -> inserted as 'pending'
--        failed (<3)  -> re-claimed (bounded retry)
--        pending/sent/expired/failed>=3 -> never returned again
--    Crashed 'pending' rows are NOT re-sent (at-most-once bias, no duplicates).
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.claim_due_reminders(
  p_now TIMESTAMPTZ DEFAULT now(),
  p_window_minutes INTEGER DEFAULT 10
) RETURNS TABLE (
  log_id UUID,
  activity_id UUID,
  user_id UUID,
  occurrence_date DATE,
  title TEXT,
  learning_target TEXT,
  start_time TIME,
  timezone TEXT,
  language_code TEXT,
  language_name TEXT,
  lead_minutes INTEGER,
  subscription_id UUID,
  endpoint TEXT,
  p256dh TEXT,
  auth TEXT,
  attempts INTEGER
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_catalog AS $$
#variable_conflict use_column
BEGIN
  RETURN QUERY
  WITH cand AS (
    SELECT
      a.id AS c_activity_id,
      a.user_id AS c_user_id,
      d.occ AS c_occ,
      a.title AS c_title,
      a.learning_target AS c_target,
      a.start_time AS c_start,
      a.timezone AS c_tz,
      l.code AS c_lang_code,
      l.name AS c_lang_name,
      s.lead_minutes AS c_lead,
      ps.id AS c_sub_id,
      ps.endpoint AS c_endpoint,
      ps.p256dh AS c_p256dh,
      ps.auth AS c_auth
    FROM public.schedule_activities a
    JOIN public.notification_settings s ON s.user_id = a.user_id AND s.push_enabled
    JOIN public.languages l ON l.id = a.language_id
    JOIN public.push_subscriptions ps ON ps.user_id = a.user_id AND ps.disabled_at IS NULL
    CROSS JOIN LATERAL (
      SELECT ((p_now AT TIME ZONE a.timezone)::date + g) AS occ
      FROM generate_series(-1, 1) AS g
    ) d
    WHERE a.active
      AND a.reminder_enabled
      AND (
        (a.one_time_date IS NOT NULL AND a.one_time_date = d.occ)
        OR (a.recurrence_days IS NOT NULL AND extract(dow FROM d.occ)::smallint = ANY (a.recurrence_days))
      )
      AND ((d.occ + a.start_time) AT TIME ZONE a.timezone) > p_now
      AND ((d.occ + a.start_time) AT TIME ZONE a.timezone) - make_interval(mins => s.lead_minutes) <= p_now
      AND ((d.occ + a.start_time) AT TIME ZONE a.timezone) - make_interval(mins => s.lead_minutes)
            > p_now - make_interval(mins => p_window_minutes)
      AND NOT EXISTS (
        SELECT 1 FROM public.schedule_completions c
        WHERE c.activity_id = a.id AND c.occurrence_date = d.occ
      )
  ),
  claimed AS (
    INSERT INTO public.notification_logs AS nl (activity_id, occurrence_date, subscription_id, status, attempts)
    SELECT c_activity_id, c_occ, c_sub_id, 'pending', 1 FROM cand
    ON CONFLICT ON CONSTRAINT notification_logs_unique_delivery DO UPDATE
      SET status = 'pending', attempts = nl.attempts + 1
      WHERE nl.status = 'failed' AND nl.attempts < 3
    RETURNING nl.id AS n_id, nl.activity_id AS n_activity_id, nl.occurrence_date AS n_occ,
              nl.subscription_id AS n_sub_id, nl.attempts AS n_attempts
  )
  SELECT
    cl.n_id, c.c_activity_id, c.c_user_id, c.c_occ, c.c_title, c.c_target, c.c_start, c.c_tz,
    c.c_lang_code, c.c_lang_name, c.c_lead, c.c_sub_id, c.c_endpoint, c.c_p256dh, c.c_auth, cl.n_attempts
  FROM claimed cl
  JOIN cand c ON c.c_activity_id = cl.n_activity_id
             AND c.c_occ = cl.n_occ
             AND c.c_sub_id = cl.n_sub_id;
END;
$$;

REVOKE ALL ON FUNCTION public.claim_due_reminders(TIMESTAMPTZ, INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_due_reminders(TIMESTAMPTZ, INTEGER) TO service_role;
