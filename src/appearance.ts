import { Settings } from './storage';
import { themeOf } from './theme';
import { Lang } from './words';

export const PALETTE = [
  '#FFFFFF', '#FFD60A', '#FF9F0A', '#FF6B81', '#FF453A',
  '#BF5AF2', '#5E9BFF', '#64D2FF', '#30D158', '#111827',
];

export const MAIN_SIZE = 40;
export const REST_SIZE = 26;
// Yan yana yerleşimde yazılar daha küçük (yatayda sığsın diye)
export const ROW_MAIN_SIZE = 30;
export const ROW_REST_SIZE = 26;

/** Kullanıcı renk seçmediyse: ana dil (ilk sıradaki) sarı, diğerleri beyaz. */
export const langColor = (s: Settings, l: Lang): string => s.langColors[l] ?? (s.langs[0] === l ? '#FFD60A' : '#FFFFFF');

export function alphaHex(pct: number): string {
  const v = Math.max(0, Math.min(100, pct));
  return Math.round((v / 100) * 255).toString(16).padStart(2, '0').toUpperCase();
}

/** Widget ve uygulama önizlemesi için arka plan tanımı. */
export function bgSpec(s: Settings):
  | { kind: 'none' }
  | { kind: 'flat'; color: string }
  | { kind: 'gradient'; from: string; to: string } {
  const a = alphaHex(s.widgetOpacity);
  switch (s.widgetBg) {
    case 'dark':
      return { kind: 'flat', color: `#000000${a}` };
    case 'solid':
      return { kind: 'flat', color: `${s.widgetSolid}${a}` };
    case 'color': {
      const t = themeOf(s.theme);
      return { kind: 'gradient', from: `${t.g1}${a}`, to: `${t.g2}${a}` };
    }
    default:
      return { kind: 'none' };
  }
}

// ── Taşmayı önleme: uzun kelimeler widget genişliğine sığacak şekilde küçültülür ──
const CHAR_W = 0.6; // kalın yazıda ortalama karakter genişliği (yazı boyutuna oranı)
export const ARROW_DP = 36;

/** Widget içinde yazıya ayrılabilen genişlik (dp). */
export function textRoom(widthDp: number, showArrows: boolean): number {
  return Math.max(60, widthDp - 20 - 12 - (showArrows ? ARROW_DP * 2 : 0));
}

/** Satırdaki yazıların toplam tahmini genişliği, mevcut alana göre en fazla 1, en az 0.45 çarpan döner. */
/** Satır düzeninde bundan fazla küçülmesi gerekiyorsa kelime alt alta yazılır. */
export const ROW_MIN_FIT = 0.6;

export function fitScale(parts: { text: string; size: number }[], k: number, room: number, gap = 0): number {
  const need = parts.reduce((a, x) => a + CHAR_W * x.size * k * x.text.length, 0);
  const avail = Math.max(30, room - gap);
  return Math.max(0.35, Math.min(1, avail / Math.max(need, 1)));
}
