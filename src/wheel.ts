import AsyncStorage from '@react-native-async-storage/async-storage';
import { PLevel, gradeWords } from './grades';
import { freshFirst, markSeen } from './recent';
import { Lang, Level, WORDS, Word, tx, txs } from './words';
import { norm } from './puzzle';
import { lz } from './i18n';

// Harf çarkı (Passaparola): her harf için bir soru, 3 şık, kısa süre. Şıkların hepsi o harfle başlar.
export type WQ = { letter: string; word: Word; prompt: string; options: string[]; answer: number };
export const WHEEL_SECS = [3, 4, 5, 6, 8, 10, 12, 15]; // soru başına saniye seçenekleri
export const WHEEL_SEC_DEFAULT = 5;
/** Meydan kodundaki süre: yeni kodlar saniye taşır; eski kodlardaki 0/1/2 = 6/4/3 sn. */
export const wheelSecOf = (x: string | number): number => {
  const n = Number(x);
  if (n >= 3 && n <= 15) return n;
  return [6, 4, 3][n] ?? WHEEL_SEC_DEFAULT;
};
export const WHEEL_LEVELS_FREE_PER_DAY = 3;
const AZ = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const TR = 'ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ';
const AR = 'ابتثجحخدذرزسشصضطظعغفقكلمنهوي';
export const alphabetFor = (l: Lang) => (l === 'tr' ? TR : l === 'ar' ? AR : AZ);

/** Resimli çark havuzu: emojisi olan temel kelimeler (herkese açık, seviye seçiminden bağımsız). */
export type PicLevel = 'ALL' | 'G1' | 'EASY' | 'MID' | 'HARD';
export const PIC_LEVELS: { id: PicLevel; label: string }[] = lz([
  { id: 'ALL', label: 'Hepsi' }, { id: 'G1', label: '🧸 1. sınıf' }, { id: 'EASY', label: '🟢 Kolay' }, { id: 'MID', label: '🟡 Orta' }, { id: 'HARD', label: '🔴 Zor' },
]);
export const picturePool = (lv: PicLevel = 'ALL'): Word[] => {
  const first = lv === 'G1' ? gradeWords('G1') : null;
  const levels: Record<string, string[]> = { EASY: ['A1'], MID: ['A2'], HARD: ['B1', 'B2'] };
  return WORDS.filter((w) => !!w.emoji && w.level !== 'DAILY' && (first ? first.has(w) : lv === 'ALL' || levels[lv].includes(w.level)));
};

export function buildWheel(pool: Word[], find: Lang, clueLang: Lang, rnd: () => number = Math.random): WQ[] {
  const by = new Map<string, Word[]>();
  const alpha = alphabetFor(find);
  for (const w of pool) {
    const a = tx(w, find), c = txs(w, clueLang, 30);
    if (!a || !c || a.length > 18 || c.length > 30) continue;
    const L = norm(a, find)[0];
    if (!alpha.includes(L)) continue;
    if (!by.has(L)) by.set(L, []);
    by.get(L)!.push(w);
  }
  const shuf = <T,>(x: T[]) => { const a = x.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const out: WQ[] = [];
  for (const L of alpha) {
    const ws = by.get(L);
    if (!ws || ws.length < 3) continue;
    const s = rnd === Math.random ? freshFirst(shuf(ws), (x) => x.en) : shuf(ws);
    const w = s[0];
    const wa = tx(w, find).toLowerCase(), wc = txs(w, clueLang, 30).toLowerCase();
    const seen = new Set([wa]);
    const pics = new Set([w.emoji]); // resimli modda iki şık aynı resme uymasın
    const d: Word[] = [];
    for (const x of s.slice(1)) {
      const xa = tx(x, find).toLowerCase();
      if (seen.has(xa) || txs(x, clueLang, 30).toLowerCase() === wc || (w.emoji && pics.has(x.emoji))) continue;
      seen.add(xa); pics.add(x.emoji); d.push(x);
      if (d.length === 2) break;
    }
    if (d.length < 2) continue;
    const opts = shuf([w, ...d]);
    out.push({ letter: L, word: w, prompt: txs(w, clueLang, 30), options: opts.map((x) => tx(x, find)), answer: opts.indexOf(w) });
  }
  if (rnd === Math.random) markSeen(out.map((q) => q.word.en));
  return out;
}

export const wheelStars = (correct: number, total: number): number => {
  const r = total ? correct / total : 0;
  return r >= 0.9 ? 3 : r >= 0.65 ? 2 : r >= 0.35 ? 1 : 0;
};
export const wheelXp = (correct: number, total: number, daily: boolean) => correct * 3 + 15 + (correct === total && total > 0 ? 20 : 0) + (daily ? 20 : 0);

const KEY = 'wheel.v1';
const dk = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
export type WheelStats = { day: string; today: number; plays: number; best: number; tastes: Record<string, string>; dailyDay: string };
const EMPTY: WheelStats = { day: '', today: 0, plays: 0, best: 0, tastes: {}, dailyDay: '' };
export async function loadWheel(now = new Date()): Promise<WheelStats> {
  let s = { ...EMPTY };
  try { s = { ...EMPTY, ...JSON.parse((await AsyncStorage.getItem(KEY)) ?? '{}') }; } catch {}
  if (s.day !== dk(now)) { s.day = dk(now); s.today = 0; }
  return s;
}
export async function saveWheel(o: { correct: number; daily: boolean; taste?: PLevel }, now = new Date()): Promise<WheelStats> {
  const s = await loadWheel(now);
  let n: WheelStats = { ...s, plays: s.plays + 1, best: Math.max(s.best, o.correct) };
  if (o.daily) n = { ...n, dailyDay: dk(now) };
  else if (o.taste) n = { ...n, tastes: { ...s.tastes, [o.taste]: dk(now) } };
  else n = { ...n, today: s.today + 1 };
  try { await AsyncStorage.setItem(KEY, JSON.stringify(n)); } catch {}
  return n;
}
/** Ödüllü reklam izlenince bugünkü sayaçtan 3 düşer (= +3 hak). */
export async function grantWheelExtra() {
  const s = await loadWheel();
  try { await AsyncStorage.setItem(KEY, JSON.stringify({ ...s, today: s.today - 3 })); } catch {}
}
export const wheelLeft = (s: WheelStats, pro: boolean) => (pro ? 99 : Math.max(0, WHEEL_LEVELS_FREE_PER_DAY - s.today));
export const wheelTasteUsed = (s: WheelStats, lv: PLevel, now = new Date()) => s.tastes?.[lv] === dk(now);
export const wheelDailyDone = (s: WheelStats, now = new Date()) => s.dailyDay === dk(now);
