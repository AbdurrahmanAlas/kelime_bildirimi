import React, { useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { C } from '../theme';
import { LANGS, LEVEL_SHORT, Lang, Level } from '../words';
import { isFreeLevel } from '../entitlement';
import { Card, Chip, Row, ScreenHeader } from '../ui';
import { speak } from '../speech';
import { playSfx, startMusic, stopMusic } from '../sfx';
import { ScreenProps } from './types';
import { QUIZ_LEVELS } from '../quiz';
import { recordPuzzle, dayKey } from '../progress';
import { puzzleScore } from '../challenge';
import { Collapsible, DailyRow, GAME_COLORS, GameHero } from '../gameUi';
import { useDayUnlock } from '../dayUnlock';
import { AdBanner, ExtraPlayButton, ProNudge, afterGame, noteGameDone } from '../ads';
import {
  DIFFS, Diff, FREE_PUZZLES_PER_DAY, grantPuzzleExtra, PUZZLE_LANGS, Puzzle as PuzzleT, PuzzleStats, dailyDone, diffOf, generate, loadPuzzle, matchPath,
  puzzlePool, puzzleTasteUsed, puzzlesLeft, savePuzzle, seedOf, seeded, snapPath, starsForPuzzle, xpForPuzzle,
} from '../puzzle';

const FOUND = ['#34d399', '#60a5fa', '#f472b6', '#fbbf24', '#a78bfa', '#fb923c', '#2dd4bf', '#f87171', '#a3e635', '#38bdf8', '#e879f9', '#facc15'];
type Phase = 'menu' | 'play' | 'end';
const flag = (l: Lang) => LANGS.find((x) => x.code === l)?.flag ?? '';

export function PuzzleGame({ st, t, update, pro, onBuy, challenge }: ScreenProps) {
  const ch = challenge?.ch;
  const { width } = useWindowDimensions();
  const [phase, setPhase] = useState<Phase>(ch ? 'play' : 'menu');
  const [stats, setStats] = useState<PuzzleStats | null>(null);
  const [diff, setDiff] = useState<Diff['id']>('easy');
  const [lv, setLv] = useState<Level | 'ALL'>('ALL');
  const initFind: Lang = PUZZLE_LANGS.includes(st.langs[0]) ? st.langs[0] : 'en';
  const [find, setFind] = useState<Lang>(ch ? ch.f : initFind);
  const clueLang: Lang = ch ? ch.c : st.langs.find((l) => l !== find) ?? (find === 'tr' ? 'en' : 'tr');
  const t0 = useRef(0);
  const [pz, setPz] = useState<PuzzleT | null>(null);
  const [daily, setDaily] = useState(false);
  const [taste, setTaste] = useState<Level | undefined>();
  const [found, setFound] = useState<Set<number>>(new Set());
  const [sel, setSel] = useState<[number, number][]>([]);
  const [hints, setHints] = useState(0);
  const [hintCell, setHintCell] = useState<[number, number] | null>(null);
  const [msg, setMsg] = useState('');
  const [res, setRes] = useState<{ stars: number; xp: number } | null>(null);

  useEffect(() => { loadPuzzle().then(setStats); }, [phase]);
  useEffect(() => { if (ch) begin(false); }, []);
  useEffect(() => {
    if (phase === 'play' && st.music) void startMusic(); else stopMusic();
    return () => { stopMusic(); };
  }, [phase, st.music]);

  const un = useDayUnlock();
  const locked = !pro && lv !== 'ALL' && !isFreeLevel(lv as Level) && !un.has(lv);
  const left = stats ? puzzlesLeft(stats, pro) : FREE_PUZZLES_PER_DAY;
  const tasteBlocked = !!(stats && locked && puzzleTasteUsed(stats, lv as Level));
  const diffLocked = !pro && diffOf(diff).pro;
  const blocked = diffLocked ? 'diff' : locked ? (tasteBlocked ? 'taste' : '') : (!pro && left <= 0 ? 'limit' : '');

  const begin = (isDaily: boolean) => {
    const d = (ch ? ch.x : isDaily ? 'mid' : diff) as Diff['id'];
    const level: Level | 'ALL' = ch ? ch.l : isDaily ? 'ALL' : lv;
    const { pool, taste: isTaste } = puzzlePool(level, ch ? true : pro || un.has(level), find, clueLang);
    const rnd = ch ? seeded(ch.s) : isDaily ? seeded(seedOf(dayKey() + find + (pro ? 'p' : 'f'))) : Math.random;
    const p = generate(pool, find, clueLang, d, level, rnd);
    if (!p) { setMsg('Bu seçimde yeterli kelime çıkmadı. Başka seviye ya da dil dene.'); return; }
    setMsg(''); setPz(p); setDaily(!ch && isDaily); setTaste(!ch && !isDaily && isTaste && level !== 'ALL' ? level : undefined); t0.current = Date.now();
    setFound(new Set()); setSel([]); setHints(0); setHintCell(null); setRes(null); setPhase('play');
  };

  const gated = (fn: () => void) => () => { void afterGame(pro).then(fn); };
  const finish = async (f: Set<number>, p: PuzzleT) => {
    void noteGameDone(pro);
    const d = diffOf(p.diff);
    const stars = starsForPuzzle(hints);
    const xp = xpForPuzzle(d, f.size, hints, daily);
    if (ch && challenge) {
      if (challenge.firstPlay) await recordPuzzle(p.words.map((w) => w.word.en), xp);
      const ms = Date.now() - t0.current;
      challenge.onDone({ score: puzzleScore(f.size, hints, ms), right: f.size, total: p.words.length, ms });
    } else {
      await savePuzzle({ stars, daily, taste, diff: p.diff });
      await recordPuzzle(p.words.map((w) => w.word.en), xp);
    }
    setRes({ stars, xp });
    setTimeout(() => setPhase('end'), 900);
  };

  const onRelease = (path: [number, number][]) => {
    if (!pz) return;
    const i = matchPath(pz, path, found);
    setSel([]);
    if (i < 0) return;
    const nf = new Set(found); nf.add(i);
    setFound(nf);
    void playSfx(nf.size === pz.words.length ? 'win' : 'ding', st.sfx);
    if (hintCell && pz.words[i].cells.some(([r, c]) => r === hintCell[0] && c === hintCell[1])) setHintCell(null);
    if (st.autoSpeak) speak(pz.words[i].word[pz.find] ?? '', pz.find);
    if (nf.size === pz.words.length) void finish(nf, pz);
  };

  const useHint = () => {
    if (!pz) return;
    const rest = pz.words.map((_, i) => i).filter((i) => !found.has(i));
    if (!rest.length) return;
    const i = rest[Math.floor(Math.random() * rest.length)];
    setHintCell(pz.words[i].cells[0] as [number, number]);
    setHints(hints + 1);
  };

  if (phase === 'menu') {
    const dailyOk = stats ? !dailyDone(stats) : true;
    const lvName = lv === 'ALL' ? 'Hepsi' : LEVEL_SHORT[lv];
    const dd = diffOf(diff);
    return (
      <>
        <GameHero
          colors={GAME_COLORS.puzzle} emoji="🧩" title="Kelime Bulmaca" subtitle="Harflerin arasına saklanmış kelimeleri bul. Parmağını sürükle."
          cta={blocked === 'diff' ? '🔒 Pro gerekli' : blocked ? 'Bugünlük bitti' : locked ? 'Tadımlık başla  ▶' : 'Bulmaca başlat  ▶'} ctaDisabled={!!blocked} onCta={() => begin(false)}
          note={!pro && !locked && blocked !== 'diff' ? `Bugün ${left} hak kaldı` : locked ? '🔒 Bu seviyeden ücretsiz tadımlık' : undefined}
        />
        {msg ? <Text style={s.warn}>{msg}</Text> : null}
        {!pro && lv !== 'ALL' && !isFreeLevel(lv as Level) && !un.has(lv) && <View style={{ marginBottom: 10 }}><ExtraPlayButton accent={t.accent} label={`▶️ Reklam izle, ${LEVEL_SHORT[lv as Level]} seviyesini bugünlük aç`} onGrant={() => un.grant(lv as Level)} /></View>}
        {blocked === 'limit' && <View style={{ marginBottom: 10 }}><ExtraPlayButton accent={t.accent} onGrant={async () => { await grantPuzzleExtra(); setStats(await loadPuzzle()); }} /></View>}
        {blocked ? (
          <Pressable onPress={onBuy} style={[s.btn, { backgroundColor: t.accent, marginBottom: 14 }]}>
            <Text style={s.btnText}>
              {blocked === 'diff' ? '💎 Zor ve Usta için Pro\'yu aç' : blocked === 'taste' ? '💎 Bu seviyenin tadımlığı bugün bitti · Pro ile aç' : `💎 Bugünkü ${FREE_PUZZLES_PER_DAY} bulmaca bitti · Sınırsız için Pro`}
            </Text>
          </Pressable>
        ) : null}
        <DailyRow title="Günün bulmacası" sub="Herkese aynı bulmaca · +25 XP bonus" done={!dailyOk} onPress={() => begin(true)} />
        <Text style={s.sectionLabel}>Zorluk</Text>
        <View style={s.tiles}>
          {DIFFS.map((d) => (
            <Pressable key={d.id} onPress={() => setDiff(d.id)} style={[s.dTile, diff === d.id && { borderColor: '#fff', backgroundColor: 'rgba(255,255,255,0.16)' }]}>
              <Text style={s.dEmoji}>{d.emoji}</Text>
              <Text style={s.dLabel}>{!pro && d.pro ? '🔒 ' : ''}{d.label}</Text>
              <Text style={s.dSub}>{d.size}×{d.size}</Text>
            </Pressable>
          ))}
        </View>
        <Text style={s.dHint}>{dd.words} kelime · {dd.text}</Text>
        <Collapsible title="🌍 Dil" value={`${flag(find)} ${LANGS.find((x) => x.code === find)?.name}`}>
          <Text style={s.cHint}>İpuçları {flag(clueLang)} {LANGS.find((x) => x.code === clueLang)?.name} olarak gelir.</Text>
          <Row cols={3}>{PUZZLE_LANGS.map((l) => <Chip key={l} accent={t.accent} on={find === l} onPress={() => setFind(l)} label={`${flag(l)} ${LANGS.find((x) => x.code === l)?.name}`} />)}</Row>
        </Collapsible>
        <Collapsible title="📚 Seviye" value={lvName}>
          <Row cols={3}>
            <Chip accent={t.accent} on={lv === 'ALL'} onPress={() => setLv('ALL')} label="Hepsi" />
            {QUIZ_LEVELS.map((x) => <Chip key={x} accent={t.accent} on={lv === x} onPress={() => setLv(x)} label={`${!pro && !isFreeLevel(x) ? '🔒 ' : ''}${LEVEL_SHORT[x]}`} />)}
          </Row>
        </Collapsible>
        <AdBanner pro={pro} />
      </>
    );
  }

  if (phase === 'end' && pz && res) {
    return (
      <>
        <ScreenHeader emoji="🏁" title="Bulmaca çözüldü!" />
        <LinearGradient colors={[t.g1, t.g2]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.hero}>
          <Text style={s.stars}>{'⭐'.repeat(res.stars)}{'☆'.repeat(3 - res.stars)}</Text>
          <Text style={s.heroBig}>{pz.words.length} kelime buldun</Text>
          <Text style={s.heroSub}>{hints === 0 ? 'İpucu kullanmadan! 👑' : `${hints} ipucu kullandın`}</Text>
          <Text style={s.xpPill}>+{res.xp} XP</Text>
        </LinearGradient>
        <Card title="Öğrendiklerin" hint="Dokun, sesli dinle">
          {pz.words.map((w, i) => (
            <Pressable key={i} onPress={() => speak(w.word[pz.find] ?? '', pz.find)} style={s.learnRow}>
              <Text style={[s.learnWord, { color: FOUND[i % FOUND.length] }]}>{w.word[pz.find]}</Text>
              <Text style={s.learnClue}>{w.clue}  🔊</Text>
            </Pressable>
          ))}
        </Card>
        <View style={{ gap: 10 }}>
          {ch ? <Pressable onPress={challenge!.onExit} style={[s.btn, { backgroundColor: t.accent }]}><Text style={s.btnText}>⚔️ Meydana dön</Text></Pressable> : null}
          {!ch && !daily && !taste ? <Pressable onPress={gated(() => begin(false))} style={[s.btn, { backgroundColor: t.accent }]}><Text style={s.btnText}>Yeni bulmaca</Text></Pressable> : null}
          {!ch && taste ? <Pressable onPress={onBuy} style={[s.btn, { backgroundColor: t.accent }]}><Text style={s.btnText}>💎 Bu seviyenin tamamını Pro ile aç</Text></Pressable> : null}
          {!ch && <Pressable onPress={gated(() => setPhase('menu'))} style={s.link}><Text style={s.linkText}>Menüye dön</Text></Pressable>}
          <ProNudge pro={pro} onBuy={onBuy} />
        </View>
        <AdBanner pro={pro} />
      </>
    );
  }

  if (!pz) return null;
  const size = Math.min(width - 40, 400);
  return (
    <Play
      st={st} update={update} pz={pz} size={size} found={found} sel={sel} setSel={setSel} onRelease={onRelease} hintCell={hintCell} t={t}
      hints={hints} onHint={useHint} onClose={() => (ch ? challenge!.onExit() : setPhase('menu'))} daily={daily} done={!!res} speakWord={(w) => speak(w.word[pz.find] ?? '', pz.find)}
    />
  );
}

function Play({ st, update, pz, size, found, sel, setSel, onRelease, hintCell, t, hints, onHint, onClose, daily, done, speakWord }: {
  st: ScreenProps['st']; update: ScreenProps['update']; pz: PuzzleT; size: number; found: Set<number>; sel: [number, number][]; setSel: (p: [number, number][]) => void; onRelease: (p: [number, number][]) => void;
  hintCell: [number, number] | null; t: ScreenProps['t']; hints: number; onHint: () => void; onClose: () => void; daily: boolean; done: boolean;
  speakWord: (w: PuzzleT['words'][number]) => void;
}) {
  const n = pz.size;
  const cell = Math.floor(size / n);
  const gridPx = cell * n;
  const start = useRef<[number, number] | null>(null);
  const origin = useRef({ x: 0, y: 0 });
  const selRef = useRef<[number, number][]>([]);
  const latest = useRef({ onRelease, done });
  latest.current = { onRelease, done };
  const cellAt = (x: number, y: number): [number, number] => [Math.max(0, Math.min(n - 1, Math.floor(y / cell))), Math.max(0, Math.min(n - 1, Math.floor(x / cell)))];

  const pan = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => !latest.current.done,
    onMoveShouldSetPanResponder: () => !latest.current.done,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: (e) => {
      origin.current = { x: e.nativeEvent.locationX, y: e.nativeEvent.locationY };
      start.current = cellAt(origin.current.x, origin.current.y);
      selRef.current = [start.current];
      setSel(selRef.current);
    },
    onPanResponderMove: (_, g) => {
      if (!start.current) return;
      const to = cellAt(origin.current.x + g.dx, origin.current.y + g.dy);
      const path = snapPath(n, start.current, to);
      selRef.current = path;
      setSel(path);
    },
    onPanResponderRelease: () => { const p = selRef.current; start.current = null; selRef.current = []; latest.current.onRelease(p); },
    onPanResponderTerminate: () => { start.current = null; selRef.current = []; setSel([]); },
  }), [n, cell]);

  const colorAt = useMemo(() => {
    const m = new Map<string, string>();
    pz.words.forEach((w, i) => { if (found.has(i)) w.cells.forEach(([r, c]) => m.set(`${r},${c}`, FOUND[i % FOUND.length])); });
    return m;
  }, [pz, found]);
  const selSet = new Set(sel.map(([r, c]) => `${r},${c}`));
  const fs = Math.max(11, Math.floor(cell * 0.52));

  return (
    <>
      <View style={s.top}>
        <Pressable onPress={onClose} hitSlop={12}><Text style={s.close}>✕</Text></Pressable>
        <View style={s.barBg}><View style={[s.barFill, { backgroundColor: t.accent, width: `${(found.size / pz.words.length) * 100}%` }]} /></View>
        <Text style={s.count}>{found.size}/{pz.words.length}</Text>
        <Pressable onPress={() => update({ sfx: !st.sfx })} hitSlop={8}><Text style={{ fontSize: 18 }}>{st.sfx ? '🔊' : '🔇'}</Text></Pressable>
        <Pressable onPress={() => update({ music: !st.music })} hitSlop={8}><Text style={{ fontSize: 18, opacity: st.music ? 1 : 0.4 }}>🎵</Text></Pressable>
      </View>
      <Text style={s.modeLine}>{daily ? '☀️ Günün bulmacası · ' : ''}{flag(pz.find)} kelimeleri bul · ipuçları {flag(pz.clueLang)}</Text>
      <View style={[s.gridWrap, { width: gridPx + 16 }]}>
        <View {...pan.panHandlers} style={{ width: gridPx, height: gridPx }}>
          <View pointerEvents="none" style={{ width: gridPx, height: gridPx }}>
            {pz.grid.map((row, r) => (
              <View key={r} style={{ flexDirection: 'row' }}>
                {row.map((ch, c) => {
                  const k = `${r},${c}`;
                  const fc = colorAt.get(k);
                  const isSel = selSet.has(k);
                  const isHint = hintCell && hintCell[0] === r && hintCell[1] === c;
                  return (
                    <View key={c} style={[{ width: cell, height: cell, alignItems: 'center', justifyContent: 'center', borderRadius: cell / 3 }, fc && { backgroundColor: fc + 'CC' }, isSel && { backgroundColor: t.accent }, isHint && !fc && { backgroundColor: 'rgba(251,191,36,0.55)' }]}>
                      <Text style={[s.letter, { fontSize: fs }, (fc || isSel) && { color: '#0b1020' }]}>{ch}</Text>
                    </View>
                  );
                })}
              </View>
            ))}
          </View>
        </View>
      </View>
      <View style={s.words}>
        {pz.words.map((w, i) => {
          const ok = found.has(i);
          return (
            <Pressable key={i} disabled={!ok} onPress={() => speakWord(w)} style={[s.wChip, ok && { backgroundColor: FOUND[i % FOUND.length] + '33', borderColor: FOUND[i % FOUND.length] }]}>
              <Text style={[s.wText, ok && { color: '#fff' }]}>{ok ? `✓ ${w.word[pz.find]}` : `${w.clue} · ${w.text.length}`}</Text>
            </Pressable>
          );
        })}
      </View>
      <Pressable onPress={onHint} disabled={done || found.size === pz.words.length} style={[s.btn, s.btnGhost, { marginTop: 14 }]}>
        <Text style={s.btnText}>💡 İpucu ver {hints ? `(${hints})` : ''}</Text>
      </Pressable>
    </>
  );
}

