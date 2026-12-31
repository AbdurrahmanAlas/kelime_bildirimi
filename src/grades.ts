import earlyData from '../data/grade_words.json';
import { LEVEL_SHORT, Level, WORDS, Word } from './words';
import { L, lz } from './i18n';

// Sınıf seviyeleri (yalnızca Öğren oyunlarında): mevcut seviye listelerinin zorluk sırasına göre dilimlenmiş görünümü.
// Kelimeler sıklık/zorluk sırasıyla gelir; sınıf = o sıranın belirli bir aralığı. MEB kitaplarından kopyalanmış liste DEĞİLDİR.
export type Grade = 'G1' | 'G2' | 'G3' | 'G4' | 'G5' | 'G6' | 'G7' | 'G8' | 'G9' | 'G10' | 'G11' | 'G12';
export type PLevel = Level | Grade; // oyunlarda seçilebilen "seviye": CEFR/sınav ya da sınıf

// 1. sınıf: sıraya göre dilim değil, elle seçilmiş en temel kelimeler (renk, sayı, hayvan, aile, okul, yiyecek...).
const G1_WORDS = 'red blue green yellow black white pink orange purple brown grey one two three four five six seven eight ten cat dog bird fish horse cow sheep chicken duck rabbit mouse lion tiger elephant monkey bear snake frog bee butterfly ant mother father sister brother baby grandmother grandfather uncle aunt child boy girl friend head hair eye ear nose mouth tooth hand arm leg foot face school teacher book pen pencil bag desk chair table class classroom eraser ruler paper notebook board picture apple banana grape strawberry lemon pear cherry watermelon bread milk water egg cheese cake juice rice soup meat salad ice cream chocolate honey tomato potato carrot fruit vegetable food tea house home room door window bed kitchen garden bathroom lamp key clock television phone computer ball toy doll kite bicycle car bus train plane ship boat sun moon star sky cloud rain snow tree flower sea river mountain big small long short happy sad good bad hot cold new old fast slow run jump walk eat drink sleep read play sing dance swim sit open close come go look draw love like day night morning evening today yes no hello goodbye name hat shoe shirt dress sock coat'.split(' ');

const early = earlyData as { G2: string[]; G3: string[]; G4: string[] };

export const GRADES: { id: Grade; label: string; sub: string; emoji: string; parts: [Level, number, number][] }[] = lz([
  { id: 'G1', label: '1. sınıf', sub: 'A1 · başlangıç', emoji: '🧸', parts: [] },
  { id: 'G2', label: '2. sınıf', sub: 'A1', emoji: '🎒', parts: [] },
  { id: 'G3', label: '3. sınıf', sub: 'A1', emoji: '✏️', parts: [] },
  { id: 'G4', label: '4. sınıf', sub: 'A1', emoji: '🖍️', parts: [] },
  { id: 'G5', label: '5. sınıf', sub: 'A1', emoji: '📘', parts: [] },
  { id: 'G6', label: '6. sınıf', sub: 'A2', emoji: '📙', parts: [['A2', 0, 0.34]] },
  { id: 'G7', label: '7. sınıf', sub: 'A2', emoji: '📗', parts: [['A2', 0.34, 0.67]] },
  { id: 'G8', label: '8. sınıf', sub: 'A2 · LGS', emoji: '📕', parts: [['A2', 0.67, 1]] },
  { id: 'G9', label: '9. sınıf', sub: 'B1', emoji: '📓', parts: [['B1', 0, 0.5]] },
  { id: 'G10', label: '10. sınıf', sub: 'B1', emoji: '📔', parts: [['B1', 0.5, 1]] },
  { id: 'G11', label: '11. sınıf', sub: 'B2', emoji: '🎓', parts: [['B2', 0, 0.5]] },
  { id: 'G12', label: '12. sınıf', sub: 'B2 · YKS', emoji: '🏆', parts: [['B2', 0.5, 1]] },
]);

/** 1-4. sınıf listeleri ücretsiz pakette de tamamen açık. */
export const isOpenGrade = (g: Grade): boolean => g === 'G1' || g === 'G2' || g === 'G3' || g === 'G4';

export const isGrade = (x: string): x is Grade => GRADES.some((g) => g.id === x);

let sets: Record<string, Set<Word>> | null = null;
function build() {
  const byLevel: Record<string, Word[]> = {};
  for (const w of WORDS) (byLevel[w.level] ??= []).push(w);
  sets = {};
  // 1-4. sınıf: elle seçilmiş listeler (kolaydan zora). 5. sınıf: A1'in kalan kelimeleri.
  const lists: Record<string, string[]> = { G1: G1_WORDS, G2: early.G2, G3: early.G3, G4: early.G4 };
  const taken = new Set<Word>();
  for (const [id, list] of Object.entries(lists)) {
    const set = new Set<Word>();
    for (const en of list) {
      const low = en.toLowerCase();
      const w = byLevel.A1?.find((x) => x.en.toLowerCase() === low) ?? byLevel.A2?.find((x) => x.en.toLowerCase() === low);
      if (w && !taken.has(w)) { set.add(w); taken.add(w); }
    }
    sets[id] = set;
  }
  sets.G5 = new Set((byLevel.A1 ?? []).filter((w) => !taken.has(w)));
  sets.G5.forEach((w) => taken.add(w));
  for (const g of GRADES) {
    if (!g.parts.length) continue;
    const s = new Set<Word>();
    for (const [lv, a, b] of g.parts) {
      const arr = byLevel[lv] ?? [];
      arr.slice(Math.floor(arr.length * a), Math.floor(arr.length * b)).forEach((w) => { if (!taken.has(w)) s.add(w); });
    }
    sets[g.id] = s;
  }
}
/** Sınıfa ait kelimeler. */
export function gradeWords(g: Grade): Set<Word> {
  if (!sets) build();
  return sets![g];
}
/** Seçilen "seviye"nin kısa adı (menülerde gösterilir). */
export const levelLabel = (x: PLevel | 'ALL'): string => (x === 'ALL' ? L('Hepsi') : isGrade(x) ? (GRADES.find((g) => g.id === x)!.label + ' · ' + GRADES.find((g) => g.id === x)!.sub) : LEVEL_SHORT[x]);
