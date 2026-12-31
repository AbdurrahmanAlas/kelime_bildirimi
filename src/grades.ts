import { LEVEL_SHORT, Level, WORDS, Word } from './words';
import { L, lz } from './i18n';

// Sınıf seviyeleri (yalnızca Öğren oyunlarında): mevcut seviye listelerinin zorluk sırasına göre dilimlenmiş görünümü.
// Kelimeler sıklık/zorluk sırasıyla gelir; sınıf = o sıranın belirli bir aralığı. MEB kitaplarından kopyalanmış liste DEĞİLDİR.
export type Grade = 'G1' | 'G2' | 'G5' | 'G7' | 'G9' | 'G11';
export type PLevel = Level | Grade; // oyunlarda seçilebilen "seviye": CEFR/sınav ya da sınıf

// 1. sınıf: sıraya göre dilim değil, elle seçilmiş en temel kelimeler (renk, sayı, hayvan, aile, okul, yiyecek...).
const G1_WORDS = 'red blue green yellow black white pink orange purple brown grey one two three four five six seven eight ten cat dog bird fish horse cow sheep chicken duck rabbit mouse lion tiger elephant monkey bear snake frog bee butterfly ant mother father sister brother baby grandmother grandfather uncle aunt child boy girl friend head hair eye ear nose mouth tooth hand arm leg foot face school teacher book pen pencil bag desk chair table class classroom eraser ruler paper notebook board picture apple banana grape strawberry lemon pear cherry watermelon bread milk water egg cheese cake juice rice soup meat salad ice cream chocolate honey tomato potato carrot fruit vegetable food tea house home room door window bed kitchen garden bathroom lamp key clock television phone computer ball toy doll kite bicycle car bus train plane ship boat sun moon star sky cloud rain snow tree flower sea river mountain big small long short happy sad good bad hot cold new old fast slow run jump walk eat drink sleep read play sing dance swim sit open close come go look draw love like day night morning evening today yes no hello goodbye name hat shoe shirt dress sock coat'.split(' ');

export const GRADES: { id: Grade; label: string; sub: string; emoji: string; parts: [Level, number, number][] }[] = lz([
  { id: 'G1', label: 'İlkokul 1', sub: '1. sınıf', emoji: '🧸', parts: [] },
  { id: 'G2', label: 'İlkokul 2', sub: '2-4. sınıf', emoji: '🎒', parts: [['A1', 0, 0.55]] },
  { id: 'G5', label: 'Ortaokul 1', sub: '5-6. sınıf', emoji: '📘', parts: [['A1', 0.55, 1], ['A2', 0, 0.5]] },
  { id: 'G7', label: 'Ortaokul 2', sub: '7-8. sınıf · LGS', emoji: '📗', parts: [['A2', 0.5, 1], ['B1', 0, 0.5]] },
  { id: 'G9', label: 'Lise 1', sub: '9-10. sınıf', emoji: '🎓', parts: [['B1', 0.5, 1], ['B2', 0, 0.5]] },
  { id: 'G11', label: 'Lise 2', sub: '11-12. sınıf · YKS', emoji: '🏆', parts: [['B2', 0.5, 1], ['C1', 0, 0.4]] },
]);

export const isGrade = (x: string): x is Grade => GRADES.some((g) => g.id === x);

let sets: Record<string, Set<Word>> | null = null;
function build() {
  const byLevel: Record<string, Word[]> = {};
  for (const w of WORDS) (byLevel[w.level] ??= []).push(w);
  sets = {};
  // İlkokul 1 listesi: her kelimenin A1'deki (yoksa A2'deki) karşılığı
  const first = new Set<Word>();
  for (const en of G1_WORDS) {
    const w = byLevel.A1?.find((x) => x.en.toLowerCase() === en) ?? byLevel.A2?.find((x) => x.en.toLowerCase() === en);
    if (w) first.add(w);
  }
  for (const g of GRADES) {
    const s = new Set<Word>(g.id === 'G1' ? first : []);
    for (const [lv, a, b] of g.parts) {
      const arr = byLevel[lv] ?? [];
      arr.slice(Math.floor(arr.length * a), Math.floor(arr.length * b)).forEach((w) => { if (!first.has(w)) s.add(w); });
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
