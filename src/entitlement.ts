import { Level, WORDS, Word } from './words';

/**
 * Ücretsiz paket: A1'in tamamı + A2'den ilk N kelime (reklamlı). N varsayılan 200'dür;
 * yönetici uzak ayar dosyasından (docs/config.json) ya da yönetici modundan değiştirebilir.
 * Pro: tüm seviyeler, günlük konuşma ve reklamsız.
 */
export const DEFAULT_FREE_A2 = 200;
let freeA2 = DEFAULT_FREE_A2;
export const getFreeA2 = () => freeA2;
export function setFreeA2(n: number) {
  const v = Math.max(0, Math.min(1000, Math.round(Number.isFinite(n) ? n : DEFAULT_FREE_A2)));
  if (v !== freeA2) { freeA2 = v; freeSet = null; }
}
/** Ücretsiz pakette en az bir kelimesi açık olan seviyeler. */
export const FREE_LEVELS: Level[] = ['A1', 'A2'];

let pro = false;
/** Pro durumu; kelime seçimi (bildirim, widget, liste) bunu okur. Uygulama ve widget açılışında ayarlanır. */
export function setProFlag(v: boolean) { pro = v; }
export function isPro() { return pro; }

export const isFreeLevel = (lv: Level) => FREE_LEVELS.includes(lv);

// Ücretsiz kelimeler: A1'in hepsi, A2'nin ilk N kelimesi (words.json sırasıyla)
let freeSet: Set<Word> | null = null;
function freeWords(): Set<Word> {
  if (freeSet) return freeSet;
  freeSet = new Set();
  let a2 = 0;
  for (const w of WORDS) {
    if (w.level === 'A1') freeSet.add(w);
    else if (w.level === 'A2' && a2 < freeA2) { freeSet.add(w); a2++; }
  }
  return freeSet;
}
/** Bu kelime ücretsiz pakette açık mı? */
export const isFreeWord = (w: Word) => freeWords().has(w);
/** Bir seviyede ücretsiz açık kelime sayısı. */
export const freeCount = (lv: Level) => WORDS.filter((w) => w.level === lv && isFreeWord(w)).length;
export const freeTotal = () => freeWords().size;

/** Seçili seviyelerden kullanıcının erişebildikleri; hiçbiri kalmazsa ücretsiz seviyeler. */
export function allowedLevels(levels: Level[], proFlag = pro): Level[] {
  if (proFlag) return levels;
  const ok = levels.filter(isFreeLevel);
  return ok.length ? ok : FREE_LEVELS;
}
