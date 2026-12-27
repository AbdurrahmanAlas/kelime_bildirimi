import AsyncStorage from '@react-native-async-storage/async-storage';
import { PLevel } from './grades';

// "Dinle ve bul": kelime sesli okunur, anlamı 4 şıktan seçilir. Sorular quiz ile aynı kurulur; burada yalnızca günlük hak tutulur.
export const LISTEN_FREE_PER_DAY = 3;
const KEY = 'listen.v1';
export type ListenStats = { day: string; today: number; best: number; rounds: number; tastes: Record<string, string> };
const dk = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
const EMPTY: ListenStats = { day: '', today: 0, best: 0, rounds: 0, tastes: {} };

export async function loadListen(now = new Date()): Promise<ListenStats> {
  let s = { ...EMPTY };
  try { s = { ...EMPTY, ...JSON.parse((await AsyncStorage.getItem(KEY)) ?? '{}') }; } catch {}
  if (s.day !== dk(now)) { s.day = dk(now); s.today = 0; }
  return s;
}
/** Tur biter. Tadımlık tur günlük haktan düşmez, ama seviye başına günde 1 kez oynanır. */
export async function saveListen(correct: number, taste?: PLevel, now = new Date()): Promise<ListenStats> {
  const s = await loadListen(now);
  const n: ListenStats = taste
    ? { ...s, tastes: { ...s.tastes, [taste]: dk(now) } }
    : { ...s, today: s.today + 1, rounds: s.rounds + 1, best: Math.max(s.best, correct) };
  try { await AsyncStorage.setItem(KEY, JSON.stringify(n)); } catch {}
  return n;
}
/** Ödüllü reklam izlenince +2 hak. */
export async function grantListenExtra() {
  const s = await loadListen();
  try { await AsyncStorage.setItem(KEY, JSON.stringify({ ...s, today: Math.max(0, s.today - 2) })); } catch {}
}
export const listenLeft = (s: ListenStats, pro: boolean) => (pro ? 99 : Math.max(0, LISTEN_FREE_PER_DAY - s.today));
export const listenTasteUsed = (s: ListenStats, lv: PLevel, now = new Date()) => s.tastes?.[lv] === dk(now);
