import AsyncStorage from '@react-native-async-storage/async-storage';
import { Lang, Level, LEVELS, Word, WORDS, hasAll, tx, txs, inLevel, inLevels } from './words';
import { PLevel, gradeWords, isGrade, isOpenGrade } from './grades';
import { freshFirst, markSeen } from './recent';
import { Settings } from './storage';
import { allowedLevels, isFreeLevel, isFreeWord } from './entitlement';
import { L } from './i18n';

// Quiz: kısa turlar (10 soru), 4 şık, anında geri bildirim. Yanlış yapılanlar "zayıf kelimeler"e girer ve sonraki turlarda daha sık çıkar.
export const ROUND_SIZE = 10;
export const FREE_ROUNDS_PER_DAY = 5;
export const TASTE_SIZE = 5; // ücretsizde kilitli seviyeden günde 1 kez 5 soruluk tadımlık
export const QUIZ_LEVELS: Level[] = LEVELS.filter((l) => l !== 'DAILY');

export type Question = { word: Word; from: Lang; to: Lang; prompt: string; options: string[]; answer: number };

/** Seçilen seviye ('ALL' = hepsi) için havuz. Ücretsizde kilitli seviye 'tadımlık' olarak tüm kelimelerinden gelir. */
export function levelPool(lv: PLevel | 'ALL', pro: boolean, from: Lang, to: Lang): { pool: Word[]; taste: boolean } {
  const okLang = (w: Word) => hasAll(w, [from, to]) && tx(w, from).length <= 40 && tx(w, to).length <= 60;
  if (lv !== 'ALL' && isGrade(lv)) {
    // Sınıf: ücretsiz kullanıcıda ücretsiz kelimeleri içeren sınıflar açık, diğerleri tadımlık (tamamı Pro)
    const gs = gradeWords(lv);
    const locked = !pro && !isFreeLevel(lv);
    return { pool: WORDS.filter((w) => gs.has(w) && (pro || locked || isOpenGrade(lv) || isFreeWord(w)) && okLang(w)), taste: locked };
  }
  if (lv === 'ALL') {
    return { pool: WORDS.filter((w) => w.level !== 'DAILY' && (pro || isFreeWord(w)) && okLang(w)), taste: false };
  }
  const locked = !pro && !isFreeLevel(lv as Level);
  return { pool: WORDS.filter((w) => inLevel(w, lv as Level) && (pro || locked || isFreeWord(w)) && okLang(w)), taste: locked };
}

/** Quiz kelime havuzu: kullanıcının seçili ve erişebildiği seviyeler (günlük konuşma cümleleri hariç), iki dilde de çevirisi olanlar. */
export function quizPool(st: Settings, pro: boolean, from: Lang, to: Lang): Word[] {
  const levels = allowedLevels(st.levels, pro).filter((l) => l !== 'DAILY');
  const lv = levels.length ? levels : allowedLevels(['A1', 'A2'], pro);
  return WORDS.filter((w) => inLevels(w, lv) && (pro || isFreeWord(w)) && hasAll(w, [from, to]) && tx(w, from).length <= 40 && tx(w, to).length <= 60);
}

