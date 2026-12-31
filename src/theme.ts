import { lz } from './i18n';
export const C = {
  text: '#FFFFFF',
  muted: 'rgba(255,255,255,0.62)',
  card: 'rgba(20,14,34,0.92)',
  cardBorder: 'rgba(255,255,255,0.14)',
  chip: 'rgba(255,255,255,0.12)',
  success: '#34D399',
  warn: '#FBBF24',
  danger: '#F87171',
};

export type ThemeId = 'sunset' | 'ocean' | 'purple' | 'forest' | 'rose' | 'aurora' | 'neon' | 'gold';

export type Theme = {
  id: ThemeId;
  name: string;
  g1: string;   // canlı gradyan başlangıcı
  g2: string;   // canlı gradyan sonu
  bg1: string;  // koyu arka plan üst
  bg2: string;  // koyu arka plan alt
  accent: string;
};

export const THEMES: Theme[] = lz([
  { id: 'sunset', name: 'Gün batımı', g1: '#FF5F6D', g2: '#FFC371', bg1: '#2E1020', bg2: '#140A1C', accent: '#FF7A59' },
  { id: 'ocean', name: 'Okyanus', g1: '#1FA2FF', g2: '#12D8FA', bg1: '#08233A', bg2: '#050F1E', accent: '#38BDF8' },
  { id: 'purple', name: 'Mor rüya', g1: '#8E2DE2', g2: '#4A00E0', bg1: '#241046', bg2: '#0C0720', accent: '#A855F7' },
  { id: 'forest', name: 'Orman', g1: '#11998E', g2: '#38EF7D', bg1: '#08291F', bg2: '#04120D', accent: '#34D399' },
  { id: 'aurora', name: 'Aurora', g1: '#00C9FF', g2: '#92FE9D', bg1: '#062B30', bg2: '#04141A', accent: '#2DE2B0' },
  { id: 'neon', name: 'Neon', g1: '#F953C6', g2: '#4A00E0', bg1: '#2A0B3A', bg2: '#0E0620', accent: '#F953C6' },
  { id: 'gold', name: 'Altın', g1: '#F7971E', g2: '#FFD200', bg1: '#33220A', bg2: '#150E05', accent: '#FFB020' },
  { id: 'rose', name: 'Gül', g1: '#EE0979', g2: '#FF6A00', bg1: '#35091F', bg2: '#16060E', accent: '#F43F5E' },
]);

export function themeOf(id?: string): Theme {
  return THEMES.find((t) => t.id === id) ?? THEMES[0];
}

// Her dilin kendi rengi (ana ekranda ve widget'ta okunaklı, canlı renkler)
export const LANG_COLORS: Record<string, string> = {
  tr: '#FFD60A',
  en: '#FFFFFF',
  de: '#7DD3FC',
  es: '#FF8FAB',
  fr: '#C4B5FD',
  ar: '#6EE7B7',
};
