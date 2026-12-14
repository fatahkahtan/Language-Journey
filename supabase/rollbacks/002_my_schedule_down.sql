-- Rollback for 002_my_schedule.sql (manual use only; NOT part of the migration chain).
-- Removes ONLY objects created by 002. Existing tables/data (incl. learning_logs) are untouched.
-- Note: learning_logs rows created by completing schedule activities are kept on purpose.
-- If the reminder cron job was enabled, run supabase/manual/003_disable_reminder_cron.sql first.

DROP FUNCTION IF EXISTS public.claim_due_reminders(TIMESTAMPTZ, INTEGER);
DROP FUNCTION IF EXISTS public.register_push_subscription(TEXT, TEXT, TEXT, TEXT);
DROP TABLE IF EXISTS public.notification_logs;
DROP TABLE IF EXISTS public.notification_settings;
DROP TABLE IF EXISTS public.push_subscriptions;
DROP TABLE IF EXISTS public.schedule_completions;
DROP TABLE IF EXISTS public.schedule_activities;
DROP FUNCTION IF EXISTS public.validate_schedule_timezone();
