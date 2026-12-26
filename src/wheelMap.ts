import AsyncStorage from '@react-native-async-storage/async-storage';
import { Level } from './words';
import { WQ } from './wheel';

// Bölüm haritası: her bölüm 10 soruluk kısa bir çark. Geçince sonraki açılır, süre gittikçe kısalır.
export const CHAPTERS = 60;
export const CHAPTER_SIZE = 10;
export const CHAPTERS_FREE_PER_DAY = 5; // ücretsiz günlük bölüm hakkı (reklamla +1)

export const chapterSec = (n: number): number => (n <= 5 ? 10 : n <= 10 ? 7 : n <= 20 ? 5 : 3);
export const chapterLevel = (n: number): Level => (['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as Level[])[Math.min(5, Math.floor((n - 1) / 10))];
/** 10 üzerinden: 6 doğru = ⭐ (geçer), 8 = ⭐⭐, 10 = ⭐⭐⭐ */
export const chapterStars = (correct: number, total: number): number => {
  const r = total ? correct / total : 0;
  return r >= 1 ? 3 : r >= 0.8 ? 2 : r >= 0.6 ? 1 : 0;
};

/** Tam çarktan rastgele CHAPTER_SIZE harf seç (alfabe sırası korunur). */
export function pickChapter(qs: WQ[], rnd: () => number = Math.random): WQ[] {
  const idx = qs.map((_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
  return idx.slice(0, CHAPTER_SIZE).sort((a, b) => a - b).map((i) => qs[i]);
}

const KEY = 'wheelmap.v1';
const dk = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
/** stars[dil][i] = i+1. bölümün yıldızı (yalnızca geçilenler dolu) */
export type MapState = { stars: Record<string, number[]>; day: string; today: number };

export async function loadMap(now = new Date()): Promise<MapState> {
  let s: MapState = { stars: {}, day: '', today: 0 };
  try { s = { ...s, ...JSON.parse((await AsyncStorage.getItem(KEY)) ?? '{}') }; } catch {}
  if (s.day !== dk(now)) { s.day = dk(now); s.today = 0; }
  return s;
}
/** Açık olan en ileri bölüm (1'den başlar). */
export function currentChapter(s: MapState, lang: string): number {
  const st = s.stars[lang] ?? [];
  let n = 1;
  while (n < CHAPTERS && (st[n - 1] ?? 0) > 0) n += 1;
  return n;
}
export const totalStars = (s: MapState, lang: string) => (s.stars[lang] ?? []).reduce((a, b) => a + (b || 0), 0);
export const chaptersLeft = (s: MapState, pro: boolean) => (pro ? 99 : Math.max(0, CHAPTERS_FREE_PER_DAY - s.today));

export async function saveChapter(lang: string, n: number, stars: number, now = new Date()): Promise<MapState> {
  const s = await loadMap(now);
  const arr = (s.stars[lang] ?? []).slice();
  for (let i = 0; i < n; i++) arr[i] = arr[i] ?? 0;
  arr[n - 1] = Math.max(arr[n - 1], stars);
  const next = { ...s, stars: { ...s.stars, [lang]: arr }, today: s.today + 1 };
  try { await AsyncStorage.setItem(KEY, JSON.stringify(next)); } catch {}
  return next;
}
export async function grantChapterExtra() {
  const s = await loadMap();
  try { await AsyncStorage.setItem(KEY, JSON.stringify({ ...s, today: Math.max(0, s.today - 1) })); } catch {}
}
