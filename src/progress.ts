import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { L, lz } from './i18n';

// Öğrenme yolculuğu: XP, seri (streak), günlük hedef, bilinen kelimeler ve rozetler. Hepsi cihazda tutulur.
const KEY = 'progress.v1';
export type Progress = {
  xp: number; streak: number; bestStreak: number; lastDay: string; day: string; todayXp: number;
  goal: number; days: string[]; known: string[]; perfect: number; cards: number; quizzes: number; correct: number; puzzles: number; wheels: number; matches?: number;
};
const EMPTY: Progress = { xp: 0, streak: 0, bestStreak: 0, lastDay: '', day: '', todayXp: 0, goal: 30, days: [], known: [], perfect: 0, cards: 0, quizzes: 0, correct: 0, puzzles: 0, wheels: 0 };

export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addDays = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

let cur: Progress = { ...EMPTY };
let loaded = false;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

/** Gün değiştiyse günlük sayaçlar sıfırlanır; dün etkinlik yoksa seri bozulur. */
function roll(p: Progress, now: Date): Progress {
  const today = dayKey(now);
  if (p.day === today) return p;
  const streakAlive = p.lastDay === today || p.lastDay === dayKey(addDays(now, -1));
  return { ...p, day: today, todayXp: 0, streak: streakAlive ? p.streak : 0 };
}

export async function loadProgress(now = new Date()): Promise<Progress> {
  if (!loaded) {
    try { cur = { ...EMPTY, ...JSON.parse((await AsyncStorage.getItem(KEY)) ?? '{}') }; } catch { cur = { ...EMPTY }; }
    loaded = true;
  }
  cur = roll(cur, now);
  return cur;
}
export const getProgress = () => cur;

let listener: (() => void) | null = null;
/** İlerleme değişince çağrılır (seri hatırlatmasını yeniden planlamak için). */
export function setProgressListener(f: (() => void) | null) { listener = f; }
async function save() { try { await AsyncStorage.setItem(KEY, JSON.stringify(cur)); } catch {} emit(); try { listener?.(); } catch {} }

/** XP verir ve bugünü "etkin gün" yapar (seri artar). */
export async function addXp(n: number, now = new Date()): Promise<{ levelUp: boolean; goalReached: boolean }> {
  await loadProgress(now);
  const today = dayKey(now);
  const before = levelFor(cur.xp).level;
  const goalBefore = cur.todayXp >= cur.goal;
  let { streak } = cur;
  if (cur.lastDay !== today) {
    streak = cur.lastDay === dayKey(addDays(now, -1)) ? cur.streak + 1 : 1;
  }
  cur = {
    ...cur, xp: cur.xp + n, todayXp: cur.todayXp + n, streak, bestStreak: Math.max(cur.bestStreak, streak), lastDay: today,
    days: cur.days.includes(today) ? cur.days : [...cur.days, today].slice(-120),
  };
  await save();
  return { levelUp: levelFor(cur.xp).level > before, goalReached: !goalBefore && cur.todayXp >= cur.goal };
}

export async function markKnown(en: string[]) {
  await loadProgress();
  const set = new Set(cur.known);
  en.forEach((x) => set.add(x));
  cur = { ...cur, known: [...set].slice(-6000) };
  await save();
}
export async function unmarkKnown(en: string[]) {
  await loadProgress();
  const drop = new Set(en);
  cur = { ...cur, known: cur.known.filter((x) => !drop.has(x)) };
  await save();
}
export async function setGoal(goal: number) { await loadProgress(); cur = { ...cur, goal }; await save(); }

/** Quiz turu bitince: XP + sayaçlar. */
export async function recordQuiz(correct: number, total: number, rightWords: string[]) {
  await loadProgress();
  const perfect = total > 0 && correct === total;
  cur = { ...cur, quizzes: cur.quizzes + 1, correct: cur.correct + correct, perfect: cur.perfect + (perfect ? 1 : 0) };
  await markKnown(rightWords);
  return addXp(correct * 5 + 15 + (perfect ? 15 : 0));
}
/** Kelime bulmaca bitince. */
export async function recordPuzzle(foundWords: string[], xp: number) {
  await loadProgress();
  cur = { ...cur, puzzles: (cur.puzzles ?? 0) + 1 };
  await markKnown(foundWords);
  return addXp(xp);
}
/** Harf çarkı bitince. */
export async function recordWheel(rightWords: string[], xp: number) {
  await loadProgress();
  cur = { ...cur, wheels: (cur.wheels ?? 0) + 1 };
  await markKnown(rightWords);
  return addXp(xp);
}
/** Eşleştir bitince. */
export async function recordMatch(rightWords: string[], xp: number) {
  await loadProgress();
  cur = { ...cur, matches: (cur.matches ?? 0) + 1 };
  await markKnown(rightWords);
  return addXp(xp);
}
/** Kart oturumu bitince. */
export async function recordCards(knownWords: string[], total: number) {
  await loadProgress();
  cur = { ...cur, cards: cur.cards + total };
  await markKnown(knownWords);
  return addXp(knownWords.length * 3 + (total - knownWords.length) + 10);
}

