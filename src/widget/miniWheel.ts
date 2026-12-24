import AsyncStorage from '@react-native-async-storage/async-storage';
import { Settings } from '../storage';
import { Lang } from '../words';
import { buildWheel } from '../wheel';
import { levelPool, updateWeak } from '../quiz';
import { PUZZLE_LANGS } from '../puzzle';

// Mini çark widget'ı: ana ekranda tek soru, 3 şık. Durum AsyncStorage'da tutulur (widget arka planda çalışır).
const KEY = 'miniwheel.v1';
export type MiniQ = { letter: string; prompt: string; options: string[]; answer: number; en: string; find: Lang; clue: Lang };
export type MiniState = { q: MiniQ | null; picked: number | null; streak: number; best: number };
const EMPTY: MiniState = { q: null, picked: null, streak: 0, best: 0 };

export async function loadMini(): Promise<MiniState> {
  try { return { ...EMPTY, ...JSON.parse((await AsyncStorage.getItem(KEY)) ?? '{}') }; } catch { return { ...EMPTY }; }
}
async function save(s: MiniState) { try { await AsyncStorage.setItem(KEY, JSON.stringify(s)); } catch {} }

function langsFor(st: Settings): { find: Lang; clue: Lang } {
  const find: Lang = PUZZLE_LANGS.includes(st.langs[0]) ? st.langs[0] : 'en';
  const clue: Lang = st.langs.find((l) => l !== find) ?? (find === 'tr' ? 'en' : 'tr');
  return { find, clue };
}

/** Yeni soru üretir (zaten soru yoksa ya da "Sonraki"ye basıldıysa). */
export async function nextQuestion(st: Settings, pro: boolean): Promise<MiniState> {
  const prev = await loadMini();
  const { find, clue } = langsFor(st);
  const { pool } = levelPool('ALL', pro, find, clue);
  const qs = buildWheel(pool, find, clue);
  if (!qs.length) return prev;
  let q = qs[Math.floor(Math.random() * qs.length)];
  if (prev.q && qs.length > 1 && q.word.en === prev.q.en) q = qs[(qs.indexOf(q) + 1) % qs.length];
  const s: MiniState = { ...prev, picked: null, q: { letter: q.letter, prompt: q.prompt, options: q.options, answer: q.answer, en: q.word.en, find, clue } };
  await save(s);
  return s;
}

/** Şık seçildi. Sorulmuşsa tekrar seçilemez. */
export async function pick(i: number): Promise<MiniState> {
  const s = await loadMini();
  if (!s.q || s.picked !== null) return s;
  const ok = i === s.q.answer;
  const streak = ok ? s.streak + 1 : 0;
  const n: MiniState = { ...s, picked: i, streak, best: Math.max(s.best, streak) };
  await save(n);
  try { await updateWeak(ok ? [] : [s.q.en], ok ? [s.q.en] : []); } catch {}
  return n;
}
