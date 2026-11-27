import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { Settings } from './storage';
import { LANGS, Word } from './words';
import { nextSlots, wordAt } from './wordPicker';
import { themeOf } from './theme';

// iOS en fazla 64 bekleyen yerel bildirime izin verir; 60 tanesini planlıyoruz.
// Android'de daha fazlası mümkün (5 dk sıklıkta gün boyu yetsin diye 150).
// Uygulama her açıldığında ve ayar değiştiğinde liste yenilenir.
const MAX = Platform.OS === 'android' ? 150 : 60;
const CHANNEL = 'words';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

export async function ensureChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL, {
    name: 'Kelimeler',
    importance: Notifications.AndroidImportance.HIGH,
    lightColor: '#FF7A59',
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    enableVibrate: false,
    showBadge: false,
  });
}

export async function ensurePermission(): Promise<boolean> {
  await ensureChannel();
  const cur = await Notifications.getPermissionsAsync();
  if (cur.granted) return true;
  const req = await Notifications.requestPermissionsAsync();
  return req.granted;
}

export async function permissionGranted(): Promise<boolean> {
  return (await Notifications.getPermissionsAsync()).granted;
}

export function formatWord(w: Word, s: Settings) {
  const names = Object.fromEntries(LANGS.map((l) => [l.code, l.name]));
  const [main, ...rest] = s.langs;
  return {
    title: w[main],
    body: rest.map((l) => `${names[l]}: ${w[l]}`).join('\n'),
  };
}

export async function rescheduleAll(s: Settings) {
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!s.enabled || s.langs.length < 2) return;
  await ensureChannel();

  for (const date of nextSlots(s, MAX)) {
    const w = wordAt(date, s);
    if (!w) return;
    const { title, body } = formatWord(w, s);
    await Notifications.scheduleNotificationAsync({
      content: { title, body, color: themeOf(s.theme).accent, autoDismiss: false, priority: Notifications.AndroidNotificationPriority.HIGH },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date,
        channelId: CHANNEL,
      },
    });
  }
}

export async function scheduledCount(): Promise<number> {
  return (await Notifications.getAllScheduledNotificationsAsync()).length;
}

export async function sendTest(s: Settings) {
  await ensureChannel();
  const w = wordAt(new Date(), s);
  const { title, body } = w ? formatWord(w, s) : { title: 'Test', body: 'Bildirimler çalışıyor' };
  await Notifications.scheduleNotificationAsync({
    content: { title, body, color: themeOf(s.theme).accent },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 5,
      channelId: CHANNEL,
    },
  });
}
