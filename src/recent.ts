import AsyncStorage from '@react-native-async-storage/async-storage';

// Oyunlarda aynı kelimeler dönüp durmasın: son görülenler hatırlanır, hiç görülmeyenler öne alınır.
// Tohumlu oyunlarda (günün oyunu, meydan yarışı) kullanılmaz; orada herkes aynı soruları görmeli.
const KEY = 'recent.v1';
const CAP = 3000;
let seen = new Map<string, number>(); // kelime → görülme sırası (büyük = daha yeni)
let tick = 0;

export async function loadRecent(): Promise<void> {
  try {
    const list: string[] = JSON.parse((await AsyncStorage.getItem(KEY)) ?? '[]');
    seen = new Map(list.map((k, i) => [k, i]));
    tick = list.length;
  } catch {}
}

export function markSeen(keys: string[]): void {
  for (const k of keys) { seen.delete(k); seen.set(k, tick++); }
  while (seen.size > CAP) seen.delete(seen.keys().next().value as string);
  void AsyncStorage.setItem(KEY, JSON.stringify([...seen.keys()]))?.catch(() => {});
}

/** Karışık bir listeyi "önce hiç görülmeyenler, sonra en eski görülenler" diye dizer (eşitlerde karışıklık korunur). */
export function freshFirst<T>(list: T[], key: (x: T) => string): T[] {
  const age = (x: T) => { const n = seen.get(key(x)); return n === undefined ? -1 : Math.floor((n * 40) / Math.max(1, tick)); };
  return list.slice().sort((a, b) => age(a) - age(b));
}
