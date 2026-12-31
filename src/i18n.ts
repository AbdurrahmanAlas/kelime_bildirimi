import AsyncStorage from '@react-native-async-storage/async-storage';
import en from '../data/ui_en.json';
import type { Lang } from './words';

// Arayüz dili. Metinlerin Türkçesi anahtardır; İngilizcesi data/ui_en.json'dadır.
export type UiLang = 'tr' | 'en';
export type UiPref = 'auto' | UiLang;

const EN = en as Record<string, string>;
const KEY = 'uiLang';
let pref: UiPref = 'auto';
let cur: UiLang = 'tr';

const deviceBase = (): string => {
  try { return Intl.DateTimeFormat().resolvedOptions().locale.toLowerCase().split(/[-_]/)[0]; }
  catch { return 'tr'; }
};
const deviceLang = (): UiLang => (deviceBase() === 'tr' ? 'tr' : 'en');

const listeners = new Set<(l: UiLang) => void>();
export function onLang(fn: (l: UiLang) => void): () => void {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

export const uiLang = () => cur;
export const uiPref = () => pref;

/** Kullanıcının ana dili (soruların dili). Uygulamada kelimesi olmayan dillerde İngilizce sayılır. */
export function nativeLang(): Lang {
  if (cur === 'tr') return 'tr';
  const d = deviceBase();
  return d === 'tr' || d === 'de' || d === 'es' || d === 'fr' || d === 'ar' ? d : 'en';
}

/** İlk kurulumda seçili diller; ilki öğrenilen (büyük yazılan) dildir. Türkçe bilmeyende Türkçe gelmez. */
export function defaultLangs(): Lang[] {
  const n = nativeLang();
  return n === 'tr' ? ['en', 'tr'] : n === 'en' ? ['de', 'en'] : ['en', n];
}

/** Uygulama, widget ve arka plan görevleri metin üretmeden önce çağırır. */
export async function initLang(): Promise<UiLang> {
  try {
    const v = await AsyncStorage.getItem(KEY);
    pref = v === 'tr' || v === 'en' ? v : 'auto';
  } catch {}
  cur = pref === 'auto' ? deviceLang() : pref;
  return cur;
}

export async function setUiPref(p: UiPref): Promise<UiLang> {
  pref = p;
  cur = p === 'auto' ? deviceLang() : p;
  await AsyncStorage.setItem(KEY, p);
  listeners.forEach((fn) => fn(cur));
  return cur;
}

/** Metni seçili dile çevirir; {0}, {1}... yerlerine verilen değerler konur. */
export function L(key: string, ...args: unknown[]): string {
  const s = cur === 'en' ? EN[key] ?? key : key;
  return args.length ? s.replace(/\{(\d)\}/g, (_, i) => String(args[+i])) : s;
}

/** Dosya başında tanımlı listeler için: metinler okunduğu anda seçili dile çevrilir. */
export function lz<T>(obj: T): T {
  if (obj && typeof obj === 'object') {
    for (const k of Object.keys(obj)) {
      const v = (obj as any)[k];
      if (typeof v === 'string' && v in EN) Object.defineProperty(obj, k, { get: () => L(v), enumerable: true, configurable: true });
      else lz(v);
    }
  }
  return obj;
}
