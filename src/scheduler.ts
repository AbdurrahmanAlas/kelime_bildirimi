import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { Settings } from './storage';
import { Word, emojiPrefix, exampleFor, exampleLangs, txs } from './words';
import { nextSlots, wordAt } from './wordPicker';
import { themeOf } from './theme';
import { L } from './i18n';

// iOS en fazla 64 bekleyen yerel bildirime izin verir; 60 tanesini planlıyoruz.
// Android'de daha fazlası mümkün (5 dk sıklıkta gün boyu yetsin diye 150).
// Uygulama her açıldığında ve ayar değiştiğinde liste yenilenir.
const MAX = Platform.OS === 'android' ? 300 : 60; // 5 dk sıklıkta yaklaşık 2 gün
const LOW = 100; // bundan az kalınca arka planda yeniden doldurulur
const CHANNEL = 'words_pop';
const OLD_CHANNELS = ['words', 'words_silent'];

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
  // Android kanal ayarları sonradan değişmez; eski kanalları silip yenisini açıyoruz.
  // Yüksek önem: bildirim ekranın üstünden açılır; ses ve titreşim yok.
  for (const id of OLD_CHANNELS) await Notifications.deleteNotificationChannelAsync(id);
  await Notifications.setNotificationChannelAsync(CHANNEL, {
    name: L('Kelimeler'),
    importance: Notifications.AndroidImportance.HIGH,
    sound: null,
    vibrationPattern: null,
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

// Dil adı yazmadan, hepsi yan yana:
//   başlık: safe  |  güvenli
//   altı:   The city is very safe.  |  Şehir çok güvenli.   (açıksa, genişletince tamamı görünür)
const SEP = '  |  ';
export function formatWord(w: Word, s: Settings) {
  // Günlük konuşma: başlıkta ilk dildeki cümle, altında diğer diller alt alta
  if (w.level === 'DAILY') {
    return { title: txs(w, s.langs[0], 80), body: s.langs.slice(1).map((l) => txs(w, l, 80)).join('\n') };
  }
  const title = emojiPrefix(w, s.showEmoji) + s.langs.map((l) => txs(w, l, 28)).join(SEP);
  let body = '';
  if (s.showExamples) {
    const ex = exampleFor(w);
    if (ex) body = exampleLangs(s.langs, ex).map((l) => ex[l]).join(SEP);
  }
  return { title, body };
}

function wordContent(title: string, body: string, s: Settings) {
  // Android: bildirim, (kelime sayısı × sıklık) süre sonra kendiliğinden silinir.
  // Böylece ekranda hep son N kelime kalır, eskiler döngü halinde kaybolur.
  const data = s.visibleCount > 0
    ? { maxVisible: s.visibleCount, timeoutAfterMs: s.visibleCount * s.intervalMin * 60000 }
    : {};
  return { title, body, data, color: themeOf(s.theme).accent, autoDismiss: false, sound: false, priority: Notifications.AndroidNotificationPriority.HIGH };
}

/** Bildirim yeni açılınca ilk kelimeyi beklemeden hemen gösterir. */
export async function showNow(s: Settings) {
  if (!s.enabled || s.langs.length < 2) return;
  try {
    await ensureChannel();
    const w = wordAt(new Date(), s);
    if (!w) return;
    const { title, body } = formatWord(w, s);
    await Notifications.scheduleNotificationAsync({ content: wordContent(title, body, s), trigger: { channelId: CHANNEL } });
  } catch {}
}

async function doReschedule(s: Settings) {
  // Seri hatırlatmaları ('streak-' ile başlar) ayrı yönetilir; onlara dokunulmaz
  for (const n of await Notifications.getAllScheduledNotificationsAsync()) {
    if (!n.identifier.startsWith('streak-')) await Notifications.cancelScheduledNotificationAsync(n.identifier);
  }
  if (!s.enabled || s.langs.length < 2) return;
  await ensureChannel();

  const reqs: Notifications.NotificationRequestInput[] = [];
  for (const date of nextSlots(s, MAX)) {
    const w = wordAt(date, s);
    if (!w) break;
    const { title, body } = formatWord(w, s);
    reqs.push({
      content: wordContent(title, body, s),
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: CHANNEL },
    });
  }
  // 10'arlı gruplar halinde planla (150 bildirimi tek tek eklemek saniyeler sürüyordu)
  for (let i = 0; i < reqs.length; i += 10) {
    await Promise.all(reqs.slice(i, i + 10).map((r) => Notifications.scheduleNotificationAsync(r)));
  }
}

/** Uygulama açılmasa da kuyruk bitmesin: widget arka planda yenilenirken azaldıysa doldurur. */
export async function topUpNotifications(s: Settings) {
  if (!s.enabled) return;
  try {
    if ((await Notifications.getAllScheduledNotificationsAsync()).length < LOW) await rescheduleAll(s);
  } catch {}
}

// Aynı anda yalnızca bir planlama çalışır. Çalışırken yeni istek gelirse, bitince en güncel
// ayarla bir kez daha çalışır. Böylece üst üste binen / yarım kalan planlamalar olmaz.
let running = false;
let queued: Settings | null = null;

export async function rescheduleAll(s: Settings) {
  if (running) {
    queued = s;
    return;
  }
  running = true;
  try {
    let cur: Settings | null = s;
    while (cur) {
      queued = null;
      try {
        await doReschedule(cur);
      } catch {
        // planlama başarısız olsa da uygulama ve widget çalışmaya devam eder
      }
      cur = queued;
    }
  } finally {
    running = false;
  }
}

/** Bildirimleri etkileyen ayarlar değişti mi? (Yazı boyutu, yerleşim gibi ayarlar bildirimi etkilemez.) */
export function needsReschedule(a: Settings, b: Settings): boolean {
  const key = (x: Settings) =>
    JSON.stringify([x.enabled, x.langs, x.intervalMin, x.startHour, x.endHour, x.levels, x.theme, x.visibleCount, x.levelLimit, x.showEmoji, x.seed]);
  return key(a) !== key(b);
}

export async function scheduledCount(): Promise<number> {
  return (await Notifications.getAllScheduledNotificationsAsync()).filter((n) => !n.identifier.startsWith('streak-')).length;
}

export async function sendTest(s: Settings) {
  await ensureChannel();
  const w = wordAt(new Date(), s);
  const { title, body } = w ? formatWord(w, s) : { title: 'Test', body: L('Bildirimler çalışıyor') };
  await Notifications.scheduleNotificationAsync({
    content: { title, body, color: themeOf(s.theme).accent, sound: false },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 5,
      channelId: CHANNEL,
    },
  });
}

/** Bildirim panelindeki tüm kelime bildirimlerini siler (planlananlara dokunmaz). */
export async function clearShown() {
  await Notifications.dismissAllNotificationsAsync();
}
