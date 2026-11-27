import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { Settings } from './storage';
import { WORDS, LANGS } from './words';

// iOS en fazla 64 bekleyen yerel bildirime izin verir; 60 tanesini planlıyoruz.
// Uygulama her açıldığında liste yenilenir.
const MAX = 60;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

export async function ensurePermission(): Promise<boolean> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('words', {
      name: 'Kelimeler',
      importance: Notifications.AndroidImportance.DEFAULT,
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    });
  }
  const cur = await Notifications.getPermissionsAsync();
  if (cur.granted) return true;
  const req = await Notifications.requestPermissionsAsync();
  return req.granted;
}

function nextTimes(s: Settings, count: number): Date[] {
  const out: Date[] = [];
  const t = new Date();
  t.setSeconds(0, 0);
  t.setMinutes(t.getMinutes() + s.intervalMin);
  while (out.length < count) {
    const h = t.getHours();
    if (h >= s.startHour && h < s.endHour) out.push(new Date(t));
    t.setMinutes(t.getMinutes() + s.intervalMin);
  }
  return out;
}

export async function rescheduleAll(s: Settings) {
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!s.enabled || s.langs.length < 2) return;

  const names = Object.fromEntries(LANGS.map((l) => [l.code, l.name]));
  const times = nextTimes(s, MAX);
  const start = Math.floor(Math.random() * WORDS.length);

  for (let i = 0; i < times.length; i++) {
    const w = WORDS[(start + i) % WORDS.length];
    const [main, ...rest] = s.langs;
    await Notifications.scheduleNotificationAsync({
      content: {
        title: `${w[main]}`,
        body: rest.map((l) => `${names[l]}: ${w[l]}`).join('\n'),
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: times[i],
        channelId: 'words',
      },
    });
  }
}
