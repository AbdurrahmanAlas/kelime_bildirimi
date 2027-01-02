import raw from '../data/dini.json';

/** [harf, cevap, soru, yanlış 1, yanlış 2] */
export type DiniRow = [string, string, string, string, string];
export type DiniQ = { letter: string; prompt: string; options: string[]; answer: number };
export const DINI = raw as unknown as DiniRow[];

const ALPHABET = 'ABCÇDEFGHIİJKLMNOÖPRSŞTUÜVYZ';
export const DINI_MAX = 25;

const shuffle = <T,>(x: T[], rnd: () => number): T[] => {
  const a = x.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

/** Her harften en fazla bir soru, harfler alfabe sırasında. `seen`: son oyunlarda çıkan cevaplar (önce yenileri gelsin). */
export function buildDini(seen: Set<string> = new Set(), rnd: () => number = Math.random): DiniQ[] {
  const out: DiniQ[] = [];
  for (const letter of ALPHABET) {
    const all = shuffle(DINI.filter((r) => r[0] === letter), rnd);
    const row = all.find((r) => !seen.has(r[1])) ?? all[0];
    if (!row) continue;
    const opts = shuffle([row[1], row[3], row[4]], rnd);
    out.push({ letter, prompt: row[2], options: opts, answer: opts.indexOf(row[1]) });
    seen.add(row[1]);
    if (all.every((r) => seen.has(r[1]))) all.forEach((r) => seen.delete(r[1]));
  }
  return out.slice(0, DINI_MAX);
}
