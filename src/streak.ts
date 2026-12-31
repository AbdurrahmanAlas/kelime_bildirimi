import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { Settings } from './storage';
import { getProgress, loadProgress, reminderPlan } from './progress';
import { permissionGranted } from './scheduler';
import { themeOf } from './theme';
import { L } from './i18n';

const CHANNEL = 'streak';
let busy = false;

/** Günlük hedef / seri hatırlatmalarını (en çok 4 gün) yeniden planlar. Hedef tamamlandıysa bugünküne bildirim konmaz. */
export async function scheduleStreakReminders(s: Settings) {
  if (busy) return;
  busy = true;
  try {
    for (const n of await Notifications.getAllScheduledNotificationsAsync()) {
      if (n.identifier.startsWith('streak-')) await Notifications.cancelScheduledNotificationAsync(n.identifier);
    }
    if (!s.streakReminder || !(await permissionGranted())) return;
    await loadProgress();
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CHANNEL, {
        name: L('Seri ve hedef hatırlatması'), importance: Notifications.AndroidImportance.DEFAULT, enableVibrate: false,
      });
    }
    const plan = reminderPlan(new Date(), s.reminderHour, getProgress());
    for (let i = 0; i < plan.length; i++) {
      const r = plan[i];
      await Notifications.scheduleNotificationAsync({
        identifier: `streak-${i}`,
        content: { title: r.title, body: r.body, color: themeOf(s.theme).accent, sound: false },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: r.date, channelId: CHANNEL },
      });
    }
  } catch {} finally { busy = false; }
}
