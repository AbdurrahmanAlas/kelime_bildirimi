import { Lang, WORDS } from './words';
import { PLevel } from './grades';
import { lz } from './i18n';

// Meydan okuma: oyunun tohumu ve ayarları odada durur (room.ts); aynı odaya giren herkes AYNI soruları görür.
export type Game = 'wheel' | 'puzzle' | 'quiz' | 'match';
export type Challenge = { g: Game; s: number; l: PLevel | 'ALL'; f: Lang; c: Lang; x: string; n: string; v: number };
export type ChallengeRun = {
  ch: Challenge;
  firstPlay: boolean; // ilk oynayışta XP verilir (tekrar oynayarak XP kasılmasın)
  onDone: (r: { score: number; right: number; total: number; ms: number }) => void;
  onExit: () => void;
  others?: { color: string; marks: string }[]; // diğer oyuncuların soru soru sonucu (çarkta renkli nokta)
  onMarks?: (marks: string) => void;
};

export const GAME_LABEL: Record<Game, string> = lz({ wheel: '🎡 Harf çarkı', puzzle: '🧩 Kelime bulmaca', quiz: '🎯 Quiz', match: '🔗 Eşleştir' });

// ---- puanlama (üç oyunda da: yüksek puan kazanır; eşitlikte kısa süre)
export const wheelScore = (correct: number, bonus: number) => correct * 100 + bonus;
export const puzzleScore = (found: number, hints: number, ms: number) => Math.max(0, found * 100 - hints * 40 - Math.floor(ms / 1000));
export const quizScore = (correct: number, ms: number) => correct * 100 + Math.max(0, 100 - Math.floor(ms / 1000));
export const fmtTime = (ms: number) => { const s = Math.round(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

export const newChallenge = (g: Game, l: PLevel | 'ALL', f: Lang, c: Lang, x: string, name: string): Challenge =>
  ({ g, s: Math.floor(Math.random() * 2147483647), l, f, c, x, n: name.slice(0, 14), v: WORDS.length });
