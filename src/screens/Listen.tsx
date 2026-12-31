import { clueFor } from '../storage';
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { C } from '../theme';
import { LANGS, Lang, Level, emojiPrefix } from '../words';
import { isFreeLevel } from '../entitlement';
import { Card, Chip, Row, ScreenHeader } from '../ui';
import { speak, stopSpeaking } from '../speech';
import { ScreenProps } from './types';
import { useDayUnlock } from '../dayUnlock';
import { Collapsible, GameHero, LevelPicker, levelLabel, pairLabel } from '../gameUi';
import { PLevel } from '../grades';
import { AdBanner, ExtraPlayButton, ProNudge, afterGame, noteGameDone } from '../ads';
import { recordQuiz } from '../progress';
import { Question, buildRound, endMessage, levelPool, loadQuiz, starsFor, updateWeak, ROUND_SIZE, TASTE_SIZE } from '../quiz';
import { LISTEN_FREE_PER_DAY, ListenStats, grantListenExtra, listenLeft, listenTasteUsed, loadListen, saveListen } from '../listen';
import { L, nativeLang } from '../i18n';

type Phase = 'menu' | 'play' | 'end';
const SLOW = 0.5;

/** Dinle ve bul: kelime sesli okunur (yazısı gizli), anlamı 4 şıktan seçilir. */
export function ListenGame({ st, t, pro, onBuy, onPlay }: ScreenProps & { onPlay?: (playing: boolean) => void }) {
  const [stats, setStats] = useState<ListenStats | null>(null);
  const [phase, setPhase] = useState<Phase>('menu');
  const [lv, setLv] = useState<PLevel | 'ALL'>('ALL');
  const native: Lang = st.langs.includes(nativeLang()) ? nativeLang() : st.langs[1] ?? nativeLang();
  const [find, setFind] = useState<Lang>(st.langs.find((l) => l !== native) ?? 'en');
  const [clue, setClue] = useState<Lang>(native);
  const clueLang: Lang = clue !== find ? clue : clueFor({ langs: st.langs }, find);
  const [qs, setQs] = useState<Question[]>([]);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [shown, setShown] = useState(false);
  const [correct, setCorrect] = useState(0);
  const [taste, setTaste] = useState<PLevel | undefined>();
  const [msg, setMsg] = useState('');
  const right = useRef<string[]>([]);
  const wrong = useRef<Question[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stopTimer = () => { if (timer.current) clearTimeout(timer.current); timer.current = null; };

  const un = useDayUnlock();
  const { pool, taste: isTaste } = levelPool(lv, pro || un.has(lv), find, clueLang);
  const left = stats ? listenLeft(stats, pro) : LISTEN_FREE_PER_DAY;
  const blocked = isTaste ? (stats && lv !== 'ALL' && listenTasteUsed(stats, lv) ? 'taste' : '') : !pro && left <= 0 ? 'limit' : '';

  useEffect(() => { loadListen().then(setStats); return () => { stopTimer(); stopSpeaking(); }; }, []);
  useEffect(() => { onPlay?.(phase === 'play'); return () => onPlay?.(false); }, [phase]);
  // Her yeni soruda kelime kendiliğinden okunur
  useEffect(() => { if (phase === 'play' && qs[i]) speak(qs[i].prompt, qs[i].from); }, [phase, i, qs]);

  const begin = async () => {
    if (blocked) return;
    const weak = new Set((await loadQuiz()).weak);
    const round = buildRound(pool, weak, find, clueLang, false, Math.random, isTaste ? TASTE_SIZE : ROUND_SIZE);
    if (round.length < TASTE_SIZE) { setMsg(L('Bu seçimde yeterli kelime çıkmadı. Başka seviye ya da dil dene.')); return; }
    setMsg(''); setTaste(isTaste && lv !== 'ALL' ? lv : undefined);
    right.current = []; wrong.current = [];
    setI(0); setPicked(null); setShown(false); setCorrect(0); setQs(round); setPhase('play');
  };

  const finish = (nCorrect: number) => {
    void noteGameDone(pro);
    setPhase('end');
    saveListen(nCorrect, taste).then(setStats);
    void updateWeak(wrong.current.map((q) => q.word.en), right.current).then(() => recordQuiz(nCorrect, qs.length, right.current));
  };
  const next = (nCorrect: number) => {
    stopTimer();
    if (i + 1 >= qs.length) return finish(nCorrect);
    setPicked(null); setShown(false); setI(i + 1);
  };
  const answer = (k: number) => {
    if (picked !== null) return;
    const q = qs[i];
    setPicked(k);
    if (k === q.answer) {
      const n = correct + 1;
      setCorrect(n); right.current.push(q.word.en);
      timer.current = setTimeout(() => next(n), 900);
    } else wrong.current.push(q);
  };
  const quit = () => { stopTimer(); stopSpeaking(); setPhase('menu'); };
  const gated = (fn: () => void) => () => { void afterGame(pro).then(fn); };

  if (phase === 'menu') {
    return (
      <>
        <GameHero
          colors={['#0ea5e9', '#6366f1']} emoji="🎧" title={L('Dinle ve bul')} subtitle={L('Kelimeyi dinle, anlamını seç. Sesini aç!')}
          cta={blocked ? L('Bugünlük bitti') : isTaste ? L('Tadımlık başla  ▶') : L('Başla  ▶')} ctaDisabled={!!blocked || !stats} onCta={() => void begin()}
          note={!pro && !isTaste ? L('Bugün {0} hak kaldı', left) : isTaste ? L('🔒 Bu seviyeden ücretsiz tadımlık') : undefined}
        />
        {msg ? <Text style={s.warn}>{msg}</Text> : null}
        {!pro && lv !== 'ALL' && !isFreeLevel(lv as Level) && !un.has(lv) && <View style={{ marginBottom: 10 }}><ExtraPlayButton accent={t.accent} label={L('▶️ Reklam izle, {0} seviyesini bugünlük aç', levelLabel(lv))} onGrant={() => un.grant(lv as Level)} /></View>}
        {blocked === 'limit' && <View style={{ marginBottom: 10 }}><ExtraPlayButton accent={t.accent} onGrant={async () => { await grantListenExtra(); setStats(await loadListen()); }} /></View>}
        {blocked ? (
          <Pressable onPress={onBuy} style={[s.btn, { backgroundColor: t.accent, marginBottom: 14 }]}>
            <Text style={s.btnText}>{blocked === 'taste' ? L('💎 Bu seviyenin tadımlığı bugün bitti · Pro ile aç') : L('💎 Sınırsız oynamak için Pro')}</Text>
          </Pressable>
        ) : null}
        <Collapsible title={L('🌍 Dil')} value={pairLabel(clueLang, find)}>
          <Text style={s.label}>{L('👂 Duyacağın dil')}</Text>
          <Row cols={3}>{LANGS.map((l) => <Chip key={l.code} accent={t.accent} on={find === l.code} onPress={() => setFind(l.code)} label={`${l.flag} ${l.name}`} />)}</Row>
          <Text style={s.label}>{L('💬 Şıkların dili')}</Text>
          <Row cols={3}>{LANGS.filter((l) => l.code !== find).map((l) => <Chip key={l.code} accent={t.accent} on={clueLang === l.code} onPress={() => setClue(l.code)} label={`${l.flag} ${l.name}`} />)}</Row>
        </Collapsible>
        <Collapsible title={L('📚 Seviye')} value={levelLabel(lv)}>
          <LevelPicker value={lv} onChange={setLv} pro={pro} accent={t.accent} />
        </Collapsible>
        <AdBanner pro={pro} />
      </>
    );
  }

  if (phase === 'end') {
    const stars = starsFor(correct, qs.length);
    return (
      <>
        <ScreenHeader emoji="🏁" title={L('Tur bitti')} />
        <LinearGradient colors={[t.g1, t.g2]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.hero}>
          <Text style={s.stars}>{[0, 1, 2].map((k) => (k < stars ? '⭐' : '☆')).join(' ')}</Text>
          <Text style={s.heroBig}>{correct} / {qs.length}</Text>
          <Text style={s.heroSub}>{endMessage(stars)}</Text>
        </LinearGradient>
        {wrong.current.length > 0 && (
          <Card title={L('Tekrar dinle')} hint={L('Dokun, sesli dinle')}>
            {wrong.current.map((q, k) => (
              <Pressable key={k} onPress={() => speak(q.prompt, q.from)} style={s.row}>
                <Text style={s.word}>{emojiPrefix(q.word, st.showEmoji)}{q.prompt}</Text>
                <Text style={[s.mean, { color: t.accent }]}>{q.options[q.answer]}  🔊</Text>
              </Pressable>
            ))}
          </Card>
        )}
        <View style={{ gap: 10 }}>
          {!taste && <Pressable onPress={gated(() => { if (listenLeft(stats!, pro) > 0) void begin(); else setPhase('menu'); })} style={[s.btn, { backgroundColor: t.accent }]}><Text style={s.btnText}>{L('Yeni tur')}</Text></Pressable>}
          {taste ? <Pressable onPress={onBuy} style={[s.btn, { backgroundColor: t.accent }]}><Text style={s.btnText}>{L('💎 Bu seviyenin tamamını Pro ile aç')}</Text></Pressable> : null}
          <Pressable onPress={gated(() => setPhase('menu'))} style={s.link}><Text style={s.linkText}>{L('Menüye dön')}</Text></Pressable>
          <ProNudge pro={pro} onBuy={onBuy} />
        </View>
        <AdBanner pro={pro} />
      </>
    );
  }

  const q = qs[i];
  const done = picked !== null;
  return (
    <>
      <View style={s.top}>
        <Pressable onPress={quit} hitSlop={12}><Text style={s.close}>✕</Text></Pressable>
        <View style={s.barBg}><View style={[s.barFill, { backgroundColor: t.accent, width: `${(i / qs.length) * 100}%` }]} /></View>
        <Text style={s.count}>{i + 1}/{qs.length}</Text>
      </View>
      <View style={s.card}>
        <Pressable onPress={() => speak(q.prompt, q.from)} style={[s.big, { backgroundColor: t.accent }]}><Text style={s.bigText}>🔊</Text></Pressable>
        <Pressable onPress={() => speak(q.prompt, q.from, SLOW)} style={s.slow}><Text style={s.slowText}>{L('🐢 Yavaş dinle')}</Text></Pressable>
        {done || shown
          ? <Text style={s.reveal}>{q.prompt}</Text>
          : <Pressable onPress={() => setShown(true)} hitSlop={10}><Text style={s.linkText}>{L('Duyamıyorum, yazıyı göster')}</Text></Pressable>}
      </View>
      <View style={{ gap: 10 }}>
        {q.options.map((o, k) => {
          const isAns = k === q.answer, isPick = k === picked;
          const bg = done ? (isAns ? 'rgba(52,211,153,0.28)' : isPick ? 'rgba(248,113,113,0.28)' : 'rgba(255,255,255,0.06)') : 'rgba(255,255,255,0.12)';
          const bd = done ? (isAns ? C.success : isPick ? C.danger : 'rgba(255,255,255,0.1)') : 'rgba(255,255,255,0.2)';
          return (
            <Pressable key={k} onPress={() => answer(k)} style={[s.opt, { backgroundColor: bg, borderColor: bd }]}>
              <Text style={s.optText}>{done && isAns ? '✓  ' : done && isPick ? '✗  ' : ''}{o}</Text>
            </Pressable>
          );
        })}
      </View>
      {done && picked !== q.answer && (
        <Pressable onPress={() => next(correct)} style={[s.btn, { backgroundColor: t.accent, marginTop: 14 }]}><Text style={s.btnText}>{L('Devam  →')}</Text></Pressable>
      )}
    </>
  );
}

const s = StyleSheet.create({
  label: { color: C.muted, fontSize: 12, fontWeight: '800', marginTop: 10, marginBottom: 8 },
  warn: { color: C.warn, textAlign: 'center', marginBottom: 10, fontSize: 13 },
  hero: { borderRadius: 26, padding: 22, marginBottom: 14, alignItems: 'center' },
  stars: { fontSize: 36, marginBottom: 6 },
  heroBig: { color: '#fff', fontSize: 26, fontWeight: '800' },
  heroSub: { color: 'rgba(255,255,255,0.92)', fontSize: 14, marginTop: 6, textAlign: 'center' },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.08)' },
  word: { color: '#fff', fontSize: 15, fontWeight: '800', flex: 1 },
  mean: { fontSize: 15, fontWeight: '700', flex: 1, textAlign: 'right' },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 8, marginBottom: 14 },
  close: { color: C.muted, fontSize: 22, fontWeight: '700' },
  barBg: { flex: 1, height: 10, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.14)', overflow: 'hidden' },
  barFill: { height: 10, borderRadius: 5 },
  count: { color: C.muted, fontSize: 13, fontWeight: '700', width: 38, textAlign: 'right' },
  card: { backgroundColor: C.card, borderRadius: 26, borderWidth: 1, borderColor: C.cardBorder, padding: 20, alignItems: 'center', marginBottom: 16, gap: 12 },
  big: { width: 108, height: 108, borderRadius: 54, alignItems: 'center', justifyContent: 'center' },
  bigText: { fontSize: 50 },
  slow: { backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: 16, paddingHorizontal: 18, paddingVertical: 9 },
  slowText: { color: '#fff', fontWeight: '800', fontSize: 14 },
  reveal: { color: '#fff', fontSize: 26, fontWeight: '800', textAlign: 'center' },
  opt: { borderRadius: 18, borderWidth: 1.5, paddingVertical: 15, paddingHorizontal: 16 },
  optText: { color: '#fff', fontSize: 18, fontWeight: '700', textAlign: 'center' },
  btn: { borderRadius: 18, paddingVertical: 15, alignItems: 'center' },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '800' },
  link: { alignItems: 'center', paddingVertical: 8 },
  linkText: { color: C.muted, fontSize: 14, fontWeight: '700' },
});
