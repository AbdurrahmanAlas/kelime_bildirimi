import { defaultLangs, nativeLang } from './i18n';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Lang, Level } from './words';
import { ThemeId } from './theme';

export type WidgetBg = 'clear' | 'dark' | 'color' | 'solid';

export type Settings = {
  langs: Lang[];          // seçilen diller (2-5), ilki ana dil
  intervalMin: number;    // bildirim aralığı (dakika)
  widgetIntervalMin: number; // widget'ta kelimenin değişme aralığı (dakika)
  startHour: number;      // günlük başlangıç saati
  endHour: number;        // günlük bitiş saati
  levels: Level[];        // kelime seviyeleri (bildirim için; widget ayrı seçilmediyse widget için de)
  widgetSeparate: boolean; // Pro: widget kendi seviyelerini kullansın
  widgetLevels: Level[];  // widget'ın seviyeleri (widgetSeparate açıkken)
  theme: ThemeId;         // renk teması
  enabled: boolean;       // bildirimler açık mı
  widgetVisibleCount: number; // widget'ta aynı anda görünen kelime sayısı
  levelLimit: number;     // her seviyeden döngüye girecek kelime sayısı (0 = hepsi)
  visibleCount: number;   // ekranda aynı anda kalacak kelime sayısı (0 = sınırsız)
  // Görünüm (uygulama içinden ayarlanır, yeniden derleme gerekmez)
  fontScale: number;      // yazı boyutu çarpanı (0.6 - 2.0)
  widgetBg: WidgetBg;     // widget arka planı
  widgetOpacity: number;  // arka plan opaklığı (0 - 100)
  widgetSolid: string;    // düz arka plan rengi
  langColors: Partial<Record<Lang, string>>; // dil renkleri (boşsa varsayılan)
  shadow: boolean;        // yazı gölgesi
  layout: 'row' | 'column'; // diller yan yana mı alt alta mı
  showArrows: boolean;    // widget'ta ileri/geri okları
  showExamples: boolean;  // örnek cümleler (kapalıysa sadece kelime)
  exampleCount: number;   // kaç kelimenin altında cümle görünsün (1 - kelime sayısı)
  showLines: boolean;     // tablo çizgileri
  showEmoji: boolean;     // kelimenin başında emoji (varsa)
  align: 'left' | 'center';
  streakReminder: boolean; // günlük hedef/seri hatırlatma bildirimi
  reminderHour: number;    // hatırlatma saati
  autoSpeak: boolean;
  sfx: boolean;           // oyun ses efektleri
  music: boolean;         // oyun arka plan müziği
  clueLang?: Lang;        // oyunlarda soru dili (seçilmezse Türkçe)
  wheelPictures?: boolean; // resimli çark: ortada emoji (uygulama ve mini widget)
  wheelSec?: number;      // çarkta soru başına saniye (varsayılan 5)
  wheelManual: boolean;   // çarkta elle geç (otomatik geçişi kapat); varsayılan kapalı = otomatik geçer
  wheelVoice: boolean;    // çarkta sorular ve cevaplar sesli okunsun
  voices?: Partial<Record<Lang, string>>; // dil başına seçilen okuma sesi      // kartlarda kelimeyi otomatik oku
  dataVersion?: number;   // veri/ayar geçişleri için
  seed?: number;          // cihaza özel karıştırma tohumu
  onboarded?: boolean;    // ilk açılış sihirbazı tamamlandı mı
};

export const DEFAULTS: Settings = {
  langs: ['en', 'tr'],
  intervalMin: 15,
  widgetIntervalMin: 15,
  startHour: 9,
  endHour: 23,
  levels: ['A1', 'A2'],
  widgetSeparate: false,
  widgetLevels: ['A1', 'A2'],
  theme: 'sunset',
  enabled: false,
  visibleCount: 2,
  levelLimit: 0,
  widgetVisibleCount: 1,
  fontScale: 0.9,
  widgetBg: 'dark',
  widgetOpacity: 90,
  widgetSolid: '#111827',
  langColors: {},
  shadow: true,
  layout: 'row',
  showArrows: true,
  showExamples: false,
  exampleCount: 1,
  showLines: true,
  showEmoji: true,
  align: 'center',
  streakReminder: true,
  reminderHour: 20,
  autoSpeak: false,
  sfx: true,
  music: false,
  wheelVoice: true,
  wheelManual: false,
  dataVersion: 4,
  onboarded: false,
};

