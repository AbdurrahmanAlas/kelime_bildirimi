import React, { useEffect, useRef, useState } from 'react';
import { AppState, Pressable, StyleSheet, Text, Vibration, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { C } from '../theme';
import { LANGS, LEVEL_SHORT, Lang, Level } from '../words';
import { isFreeLevel } from '../entitlement';
import { Card, Chip, Row, ScreenHeader } from '../ui';
import { speak, stopSpeaking } from '../speech';
import { playSfx } from '../sfx';
import { ScreenProps } from './types';
import { clueFor } from '../storage';
import { QUIZ_LEVELS, levelPool, updateWeak } from '../quiz';
import { dayKey, recordMatch } from '../progress';
import { Collapsible, DailyRow, GAME_COLORS, GameHero, LangPair, LevelPicker, levelLabel, pairLabel } from '../gameUi';
import { PLevel } from '../grades';
import { useDayUnlock } from '../dayUnlock';
import { AdBanner, ExtraPlayButton, ProNudge, afterGame, noteGameDone } from '../ads';
import { PUZZLE_LANGS, seedOf, seeded } from '../puzzle';
import {
  MATCH_FREE_PER_DAY, MATCH_PAIRS, MATCH_ROUNDS, MATCH_SEC, MatchRound, MatchStats, buildMatch, grantMatchExtra, loadMatch, matchDailyDone, matchLeft, matchScore, matchStars, matchTasteUsed, matchXp, saveMatch,
} from '../match';
import { L } from '../i18n';

type Phase = 'menu' | 'play' | 'end';
const flag = (l: Lang) => LANGS.find((x) => x.code === l)?.flag ?? '';
const OK = '#34d399', BAD = '#f87171';

export function MatchGame({ st, t, update, pro, onBuy, challenge, onPlay }: ScreenProps) {
  const ch = challenge?.ch;
  const [phase, setPhase] = useState<Phase>(ch ? 'play' : 'menu');
  const [stats, setStats] = useState<MatchStats | null>(null);
  const [lv, setLv] = useState<PLevel | 'ALL'>('ALL');
  const [find, setFind] = useState<Lang>(ch ? ch.f : PUZZLE_LANGS.includes(st.langs[0]) ? st.langs[0] : 'en');
  const clueLang: Lang = ch ? ch.c : clueFor(st, find);
  const [rounds, setRounds] = useState<MatchRound[]>([]);
  const [r, setR] = useState(0);
  const [done, setDone] = useState<boolean[]>([]);   // bu turda eşleşen çiftler (pairs sırasıyla)
  const [selL, setSelL] = useState<number | null>(null); // pairs indeksi
  const [selR, setSelR] = useState<number | null>(null);
  const [flash, setFlash] = useState<{ l: number; r: number } | null>(null);
  const [combo, setCombo] = useState(0);
  const [remain, setRemain] = useState(1);
  const [daily, setDaily] = useState(false);
  const [taste, setTaste] = useState<PLevel | undefined>();
  const [msg, setMsg] = useState('');
  const [out, setOut] = useState<{ stars: number; xp: number; score: number; right: number; mistakes: number; missed: { a: string; c: string }[] } | null>(null);
  const alive = useRef(true);
  const deadline = useRef(0);
  const rightN = useRef(0), mistakes = useRef(0), bonus = useRef(0), comboRef = useRef(0);
  const matched = useRef<string[]>([]), weak = useRef<Set<string>>(new Set());
  const missed = useRef<{ a: string; c: string; id: string }[]>([]);
  const t0 = useRef(0);
  const busy = useRef(false);
  const doneRef = useRef<boolean[]>([]);
  useEffect(() => () => { alive.current = false; stopSpeaking(); }, []);
  useEffect(() => { loadMatch().then(setStats); }, [phase]);
  useEffect(() => { onPlay?.(phase === 'play'); return () => onPlay?.(false); }, [phase]);
  useEffect(() => { if (ch) begin(false); }, []);

  const un = useDayUnlock();
  const locked = !pro && lv !== 'ALL' && !isFreeLevel(lv) && !un.has(lv);
  const left = stats ? matchLeft(stats, pro) : MATCH_FREE_PER_DAY;
  const blocked = locked ? (stats && matchTasteUsed(stats, lv as Level) ? 'taste' : '') : !pro && left <= 0 ? 'limit' : '';

  const begin = (isDaily: boolean) => {
    const level: PLevel | 'ALL' = ch ? ch.l : isDaily ? 'ALL' : lv;
    const { pool, taste: isTaste } = levelPool(level, ch ? true : pro || un.has(level), find, clueLang);
    const rnd = ch ? seeded(ch.s) : isDaily ? seeded(seedOf('match' + dayKey() + find + (pro ? 'p' : 'f'))) : Math.random;
    const rs = buildMatch(pool, find, clueLang, rnd);
    if (rs.length < MATCH_ROUNDS) { setMsg(L('Bu seçimde yeterli kelime çıkmadı. Başka seviye ya da dil dene.')); return; }
    setMsg(''); setRounds(rs); setOut(null);
    setDaily(!ch && isDaily); setTaste(!ch && !isDaily && isTaste && level !== 'ALL' ? level : undefined);
    rightN.current = 0; mistakes.current = 0; bonus.current = 0; comboRef.current = 0; setCombo(0);
    matched.current = []; weak.current = new Set(); missed.current = []; busy.current = false;
    t0.current = Date.now();
    startRound(0);
    setPhase('play');
  };

  const startRound = (i: number) => {
    setR(i); doneRef.current = Array(MATCH_PAIRS).fill(false); setDone(doneRef.current); setSelL(null); setSelR(null); setFlash(null);
    deadline.current = Date.now() + MATCH_SEC * 1000; setRemain(1); busy.current = false;
  };

  const finish = async () => {
    void noteGameDone(pro);
    const total = MATCH_ROUNDS * MATCH_PAIRS;
    const right = rightN.current, mist = mistakes.current;
    const score = matchScore(right, bonus.current, mist);
    const xp = matchXp(right, mist, total, daily);
    if (ch && challenge) {
      if (challenge.firstPlay) await recordMatch(matched.current, xp);
      challenge.onDone({ score, right, total, ms: Date.now() - t0.current });
    } else {
      await saveMatch({ score, daily, taste });
      await recordMatch(matched.current, xp);
    }
    const wk = [...weak.current];
    await updateWeak(wk, matched.current.filter((x) => !weak.current.has(x)));
    setOut({ stars: matchStars(mist, right, total), xp, score, right, mistakes: mist, missed: missed.current.map(({ a, c }) => ({ a, c })) });
    setPhase('end');
  };

  const endRound = (timeout: boolean, d: boolean[]) => {
    if (busy.current && !timeout) return;
    busy.current = true;
    const round = rounds[r];
    if (timeout) {
      round.pairs.forEach((p, i) => { if (!d[i]) { weak.current.add(p.id); missed.current.push({ a: p.a, c: p.c, id: p.id }); } });
    } else {
      bonus.current += Math.round(Math.max(0, remain) * MATCH_SEC) * 2;
      void playSfx('win', st.sfx, 0.8);
    }
    setTimeout(() => {
      if (!alive.current) return;
      if (r + 1 >= rounds.length) void finish(); else startRound(r + 1);
    }, timeout ? 900 : 700);
  };

  const check = (l: number, rr: number) => {
    const round = rounds[r];
    if (l === rr) {
      const p = round.pairs[l];
      const d = doneRef.current.slice(); d[l] = true; doneRef.current = d; setDone(d);
      rightN.current += 1; matched.current.push(p.id);
      comboRef.current += 1; setCombo(comboRef.current);
      bonus.current += Math.min(comboRef.current - 1, 5) * 10;
      void playSfx('ding', st.sfx);
      if (st.wheelVoice) speak(p.a, find);
      setSelL(null); setSelR(null);
      if (d.every(Boolean)) endRound(false, d);
    } else {
      mistakes.current += 1; comboRef.current = 0; setCombo(0);
      weak.current.add(round.pairs[l].id); weak.current.add(round.pairs[rr].id);
      Vibration.vibrate(60); void playSfx('buzz', st.sfx);
      busy.current = true; setFlash({ l, r: rr });
      setTimeout(() => { if (!alive.current) return; setFlash(null); setSelL(null); setSelR(null); busy.current = false; }, 480);
    }
  };

  const tapL = (pi: number) => {
    if (busy.current || done[pi]) return;
    if (selL === pi) { setSelL(null); return; }
    setSelL(pi);
    if (selR !== null) check(pi, selR);
  };
  const tapR = (pi: number) => {
    if (busy.current || done[pi]) return;
    if (selR === pi) { setSelR(null); return; }
    setSelR(pi);
    if (selL !== null) check(selL, pi);
  };

  useEffect(() => {
    if (phase !== 'play') return;
    const h = setInterval(() => {
      if (busy.current || AppState.currentState === 'background') return;
      const rem = (deadline.current - Date.now()) / (MATCH_SEC * 1000);
      if (rem <= 0) { clearInterval(h); setRemain(0); endRound(true, doneRef.current); } else setRemain(rem);
    }, 150);
    return () => clearInterval(h);
  }, [phase, r, rounds]);

  // Arka planda süre durur
  const leftAt = useRef(0);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (a) => {
      if (a === 'background') leftAt.current = Date.now();
      else if (a === 'active' && leftAt.current) { deadline.current += Date.now() - leftAt.current; leftAt.current = 0; }
    });
    return () => sub.remove();
  }, []);

  const gated = (fn: () => void) => () => { void afterGame(pro).then(fn); };

  if (phase === 'menu') {
    const dailyOk = stats ? !matchDailyDone(stats) : true;
    return (
      <>
        <GameHero
          colors={GAME_COLORS.match} emoji="🔗" title={L('Eşleştir')} subtitle={L('Kelimeyi anlamıyla eşleştir. 3 tur, hızlı ol, kombo yap!')}
          cta={blocked ? L('Bugünlük bitti') : locked ? L('Tadımlık başla  ▶') : L('Başla  ▶')} ctaDisabled={!!blocked} onCta={() => begin(false)}
          note={!pro && !locked ? L('Bugün {0} hak kaldı', left) : locked ? L('🔒 Bu seviyeden ücretsiz tadımlık') : undefined}
        />
        {msg ? <Text style={s.warn}>{msg}</Text> : null}
        {!pro && lv !== 'ALL' && !isFreeLevel(lv as Level) && !un.has(lv) && <View style={{ marginBottom: 10 }}><ExtraPlayButton accent={t.accent} label={L('▶️ Reklam izle, {0} seviyesini bugünlük aç', levelLabel(lv))} onGrant={() => un.grant(lv as Level)} /></View>}
        {blocked === 'limit' && <View style={{ marginBottom: 10 }}><ExtraPlayButton accent={t.accent} onGrant={async () => { await grantMatchExtra(); setStats(await loadMatch()); }} /></View>}
        {blocked ? (
          <Pressable onPress={onBuy} style={[s.btn, { backgroundColor: t.accent, marginBottom: 14 }]}>
            <Text style={s.btnText}>{blocked === 'taste' ? L('💎 Bu seviyenin tadımlığı bugün bitti · Pro ile aç') : L('💎 Bugünkü {0} eşleştirme bitti · Sınırsız için Pro', MATCH_FREE_PER_DAY)}</Text>
          </Pressable>
        ) : null}
        <DailyRow title={L('Günün eşleştirmesi')} sub={L('Herkese aynı kelimeler · +20 XP bonus')} done={!dailyOk} onPress={() => begin(true)} />
        <Collapsible title={L('🌍 Dil')} value={pairLabel(clueLang, find)}>
          <LangPair find={find} clue={clueLang} onFind={setFind} onClue={(l) => update({ clueLang: l })} accent={t.accent} />
        </Collapsible>
        <Collapsible title={L('📚 Seviye')} value={levelLabel(lv)}>
          <LevelPicker value={lv} onChange={setLv} pro={pro} accent={t.accent} />
        </Collapsible>
        <AdBanner pro={pro} />
      </>
    );
  }

  if (phase === 'end' && out) {
    const total = MATCH_ROUNDS * MATCH_PAIRS;
    return (
      <>
        <ScreenHeader emoji="🏁" title={L('Eşleştirme bitti!')} />
        <LinearGradient colors={[t.g1, t.g2]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.hero}>
          <Text style={s.stars}>{'⭐'.repeat(out.stars)}{'☆'.repeat(3 - out.stars)}</Text>
          <Text style={s.heroBig}>{L('{0} / {1} eşleşme', out.right, total)}</Text>
          <Text style={s.heroSub}>{out.mistakes === 0 && out.right === total ? L('Hatasız! 👑') : L('{0} yanlış · {1} puan', out.mistakes, out.score)}</Text>
          <Text style={s.xpPill}>{ch && !challenge!.firstPlay ? L('Tekrar oynadın · XP yok') : L('+{0} XP', out.xp)}</Text>
        </LinearGradient>
        {out.missed.length ? (
          <Card title={L('Yetişemediklerin')} hint={L('Dokun, sesli dinle')}>
            {out.missed.map((m, i) => (
              <Pressable key={i} onPress={() => speak(m.a, find)} style={s.learnRow}>
                <Text style={s.learnWord}>{m.a}</Text>
                <Text style={s.learnClue}>{m.c}  🔊</Text>
              </Pressable>
            ))}
          </Card>
        ) : null}
        <View style={{ gap: 10 }}>
          {ch ? <Pressable onPress={challenge!.onExit} style={[s.btn, { backgroundColor: t.accent }]}><Text style={s.btnText}>{L('⚔️ Meydana dön')}</Text></Pressable> : null}
          {!ch && !daily && !taste ? <Pressable onPress={gated(() => begin(false))} style={[s.btn, { backgroundColor: t.accent }]}><Text style={s.btnText}>{L('Yeni eşleştirme')}</Text></Pressable> : null}
          {!ch && taste ? <Pressable onPress={onBuy} style={[s.btn, { backgroundColor: t.accent }]}><Text style={s.btnText}>{L('💎 Bu seviyenin tamamını Pro ile aç')}</Text></Pressable> : null}
          {!ch && <Pressable onPress={gated(() => setPhase('menu'))} style={s.link}><Text style={s.linkText}>{L('Menüye dön')}</Text></Pressable>}
          <ProNudge pro={pro} onBuy={onBuy} />
        </View>
        <AdBanner pro={pro} />
      </>
    );
  }

  const round = rounds[r];
  if (!round) return null;
  const barColor = remain > 0.5 ? OK : remain > 0.25 ? '#fbbf24' : BAD;
  const tile = (pi: number, text: string, side: 'l' | 'r') => {
    const isDone = done[pi];
    const sel = side === 'l' ? selL === pi : selR === pi;
    const bad = flash && (side === 'l' ? flash.l === pi : flash.r === pi);
    return (
      <Pressable key={side + pi} onPress={() => (side === 'l' ? tapL(pi) : tapR(pi))} style={[s.tile, sel && s.tileSel, bad && s.tileBad, isDone && s.tileDone]}>
        <Text style={[s.tileText, side === 'l' && { fontWeight: '900', fontSize: 18 }, isDone && { color: '#064e3b' }]} numberOfLines={2} adjustsFontSizeToFit>{isDone ? '✓ ' : ''}{text}</Text>
      </Pressable>
    );
  };
  return (
    <>
      <View style={s.top}>
        <Pressable onPress={() => (ch ? challenge!.onExit() : setPhase('menu'))} hitSlop={12}><Text style={s.close}>✕</Text></Pressable>
        <Text style={s.roundText}>{L('Tur {0}/{1}', r + 1, rounds.length)}</Text>
        <Text style={[s.combo, combo < 2 && { opacity: 0.35 }]}>🔥 x{combo}</Text>
      </View>
      <View style={s.barBg}><View style={[s.barFill, { width: `${remain * 100}%`, backgroundColor: barColor }]} /></View>
      <View style={s.heads}>
        <Text style={s.colHead}>{flag(find)} {LANGS.find((x) => x.code === find)?.name}</Text>
        <Text style={s.colHead}>{flag(clueLang)} {LANGS.find((x) => x.code === clueLang)?.name}</Text>
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1, gap: 10 }}>{round.left.map((pi) => tile(pi, round.pairs[pi].a, 'l'))}</View>
        <View style={{ flex: 1, gap: 10 }}>{round.right.map((pi) => tile(pi, round.pairs[pi].c, 'r'))}</View>
      </View>
      <Text style={s.hint}>{L('Önce bir kelimeye, sonra anlamına dokun.')}</Text>
    </>
  );
}

