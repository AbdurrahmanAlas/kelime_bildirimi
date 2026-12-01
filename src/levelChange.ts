import { Lang } from './words';
import { Settings } from './storage';

/**
 * Seviye değişince uygulanacak ayar. Günlük konuşma cümleleri Türkçe, İngilizce ve Almancadadır;
 * bu moda geçerken İspanyolca/Fransızca seçili ise çıkarılır (en az 2 dil kalır).
 */
export function levelsPatch(levels: Settings['levels'], langs: Lang[]): { patch: Partial<Settings>; droppedLangs: boolean } {
  if (!levels.includes('DAILY')) return { patch: { levels }, droppedLangs: false };
  let next = langs.filter((l) => l !== 'es' && l !== 'fr');
  if (next.length < 2) next = ['en', 'tr'];
  return { patch: { levels, langs: next }, droppedLangs: next.length !== langs.length };
}