// ---- Seviye (XP) ve rozetler
export const LEVEL_NAMES = lz(['Acemi', 'Meraklı', 'Öğrenci', 'Gezgin', 'Kâşif', 'Usta', 'Bilge', 'Dilbaz', 'Efsane']);
export function levelFor(xp: number): { level: number; name: string; into: number; need: number } {
  let level = 1, floor = 0, need = 100;
  while (xp >= floor + need) { floor += need; level++; need = 100 + (level - 1) * 60; }
  return { level, name: LEVEL_NAMES[Math.min(level - 1, LEVEL_NAMES.length - 1)], into: xp - floor, need };
}

export type Badge = { id: string; emoji: string; title: string; text: string; ok: boolean };
export function badgesFor(p: Progress): Badge[] {
  return [
    { id: 'first', emoji: '🌱', title: L('İlk adım'), text: L('İlk XP\'ni kazan'), ok: p.xp > 0 },
    { id: 'quiz1', emoji: '🎯', title: L('Quiz zamanı'), text: L('İlk quiz turunu bitir'), ok: p.quizzes >= 1 },
    { id: 'perfect', emoji: '💯', title: L('Kusursuz'), text: L('Bir turu hatasız bitir'), ok: p.perfect >= 1 },
    { id: 's3', emoji: '🔥', title: L('3 gün seri'), text: L('3 gün üst üste çalış'), ok: p.bestStreak >= 3 },
    { id: 's7', emoji: '⚡', title: L('7 gün seri'), text: L('Bir hafta bırakma'), ok: p.bestStreak >= 7 },
    { id: 's30', emoji: '🏆', title: L('30 gün seri'), text: L('Bir ay boyunca her gün'), ok: p.bestStreak >= 30 },
    { id: 'k50', emoji: '📗', title: L('50 kelime'), text: L('50 kelimeyi öğren'), ok: p.known.length >= 50 },
    { id: 'k250', emoji: '📘', title: L('250 kelime'), text: L('250 kelimeyi öğren'), ok: p.known.length >= 250 },
    { id: 'k1000', emoji: '📕', title: L('1000 kelime'), text: L('1000 kelimeyi öğren'), ok: p.known.length >= 1000 },
    { id: 'cards', emoji: '🃏', title: L('Kart ustası'), text: L('100 kart çalış'), ok: p.cards >= 100 },
    { id: 'match1', emoji: '🧩', title: L('Eşleştirmeci'), text: L('İlk eşleştirmeyi bitir'), ok: (p.matches ?? 0) >= 1 },
    { id: 'wheel1', emoji: '🎡', title: L('Çark dönüyor'), text: L('İlk harf çarkını bitir'), ok: (p.wheels ?? 0) >= 1 },
    { id: 'puz1', emoji: '🧩', title: L('Bulmaca avcısı'), text: L('İlk kelime bulmacayı çöz'), ok: (p.puzzles ?? 0) >= 1 },
    { id: 'puz10', emoji: '🔎', title: L('Bulmaca ustası'), text: L('10 bulmaca çöz'), ok: (p.puzzles ?? 0) >= 10 },
    { id: 'xp1000', emoji: '💎', title: L('1000 XP'), text: L('1000 XP topla'), ok: p.xp >= 1000 },
  ];
}

export function useProgress(): Progress {
  const [p, setP] = useState<Progress>(cur);
  useEffect(() => {
    let on = true;
    const f = () => on && setP({ ...cur });
    subs.add(f);
    loadProgress().then(f);
    return () => { on = false; subs.delete(f); };
  }, []);
  return p;
}

// ---- Seri hatırlatma planı (saf fonksiyon; bildirimi streak.ts planlar)
export type Reminder = { date: Date; title: string; body: string };
export function reminderPlan(now: Date, hour: number, p: Pick<Progress, 'todayXp' | 'goal' | 'streak' | 'lastDay'>, days = 4): Reminder[] {
  const out: Reminder[] = [];
  const today = dayKey(now);
  const doneToday = p.todayXp >= p.goal || p.lastDay === today;
  for (let k = 0; k < days; k++) {
    const d = new Date(now); d.setDate(d.getDate() + k); d.setHours(hour, 0, 0, 0);
    if (d.getTime() <= now.getTime() + 60000) continue;
    if (k === 0 && doneToday) continue;
    let title: string, body: string;
    if (k === 0 && p.streak > 0) { title = L('🔥 {0} günlük serin tehlikede!', p.streak); body = L('Bugün sadece 2 dakika ayır, serin bozulmasın.'); }
    else if (k === 0) { title = L('📚 Bugünkü hedefin seni bekliyor'); body = L('Birkaç kart ya da bir quiz yeter. Hadi başla!'); }
    else if (k === 1 && doneToday && p.streak > 0) { title = L('🔥 {0}. güne hazır mısın?', p.streak + 1); body = L('Serini sürdür: bugünün kelimeleri hazır.'); }
    else if (k === 1) { title = L('🌱 Seni özledik'); body = L('Bugün 2 dakikanı ver, yeniden başlayalım.'); }
    else { title = L('👋 Kelimeler seni bekliyor'); body = L('Her gün biraz, büyük fark. Bugün bir tur oyna!'); }
    out.push({ date: d, title, body });
  }
  return out;
}
