import AsyncStorage from '@react-native-async-storage/async-storage';
import { Lang, Level } from './words';
import { ThemeId } from './theme';

export type Settings = {
  langs: Lang[];          // seçilen diller (2-5)
  intervalMin: number;    // bildirim aralığı (dakika)
  startHour: number;      // günlük başlangıç saati
  endHour: number;        // günlük bitiş saati
  levels: Level[];        // kelime seviyeleri
  widgetBg: 'clear' | 'color'; // widget arka planı: şeffaf ya da renkli
  theme: ThemeId;         // renk teması
  enabled: boolean;
};

export const DEFAULTS: Settings = {
  langs: ['en', 'tr'],
  intervalMin: 60,
  startHour: 9,
  endHour: 23,
  levels: ['A1'],
  widgetBg: 'clear',
  theme: 'sunset',
  enabled: false,
};

const KEY = 'settings.v1';

export async function loadSettings(): Promise<Settings> {
  const raw = await AsyncStorage.getItem(KEY);
  return raw ? { ...DEFAULTS, ...JSON.parse(raw) } : DEFAULTS;
}

export async function saveSettings(s: Settings) {
  await AsyncStorage.setItem(KEY, JSON.stringify(s));
}
