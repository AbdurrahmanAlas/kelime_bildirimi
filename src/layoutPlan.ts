import { Settings } from './storage';
import { Example, Word, exampleFor, exampleLangs, tx } from './words';
import { MAIN_SIZE, REST_SIZE, ROW_MAIN_SIZE } from './appearance';

export const EX_SIZE = 15;      // örnek cümle yazı boyutu
const EX_CHAR_W = 0.52;         // normal yazıda ortalama karakter genişliği
const LINE_H = 1.3;             // satır yüksekliği çarpanı

/** Cümlenin, en fazla 2 satıra sığması için gereken küçültme çarpanı (0.6 - 1). */
export function exampleScale(text: string, k: number, room: number): number {
  return Math.max(0.6, Math.min(1, (2 * room) / (EX_CHAR_W * EX_SIZE * k * Math.max(text.length, 1))));
}

function exampleLines(text: string, k: number, room: number): number {
  const size = EX_SIZE * k * exampleScale(text, k, room);
  return Math.max(1, Math.min(2, Math.ceil((EX_CHAR_W * size * text.length) / room)));
}

export type Plan = { words: Word[]; example: Example | null };

/**
 * Mevcut yüksekliğe göre: örnek cümle gösterilsin mi, kaç eski kelime sığar?
 * En yeni kelime her zaman gösterilir; cümle ve eski kelimeler yer kalırsa eklenir.
 */
export function planLayout(words: Word[], s: Settings, room: number, heightDp: number): Plan {
  if (words.length === 0) return { words, example: null };
  const k = s.fontScale;
  const row = s.layout === 'row';
  const hRoom = Math.max(40, heightDp - 20);
  const newestH = (row ? ROW_MAIN_SIZE : MAIN_SIZE + (s.langs.length - 1) * REST_SIZE) * k * LINE_H;

  let example: Example | null = null;
  let exH = 0;
  if (s.showExamples) {
    const ex = exampleFor(words[0]);
    const langs = exampleLangs(s.langs);
    if (ex && langs.length) {
      exH = langs.reduce((a, l) => a + exampleLines(ex[l], k, room) * EX_SIZE * k * LINE_H, 0) + 16;
      if (hRoom >= newestH + exH) example = ex;
    }
  }
  const left = hRoom - newestH - (example ? exH : 0);
  const olderH = (row ? ROW_MAIN_SIZE * 0.6 * k * LINE_H : (MAIN_SIZE + (s.langs.length - 1) * REST_SIZE) * 0.6 * k * LINE_H) + 8;
  const older = Math.max(0, Math.min(words.length - 1, Math.floor(left / olderH)));
  return { words: words.slice(0, 1 + older), example };
}

export { tx };