const s = StyleSheet.create({
  hero: { borderRadius: 26, padding: 22, marginBottom: 14, alignItems: 'center' },
  heroBig: { color: '#fff', fontSize: 24, fontWeight: '800', textAlign: 'center' },
  heroSub: { color: 'rgba(255,255,255,0.92)', fontSize: 14, marginTop: 6, textAlign: 'center' },
  stars: { fontSize: 38, marginBottom: 6 },
  xpPill: { color: '#fff', fontWeight: '800', marginTop: 12, backgroundColor: 'rgba(0,0,0,0.28)', paddingHorizontal: 14, paddingVertical: 6, borderRadius: 14, overflow: 'hidden' },
  cHint: { color: C.muted, fontSize: 12, marginBottom: 10 },
  warn: { color: C.danger, textAlign: 'center', marginBottom: 10, fontWeight: '700' },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8, marginBottom: 10 },
  close: { color: C.muted, fontSize: 22, fontWeight: '700' },
  roundText: { color: '#fff', fontSize: 16, fontWeight: '800' },
  combo: { color: '#fbbf24', fontSize: 16, fontWeight: '900' },
  barBg: { height: 10, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.14)', overflow: 'hidden', marginBottom: 14 },
  barFill: { height: 10, borderRadius: 5 },
  heads: { flexDirection: 'row', gap: 10, marginBottom: 8 },
  colHead: { flex: 1, textAlign: 'center', color: C.muted, fontSize: 12, fontWeight: '800', letterSpacing: 0.5 },
  tile: { height: 66, borderRadius: 18, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8, backgroundColor: 'rgba(255,255,255,0.10)', borderWidth: 2, borderColor: 'rgba(255,255,255,0.2)' },
  tileSel: { backgroundColor: 'rgba(251,146,60,0.30)', borderColor: '#fb923c' },
  tileBad: { backgroundColor: 'rgba(248,113,113,0.40)', borderColor: BAD },
  tileDone: { backgroundColor: 'rgba(52,211,153,0.85)', borderColor: OK },
  tileText: { color: '#fff', fontSize: 15, fontWeight: '700', textAlign: 'center' },
  hint: { color: C.muted, fontSize: 12, textAlign: 'center', marginTop: 14 },
  learnRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.08)' },
  learnWord: { color: '#67e8f9', fontSize: 16, fontWeight: '800' },
  learnClue: { color: C.muted, fontSize: 14 },
  btn: { borderRadius: 18, paddingVertical: 15, alignItems: 'center', paddingHorizontal: 12 },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '800', textAlign: 'center' },
  link: { alignItems: 'center', paddingVertical: 8 },
  linkText: { color: C.muted, fontSize: 14, fontWeight: '700' },
});
