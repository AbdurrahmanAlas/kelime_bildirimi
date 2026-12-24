import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { PLevel as Level } from './grades';

// Ödüllü reklam karşılığı "bu seviyeyi bugünlük aç". Gece yarısı sıfırlanır.
const KEY = 'dayUnlock.v1';
const dk = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
let state: { day: string; levels: Level[] } = { day: '', levels: [] };
let loaded = false;
const listeners = new Set<() => void>();

async function load() {
  if (!loaded) {
    try { state = { day: '', levels: [], ...JSON.parse((await AsyncStorage.getItem(KEY)) ?? '{}') }; } catch {}
    loaded = true;
  }
  if (state.day !== dk()) state = { day: dk(), levels: [] };
}
export async function grantDayUnlock(lv: Level) {
  await load();
  if (!state.levels.includes(lv)) state = { ...state, levels: [...state.levels, lv] };
  try { await AsyncStorage.setItem(KEY, JSON.stringify(state)); } catch {}
  listeners.forEach((f) => f());
}
/** Bugün açılmış seviyeler (ödüllü reklam izlenerek). */
export function useDayUnlock(): { has: (lv: Level | 'ALL') => boolean; grant: (lv: Level) => Promise<void> } {
  const [, force] = useState(0);
  useEffect(() => {
    load().then(() => force((n) => n + 1));
    const f = () => force((n) => n + 1);
    listeners.add(f);
    return () => { listeners.delete(f); };
  }, []);
  return { has: (lv) => lv !== 'ALL' && state.day === dk() && state.levels.includes(lv), grant: grantDayUnlock };
}
