import { Level, WORDS, Word, inLevel } from './words';
import { PLevel, gradeWords, isGrade } from './grades';

/**
 * Ücretsiz paket (reklamlı): A1'den ilk N1 ve A2'den ilk N2 kelime. Varsayılan A1 = 150, A2 = 100.
 * Yönetici bu sayıları uzak ayar dosyasından (docs/config.json) ya da yönetici modundan değiştirebilir.
 * Pro: tüm seviyeler, günlük konuşma ve reklamsız.
 */
export type FreeLevel = 'A1' | 'A2';
export const DEFAULT_FREE: Record<FreeLevel, number> = { A1: 150, A2: 100 };
const free: Record<FreeLevel, number> = { ...DEFAULT_FREE };
export const getFree = (lv: FreeLevel) => free[lv];
export function setFree(lv: FreeLevel, n: number) {
  const v = Math.max(0, Math.min(1000, Math.round(Number.isFinite(n) ? n : DEFAULT_FREE[lv])));
  if (v !== free[lv]) { free[lv] = v; freeSet = null; }
}
/** Ücretsiz pakette en az bir kelimesi açık olan seviyeler. */
export const FREE_LEVELS: Level[] = ['A1', 'A2'];

let pro = false;
/** Pro durumu; kelime seçimi (bildirim, widget, liste) bunu okur. Uygulama ve widget açılışında ayarlanır. */
export function setProFlag(v: boolean) { pro = v; }
export function isPro() { return pro; }

export const isFreeLevel = (lv: PLevel): boolean => (isGrade(lv) ? [...gradeWords(lv)].some((w) => isFreeWord(w)) : FREE_LEVELS.includes(lv));

// Ücretsiz kelimeler: A1'den ilk N1, A2'den ilk N2 kelime (words.json sırasıyla)
let freeSet: Set<Word> | null = null;
function freeWords(): Set<Word> {
  if (freeSet) return freeSet;
  freeSet = new Set();
  const used: Record<FreeLevel, number> = { A1: 0, A2: 0 };
  for (const w of WORDS) {
    if ((w.level === 'A1' || w.level === 'A2') && used[w.level] < free[w.level]) { freeSet.add(w); used[w.level]++; }
  }
  return freeSet;
}
/** Bu kelime ücretsiz pakette açık mı? */
export const isFreeWord = (w: Word) => freeWords().has(w);
/** Bir seviyede ücretsiz açık kelime sayısı. */
export const freeCount = (lv: Level) => WORDS.filter((w) => inLevel(w, lv) && isFreeWord(w)).length;
export const freeTotal = () => freeWords().size;

/** Seçili seviyelerden kullanıcının erişebildikleri; hiçbiri kalmazsa ücretsiz seviyeler. */
export function allowedLevels(levels: Level[], proFlag = pro): Level[] {
  if (proFlag) return levels;
  const ok = levels.filter(isFreeLevel);
  return ok.length ? ok : FREE_LEVELS;
}
