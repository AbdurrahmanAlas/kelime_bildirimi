import AsyncStorage from '@react-native-async-storage/async-storage';
import data from '../data/taboo.json';
import { freshFirst, markSeen } from './recent';

// "Yasak Kelime": anlatan kişi, karttaki yasak sözleri kullanmadan kelimeyi takımına anlattırır. Tek telefon, iki takım.
export type TLang = 'tr' | 'en';
type Raw = [string, string, string[], string[], Diff]; // en, tr, Türkçe yasaklar, İngilizce yasaklar, zorluk
export type Diff = 1 | 2 | 3; // kolay, orta, zor
export const cardCount = (diff: Diff | 0) => (diff ? CARDS.filter((c) => c[4] === diff).length : CARDS.length);
export const CARDS = data as unknown as Raw[];
export type TabooCard = { word: string; banned: string[] };

/** wordLang: büyük yazılan kelimenin dili · banLang: yasak sözlerin dili. */
export const cardOf = (c: Raw, wordLang: TLang, banLang: TLang): TabooCard => {
  const word = wordLang === 'tr' ? c[1] : c[0];
  const list = banLang === 'tr' ? c[2] : c[3];
  // Kelime ile yasaklar farklı dildeyse, kelimenin o dildeki karşılığı da yasaktır
  const all = wordLang === banLang ? list : [banLang === 'tr' ? c[1] : c[0], ...list];
  // İki dilde aynı yazılan kelimeler (pizza gibi) kendi yasak listesine girmez
  return { word, banned: [...new Set(all)].filter((b) => b.toLowerCase() !== word.toLowerCase()) };
};

/** diff = 0: karışık (tüm kartlar). */
export function shuffledDeck(diff: Diff | 0 = 0, rnd: () => number = Math.random): number[] {
  const a = CARDS.map((_, i) => i).filter((i) => !diff || CARDS[i][4] === diff);
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return rnd === Math.random ? freshFirst(a, tabooKey) : a;
}
const tabooKey = (i: number) => 't:' + CARDS[i][0];
/** Ekranda açılan kart: sonraki maçlarda en sona kalır. */
export const seenCard = (i: number) => markSeen([tabooKey(i)]);

export const PASS_LIMIT = 3; // varsayılan pas hakkı
export type Mark = 'ok' | 'ban' | 'pass';
/** Bildi +1, yasak söz −ceza (varsayılan 1), pas 0. */
export const turnScore = (marks: Mark[], penalty = 1): number => marks.reduce((n, m) => n + (m === 'ok' ? 1 : m === 'ban' ? -penalty : 0), 0);

export const TABOO_FREE_PER_DAY = 3;
const KEY = 'taboo.v1';
export type TabooStats = { day: string; today: number };
const dk = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
export async function loadTaboo(now = new Date()): Promise<TabooStats> {
  let s: TabooStats = { day: '', today: 0 };
  try { s = { ...s, ...JSON.parse((await AsyncStorage.getItem(KEY)) ?? '{}') }; } catch {}
  if (s.day !== dk(now)) { s.day = dk(now); s.today = 0; }
  return s;
}
async function store(s: TabooStats) { try { await AsyncStorage.setItem(KEY, JSON.stringify(s)); } catch {} return s; }
export async function startTabooMatch(now = new Date()) { const s = await loadTaboo(now); return store({ ...s, today: s.today + 1 }); }
/** Ödüllü reklam izlenince +3 maç. */
export async function grantTabooExtra() { const s = await loadTaboo(); return store({ ...s, today: s.today - 3 }); }
export const tabooLeft = (s: TabooStats, pro: boolean) => (pro ? 99 : Math.max(0, TABOO_FREE_PER_DAY - s.today));

// Yasak Kelime'nin kendi müzik tercihi (ilk açılışta açık)
const MUSIC_KEY = 'taboo.music';
export async function loadTabooMusic(): Promise<boolean> { try { return (await AsyncStorage.getItem(MUSIC_KEY)) !== '0'; } catch { return true; } }
export async function saveTabooMusic(on: boolean) { try { await AsyncStorage.setItem(MUSIC_KEY, on ? '1' : '0'); } catch {} }