function shuffle<T>(a: T[], rnd: () => number = Math.random): T[] {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

/** Soru kurar: doğru şık + aynı seviyeden 3 yanlış şık (aynı metin tekrarlanmaz). */
export function makeQuestion(w: Word, pool: Word[], from: Lang, to: Lang, rnd: () => number = Math.random): Question {
  const answerText = txs(w, to, 32);
  const same = pool.filter((x) => x !== w && x.level === w.level);
  const cands = shuffle(same.length >= 12 ? same : pool.filter((x) => x !== w), rnd);
  const wrong: string[] = [];
  for (const c of cands) {
    const text = txs(c, to, 32);
    if (text.toLowerCase() === answerText.toLowerCase() || wrong.some((x) => x.toLowerCase() === text.toLowerCase())) continue;
    // Soru kelimesinin kendisi şık olmasın
    if (tx(c, from).toLowerCase() === tx(w, from).toLowerCase()) continue;
    wrong.push(text);
    if (wrong.length === 3) break;
  }
  const options = shuffle([answerText, ...wrong], rnd);
  return { word: w, from, to, prompt: txs(w, from, 40), options, answer: options.indexOf(answerText) };
}

/** Bir tur kelime seçer: yaklaşık %30'u zayıf kelimelerden, kalanı rastgele. */
export function pickRound(pool: Word[], weak: Set<string>, n = ROUND_SIZE, rnd: () => number = Math.random): Word[] {
  const weakWords = shuffle(pool.filter((w) => weak.has(w.en)), rnd).slice(0, Math.round(n * 0.3));
  const used = new Set(weakWords);
  const others = shuffle(pool.filter((w) => !used.has(w)), rnd);
  const rest = (rnd === Math.random ? freshFirst(others, (w) => w.en) : others).slice(0, n - weakWords.length);
  return shuffle([...weakWords, ...rest], rnd);
}

export function buildRound(pool: Word[], weak: Set<string>, from: Lang, to: Lang, mixed: boolean, rnd: () => number = Math.random, n = ROUND_SIZE): Question[] {
  const words = pickRound(pool, weak, n, rnd);
  if (rnd === Math.random) markSeen(words.map((w) => w.en));
  return words.map((w, i) => {
    const rev = mixed && i % 2 === 1;
    return makeQuestion(w, pool, rev ? to : from, rev ? from : to, rnd);
  });
}

/** Tur sonu yıldızı: %50+ = 1, %70+ = 2, %90+ = 3. */
export const starsFor = (correct: number, total: number): number => {
  const r = total ? correct / total : 0;
  return r >= 0.9 ? 3 : r >= 0.7 ? 2 : r >= 0.5 ? 1 : 0;
};

export const endMessage = (stars: number): string =>
  stars === 3 ? L('Harika! Kusursuza yakın 🏆') : stars === 2 ? L('Çok iyi gidiyorsun 👏') : stars === 1 ? L('Fena değil, devam et 💪') : L('Sorun değil, tekrar etmek öğretir 🌱');

// ---- Saklama
const KEY = 'quiz.v1';
export type QuizStats = { weak: string[]; best: number; rounds: number; learned: number; day: string; today: number; tastes: Record<string, string> };
const dayKey = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
const EMPTY: QuizStats = { weak: [], best: 0, rounds: 0, learned: 0, day: '', today: 0, tastes: {} };

export async function loadQuiz(now = new Date()): Promise<QuizStats> {
  let s = { ...EMPTY };
  try { s = { ...EMPTY, ...JSON.parse((await AsyncStorage.getItem(KEY)) ?? '{}') }; } catch {}
  if (s.day !== dayKey(now)) { s.day = dayKey(now); s.today = 0; }
  return s;
}

/** Turu bitirir: bugünkü tur sayısını artırır, yanlışları zayıf listesine ekler, doğruları listeden çıkarır. */
export async function saveRound(wrongWords: string[], rightWords: string[], correct: number, now = new Date(), tasteLevel?: PLevel): Promise<QuizStats> {
  const s = await loadQuiz(now);
  if (tasteLevel) {
    // Tadımlık tur: günlük tur hakkından düşmez, ama seviye başına günde 1 kez
    const t: QuizStats = { ...s, tastes: { ...s.tastes, [tasteLevel]: dayKey(now) } };
    try { await AsyncStorage.setItem(KEY, JSON.stringify(t)); } catch {}
    return t;
  }
  const weak = new Set(s.weak);
  wrongWords.forEach((x) => weak.add(x));
  let learned = 0;
  rightWords.forEach((x) => { if (weak.delete(x)) learned++; });
  const next: QuizStats = { ...s, weak: [...weak].slice(-300), best: Math.max(s.best, correct), rounds: s.rounds + 1, learned: s.learned + learned, today: s.today + 1 };
  try { await AsyncStorage.setItem(KEY, JSON.stringify(next)); } catch {}
  return next;
}

/** Ödüllü reklam izlenince bugünkü sayaçtan 3 düşer (= +3 tur). */
export async function grantQuizExtra() {
  const s = await loadQuiz();
  try { await AsyncStorage.setItem(KEY, JSON.stringify({ ...s, today: s.today - 3 })); } catch {}
}
export const roundsLeft = (s: QuizStats, pro: boolean): number => (pro ? 99 : Math.max(0, FREE_ROUNDS_PER_DAY - s.today));

/** Bu seviyenin tadımlığı bugün kullanıldı mı? */
export const tasteUsed = (s: QuizStats, lv: PLevel, now = new Date()): boolean => s.tastes?.[lv] === dayKey(now);

/** Zayıf listesine ekle / çıkar (kart çalışması da kullanır). */
export async function updateWeak(add: string[], remove: string[]): Promise<void> {
  const s = await loadQuiz();
  const weak = new Set(s.weak);
  add.forEach((x) => weak.add(x));
  remove.forEach((x) => weak.delete(x));
  try { await AsyncStorage.setItem(KEY, JSON.stringify({ ...s, weak: [...weak].slice(-300) })); } catch {}
}
