import AsyncStorage from '@react-native-async-storage/async-storage';
import { PLevel } from './grades';
import { Lang, Level, Word, tx, txs } from './words';
import { levelPool } from './quiz';
import { freshFirst, markSeen } from './recent';
import { lz } from './i18n';

// Kelime bulmaca: harf ızgarasında gizlenmiş kelimeleri bul. İpucu başka dilde (ör. Türkçe), aranan kelime öğrendiğin dilde.
export type Dir = [number, number];
export type Diff = { id: 'easy' | 'mid' | 'hard' | 'master'; label: string; emoji: string; size: number; words: number; minLen: number; maxLen: number; dirs: Dir[]; text: string; xp: number; pro: boolean };
const D4: Dir[] = [[0, 1], [1, 0]];
const D5: Dir[] = [[0, 1], [1, 0], [1, 1]];
const D8: Dir[] = [[0, 1], [1, 0], [1, 1], [-1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1]];
export const DIFFS: Diff[] = lz([
  { id: 'easy', label: 'Kolay', emoji: '🌱', size: 7, words: 6, minLen: 3, maxLen: 6, dirs: D4, text: 'Sağa ve aşağı', xp: 20, pro: false },
  { id: 'mid', label: 'Orta', emoji: '🌿', size: 9, words: 8, minLen: 4, maxLen: 8, dirs: D5, text: 'Çapraz da var', xp: 35, pro: false },
  { id: 'hard', label: 'Zor', emoji: '🔥', size: 10, words: 10, minLen: 4, maxLen: 9, dirs: D8, text: 'Her yöne, tersten de', xp: 55, pro: true },
  { id: 'master', label: 'Usta', emoji: '👑', size: 12, words: 12, minLen: 5, maxLen: 11, dirs: D8, text: 'Büyük ızgara, uzun kelimeler', xp: 80, pro: true },
]);
export const diffOf = (id: Diff['id']) => DIFFS.find((d) => d.id === id)!;

/** Aranabilecek diller. Arapça: harfler tek tek, kelimeler sağdan sola aranır; hareke ve elif türleri sadeleştirilir. */
export const PUZZLE_LANGS: Lang[] = ['en', 'de', 'tr', 'es', 'fr', 'ar'];

// ---- tohumlu rastgele (günün bulmacası herkeste aynı)
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const seedOf = (s: string): number => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

const MAP: Record<string, string> = { á: 'a', à: 'a', â: 'a', ã: 'a', å: 'a', é: 'e', è: 'e', ê: 'e', ë: 'e', í: 'i', ì: 'i', î: 'i', ï: 'i', ó: 'o', ò: 'o', ô: 'o', õ: 'o', ú: 'u', ù: 'u', û: 'u', ç: 'c', ñ: 'n', ÿ: 'y', œ: 'oe', æ: 'ae' };
/** Izgarada görünen biçim: büyük harf, aksansız (Türkçe/Almanca özel harfleri korunur). */
export function norm(text: string, lang: Lang): string {
  let s = text.trim();
  if (lang === 'tr') s = s.replace(/i/g, 'İ').replace(/ı/g, 'I');
  else if (lang === 'de') s = s.replace(/ß/g, 'ss');
  else if (lang === 'ar') s = s.replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا');
  else s = s.split('').map((ch) => MAP[ch] ?? ch).join('');
  return s.toUpperCase();
}
const cleanable = (t: string) => /^[A-Za-zÀ-ÿĞğİıŞşÇçÖöÜü\u0621-\u064A\u064B-\u0652]+$/.test(t.trim());

export type Placed = { word: Word; text: string; clue: string; cells: [number, number][] };
export type Puzzle = { size: number; grid: string[][]; words: Placed[]; find: Lang; clueLang: Lang; diff: Diff['id']; level: PLevel | 'ALL' };

