import { supabase } from '@/lib/supabase';
import type { NotificationSettings } from '../types';

export type PushSupport = 'supported' | 'unsupported' | 'ios-needs-install' | 'missing-key';

const VAPID_PUBLIC_KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined;

function isIos(): boolean {
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

function isStandalone(): boolean {
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

export function getPushSupport(): PushSupport {
  const apis =
    'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  if (!apis) return isIos() && !isStandalone() ? 'ios-needs-install' : 'unsupported';
  if (!VAPID_PUBLIC_KEY) return 'missing-key';
  return 'supported';
}

export function getPermission(): NotificationPermission | 'unsupported' {
  return 'Notification' in window ? Notification.permission : 'unsupported';
}

function urlBase64ToUint8Array(base64: string): Uint8Array {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}

async function getRegistration(): Promise<ServiceWorkerRegistration> {
  const existing = await navigator.serviceWorker.getRegistration('/');
  if (existing) return existing;
  await navigator.serviceWorker.register('/sw.js', { scope: '/' });
  return navigator.serviceWorker.ready;
}

export async function getCurrentSubscription(): Promise<PushSubscription | null> {
  if (getPushSupport() !== 'supported') return null;
  const reg = await navigator.serviceWorker.getRegistration('/');
  return reg ? reg.pushManager.getSubscription() : null;
}

export async function fetchNotificationSettings(
  userId: string
): Promise<NotificationSettings | null> {
  const { data, error } = await supabase
    .from('notification_settings')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw new Error(`Could not load notification settings: ${error.message}`);
  return (data as NotificationSettings) ?? null;
}

async function setPushEnabled(userId: string, enabled: boolean): Promise<void> {
  const { error } = await supabase
    .from('notification_settings')
    .upsert({ user_id: userId, push_enabled: enabled }, { onConflict: 'user_id' });
  if (error) throw new Error(`Could not save notification settings: ${error.message}`);
}

async function registerOnServer(sub: PushSubscription): Promise<void> {
  const json = sub.toJSON();
  const p256dh = json.keys?.p256dh;
  const auth = json.keys?.auth;
  if (!json.endpoint || !p256dh || !auth) throw new Error('Browser returned an incomplete subscription');
  const { error } = await supabase.rpc('register_push_subscription', {
    p_endpoint: json.endpoint,
    p_p256dh: p256dh,
    p_auth: auth,
    p_user_agent: navigator.userAgent,
  });
  if (error) throw new Error(`Could not register this device: ${error.message}`);
}

export type EnableResult = 'enabled' | 'denied' | 'dismissed';

/** Must be called from a user gesture (button click). */
export async function enablePush(userId: string): Promise<EnableResult> {
  if (getPushSupport() !== 'supported') throw new Error('Push notifications are not available on this browser.');

  let permission = Notification.permission;
  if (permission === 'default') permission = await Notification.requestPermission();
  if (permission === 'denied') return 'denied';
  if (permission !== 'granted') return 'dismissed';

  const reg = await getRegistration();
  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY as string) as BufferSource,
    });
  }
  await registerOnServer(sub);
  await setPushEnabled(userId, true);
  return 'enabled';
}

/** Turns notifications off for this device; schedules are kept. */
export async function disablePush(userId: string): Promise<void> {
  const sub = await getCurrentSubscription();
  if (sub) {
    const endpoint = sub.endpoint;
    await sub.unsubscribe().catch(() => undefined);
    await supabase.from('push_subscriptions').delete().eq('endpoint', endpoint);
  }
  // Keep notifications on for the account while other devices are still registered.
  const { count } = await supabase
    .from('push_subscriptions')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .is('disabled_at', null);
  if (!count) await setPushEnabled(userId, false);
}

/**
 * Silent re-sync when the page opens: if the user already enabled push and the
 * permission is still granted, make sure this device's current subscription is
 * stored (covers browser-rotated subscriptions). Never prompts.
 */
export async function syncExistingSubscription(): Promise<void> {
  if (getPushSupport() !== 'supported' || Notification.permission !== 'granted') return;
  const sub = await getCurrentSubscription();
  if (sub) await registerOnServer(sub);
}

export async function sendTestNotification(): Promise<{ sent: number; failed: number; note?: string }> {
  const { data, error } = await supabase.functions.invoke('send-reminders', {
    body: { mode: 'test' },
  });
  if (error) throw new Error(`Test notification failed: ${error.message}`);
  return data as { sent: number; failed: number; note?: string };
}
