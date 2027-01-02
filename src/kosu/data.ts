// Kelime Koşusu'nun verisi: seviye yolları, kelime örneklemi ve oyuna verilen ayar. Saf mantık (test edilir).
import { Lang, WORDS, Word, inLevel, txs, LANGS } from '../words';
import { PLevel, GRADES, gradeWords, isGrade, levelLabel } from '../grades';
import { isFreeWord } from '../entitlement';

export const RUN_GAME = 'run';
export const RACE_SECS = 90;
const SAMPLE = 400; // her seviyeden oyuna giden kelime sayısı
const CEFR: PLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'YDS', 'IELTS'];

/** [öğrenilen dildeki kelime, ana dildeki karşılığı, emoji, İngilizcesi (takip anahtarı)] */
export type RunWord = [string, string, string, string];
export type Stage = { id: PLevel; label: string; words: RunWord[]; locked?: boolean };
export type Race = { seed: number; seconds: number; color: string };
export type RunConfig = { ui: 'tr' | 'en'; from: Lang; to: Lang; targets: [Lang, string][]; save: unknown; paths: Record<string, Stage[]>; race: Race | null };

/** Meydan okuma odası bir Koşu yarışı mı? */
export const isRunRoom = (room: { g: string } | null): boolean => room?.g === RUN_GAME;

export function seeded(a: number) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function wordsOf(id: PLevel): Word[] {
  if (isGrade(id)) { const set = gradeWords(id); return WORDS.filter((w) => set.has(w)); }
  return WORDS.filter((w) => inLevel(w, id));
}

export function sample(id: PLevel, to: Lang, from: Lang, rnd: () => number, freeOnly: boolean): RunWord[] {
  const pool = wordsOf(id).filter((w) => w[to] && w[from] && (!freeOnly || isFreeWord(w)));
  const out: RunWord[] = [];
  const n = Math.min(SAMPLE, pool.length);
  for (let i = 0; i < n; i++) {
    const j = i + Math.floor(rnd() * (pool.length - i));
    [pool[i], pool[j]] = [pool[j], pool[i]];
    const w = pool[i];
    out.push([txs(w, to, 22), txs(w, from, 22), w.emoji ?? '', w.en]);
  }
  return out;
}

/** Bir yolun aşamaları. Ücretsiz pakette yeterli kelimesi olmayan seviye kilitlidir. */
function path(ids: PLevel[], to: Lang, from: Lang, pro: boolean, rnd: () => number): Stage[] {
  return ids.map((id) => {
    const words = sample(id, to, from, rnd, !pro);
    const locked = words.length < 20;
    return { id, label: levelLabel(id).split(' · ')[0], words: locked ? [] : words, locked };
  });
}

export function soloConfig(o: { ui: 'tr' | 'en'; to: Lang; from: Lang; langs: Lang[]; pro: boolean; save: unknown; rnd?: () => number }): RunConfig {
  const rnd = o.rnd ?? Math.random;
  const targets = [...new Set<Lang>([...o.langs, o.to])].filter((l) => l !== o.from).map((l): [Lang, string] => [l, LANGS.find((x) => x.code === l)!.name]);
  return {
    ui: o.ui, from: o.from, to: o.to, targets, save: o.save, race: null,
    paths: { seviye: path(CEFR, o.to, o.from, o.pro, rnd), sinif: path(GRADES.map((g) => g.id), o.to, o.from, o.pro, rnd) },
  };
}

/** Yarış: odadaki herkes aynı tohumla aynı kelimeleri ve aynı parkuru alır. */
export function raceConfig(o: { ui: 'tr' | 'en'; to: Lang; from: Lang; level: PLevel; seed: number; color: string; save: unknown }): RunConfig {
  const words = sample(o.level, o.to, o.from, seeded(o.seed), false);
  return {
    ui: o.ui, from: o.from, to: o.to, targets: [], save: o.save,
    race: { seed: o.seed, seconds: RACE_SECS, color: o.color },
    paths: { yaris: [{ id: o.level, label: levelLabel(o.level).split(' · ')[0], words }] },
  };
}

/** Ayarı tek dosyalık oyunun içine yerleştirir. */
export const injectConfig = (html: string, cfg: RunConfig): string =>
  html.replace('/*KOSU_AYAR*/', () => `window.KOSU=${JSON.stringify(cfg).replace(/</g, '\\u003c')};`);
