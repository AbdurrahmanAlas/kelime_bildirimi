import { Lang } from './words';
import { Settings } from './storage';

/**
 * Seviye değişince uygulanacak ayar. Günlük konuşma cümlelerinin artık 5 dilde de çevirisi var;
 * bu yüzden diller değiştirilmez. (Seçili dil sayısı değişirse yine de en az 2 dil kalır.)
 */
export function levelsPatch(levels: Settings['levels'], langs: Lang[]): { patch: Partial<Settings>; droppedLangs: boolean } {
  void langs;
  return { patch: { levels }, droppedLangs: false };
}
