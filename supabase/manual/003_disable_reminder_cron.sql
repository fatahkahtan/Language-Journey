-- Manual: stop the reminder scheduler (safe to run anytime).
select cron.unschedule('send-reminders-every-minute');
select cron.unschedule('cleanup-notification-logs-daily');
