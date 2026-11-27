import AsyncStorage from '@react-native-async-storage/async-storage';
import { Lang, Level } from './words';
import { ThemeId } from './theme';

export type WidgetBg = 'clear' | 'dark' | 'color' | 'solid';

export type Settings = {
  langs: Lang[];          // seçilen diller (2-5), ilki ana dil
  intervalMin: number;    // bildirim aralığı (dakika)
  startHour: number;      // günlük başlangıç saati
  endHour: number;        // günlük bitiş saati
  levels: Level[];        // kelime seviyeleri
  theme: ThemeId;         // renk teması
  enabled: boolean;       // bildirimler açık mı
  visibleCount: number;   // ekranda aynı anda kalacak kelime sayısı (0 = sınırsız)
  // Görünüm (uygulama içinden ayarlanır, yeniden derleme gerekmez)
  fontScale: number;      // yazı boyutu çarpanı (0.6 - 2.0)
  widgetBg: WidgetBg;     // widget arka planı
  widgetOpacity: number;  // arka plan opaklığı (0 - 100)
  widgetSolid: string;    // düz arka plan rengi
  langColors: Partial<Record<Lang, string>>; // dil renkleri (boşsa varsayılan)
  shadow: boolean;        // yazı gölgesi
  align: 'left' | 'center';
  dataVersion?: number;   // veri/ayar geçişleri için
};

export const DEFAULTS: Settings = {
  langs: ['en', 'tr'],
  intervalMin: 60,
  startHour: 9,
  endHour: 23,
  levels: ['A1', 'A2', 'TOP'],
  theme: 'sunset',
  enabled: false,
  visibleCount: 3,
  fontScale: 1,
  widgetBg: 'clear',
  widgetOpacity: 60,
  widgetSolid: '#111827',
  langColors: {},
  shadow: true,
  align: 'center',
  dataVersion: 2,
};

const KEY = 'settings.v1';

export async function loadSettings(): Promise<Settings> {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) return DEFAULTS;
  const saved = { ...DEFAULTS, ...JSON.parse(raw) } as Settings;
  // v2: yeni "Sık kullanılan 1000" kelimeleri mevcut kullanıcıların döngüsüne de eklenir
  if ((JSON.parse(raw).dataVersion ?? 1) < 2) {
    if (!saved.levels.includes('TOP')) saved.levels = [...saved.levels, 'TOP'];
    saved.dataVersion = 2;
  }
  return saved;
}

export async function saveSettings(s: Settings) {
  await AsyncStorage.setItem(KEY, JSON.stringify(s));
}