const s = StyleSheet.create({
  hero: { borderRadius: 26, padding: 22, marginBottom: 14, alignItems: 'center' },
  heroBig: { color: '#fff', fontSize: 24, fontWeight: '800', textAlign: 'center' },
  heroSub: { color: 'rgba(255,255,255,0.92)', fontSize: 14, marginTop: 6, textAlign: 'center' },
  stars: { fontSize: 38, marginBottom: 6 },
  go: { backgroundColor: 'rgba(0,0,0,0.28)', borderRadius: 18, paddingHorizontal: 34, paddingVertical: 14, marginTop: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,0.4)' },
  goText: { color: '#fff', fontSize: 18, fontWeight: '800' },
  xpPill: { color: '#fff', fontWeight: '800', marginTop: 12, backgroundColor: 'rgba(0,0,0,0.28)', paddingHorizontal: 14, paddingVertical: 6, borderRadius: 14, overflow: 'hidden' },
  cHint: { color: C.muted, fontSize: 12, marginBottom: 10 },
  sectionLabel: { color: C.muted, fontSize: 12, fontWeight: '800', letterSpacing: 1, marginBottom: 8, marginLeft: 4 },
  tiles: { flexDirection: 'row', gap: 8 },
  dTile: { flex: 1, alignItems: 'center', paddingVertical: 12, borderRadius: 18, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.16)', backgroundColor: 'rgba(255,255,255,0.06)' },
  dEmoji: { fontSize: 26 },
  dLabel: { color: '#fff', fontSize: 13, fontWeight: '800', marginTop: 4 },
  dSub: { color: C.muted, fontSize: 11, marginTop: 2 },
  dHint: { color: C.muted, fontSize: 12, textAlign: 'center', marginTop: 8, marginBottom: 14 },
  warn: { color: C.danger, textAlign: 'center', marginBottom: 10, fontWeight: '700' },
  diff: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.14)' },
  diffEmoji: { fontSize: 26 },
  diffTitle: { color: '#fff', fontSize: 15, fontWeight: '800' },
  diffSub: { color: C.muted, fontSize: 12, marginTop: 2 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 8 },
  close: { color: C.muted, fontSize: 22, fontWeight: '700' },
  barBg: { flex: 1, height: 10, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.14)', overflow: 'hidden' },
  barFill: { height: 10, borderRadius: 5 },
  count: { color: C.muted, fontSize: 13, fontWeight: '700', width: 44, textAlign: 'right' },
  modeLine: { color: C.muted, fontSize: 12, textAlign: 'center', marginTop: 10, fontWeight: '700' },
  gridWrap: { alignSelf: 'center', marginTop: 12, padding: 8, borderRadius: 22, backgroundColor: C.card, borderWidth: 1, borderColor: C.cardBorder },
  letter: { color: '#fff', fontWeight: '800' },
  words: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14, justifyContent: 'center' },
  wChip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)', backgroundColor: 'rgba(255,255,255,0.06)' },
  wText: { color: '#d7dcf0', fontSize: 14, fontWeight: '700' },
  learnRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.08)' },
  learnWord: { fontSize: 16, fontWeight: '800' },
  learnClue: { color: C.muted, fontSize: 14 },
  btn: { borderRadius: 18, paddingVertical: 15, alignItems: 'center', paddingHorizontal: 12 },
  btnGhost: { backgroundColor: 'rgba(255,255,255,0.14)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)' },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '800', textAlign: 'center' },
  link: { alignItems: 'center', paddingVertical: 8 },
  linkText: { color: C.muted, fontSize: 14, fontWeight: '700' },
});
