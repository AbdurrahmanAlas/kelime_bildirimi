import { Settings } from './storage';
import { Example, Lang, Word, exampleFor, exampleLangs, tx, txs } from './words';
import { MAIN_SIZE, REST_SIZE, ROW_MAIN_SIZE, ROW_REST_SIZE, ROW_MIN_FIT, fitScale } from './appearance';

export const EX_SIZE = 15;      // örnek cümle yazı boyutu
const EX_CHAR_W = 0.52;         // normal yazıda ortalama karakter genişliği
const LINE_H = 1.3;             // satır yüksekliği çarpanı
const OLDER_EX_SCALE = 0.8;     // eski kelimelerin cümleleri biraz daha küçük

/** Cümlenin, en fazla 2 satıra sığması için gereken küçültme çarpanı (0.6 - 1). */
export function exampleScale(text: string, k: number, room: number): number {
  return Math.max(0.6, Math.min(1, (2 * room) / (EX_CHAR_W * EX_SIZE * k * Math.max(text.length, 1))));
}

function exampleLines(text: string, k: number, room: number): number {
  const size = EX_SIZE * k * exampleScale(text, k, room);
  return Math.max(1, Math.min(2, Math.ceil((EX_CHAR_W * size * text.length) / room)));
}

/** Cümlenin son yazı boyutu. index 0 = en yeni kelime. */
export function exampleSize(text: string, k: number, room: number, index: number): number {
  const sc = index === 0 ? 1 : OLDER_EX_SCALE;
  return EX_SIZE * k * sc * exampleScale(text, k * sc, room);
}

export type PlanItem = { word: Word; example: Example | null };

/**
 * Mevcut yüksekliğe göre hangi kelimelerin ve hangi cümlelerin sığacağını hesaplar.
 * En yeni kelime her zaman gösterilir. Sonra sırayla: cümle ayarlanan sayıdaki kelimeye,
 * yer kalırsa eklenir; yer kalırsa eski kelimeler de eklenir.
 */
export function planLayout(words: Word[], s: Settings, room: number, heightDp: number): PlanItem[] {
  if (words.length === 0) return [];
  const k = s.fontScale;
  const row = s.layout === 'row';
  const hRoom = Math.max(40, heightDp - 20);
  const full = (MAIN_SIZE + (s.langs.length - 1) * REST_SIZE) * k * LINE_H;
  const newestH = row ? ROW_MAIN_SIZE * k * LINE_H : full;
  const olderH = (row ? ROW_MAIN_SIZE * 0.6 * k * LINE_H : full * 0.6) + 8;
  const withExamples = s.showExamples ? Math.max(1, s.exampleCount) : 0;

  const items: PlanItem[] = [];
  let used = 0;
  for (let i = 0; i < words.length; i++) {
    // Uzun kelime satıra sığmıyorsa widget onu alt alta yazar; yüksekliği ona göre hesapla.
    const sc = i === 0 ? 1 : 0.6;
    const asRow = row && fitScale(
      s.langs.map((l, idx) => ({ text: txs(words[i], l), size: (idx === 0 ? ROW_MAIN_SIZE : ROW_REST_SIZE) * sc })),
      k, room, 15 * Math.max(0, s.langs.length - 1),
    ) >= ROW_MIN_FIT;
    const wh = asRow ? (i === 0 ? newestH : olderH) : (i === 0 ? full : full * 0.6 + 8);
    if (i > 0 && used + wh > hRoom) break;
    let example: Example | null = null;
    let exH = 0;
    if (i < withExamples) {
      const ex = exampleFor(words[i]);
      const exLangs = ex ? exampleLangs(s.langs, ex) : [];
      if (ex && exLangs.length) {
        const sc = i === 0 ? 1 : OLDER_EX_SCALE;
        exH = exLangs.reduce((a, l) => a + exampleLines(ex[l] ?? '', k * sc, room) * EX_SIZE * k * sc * LINE_H, 0) + 16;
        if (used + wh + exH <= hRoom) example = ex;
        else exH = 0;
      }
    }
    items.push({ word: words[i], example });
    used += wh + exH;
  }
  return items;
}

/** Günlük konuşma cümlesi mi (widget'ta ayrı, sade bir düzen kullanılır). */
export const isPhrase = (w: Word | undefined): boolean => w?.level === 'DAILY';

const PHRASE_MAIN = 26;
const PHRASE_REST = 22;
const PHRASE_CHAR_W = 0.56;
const PHRASE_LINE_H = 1.25;
export type PhraseLine = { lang: Lang; text: string; size: number };

/**
 * Günlük konuşma düzeni: tek cümle, seçili dillerde alt alta (ör. İngilizce üstte, Türkçe altta).
 * Her cümle en fazla 2 satıra sığacak şekilde küçülür; toplam yükseklik de sığdırılır.
 */
export function phraseLines(w: Word, s: Settings, room: number, heightDp: number): PhraseLine[] {
  const k = s.fontScale;
  const raw = s.langs.map((l, i) => {
    const text = tx(w, l);
    const base = (i === 0 ? PHRASE_MAIN : PHRASE_REST) * k;
    const fitW = Math.max(0.55, Math.min(1, (2 * room) / (PHRASE_CHAR_W * base * Math.max(text.length, 1))));
    return { lang: l, text, size: base * fitW };
  });
  const hRoom = Math.max(40, heightDp - 24);
  const need = raw.reduce((a, x) => a + Math.max(1, Math.min(2, Math.ceil((PHRASE_CHAR_W * x.size * x.text.length) / room))) * x.size * PHRASE_LINE_H + 6, 0);
  const fitH = need > hRoom ? Math.max(0.5, hRoom / need) : 1;
  return raw.map((x) => ({ ...x, size: Math.round(x.size * fitH) }));
}

export { tx };
