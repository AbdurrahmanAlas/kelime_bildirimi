export type Lang = 'tr' | 'en' | 'de' | 'es' | 'fr';

export const LANGS: { code: Lang; name: string }[] = [
  { code: 'tr', name: 'Türkçe' },
  { code: 'en', name: 'English' },
  { code: 'de', name: 'Deutsch' },
  { code: 'es', name: 'Español' },
  { code: 'fr', name: 'Français' },
];

import data from '../data/words.json';

export type Level = 'A1' | 'B1';
export const LEVELS: Level[] = ['A1', 'B1'];

export type Word = Record<Lang, string> & { level: Level };

export const WORDS = data as Word[];
