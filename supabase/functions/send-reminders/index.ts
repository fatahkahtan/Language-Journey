// Supabase Edge Function: send-reminders
//
// Two entry points (deploy with --no-verify-jwt; auth is enforced in code):
//   1. Cron:  POST with header `x-cron-secret: <REMINDER_CRON_SECRET>`
//             -> claims due reminders via RPC claim_due_reminders and sends Web Push.
//   2. Test:  POST {"mode":"test"} with `Authorization: Bearer <user access token>`
//             -> sends a test notification to the caller's own active devices.
//
// Required secrets (set in Supabase, NEVER in frontend / repo):
//   VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (mailto:...), REMINDER_CRON_SECRET
// Auto-provided by Supabase: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_ANON_KEY
//
// STATUS: written but NOT deployed or exercised against real push services.

import { createClient } from 'npm:@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';

const MAX_FAILED_BEFORE_DISABLE = 10;

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, content-type, x-client-info, apikey, x-cron-secret',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function timingSafeEqual(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const x = enc.encode(a);
  const y = enc.encode(b);
  if (x.length !== y.length) return false;
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

// ---------------------------------------------------------------------------
// Message copy: personal, motivating, uses language + activity + target
// ---------------------------------------------------------------------------
const TEMPLATES: Record<string, ((p: Ctx) => string)[]> = {
  ko: [
    (p) => `Your Korean ${p.act} starts in ${p.min} minutes. Let's keep your streak going!`,
    (p) => `Your Korean journey continues! ${p.act} begins in ${p.min} minutes${p.goal}.`,
  ],
  zh: [
    (p) => `Your Mandarin ${p.act} starts in ${p.min} minutes. A small step today brings you closer to your goal.`,
    (p) => `Your Mandarin journey is calling! ${p.act} begins in ${p.min} minutes${p.goal}.`,
  ],
  en: [
    (p) => `Ready for English practice? ${p.act} starts in ${p.min} minutes${p.goal}. Your future self will thank you.`,
    (p) => `Keep your English journey moving! ${p.act} is almost here (${p.min} min).`,
  ],
  ar: [
    (p) => `Time to reconnect with Arabic. ${p.act} starts in ${p.min} minutes${p.goal}. Every session counts.`,
    (p) => `Your Arabic journey continues! ${p.act} begins in ${p.min} minutes.`,
  ],
};

interface Ctx {
  act: string;
  min: number;
  goal: string;
}

function buildBody(row: Reminder): string {
  const ctx: Ctx = {
    act: row.title,
    min: row.lead_minutes,
    goal: row.learning_target ? ` — goal: ${row.learning_target}` : '',
  };
  const list = TEMPLATES[row.language_code] ?? TEMPLATES.en;
  // Deterministic variant per activity/date so retries send identical text
  const seed = [...(row.activity_id + row.occurrence_date)].reduce((s, c) => s + c.charCodeAt(0), 0);
  const body = list[seed % list.length](ctx);
  return body.length > 220 ? body.slice(0, 217) + '...' : body;
}

interface Reminder {
  log_id: string;
  activity_id: string;
  user_id: string;
  occurrence_date: string;
  title: string;
  learning_target: string | null;
  start_time: string;
  timezone: string;
  language_code: string;
  language_name: string;
  lead_minutes: number;
  subscription_id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  attempts: number;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const url = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const vapidPublic = Deno.env.get('VAPID_PUBLIC_KEY');
  const vapidPrivate = Deno.env.get('VAPID_PRIVATE_KEY');
  const vapidSubject = Deno.env.get('VAPID_SUBJECT');
  const cronSecret = Deno.env.get('REMINDER_CRON_SECRET');

  if (!url || !serviceKey || !vapidPublic || !vapidPrivate || !vapidSubject) {
    return json({ error: 'Server not configured' }, 500);
  }

  webpush.setVapidDetails(vapidSubject, vapidPublic, vapidPrivate);
  const admin = createClient(url, serviceKey, { auth: { persistSession: false } });

  let payloadIn: { mode?: string } = {};
  try {
    payloadIn = await req.json();
  } catch {
    /* empty body is fine for cron */
  }

