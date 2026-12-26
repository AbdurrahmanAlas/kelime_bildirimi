import { OPEN_ALL } from './config';
import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { loadPro } from './proStore';

// Ödüllü reklam: izleyen kullanıcıya süreli "Pro" (tüm seviyeler + reklamsız).
// Her reklam +1 saat, üst üste en fazla 3 saat. Gerçek satın almadan ayrı tutulur, süre dolunca kendiliğinden biter.
const KEY = 'trialUntil.v1';
export const HOUR = 3600000;
export const REWARD_HOURS = 1;
export const MAX_HOURS = 3;

let until = 0;
let loaded = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((f) => f());

export async function loadTrial(): Promise<number> {
  if (!loaded) {
    try { until = parseInt((await AsyncStorage.getItem(KEY)) ?? '0', 10) || 0; } catch {}
    loaded = true;
  }
  return until;
}
export const trialActive = () => Date.now() < until;
export const trialLeftMs = () => Math.max(0, until - Date.now());

/** Tam erişim: satın alma / abonelik / yönetici ya da süreli deneme. Widget ve uygulama bunu kullanır. */
export async function loadAccess(): Promise<boolean> {
  await loadTrial();
  return OPEN_ALL || (await loadPro()) || trialActive();
}

export async function grantTrial(hours = REWARD_HOURS) {
  await loadTrial();
  const now = Date.now();
  until = Math.min(Math.max(now, until) + hours * HOUR, now + MAX_HOURS * HOUR);
  try { await AsyncStorage.setItem(KEY, String(until)); } catch {}
  notify();
}

export function subscribeTrial(f: () => void) {
  listeners.add(f);
  return () => { listeners.delete(f); };
}

/** Denemenin kalan süresi (ms). Ekran dakikada birkaç kez kendini yeniler. */
export function useTrialLeft(): number {
  const [, force] = useState(0);
  useEffect(() => {
    loadTrial().then(() => force((n) => n + 1));
    const f = () => force((n) => n + 1);
    listeners.add(f);
    const id = setInterval(f, 20000);
    return () => { listeners.delete(f); clearInterval(id); };
  }, []);
  return trialLeftMs();
}