const KEY = 'settings.v1';
const OFFSET_KEY = 'widget.offset';
const STAMP_KEY = 'widget.stamp';

/** Widget'ın en son ne zaman çizildiğini kaydeder (tanı için Ayarlar'da gösterilir). */
export async function setWidgetStamp(): Promise<void> {
  await AsyncStorage.setItem(STAMP_KEY, String(Date.now()));
}

export async function getWidgetStamp(): Promise<number> {
  return parseInt((await AsyncStorage.getItem(STAMP_KEY)) ?? '0', 10) || 0;
}

/** Widget'ta oklarla ileri/geri gidilen kelime sayısı (sadece widget'ı etkiler). */
export async function getOffset(): Promise<number> {
  return parseInt((await AsyncStorage.getItem(OFFSET_KEY)) ?? '0', 10) || 0;
}

export async function bumpOffset(delta: number): Promise<number> {
  const v = (await getOffset()) + delta;
  await AsyncStorage.setItem(OFFSET_KEY, String(v));
  return v;
}

export async function loadSettings(): Promise<Settings> {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) {
    const fresh = { ...DEFAULTS, langs: defaultLangs(), seed: Math.floor(Math.random() * 2147483647) };
    await AsyncStorage.setItem(KEY, JSON.stringify(fresh));
    return fresh;
  }
  const saved = { ...DEFAULTS, ...JSON.parse(raw) } as Settings;
  // Widget süresi sonradan eklendi: mevcut kullanıcıda bildirim süresiyle aynı başlar
  if (JSON.parse(raw).widgetIntervalMin === undefined) saved.widgetIntervalMin = saved.intervalMin;
  // Widget kelime sayısı sonradan ayrıldı: mevcut kullanıcıda eski ortak değerle başlar
  if (JSON.parse(raw).widgetVisibleCount === undefined) saved.widgetVisibleCount = 1;
  // Sihirbaz eklenmeden önce kurulum yapmış kullanıcılara gösterilmez
  if (JSON.parse(raw).onboarded === undefined) saved.onboarded = true;
  if (!saved.seed) {
    saved.seed = Math.floor(Math.random() * 2147483647);
    await AsyncStorage.setItem(KEY, JSON.stringify(saved));
  }
  // v3: "Sık kullanılan 1000" listesi kaldırıldı (kelimeleri A1-B2'ye dağıtıldı). Eski seçimden temizlenir.
  if ((JSON.parse(raw).dataVersion ?? 1) < 3) {
    const kept = (saved.levels as string[]).filter((x) => x !== 'TOP') as Settings['levels'];
    saved.levels = kept.length ? kept : ['A1', 'A2'];
    saved.dataVersion = 3;
    await AsyncStorage.setItem(KEY, JSON.stringify(saved));
  }
  // v4: varsayılan widget arka planı "Koyu cam" oldu. Eski varsayılan (renkli) olan kullanıcılar da buna geçer.
  if ((JSON.parse(raw).dataVersion ?? 1) < 4) {
    if (saved.widgetBg === 'color') saved.widgetBg = 'dark';
    saved.dataVersion = 4;
    await AsyncStorage.setItem(KEY, JSON.stringify(saved));
  }
  return saved;
}

export async function saveSettings(s: Settings) {
  await AsyncStorage.setItem(KEY, JSON.stringify(s));
}

/** Oyunlarda soru dili: kullanıcının seçtiği; yoksa ana dili; ana dilini öğreniyorsa seçili diğer dil. */
export const clueFor = (st: Pick<Settings, 'clueLang'> & { langs?: Lang[] }, find: Lang): Lang => {
  if (st.clueLang && st.clueLang !== find) return st.clueLang;
  const native = nativeLang();
  if (native !== find) return native;
  return st.langs?.find((l) => l !== find) ?? (find === 'en' ? 'de' : 'en');
};