/** Havuzdan uygun kelimeleri seçer: tek kelime, harf sayısı aralığında, birbirinin içinde geçmeyen. */
export function chooseWords(pool: Word[], find: Lang, clueLang: Lang, d: Diff, rnd: () => number): Word[] {
  const cand = pool.filter((w) => {
    const a = tx(w, find);
    if (!a || !cleanable(a)) return false;
    const n = norm(a, find).length;
    return n >= (find === 'ar' ? Math.max(3, d.minLen - 1) : d.minLen) && n <= Math.min(d.maxLen, d.size) && !!tx(w, clueLang);
  });
  let arr = cand.slice();
  for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
  if (rnd === Math.random) arr = freshFirst(arr, (w) => w.en);
  const out: Word[] = [];
  const texts: string[] = [];
  for (const w of arr) {
    const t = norm(tx(w, find), find);
    const rev = t.split('').reverse().join('');
    if (texts.some((x) => x === t || x.includes(t) || t.includes(x) || x.includes(rev) || rev.includes(x))) continue;
    out.push(w); texts.push(t);
    if (out.length >= d.words + 4) break; // yerleşemeyenler için yedek
  }
  return out;
}

/** Izgarayı kurar. Kelimeler uzundan kısaya yerleşir; çakışmada harf uyuşmalı. */
export function generate(pool: Word[], find: Lang, clueLang: Lang, diff: Diff['id'], level: PLevel | 'ALL', rnd: () => number = Math.random): Puzzle | null {
  const d = diffOf(diff);
  for (let attempt = 0; attempt < 6; attempt++) {
    const chosen = chooseWords(pool, find, clueLang, d, rnd).map((w) => ({ w, t: norm(tx(w, find), find) })).sort((a, b) => b.t.length - a.t.length);
    const n = d.size;
    const g: string[][] = Array.from({ length: n }, () => Array(n).fill(''));
    const placed: Placed[] = [];
    for (const { w, t } of chosen) {
      if (placed.length >= d.words) break;
      const L = t.length;
      let done = false;
      for (let k = 0; k < 160 && !done; k++) {
        const [dr, dc] = d.dirs[Math.floor(rnd() * d.dirs.length)];
        const r0 = Math.floor(rnd() * n), c0 = Math.floor(rnd() * n);
        const r1 = r0 + dr * (L - 1), c1 = c0 + dc * (L - 1);
        if (r1 < 0 || r1 >= n || c1 < 0 || c1 >= n) continue;
        let ok = true;
        for (let i = 0; i < L && ok; i++) { const ch = g[r0 + dr * i][c0 + dc * i]; if (ch && ch !== t[i]) ok = false; }
        if (!ok) continue;
        const cells: [number, number][] = [];
        for (let i = 0; i < L; i++) { g[r0 + dr * i][c0 + dc * i] = t[i]; cells.push([r0 + dr * i, c0 + dc * i]); }
        placed.push({ word: w, text: t, clue: txs(w, clueLang, 28), cells });
        done = true;
      }
    }
    if (placed.length < Math.max(4, d.words - 2)) continue;
    // boş yerleri, kelimelerdeki harflerden doldur (doğal görünür)
    const letters = placed.map((p) => p.text).join('').split('');
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (!g[r][c]) g[r][c] = letters[Math.floor(rnd() * letters.length)];
    if (rnd === Math.random) markSeen(placed.map((p) => p.word.en));
    return { size: n, grid: g, words: placed, find, clueLang, diff, level };
  }
  return null;
}

/** Seçilen hücre dizisi bir kelimeyi (düz ya da ters) veriyor mu? Bulunan kelimenin indeksi ya da -1. */
export function matchPath(p: Puzzle, path: [number, number][], found: Set<number>): number {
  if (path.length < 2) return -1;
  const txt = path.map(([r, c]) => p.grid[r][c]).join('');
  const rev = txt.split('').reverse().join('');
  for (let i = 0; i < p.words.length; i++) {
    if (found.has(i)) continue;
    if (p.words[i].text === txt || p.words[i].text === rev) return i;
  }
  return -1;
}

