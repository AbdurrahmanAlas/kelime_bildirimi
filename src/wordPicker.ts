import { Settings } from './storage';
import { WORDS, Word, hasAll } from './words';

export function poolFor(s: Settings): Word[] {
  return WORDS.filter((w) => s.levels.includes(w.level) && hasAll(w, s.langs));
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

// Havuzu sabit bir adımla gezer: aynı zaman dilimi her zaman aynı kelimeyi verir,
// ardışık dilimler farklı kelimelerdir. Bildirim ve widget aynı kelimeyi gösterir.
function stepFor(len: number): number {
  let step = Math.max(1, Math.round(len * 0.618));
  while (gcd(step, len) !== 1) step++;
  return step;
}

function slotOf(date: Date, intervalMin: number): number {
  const localMs = date.getTime() - date.getTimezoneOffset() * 60000;
  return Math.floor(localMs / (intervalMin * 60000));
}

export function wordAt(date: Date, s: Settings): Word | null {
  const pool = poolFor(s);
  if (pool.length === 0) return null;
  const slot = slotOf(date, s.intervalMin);
  return pool[(slot * stepFor(pool.length)) % pool.length];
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

/** Ekranda kalacak son N kelime (en yeni başta). Her kelime N zaman dilimi boyunca görünür. */
export function recentWords(s: Settings, now = new Date(), offset = 0): Word[] {
  const n = Math.max(1, s.visibleCount);
  const out: Word[] = [];
  for (let k = 0; k < n; k++) {
    const w = wordAt(new Date(now.getTime() + (offset - k) * s.intervalMin * 60000), s);
    if (w && !out.includes(w)) out.push(w);
  }
  return out;
}
