import { useCallback, useEffect, useState } from 'react';
import { Bell, BellOff, Smartphone, Send } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import {
  disablePush,
  enablePush,
  fetchNotificationSettings,
  getCurrentSubscription,
  getPermission,
  getPushSupport,
  sendTestNotification,
  syncExistingSubscription,
} from '../services/pushService';

export function NotificationSettingsCard() {
  const { user } = useAuth();
  const userId = user?.id;
  const support = getPushSupport();

  const [enabled, setEnabled] = useState(false);
  const [deviceSubscribed, setDeviceSubscribed] = useState(false);
  const [permission, setPermission] = useState(getPermission());
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const refresh = useCallback(async () => {
    if (!userId) return;
    try {
      const settings = await fetchNotificationSettings(userId);
      setEnabled(Boolean(settings?.push_enabled));
      setDeviceSubscribed(Boolean(await getCurrentSubscription()));
      setPermission(getPermission());
      // Silent re-sync (never prompts) when already enabled on this device
      if (settings?.push_enabled) await syncExistingSubscription().catch(() => undefined);
    } catch (e) {
      setMessage({ type: 'err', text: e instanceof Error ? e.message : 'Could not load settings.' });
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const handleEnable = async () => {
    if (!userId) return;
    setBusy(true);
    setMessage(null);
    try {
      const result = await enablePush(userId);
      if (result === 'enabled') {
        setMessage({ type: 'ok', text: 'Notifications are on for this device.' });
      } else if (result === 'denied') {
        setMessage({
          type: 'err',
          text: 'Notifications are blocked in your browser. Allow them in the site settings, then try again.',
        });
      } else {
        setMessage({ type: 'err', text: 'Permission was not granted. You can enable it anytime.' });
      }
      await refresh();
    } catch (e) {
      setMessage({ type: 'err', text: e instanceof Error ? e.message : 'Could not enable notifications.' });
    } finally {
      setBusy(false);
    }
  };

  const handleDisable = async () => {
    if (!userId) return;
    setBusy(true);
    setMessage(null);
    try {
      await disablePush(userId);
      setMessage({ type: 'ok', text: 'Notifications are off. Your schedule is unchanged.' });
      await refresh();
    } catch (e) {
      setMessage({ type: 'err', text: e instanceof Error ? e.message : 'Could not disable notifications.' });
    } finally {
      setBusy(false);
    }
  };

  const handleTest = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const r = await sendTestNotification();
      setMessage(
        r.sent > 0
          ? { type: 'ok', text: 'Test sent. It should appear on your device in a moment.' }
          : { type: 'err', text: r.note ?? 'The test could not be delivered.' }
      );
    } catch (e) {
      setMessage({ type: 'err', text: e instanceof Error ? e.message : 'Test failed.' });
    } finally {
      setBusy(false);
    }
  };

  const active = enabled && deviceSubscribed && permission === 'granted';

  return (
    <Card>
      <div className="flex items-start gap-3">
        <div className={`p-2 rounded-lg ${active ? 'bg-accent-light text-accent-hover' : 'bg-gray-100 text-gray-500'}`}>
          {active ? <Bell className="w-5 h-5" /> : <BellOff className="w-5 h-5" />}
        </div>
        <div className="flex-1 min-w-0">
          <h2 className="font-semibold text-primary-text">Push notifications</h2>
          <p className="text-sm text-primary-text-secondary mt-0.5">
            Get a gentle reminder 5 minutes before each activity that has reminders on. Your browser will ask for
            permission only when you press the button.
          </p>

          {support === 'ios-needs-install' && (
            <p className="text-sm text-amber-700 bg-amber-50 rounded-lg px-3 py-2 mt-3">
              On iPhone/iPad, add Language Journey to your Home Screen (Share → Add to Home Screen) and open it from
              there to enable notifications.
            </p>
          )}
          {support === 'unsupported' && (
            <p className="text-sm text-primary-text-secondary bg-gray-50 rounded-lg px-3 py-2 mt-3">
              This browser doesn&apos;t support push notifications.
            </p>
          )}
          {support === 'missing-key' && (
            <p className="text-sm text-primary-text-secondary bg-gray-50 rounded-lg px-3 py-2 mt-3">
              Push notifications aren&apos;t configured for this deployment yet.
            </p>
          )}

          {support === 'supported' && (
            <>
              <p className="text-xs text-primary-text-secondary mt-3">
                Browser permission:{' '}
                <span className="font-medium text-primary-text">
                  {permission === 'granted' ? 'Allowed' : permission === 'denied' ? 'Blocked' : 'Not asked yet'}
                </span>
                {' · '}This device:{' '}
                <span className="font-medium text-primary-text">{active ? 'Registered' : 'Not registered'}</span>
              </p>

              {permission === 'denied' && (
                <p className="text-xs text-amber-700 mt-2">
                  Notifications are blocked for this site. Change it in your browser&apos;s site settings to enable them.
                </p>
              )}

              <div className="flex flex-wrap gap-2 mt-3">
                {!active ? (
                  <Button size="sm" onClick={handleEnable} loading={busy} disabled={loading || permission === 'denied'}>
                    <Smartphone className="w-3.5 h-3.5" /> Enable Push Notifications
                  </Button>
                ) : (
                  <>
                    <Button size="sm" variant="secondary" onClick={handleTest} loading={busy}>
                      <Send className="w-3.5 h-3.5" /> Send test
                    </Button>
                    <Button size="sm" variant="ghost" onClick={handleDisable} disabled={busy}>
                      Turn off
                    </Button>
                  </>
                )}
              </div>
            </>
          )}

          {message && (
            <p
              role="status"
              className={`text-sm mt-3 ${message.type === 'ok' ? 'text-green-700' : 'text-red-600'}`}
            >
              {message.text}
            </p>
          )}
        </div>
      </div>
    </Card>
  );
}