  // ------------------------------- TEST MODE -------------------------------
  if (payloadIn.mode === 'test') {
    const token = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
    if (!token) return json({ error: 'Unauthorized' }, 401);
    const { data: u, error: uErr } = await admin.auth.getUser(token);
    if (uErr || !u?.user) return json({ error: 'Unauthorized' }, 401);

    const { data: subs, error } = await admin
      .from('push_subscriptions')
      .select('id, endpoint, p256dh, auth')
      .eq('user_id', u.user.id)
      .is('disabled_at', null);
    if (error) return json({ error: 'Could not load subscriptions' }, 500);
    if (!subs?.length) return json({ sent: 0, failed: 0, note: 'No active device' });

    const body = JSON.stringify({
      title: 'Language Journey 🌱',
      body: 'Push notifications are working on this device. Happy learning!',
      url: '/schedule',
      tag: 'lj-test',
    });
    let sent = 0;
    let failed = 0;
    for (const s of subs) {
      try {
        await webpush.sendNotification(
          { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          body,
          { TTL: 300, urgency: 'normal' },
        );
        sent++;
      } catch (e) {
        failed++;
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) {
          await admin.from('push_subscriptions').update({ disabled_at: new Date().toISOString() }).eq('id', s.id);
        }
      }
    }
    return json({ sent, failed });
  }

  // ------------------------------- CRON MODE -------------------------------
  const provided = req.headers.get('x-cron-secret') ?? '';
  if (!cronSecret || !timingSafeEqual(provided, cronSecret)) {
    return json({ error: 'Unauthorized' }, 401);
  }

  const { data, error } = await admin.rpc('claim_due_reminders', { p_window_minutes: 10 });
  if (error) {
    console.error('claim_due_reminders failed', error.message);
    return json({ error: 'claim failed' }, 500);
  }

  const rows = (data ?? []) as Reminder[];
  let sent = 0;
  let failed = 0;
  let expired = 0;

  // Per-subscription isolation: one failure never stops the others.
  await Promise.all(
    rows.map(async (r) => {
      const message = JSON.stringify({
        title: 'Time for your language journey! 🌱',
        body: buildBody(r),
        url: `/schedule?activity=${r.activity_id}&date=${r.occurrence_date}`,
        tag: `lj-${r.activity_id}-${r.occurrence_date}`,
      });

      try {
        await webpush.sendNotification(
          { endpoint: r.endpoint, keys: { p256dh: r.p256dh, auth: r.auth } },
          message,
          { TTL: r.lead_minutes * 60, urgency: 'high' },
        );
        sent++;
        const now = new Date().toISOString();
        await admin
          .from('notification_logs')
          .update({ status: 'sent', http_status: 201, sent_at: now, error_message: null })
          .eq('id', r.log_id);
        await admin
          .from('push_subscriptions')
          .update({ last_success_at: now, failed_count: 0 })
          .eq('id', r.subscription_id);
      } catch (e) {
        const err = e as { statusCode?: number; body?: string; message?: string };
        const code = err.statusCode ?? null;
        const msg = String(err.body ?? err.message ?? 'send failed').slice(0, 500);

        if (code === 404 || code === 410) {
          expired++;
          await admin
            .from('notification_logs')
            .update({ status: 'expired', http_status: code, error_message: msg })
            .eq('id', r.log_id);
          await admin
            .from('push_subscriptions')
            .update({ disabled_at: new Date().toISOString() })
            .eq('id', r.subscription_id);
        } else {
          failed++;
          // 'failed' rows with attempts < 3 are re-claimed by the next cron run
          // (bounded retry) as long as the reminder window is still open.
          await admin
            .from('notification_logs')
            .update({ status: 'failed', http_status: code, error_message: msg })
            .eq('id', r.log_id);
          const { data: sub } = await admin
            .from('push_subscriptions')
            .select('failed_count')
            .eq('id', r.subscription_id)
            .single();
          const next = (sub?.failed_count ?? 0) + 1;
          await admin
            .from('push_subscriptions')
            .update({
              failed_count: next,
              ...(next >= MAX_FAILED_BEFORE_DISABLE ? { disabled_at: new Date().toISOString() } : {}),
            })
            .eq('id', r.subscription_id);
        }
      }
    }),
  );

  return json({ claimed: rows.length, sent, failed, expired });
});
