import AsyncStorage from '@react-native-async-storage/async-storage';
import { Lang, WORDS } from './words';
import { PLevel } from './grades';

// Meydan okuma: sunucusuz yarışma. Davet kodu oyunun tohumunu ve ayarlarını taşır; aynı kodu açan herkes AYNI soruları görür.
// Sonuç, mesajın içindeki imzalı bir kodla geri gelir; meydan okuyan mesajı yapıştırınca skor tablosuna eklenir.
export type Game = 'wheel' | 'puzzle' | 'quiz' | 'match';
export type Challenge = { g: Game; s: number; l: PLevel | 'ALL'; f: Lang; c: Lang; x: string; n: string; v: number };
export type Res = { n: string; s: number; t: number; r: number; o: number };
export type ChallengeRun = {
  ch: Challenge;
  firstPlay: boolean; // ilk oynayışta XP verilir (tekrar oynayarak XP kasılmasın)
  onDone: (r: { score: number; right: number; total: number; ms: number }) => void;
  onExit: () => void;
};

export const GAME_LABEL: Record<Game, string> = { wheel: '🎡 Harf çarkı', puzzle: '🧩 Kelime bulmaca', quiz: '🎯 Quiz', match: '🔗 Eşleştir' };

// ---- puanlama (üç oyunda da: yüksek puan kazanır; eşitlikte kısa süre)
export const wheelScore = (correct: number, bonus: number) => correct * 100 + bonus;
export const puzzleScore = (found: number, hints: number, ms: number) => Math.max(0, found * 100 - hints * 40 - Math.floor(ms / 1000));
export const quizScore = (correct: number, ms: number) => correct * 100 + Math.max(0, 100 - Math.floor(ms / 1000));
export const fmtTime = (ms: number) => { const s = Math.round(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

// ---- kodlama
function hash(str: string): string {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) { const ch = str.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
}
const b64 = (o: unknown) => btoa(encodeURIComponent(JSON.stringify(o))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = (s: string) => {
  const p = s.replace(/-/g, '+').replace(/_/g, '/');
  return JSON.parse(decodeURIComponent(atob(p + '='.repeat((4 - (p.length % 4)) % 4))));
};

export const newChallenge = (g: Game, l: PLevel | 'ALL', f: Lang, c: Lang, x: string, name: string): Challenge =>
  ({ g, s: Math.floor(Math.random() * 2147483647), l, f, c, x, n: name.slice(0, 14), v: WORDS.length });
export const encodeChallenge = (ch: Challenge) => 'KP1.' + b64(ch);
export const challengeId = (code: string) => hash(code).slice(0, 8);

export function decodeChallenge(code: string): Challenge | null {
  try {
    const o = unb64(code.replace(/^KP1\./, ''));
    if (!['wheel', 'puzzle', 'quiz', 'match'].includes(o.g) || typeof o.s !== 'number' || !o.f || !o.c || typeof o.x !== 'string') return null;
    return { g: o.g, s: o.s, l: o.l, f: o.f, c: o.c, x: o.x, n: String(o.n ?? ''), v: Number(o.v) || 0 };
  } catch { return null; }
}

export const encodeResult = (id: string, r: Res) => 'KPR.' + b64({ i: id, n: r.n, s: r.s, t: r.t, r: r.r, o: r.o, k: hash(`${id}|${r.n}|${r.s}|${r.t}|kp-res`) });
export function decodeResult(tok: string): { id: string; res: Res } | null {
  try {
    const o = unb64(tok.replace(/^KPR\./, ''));
    if (hash(`${o.i}|${o.n}|${o.s}|${o.t}|kp-res`) !== o.k) return null; // imza tutmuyor
    return { id: String(o.i), res: { n: String(o.n).slice(0, 14), s: Number(o.s), t: Number(o.t), r: Number(o.r), o: Number(o.o) } };
  } catch { return null; }
}

/** Yapıştırılan metinden davet ve sonuç kodlarını ayıklar. */
export function parseText(text: string): { invite?: string; results: string[] } {
  const inv = text.match(/KP1\.[A-Za-z0-9_-]+/);
  return { invite: inv?.[0], results: text.match(/KPR\.[A-Za-z0-9_-]+/g) ?? [] };
}

export function shareText(code: string, ch: Challenge, mine?: Res): string {
  const id = challengeId(code);
  const lines = [`⚔️ Kelime Pop meydan okuması!`, `${GAME_LABEL[ch.g]}`];
  if (mine) lines.push(`Benim skorum: ${mine.s} puan (${mine.r}/${mine.o}, ${fmtTime(mine.t)}). Beni geçebilir misin?`);
  else lines.push(`${ch.n ? ch.n + ' sana' : 'Sana'} meydan okuyor. Hadi gel!`);
  lines.push('', 'Nasıl oynanır: Kelime Pop uygulamasında Öğren → ⚔️ Meydan oku → bu mesajı yapıştır.', '', code);
  if (mine) lines.push(encodeResult(id, mine));
  return lines.join('\n');
}

// ---- kayıt
const KEY = 'challenge.v1';
export type Item = { code: string; ch: Challenge; results: Res[]; played: boolean; at: number };
export type Store = { name: string; items: Record<string, Item> };
export async function loadChallenges(): Promise<Store> {
  try { const s = JSON.parse((await AsyncStorage.getItem(KEY)) ?? '{}'); return { name: s.name ?? '', items: s.items ?? {} }; } catch { return { name: '', items: {} }; }
}
export async function saveChallenges(s: Store) {
  const ids = Object.keys(s.items).sort((a, b) => s.items[b].at - s.items[a].at).slice(0, 30);
  const items: Record<string, Item> = {};
  ids.forEach((i) => { items[i] = s.items[i]; });
  try { await AsyncStorage.setItem(KEY, JSON.stringify({ ...s, items })); } catch {}
}
export const rank = (rs: Res[]) => rs.slice().sort((a, b) => b.s - a.s || a.t - b.t);
export function addResult(it: Item, r: Res): Item {
  if (it.results.some((x) => x.n === r.n && x.s === r.s && x.t === r.t)) return it;
  return { ...it, results: rank([...it.results, r]) };
}
