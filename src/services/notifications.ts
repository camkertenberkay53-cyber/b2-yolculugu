// Local notifications: daily reminder, evening "streak at risk" warning, weekly summary.
// Everything is rescheduled from scratch whenever settings or today's activity change.
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { activeDates, getSettings } from '@/db/repo';
import { addDays, parseDate, today } from '@/lib/dates';
import { computeStreak } from '@/lib/streak';
import { APP_NAME } from '@/lib/brand';

const CHANNEL = 'reminders';

export function configureNotifications() {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: false,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

async function ensureChannel() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'Hatırlatmalar',
      importance: Notifications.AndroidImportance.DEFAULT,
      lightColor: '#4F46E5',
    });
  }
}

export async function notificationPermission(): Promise<boolean> {
  const cur = await Notifications.getPermissionsAsync();
  return cur.granted;
}

export async function requestNotificationPermission(): Promise<boolean> {
  await ensureChannel();
  const cur = await Notifications.getPermissionsAsync();
  if (cur.granted) return true;
  if (!cur.canAskAgain) return false;
  const res = await Notifications.requestPermissionsAsync();
  return res.granted;
}

const DAILY_LINES = [
  'Bugünkü dersin hazır. 60 dakikalık çekirdekle başlayalım mı?',
  'Kelimeler seni bekliyor — küçük adımlar B2’ye götürür.',
  'Bugün de bir gün ileri. Hadi başlayalım!',
  'Tekrar kartların hazır; hafızan teşekkür edecek.',
];

/** Re-creates all scheduled notifications according to settings and today's activity. */
export async function rescheduleNotifications(): Promise<void> {
  try {
    const s = await getSettings();
    if (!s.onboarded) return;
    if (!(await notificationPermission())) return;
    await ensureChannel();
    await Notifications.cancelAllScheduledNotificationsAsync();
    const t = today();

    if (s.notifyDaily) {
      await Notifications.scheduleNotificationAsync({
        content: { title: APP_NAME, body: DAILY_LINES[new Date().getDate() % DAILY_LINES.length] },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: s.reminderHour, minute: s.reminderMinute, channelId: CHANNEL },
      });
    }

    if (s.notifyStreak) {
      const dates = await activeDates();
      const streak = computeStreak(dates, t);
      const now = Date.now();
      for (let i = 0; i < 7; i++) {
        const d = addDays(t, i);
        if (i === 0 && streak.activeToday) continue;
        const at = parseDate(d);
        at.setHours(s.eveningHour, 0, 0, 0);
        if (at.getTime() <= now + 60_000) continue;
        const n = i === 0 ? streak.current : 0;
        await Notifications.scheduleNotificationAsync({
          content: {
            title: n > 0 ? `🔥 ${n} günlük serin bozulmak üzere` : '🔥 Serini koru',
            body: 'Bugün henüz çalışmadın. 10 dakikalık bir tekrar turu bile seriyi korur.',
          },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: CHANNEL },
        });
      }
    }

    if (s.notifyWeekly) {
      await Notifications.scheduleNotificationAsync({
        content: { title: 'Haftalık özetin hazır 📊', body: 'Bu hafta kaç saat çalıştığını ve B2 tahminini gör.' },
        // weekday: 1 = Pazar
        trigger: { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday: 1, hour: 19, minute: 30, channelId: CHANNEL },
      });
    }
  } catch (e) {
    console.warn('rescheduleNotifications failed', e);
  }
}

export async function scheduledCount(): Promise<number> {
  try {
    return (await Notifications.getAllScheduledNotificationsAsync()).length;
  } catch {
    return 0;
  }
}