/** Başlangıç hücresinden parmağa doğru, 8 yönden en yakın olana oturan hücre dizisi. */
export function snapPath(size: number, from: [number, number], to: [number, number]): [number, number][] {
  const dr = to[0] - from[0], dc = to[1] - from[1];
  if (dr === 0 && dc === 0) return [from];
  const ang = Math.atan2(dr, dc);
  const step = Math.round(ang / (Math.PI / 4));
  const dirs: Dir[] = [[0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1], [-1, 0], [-1, 1]];
  const [sr, sc] = dirs[((step % 8) + 8) % 8];
  const len = Math.max(Math.abs(dr), Math.abs(dc));
  const out: [number, number][] = [];
  for (let i = 0; i <= len; i++) {
    const r = from[0] + sr * i, c = from[1] + sc * i;
    if (r < 0 || r >= size || c < 0 || c >= size) break;
    out.push([r, c]);
  }
  return out;
}

export const starsForPuzzle = (hints: number): number => (hints === 0 ? 3 : hints <= 2 ? 2 : 1);
export const xpForPuzzle = (d: Diff, found: number, hints: number, daily: boolean): number =>
  Math.max(5, d.xp + found * 2 - hints * 5) + (daily ? 25 : 0);

// ---- günlük hak ve istatistik
const KEY = 'puzzle.v1';
export const FREE_PUZZLES_PER_DAY = 3;
export type PuzzleStats = { day: string; today: number; solved: number; stars: number; tastes: Record<string, string>; dailyDay: string; best: Record<string, number> };
const dk = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
const EMPTY: PuzzleStats = { day: '', today: 0, solved: 0, stars: 0, tastes: {}, dailyDay: '', best: {} };
export const puzzleDay = dk;

export async function loadPuzzle(now = new Date()): Promise<PuzzleStats> {
  let s = { ...EMPTY };
  try { s = { ...EMPTY, ...JSON.parse((await AsyncStorage.getItem(KEY)) ?? '{}') }; } catch {}
  if (s.day !== dk(now)) { s.day = dk(now); s.today = 0; }
  return s;
}
export async function savePuzzle(o: { stars: number; daily: boolean; taste?: PLevel; diff: Diff['id'] }, now = new Date()): Promise<PuzzleStats> {
  const s = await loadPuzzle(now);
  const best = { ...s.best, [o.diff]: Math.max(s.best[o.diff] ?? 0, o.stars) };
  let n: PuzzleStats = { ...s, solved: s.solved + 1, stars: s.stars + o.stars, best };
  if (o.daily) n = { ...n, dailyDay: dk(now) };
  else if (o.taste) n = { ...n, tastes: { ...s.tastes, [o.taste]: dk(now) } };
  else n = { ...n, today: s.today + 1 };
  try { await AsyncStorage.setItem(KEY, JSON.stringify(n)); } catch {}
  return n;
}
/** Ödüllü reklam izlenince bugünkü sayaçtan 3 düşer (= +3 hak). */
export async function grantPuzzleExtra() {
  const s = await loadPuzzle();
  try { await AsyncStorage.setItem(KEY, JSON.stringify({ ...s, today: s.today - 3 })); } catch {}
}
export const puzzlesLeft = (s: PuzzleStats, pro: boolean) => (pro ? 99 : Math.max(0, FREE_PUZZLES_PER_DAY - s.today));
export const puzzleTasteUsed = (s: PuzzleStats, lv: PLevel, now = new Date()) => s.tastes?.[lv] === dk(now);
export const dailyDone = (s: PuzzleStats, now = new Date()) => s.dailyDay === dk(now);

/** Seviye + ana dil bilgisiyle havuz. */
export function puzzlePool(lv: PLevel | 'ALL', pro: boolean, find: Lang, clueLang: Lang) {
  return levelPool(lv, pro, find, clueLang);
}
