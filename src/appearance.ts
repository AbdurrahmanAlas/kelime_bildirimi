import { Settings } from './storage';
import { LANG_COLORS, themeOf } from './theme';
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

export const langColor = (s: Settings, l: Lang): string => s.langColors[l] ?? LANG_COLORS[l];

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
