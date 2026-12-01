import { Level } from './words';

/** Ücretsiz pakette açık seviyeler (A1 + A2). Pro: tüm seviyeler + reklamsız. */
export const FREE_LEVELS: Level[] = ['A1', 'A2'];

let pro = false;
/** Pro durumu; kelime seçimi (bildirim, widget, liste) bunu okur. Uygulama ve widget açılışında ayarlanır. */
export function setProFlag(v: boolean) { pro = v; }
export function isPro() { return pro; }

export const isFreeLevel = (lv: Level) => FREE_LEVELS.includes(lv);

/** Seçili seviyelerden kullanıcının erişebildikleri; hiçbiri kalmazsa ücretsiz seviyeler. */
export function allowedLevels(levels: Level[], proFlag = pro): Level[] {
  if (proFlag) return levels;
  const ok = levels.filter(isFreeLevel);
  return ok.length ? ok : FREE_LEVELS;
}
