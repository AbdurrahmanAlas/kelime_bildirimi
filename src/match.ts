import AsyncStorage from '@react-native-async-storage/async-storage';
import { PLevel } from './grades';
import { Lang, Level, Word, tx, txs } from './words';
import { freshFirst, markSeen } from './recent';

// Eşleştir: her turda 6 kelime ve 6 anlam karışık dizilir, çiftleri bul. 3 tur.
export type MatchPair = { id: string; word: Word; a: string; c: string };
export type MatchRound = { pairs: MatchPair[]; left: number[]; right: number[] }; // left/right: pairs dizisine karışık sıra
export const MATCH_ROUNDS = 3;
export const MATCH_PAIRS = 6;
export const MATCH_SEC = 45; // tur başına süre
export const MATCH_FREE_PER_DAY = 3;

export function buildMatch(pool: Word[], find: Lang, clueLang: Lang, rnd: () => number = Math.random, rounds = MATCH_ROUNDS, n = MATCH_PAIRS): MatchRound[] {
  const shuf = <T,>(x: T[]) => { const a = x.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const ok: MatchPair[] = [];
  for (const w of pool) {
    const a = tx(w, find), c = txs(w, clueLang, 26);
    if (!a || !c || a.length > 16 || c.length > 26) continue;
    ok.push({ id: w.en, word: w, a, c });
  }
  const out: MatchRound[] = [];
  const usedA = new Set<string>(), usedC = new Set<string>();
  const s = rnd === Math.random ? freshFirst(shuf(ok), (p) => p.id) : shuf(ok);
  let k = 0;
  for (let r = 0; r < rounds; r++) {
    const pairs: MatchPair[] = [];
    while (pairs.length < n && k < s.length) {
      const p = s[k++];
      const la = p.a.toLowerCase(), lc = p.c.toLowerCase();
      if (usedA.has(la) || usedC.has(lc)) continue; // aynı yazılışlı/aynı anlamlı çiftler karışıklık yaratır
      usedA.add(la); usedC.add(lc); pairs.push(p);
    }
    if (pairs.length < n) break;
    const idx = pairs.map((_, i) => i);
    out.push({ pairs, left: shuf(idx), right: shuf(idx) });
  }
  if (rnd === Math.random) markSeen(out.flatMap((r) => r.pairs.map((p) => p.id)));
  return out;
}

// puan: eşleşme başına 100 + kombo ve süre bonusu − yanlış başına 25
export const matchScore = (right: number, bonus: number, mistakes: number) => Math.max(0, right * 100 + bonus - mistakes * 25);
export const matchStars = (mistakes: number, right: number, total: number) => (right < total * 0.5 ? 0 : mistakes <= 2 ? 3 : mistakes <= 6 ? 2 : 1);
export const matchXp = (right: number, mistakes: number, total: number, daily: boolean) => right * 2 + 15 + (right === total && mistakes === 0 ? 20 : 0) + (daily ? 20 : 0);

const KEY = 'match.v1';
const dk = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
export type MatchStats = { day: string; today: number; plays: number; best: number; tastes: Record<string, string>; dailyDay: string };
const EMPTY: MatchStats = { day: '', today: 0, plays: 0, best: 0, tastes: {}, dailyDay: '' };
export async function loadMatch(now = new Date()): Promise<MatchStats> {
  let s = { ...EMPTY };
  try { s = { ...EMPTY, ...JSON.parse((await AsyncStorage.getItem(KEY)) ?? '{}') }; } catch {}
  if (s.day !== dk(now)) { s.day = dk(now); s.today = 0; }
  return s;
}
export async function saveMatch(o: { score: number; daily: boolean; taste?: PLevel }, now = new Date()): Promise<MatchStats> {
  const s = await loadMatch(now);
  let n: MatchStats = { ...s, plays: s.plays + 1, best: Math.max(s.best, o.score) };
  if (o.daily) n = { ...n, dailyDay: dk(now) };
  else if (o.taste) n = { ...n, tastes: { ...s.tastes, [o.taste]: dk(now) } };
  else n = { ...n, today: s.today + 1 };
  try { await AsyncStorage.setItem(KEY, JSON.stringify(n)); } catch {}
  return n;
}
export async function grantMatchExtra() {
  const s = await loadMatch();
  try { await AsyncStorage.setItem(KEY, JSON.stringify({ ...s, today: s.today - 3 })); } catch {}
}
export const matchLeft = (s: MatchStats, pro: boolean) => (pro ? 99 : Math.max(0, MATCH_FREE_PER_DAY - s.today));
export const matchTasteUsed = (s: MatchStats, lv: PLevel, now = new Date()) => s.tastes?.[lv] === dk(now);
export const matchDailyDone = (s: MatchStats, now = new Date()) => s.dailyDay === dk(now);
