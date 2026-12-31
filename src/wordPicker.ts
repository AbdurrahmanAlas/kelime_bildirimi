import { Settings } from './storage';
import { WORDS, Word, hasAll, inLevels } from './words';
import { allowedLevels, isFreeWord, isPro } from './entitlement';

export function poolFor(s: Settings): Word[] {
  const lv = allowedLevels(s.levels);
  const free = !isPro();
  const lim = s.levelLimit > 0 ? s.levelLimit : Infinity;
  const used: Record<string, number> = {};
  // Kullanıcı "her seviyeden N kelime" seçtiyse, her seviyenin ilk N kelimesi döngüye girer
  return WORDS.filter((w) => {
    if (!inLevels(w, lv) || (free && !isFreeWord(w)) || !hasAll(w, s.langs)) return false;
    const k = lv.includes(w.level) ? w.level : 'CIKMIS';
    used[k] = (used[k] ?? 0) + 1;
    return used[k] <= lim;
  });
}

// Tohumlu rastgele sayı üreteci: aynı tohum her zaman aynı sırayı verir.
function mulberry32(seed: number) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rawShuffle(n: number, cycle: number, seed: number): number[] {
  const rnd = mulberry32((seed ^ Math.imul(cycle + 1, 0x9e3779b1) ^ n) >>> 0);
  const arr = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const cache = new Map<string, number[]>();

// Her "tur" havuzdaki tüm kelimelerin karışık bir sırasıdır. Tur bitince yeni bir karışım başlar.
// Turlar arasında aynı kelime art arda gelmesin diye gerekirse ilk iki kelime yer değiştirir.
function order(n: number, cycle: number, seed: number): number[] {
  const key = `${seed}|${n}|${cycle}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const arr = rawShuffle(n, cycle, seed);
  if (cycle > 0 && n > 1) {
    const prevLast = rawShuffle(n, cycle - 1, seed)[n - 1];
    if (arr[0] === prevLast) [arr[0], arr[1]] = [arr[1], arr[0]];
  }
  if (cache.size > 6) cache.delete(cache.keys().next().value as string);
  cache.set(key, arr);
  return arr;
}

function slotOf(date: Date, intervalMin: number): number {
  const localMs = date.getTime() - date.getTimezoneOffset() * 60000;
  return Math.floor(localMs / (intervalMin * 60000));
}

export function wordAt(date: Date, s: Settings): Word | null {
  const pool = poolFor(s);
  if (pool.length === 0) return null;
  const n = pool.length;
  const slot = slotOf(date, s.intervalMin);
  const cycle = Math.floor(slot / n);
  const pos = slot - cycle * n;
  return pool[order(n, cycle, s.seed ?? 20261128)[pos]];
}

// Yerel saat ızgarasına hizalı sonraki zamanlar (örn. 10 dk: :00, :10, :20 ...)
export function nextSlots(s: Settings, count: number, from = new Date()): Date[] {
  const stepMs = s.intervalMin * 60000;
  const offMs = from.getTimezoneOffset() * 60000;
  let t = Math.floor((from.getTime() - offMs) / stepMs + 1) * stepMs + offMs;
  const out: Date[] = [];
  let guard = 0;
  while (out.length < count && guard++ < 5000) {
    const d = new Date(t);
    const h = d.getHours();
    if (h >= s.startHour && h < s.endHour) out.push(d);
    t += stepMs;
  }
  return out;
}

/**
 * Widget için son N kelime (en yeni başta). Widget kendi süresiyle (widgetIntervalMin) değişir.
 * Her kelime N zaman dilimi boyunca görünür.
 */
export function recentWords(s: Settings, now = new Date(), offset = 0): Word[] {
  const iv = s.widgetIntervalMin ?? s.intervalMin;
  // Pro: widget kendi seviyelerini kullanabilir (bildirimden bağımsız)
  const own = s.widgetSeparate && isPro() && s.widgetLevels?.length;
  const sw: Settings = { ...s, intervalMin: iv, levels: own ? s.widgetLevels : s.levels };
  const n = Math.max(1, s.widgetVisibleCount ?? s.visibleCount);
  const out: Word[] = [];
  for (let k = 0; k < n; k++) {
    const w = wordAt(new Date(now.getTime() + (offset - k) * iv * 60000), sw);
    if (w && !out.includes(w)) out.push(w);
  }
  return out;
}
