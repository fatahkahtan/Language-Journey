-- ============================================================================
-- MANUAL, NOT AUTO-APPLIED (kept outside supabase/migrations on purpose).
-- Run ONLY after:
--   1. migration 002 is applied,
--   2. Edge Function `send-reminders` is deployed with --no-verify-jwt,
--   3. function secrets are set (VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT,
--      REMINDER_CRON_SECRET),
--   4. extensions pg_cron + pg_net are enabled (Dashboard > Database > Extensions),
--   5. you explicitly approved enabling it.
--
-- Replace <PROJECT_REF> below. Do NOT paste secrets into this file.
-- Store the cron secret in Vault once (run in SQL editor, value typed there only):
--   select vault.create_secret('<same value as REMINDER_CRON_SECRET>', 'reminder_cron_secret');
-- ============================================================================

select cron.schedule(
  'send-reminders-every-minute',
  '* * * * *',
  $$
  select net.http_post(
    url := 'https://<PROJECT_REF>.supabase.co/functions/v1/send-reminders',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'reminder_cron_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 20000
  );
  $$
);

-- Optional housekeeping (keep 30 days of delivery logs):
select cron.schedule(
  'cleanup-notification-logs-daily',
  '15 3 * * *',
  $$ delete from public.notification_logs where created_at < now() - interval '30 days'; $$
);
