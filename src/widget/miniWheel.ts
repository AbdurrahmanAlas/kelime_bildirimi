import AsyncStorage from '@react-native-async-storage/async-storage';
import { Settings, clueFor } from '../storage';
import { Lang } from '../words';
import { alphabetFor, buildWheel, picturePool } from '../wheel';
import { levelPool, updateWeak } from '../quiz';
import { loadRecent } from '../recent';
import { PUZZLE_LANGS } from '../puzzle';

// Mini çark widget'ı: ana ekranda tek soru, 3 şık. Durum AsyncStorage'da tutulur (widget arka planda çalışır).
const KEY = 'miniwheel.v1';
export type MiniQ = { letter: string; prompt: string; options: string[]; answer: number; en: string; emoji?: string; find: Lang; clue: Lang };
// marks: bu turda cevaplanan harfler (çarkta yeşil/kırmızı boyanır)
export type MiniState = { q: MiniQ | null; picked: number | null; streak: number; best: number; marks: Record<string, 'ok' | 'bad'> };
const EMPTY: MiniState = { q: null, picked: null, streak: 0, best: 0, marks: {} };

export async function loadMini(): Promise<MiniState> {
  try { return { ...EMPTY, ...JSON.parse((await AsyncStorage.getItem(KEY)) ?? '{}') }; } catch { return { ...EMPTY }; }
}
async function save(s: MiniState) { try { await AsyncStorage.setItem(KEY, JSON.stringify(s)); } catch {} }

function langsFor(st: Settings): { find: Lang; clue: Lang } {
  const find: Lang = PUZZLE_LANGS.includes(st.langs[0]) ? st.langs[0] : 'en';
  const clue = clueFor(st, find);
  return { find, clue };
}

/** Yeni soru üretir: gerçek çarktaki gibi harf sırasıyla ilerler; tur bitince harfler sıfırlanır. */
export async function nextQuestion(st: Settings, pro: boolean): Promise<MiniState> {
  await loadRecent();
  const prev = await loadMini();
  const { find, clue } = langsFor(st);
  const { pool } = levelPool('ALL', pro, find, clue);
  const qs = buildWheel(st.wheelPictures ? picturePool() : pool, find, clue);
  if (!qs.length) return prev;
  const alpha = alphabetFor(find);
  // Dil değiştiyse ya da son harf geçildiyse tur baştan başlar
  const last = prev.q && prev.q.find === find ? alpha.indexOf(prev.q.letter) : -1;
  const after = qs.find((x) => alpha.indexOf(x.letter) > last);
  const q = after ?? qs[0];
  const marks = last < 0 || !after ? {} : prev.marks;
  const s: MiniState = { ...prev, marks, picked: null, q: { letter: q.letter, prompt: q.prompt, options: q.options, answer: q.answer, en: q.word.en, emoji: st.wheelPictures ? q.word.emoji : undefined, find, clue } };
  await save(s);
  return s;
}

/** Şık seçildi. Sorulmuşsa tekrar seçilemez. */
export async function pick(i: number): Promise<MiniState> {
  const s = await loadMini();
  if (!s.q || s.picked !== null) return s;
  const ok = i === s.q.answer;
  const streak = ok ? s.streak + 1 : 0;
  const n: MiniState = { ...s, picked: i, streak, best: Math.max(s.best, streak), marks: { ...s.marks, [s.q.letter]: ok ? 'ok' : 'bad' } };
  await save(n);
  try { await updateWeak(ok ? [] : [s.q.en], ok ? [s.q.en] : []); } catch {}
  return n;
}
