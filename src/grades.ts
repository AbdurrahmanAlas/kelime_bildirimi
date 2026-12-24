import { LEVEL_SHORT, Level, WORDS, Word } from './words';

// Sınıf seviyeleri (yalnızca Öğren oyunlarında): mevcut seviye listelerinin zorluk sırasına göre dilimlenmiş görünümü.
// Kelimeler sıklık/zorluk sırasıyla gelir; sınıf = o sıranın belirli bir aralığı. MEB kitaplarından kopyalanmış liste DEĞİLDİR.
export type Grade = 'G2' | 'G5' | 'G7' | 'G9' | 'G11';
export type PLevel = Level | Grade; // oyunlarda seçilebilen "seviye": CEFR/sınav ya da sınıf

export const GRADES: { id: Grade; label: string; sub: string; emoji: string; parts: [Level, number, number][] }[] = [
  { id: 'G2', label: 'İlkokul', sub: '2-4. sınıf', emoji: '🎒', parts: [['A1', 0, 0.55]] },
  { id: 'G5', label: 'Ortaokul 1', sub: '5-6. sınıf', emoji: '📘', parts: [['A1', 0.55, 1], ['A2', 0, 0.5]] },
  { id: 'G7', label: 'Ortaokul 2', sub: '7-8. sınıf · LGS', emoji: '📗', parts: [['A2', 0.5, 1], ['B1', 0, 0.5]] },
  { id: 'G9', label: 'Lise 1', sub: '9-10. sınıf', emoji: '🎓', parts: [['B1', 0.5, 1], ['B2', 0, 0.5]] },
  { id: 'G11', label: 'Lise 2', sub: '11-12. sınıf · YKS', emoji: '🏆', parts: [['B2', 0.5, 1], ['C1', 0, 0.4]] },
];

export const isGrade = (x: string): x is Grade => GRADES.some((g) => g.id === x);

let sets: Record<string, Set<Word>> | null = null;
function build() {
  const byLevel: Record<string, Word[]> = {};
  for (const w of WORDS) (byLevel[w.level] ??= []).push(w);
  sets = {};
  for (const g of GRADES) {
    const s = new Set<Word>();
    for (const [lv, a, b] of g.parts) {
      const arr = byLevel[lv] ?? [];
      arr.slice(Math.floor(arr.length * a), Math.floor(arr.length * b)).forEach((w) => s.add(w));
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
export const levelLabel = (x: PLevel | 'ALL'): string => (x === 'ALL' ? 'Hepsi' : isGrade(x) ? (GRADES.find((g) => g.id === x)!.label + ' · ' + GRADES.find((g) => g.id === x)!.sub) : LEVEL_SHORT[x]);
