import { lz } from './i18n';
export type Lang = 'tr' | 'en' | 'de' | 'es' | 'fr' | 'ar';

export const LANGS: { code: Lang; name: string; flag: string }[] = lz([
  { code: 'tr', name: 'Türkçe', flag: '🇹🇷' },
  { code: 'en', name: 'English', flag: '🇬🇧' },
  { code: 'de', name: 'Deutsch', flag: '🇩🇪' },
  { code: 'es', name: 'Español', flag: '🇪🇸' },
  { code: 'fr', name: 'Français', flag: '🇫🇷' },
  { code: 'ar', name: 'العربية', flag: '🇸🇦' },
]);

import data from '../data/words.json';
import examplesData from '../data/examples.json';
import cikmisData from '../data/yds_cikmis.json';

export type Level = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2' | 'YDS' | 'CIKMIS' | 'IELTS' | 'YOKDIL' | 'TOEFL' | 'TOEIC' | 'GOETHE' | 'DAILY';
export const LEVELS: Level[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'YDS', 'CIKMIS', 'IELTS', 'YOKDIL', 'TOEFL', 'TOEIC', 'GOETHE', 'DAILY'];
export const LEVEL_LABEL: Record<Level, string> = lz({
  A1: 'Başlangıç · A1',
  A2: 'Temel · A2',
  B1: 'Orta · B1',
  B2: 'İleri · B2',
  C1: 'Üst düzey · C1',
  C2: 'Uzman · C2',
  YDS: 'YDS',
  CIKMIS: 'YDS Çıkmış Kelimeler',
  IELTS: 'IELTS',
  YOKDIL: 'YÖKDİL / ÜDS',
  TOEFL: 'TOEFL',
  TOEIC: 'TOEIC · iş İngilizcesi',
  GOETHE: 'Almanca sınavları',
  DAILY: 'Günlük konuşma',
});
/** Kısa gösterim (özet satırlarında). */
export const LEVEL_SHORT: Record<Level, string> = lz({
  A1: 'A1', A2: 'A2', B1: 'B1', B2: 'B2', C1: 'C1', C2: 'C2', YDS: 'YDS', CIKMIS: 'YDS Çıkmış', IELTS: 'IELTS', YOKDIL: 'YÖKDİL', TOEFL: 'TOEFL', TOEIC: 'TOEIC', GOETHE: 'Almanca', DAILY: 'Konuşma',
});
/** Seviye seçicide gruplar. */
export const LEVEL_GROUPS: { title: string; levels: Level[] }[] = lz([
  { title: 'Genel seviyeler', levels: ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] },
  { title: 'Sınav hazırlığı', levels: ['YDS', 'CIKMIS', 'YOKDIL', 'IELTS', 'TOEFL', 'TOEIC', 'GOETHE'] },
  { title: 'Konuşma', levels: ['DAILY'] },
]);

// es, fr ve ar bazı kelimelerde yoktur; o dilleri seçen kullanıcıya sadece tam çevirisi olan kelimeler gelir.
export type Word = { tr: string; en: string; de: string; es?: string; fr?: string; ar?: string; emoji?: string; level: Level };

/** Kelimenin emojisi (varsa ve açıksa), önüne boşlukla eklenecek biçimde. */
export const emojiPrefix = (w: Word, on: boolean | undefined): string => (on !== false && w.emoji ? `${w.emoji} ` : '');

/** Kelimenin seçili dildeki karşılığı (yoksa boş). */
export const tx = (w: Word, l: Lang): string => w[l] ?? '';

/** Uzun, virgüllü karşılıkları (örn. "yapmak, uygulamak, yerine getirmek") sığacak kadar kısaltır: ilk anlamlar kalır. */
export function shortGloss(text: string, max = 24): string {
  if (text.length <= max || !text.includes(',')) return text;
  const parts = text.split(',').map((x) => x.trim());
  let out = parts[0];
  for (let i = 1; i < parts.length; i++) {
    const next = `${out}, ${parts[i]}`;
    if (next.length > max) break;
    out = next;
  }
  return out;
}

/** Widget ve bildirim için kısa gösterim. */
export const txs = (w: Word, l: Lang, max = 24): string => shortGloss(tx(w, l), max);

/** Seçili dillerin hepsinde çevirisi olan kelime mi? */
export const hasAll = (w: Word, langs: Lang[]): boolean => langs.every((l) => !!w[l]);

export const WORDS = data as Word[];

// "YDS Çıkmış" kelimelerin kendi seviyesi de vardır (B2, C1, YDS...): bu liste ek bir seviye gibi davranır.
const CIKMIS = new Set((cikmisData as string[]).map((x) => x.toLowerCase()));
/** Kelime bu seviyeden sayılır mı? */
export const inLevel = (w: Word, lv: Level): boolean => (lv === 'CIKMIS' ? CIKMIS.has(w.en.toLowerCase()) : w.level === lv);
export const inLevels = (w: Word, lvs: Level[]): boolean => lvs.some((lv) => inLevel(w, lv));

export type Example = { en: string; tr: string; de?: string; es?: string; fr?: string; ar?: string };
const EXAMPLES = examplesData as Record<string, Example>;

/** Kelimenin örnek cümlesi (İngilizce + Türkçe). Yoksa null. */
export const exampleFor = (w: Word): Example | null => EXAMPLES[w.en.toLowerCase()] ?? null;

/** Bu kelimenin cümlesi olan seçili diller, seçim sırasına göre (ES/FR bazı kelimelerde yoktur). */
export const exampleLangs = (langs: Lang[], ex: Example): Lang[] => langs.filter((l) => !!ex[l]);
