export type Lang = 'tr' | 'en' | 'de' | 'es' | 'fr';

export const LANGS: { code: Lang; name: string }[] = [
  { code: 'tr', name: 'Türkçe' },
  { code: 'en', name: 'English' },
  { code: 'de', name: 'Deutsch' },
  { code: 'es', name: 'Español' },
  { code: 'fr', name: 'Français' },
];

import data from '../data/words.json';
import examplesData from '../data/examples.json';

export type Level = 'A1' | 'A2' | 'B1' | 'B2' | 'TOP';
export const LEVELS: Level[] = ['A1', 'A2', 'B1', 'B2', 'TOP'];
export const LEVEL_LABEL: Record<Level, string> = {
  A1: 'Başlangıç · A1',
  A2: 'Temel · A2',
  B1: 'Orta · B1',
  B2: 'İleri · B2',
  TOP: 'Sık kullanılan 1000',
};

// es ve fr bazı kelimelerde yoktur; o dilleri seçen kullanıcıya sadece tam çevirisi olan kelimeler gelir.
export type Word = { tr: string; en: string; de: string; es?: string; fr?: string; level: Level };

/** Kelimenin seçili dildeki karşılığı (yoksa boş). */
export const tx = (w: Word, l: Lang): string => w[l] ?? '';

/** Seçili dillerin hepsinde çevirisi olan kelime mi? */
export const hasAll = (w: Word, langs: Lang[]): boolean => langs.every((l) => !!w[l]);

export const WORDS = data as Word[];

export type Example = { en: string; tr: string; de?: string; es?: string; fr?: string };
const EXAMPLES = examplesData as Record<string, Example>;

/** Kelimenin örnek cümlesi (İngilizce + Türkçe). Yoksa null. */
export const exampleFor = (w: Word): Example | null => EXAMPLES[w.en.toLowerCase()] ?? null;

/** Bu kelimenin cümlesi olan seçili diller, seçim sırasına göre (ES/FR bazı kelimelerde yoktur). */
export const exampleLangs = (langs: Lang[], ex: Example): Lang[] => langs.filter((l) => !!ex[l]);
