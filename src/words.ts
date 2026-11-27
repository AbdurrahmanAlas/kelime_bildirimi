export type Lang = 'tr' | 'en' | 'de' | 'es' | 'fr';

export const LANGS: { code: Lang; name: string }[] = [
  { code: 'tr', name: 'Türkçe' },
  { code: 'en', name: 'English' },
  { code: 'de', name: 'Deutsch' },
  { code: 'es', name: 'Español' },
  { code: 'fr', name: 'Français' },
];

import data from '../data/words.json';

export type Level = 'A1' | 'A2' | 'B1' | 'B2';
export const LEVELS: Level[] = ['A1', 'A2', 'B1', 'B2'];
export const LEVEL_LABEL: Record<Level, string> = {
  A1: 'Başlangıç · A1',
  A2: 'Temel · A2',
  B1: 'Orta · B1',
  B2: 'İleri · B2',
};

export type Word = Record<Lang, string> & { level: Level };

export const WORDS = data as Word[];
