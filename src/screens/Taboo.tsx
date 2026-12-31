import React, { useEffect, useRef, useState } from 'react';
import { Animated, AppState, Pressable, StyleSheet, Text, TextInput, Vibration, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { C } from '../theme';
import { Card, Chip, Row, ScreenHeader } from '../ui';
import { ScreenProps } from './types';
import { GameHero } from '../gameUi';
import { AdBanner, ExtraPlayButton, ProNudge, afterGame, noteGameDone } from '../ads';
import { playSfx, startMusic, stopMusic } from '../sfx';
import { CARDS, Mark, PASS_LIMIT, TLang, TabooStats, cardOf, grantTabooExtra, loadTaboo, loadTabooMusic, saveTabooMusic, seenCard, shuffledDeck, startTabooMatch, tabooLeft, turnScore } from '../taboo';
import { L, lz, nativeLang } from '../i18n';

type Phase = 'menu' | 'ready' | 'count' | 'play' | 'turn' | 'end';
const TEAM_COLORS: [string, string][] = [['#2563eb', '#06b6d4'], ['#db2777', '#f97316']];
const FLAG: Record<TLang, string> = lz({ tr: '🇹🇷 Türkçe', en: '🇬🇧 İngilizce' });

export function TabooGame({ st, t, pro, onBuy, onPlay }: ScreenProps & { onPlay?: (playing: boolean) => void }) {
  const [stats, setStats] = useState<TabooStats | null>(null);
  const [phase, setPhase] = useState<Phase>('menu');
  const [wordLang, setWordLang] = useState<TLang>('en');
  const [banLang, setBanLang] = useState<TLang>(nativeLang() === 'tr' ? 'tr' : 'en');
  const [secs, setSecs] = useState(60);
  const [turns, setTurns] = useState(3);
  const [names, setNames] = useState([L('Takım 1'), L('Takım 2')]);
  const [turn, setTurn] = useState(0);            // 0 .. turns*2-1
  const [scores, setScores] = useState([0, 0]);
  const [marks, setMarks] = useState<{ i: number; m: Mark }[]>([]);
  const [pos, setPos] = useState(0);
  const [remain, setRemain] = useState(secs);
  const [paused, setPaused] = useState(false);
  const deck = useRef<number[]>([]);
  const deadline = useRef(0);
  const lastTick = useRef(0);
  const lastTap = useRef(0);
  const markRef = useRef<{ i: number; m: Mark }[]>([]);

  const [music, setMusic] = useState(true);
  const [count, setCount] = useState(3);
  const pop = useRef(new Animated.Value(1)).current;

  useEffect(() => { loadTaboo().then(setStats); loadTabooMusic().then(setMusic); }, []);
  // Hafif arka fon müziği: geri sayım ve tur boyunca çalar, duraklatınca susar
  const playing = (phase === 'count' || phase === 'play') && !paused;
  useEffect(() => {
    if (playing && music) void startMusic(); else stopMusic();
    return () => { stopMusic(); };
  }, [playing, music]);
  const toggleMusic = () => { void saveTabooMusic(!music); setMusic(!music); };
  // 3 · 2 · 1 · Başla!
  useEffect(() => {
    if (phase !== 'count') return;
    pop.setValue(0);
    Animated.spring(pop, { toValue: 1, friction: 4, tension: 80, useNativeDriver: true }).start();
    void playSfx(count > 0 ? 'tick' : 'ding', st.sfx);
    const h = setTimeout(() => { if (count > 0) setCount(count - 1); else startTurn(); }, count > 0 ? 900 : 600);
    return () => clearTimeout(h);
  }, [phase, count]);
  useEffect(() => { onPlay?.(phase !== 'menu'); return () => onPlay?.(false); }, [phase]);

  // Arka plana geçince tur duraklar, geri sayım iptal olur
  useEffect(() => {
    const sub = AppState.addEventListener('change', (a) => {
      if (a !== 'background') return;
      if (phase === 'play') setPaused(true);
      else if (phase === 'count') setPhase('ready');
    });
    return () => sub.remove();
  }, [phase]);

  const team = turn % 2;
  const name = (i: number) => names[i].trim() || L('Takım {0}', i + 1);
  const left = stats ? tabooLeft(stats, pro) : 0;
  const passLeft = PASS_LIMIT - marks.filter((x) => x.m === 'pass').length;
  const card = () => cardOf(CARDS[deck.current[pos % deck.current.length]], wordLang, banLang);

  // Oynanırken ekrana gelen her kart "görüldü" sayılır
  useEffect(() => { if (phase === 'play' && deck.current.length) seenCard(deck.current[pos % deck.current.length]); }, [phase, pos]);

  const startMatch = async () => {
    if (!stats || left <= 0) return;
    if (!pro) setStats(await startTabooMatch());
    deck.current = shuffledDeck(); setPos(0); setScores([0, 0]); setTurn(0); setPhase('ready');
  };
  const countDown = () => { markRef.current = []; setMarks([]); setPaused(false); setCount(3); setPhase('count'); };
  const startTurn = () => {
    markRef.current = []; setMarks([]); setPaused(false); setRemain(secs);
    deadline.current = Date.now() + secs * 1000; lastTick.current = 0; setPhase('play');
  };
  const endTurn = () => {
    setPos((p) => p + 1); // süre bittiğinde ekrandaki kart bir daha gelmesin
    void playSfx('buzz', st.sfx); Vibration.vibrate(300);
    setPhase('turn');
  };
  useEffect(() => {
    if (phase !== 'play' || paused) return;
    const h = setInterval(() => {
      const r = Math.max(0, Math.ceil((deadline.current - Date.now()) / 1000));
      setRemain(r);
      if (r <= 0) { clearInterval(h); endTurn(); }
      else if (r <= 5 && r !== lastTick.current) { lastTick.current = r; void playSfx('tick', st.sfx); }
    }, 150);
    return () => clearInterval(h);
  }, [phase, paused]);

  const mark = (m: Mark) => {
    const now = Date.now();
    if (now - lastTap.current < 350 || (m === 'pass' && passLeft <= 0)) return; // yanlışlıkla çift dokunma
    lastTap.current = now;
    markRef.current = [...markRef.current, { i: deck.current[pos % deck.current.length], m }];
    setMarks(markRef.current);
    if (m === 'ok') void playSfx('ding', st.sfx);
    if (m === 'ban') { void playSfx('buzz', st.sfx); Vibration.vibrate(80); }
    setPos(pos + 1);
  };
  const pause = () => {
    if (paused) deadline.current = Date.now() + remain * 1000;
    setPaused(!paused);
  };
  // Yanlış basıldıysa tur sonunda dokunarak düzeltilir
  const cycle = (k: number) => setMarks(marks.map((x, j) => (j !== k ? x : { ...x, m: x.m === 'ok' ? 'ban' : x.m === 'ban' ? 'pass' : 'ok' })));
  const confirmTurn = () => {
    const next = scores.slice(); next[team] += turnScore(marks.map((x) => x.m)); setScores(next);
    if (turn + 1 >= turns * 2) { void noteGameDone(pro); void playSfx('win', st.sfx); setPhase('end'); }
    else { setTurn(turn + 1); setPhase('ready'); }
  };
  const toMenu = () => setPhase('menu');
  const gated = (fn: () => void) => () => { void afterGame(pro).then(fn); };

  const scoreBoard = (
    <View style={s.board}>
      {[0, 1].map((i) => (
        <LinearGradient key={i} colors={TEAM_COLORS[i]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.score}>
          <Text style={s.scoreName} numberOfLines={1}>{name(i)}</Text>
          <Text style={s.scoreNum}>{scores[i]}</Text>
        </LinearGradient>
      ))}
    </View>
  );

  if (phase === 'menu') {
    return (
      <>
        <GameHero colors={['#7c3aed', '#db2777']} emoji="🤫" title={L('Yasak Kelime')} subtitle={L('Yasak sözleri söylemeden anlat, takımın bilsin!')}
          cta={left > 0 || !stats ? L('Oyunu başlat  ▶') : L('Bugünlük bitti')} ctaDisabled={!stats || left <= 0} onCta={() => void startMatch()}
          note={!pro && stats ? L('Bugün {0} maç hakkın var', left) : L('{0} kart', CARDS.length)} />
        {!pro && stats && left <= 0 ? (
          <View style={{ marginBottom: 14, gap: 10 }}>
            <ExtraPlayButton accent={t.accent} onGrant={async () => setStats(await grantTabooExtra())} />
            <Pressable onPress={onBuy} style={[s.btn, { backgroundColor: t.accent }]}><Text style={s.btnText}>{L('💎 Sınırsız oynamak için Pro')}</Text></Pressable>
          </View>
        ) : null}
        {nativeLang() === 'tr' && (
          <Card title={L('Dil')} hint={L('İstediğin gibi karıştır.')}>
            <Text style={s.label}>{L('Kelime hangi dilde olsun?')}</Text>
            <Row cols={2}>{(['tr', 'en'] as const).map((l) => <Chip key={l} accent={t.accent} on={wordLang === l} onPress={() => setWordLang(l)} label={FLAG[l]} />)}</Row>
            <Text style={s.label}>{L('Yasak sözler hangi dilde olsun?')}</Text>
            <Row cols={2}>{(['tr', 'en'] as const).map((l) => <Chip key={l} accent={t.accent} on={banLang === l} onPress={() => setBanLang(l)} label={FLAG[l]} />)}</Row>
          </Card>
        )}
        <Card title={L('Takımlar')}>
          {[0, 1].map((i) => (
            <TextInput key={i} value={names[i]} maxLength={16} onChangeText={(v) => setNames(names.map((n, j) => (j === i ? v : n)))}
              placeholder={L('Takım {0}', i + 1)} placeholderTextColor={C.muted} style={[s.input, { borderColor: TEAM_COLORS[i][0] }]} />
          ))}
        </Card>
        <Card title={L('Süre ve tur')}>
          <Text style={s.label}>{L('Her tur kaç saniye?')}</Text>
          <Row cols={3}>{[30, 60, 90].map((n) => <Chip key={n} accent={t.accent} on={secs === n} onPress={() => setSecs(n)} label={L('{0} sn', n)} />)}</Row>
          <Text style={s.label}>{L('Her takım kaç tur oynasın?')}</Text>
          <Row cols={3}>{[2, 3, 5].map((n) => <Chip key={n} accent={t.accent} on={turns === n} onPress={() => setTurns(n)} label={L('{0} tur', n)} />)}</Row>
        </Card>
        <Card title={L('Nasıl oynanır?')} icon="help-circle">
          <Text style={s.tip}>{L('• Telefonu anlatan kişi tutar. Takım arkadaşları ekranı görmez.')}</Text>
          <Text style={s.tip}>{L('• Rakip takımdan biri yasak sözleri takip eder.')}</Text>
          <Text style={s.tip}>{L('• Bildi: +1 puan · Yasak söz: −1 puan · Pas: en fazla {0}.', PASS_LIMIT)}</Text>
        </Card>
        <AdBanner pro={pro} />
      </>
    );
  }

  if (phase === 'ready') {
    return (
      <>
        {scoreBoard}
        <LinearGradient colors={TEAM_COLORS[team]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.ready}>
          <Text style={s.readyEmoji}>📱</Text>
          <Text style={s.readyTitle}>{L('Sıra: {0}', name(team))}</Text>
          <Text style={s.readySub}>{L('Anlatacak kişi telefonu alsın.\nTur {0}/{1} · {2} saniye', Math.floor(turn / 2) + 1, turns, secs)}</Text>
          <Pressable onPress={countDown} style={s.white}><Text style={[s.whiteText, { color: TEAM_COLORS[team][0] }]}>{L('Hazırım  ▶')}</Text></Pressable>
        </LinearGradient>
        <Pressable onPress={toggleMusic} style={s.link}><Text style={s.linkText}>{music ? L('🎵 Müzik açık') : L('🔇 Müzik kapalı')}</Text></Pressable>
        <Pressable onPress={toMenu} style={s.link}><Text style={s.linkText}>{L('Oyundan çık')}</Text></Pressable>
      </>
    );
  }

  if (phase === 'count') {
    return (
      <LinearGradient colors={TEAM_COLORS[team]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[s.ready, s.countBox]}>
        <Text style={s.readyTitle}>{name(team)}</Text>
        <Animated.Text style={[count > 0 ? s.countNum : s.countGo, { opacity: pop, transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }) }] }]}>{count > 0 ? count : L('Başla!')}</Animated.Text>
        <Text style={s.readySub}>{L('Hazır ol…')}</Text>
      </LinearGradient>
    );
  }

  if (phase === 'play') {
    const c = card();
    return (
      <>
        <View style={s.top}>
          <Text style={s.teamName} numberOfLines={1}>{L('{0} · {1} puan', name(team), turnScore(marks.map((x) => x.m)))}</Text>
          <Text style={[s.time, remain <= 5 && { color: C.danger }]}>⏱ {remain}</Text>
        </View>
        <View style={s.barBg}><View style={[s.barFill, { width: `${(remain / secs) * 100}%`, backgroundColor: remain <= 5 ? C.danger : TEAM_COLORS[team][0] }]} /></View>
        {paused ? (
          <View style={[s.taboo, s.pausedBox]}><Text style={s.readyEmoji}>⏸</Text><Text style={s.readyTitle}>{L('Duraklatıldı')}</Text></View>
        ) : (
          <View style={s.taboo}>
            <LinearGradient colors={TEAM_COLORS[team]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.wordBox}>
              <Text style={s.word} numberOfLines={2} adjustsFontSizeToFit>{c.word}</Text>
            </LinearGradient>
            {c.banned.map((b) => <Text key={b} style={s.banned}>{b}</Text>)}
          </View>
        )}
        <View style={s.actions}>
          <Pressable disabled={paused} onPress={() => mark('ban')} style={[s.act, { backgroundColor: '#dc2626' }, paused && s.off]}><Text style={s.actIcon}>✗</Text><Text style={s.actText}>{L('Yasak')}</Text></Pressable>
          <Pressable disabled={paused || passLeft <= 0} onPress={() => mark('pass')} style={[s.act, { backgroundColor: '#d97706' }, (paused || passLeft <= 0) && s.off]}><Text style={s.actIcon}>↷</Text><Text style={s.actText}>{L('Pas ({0})', passLeft)}</Text></Pressable>
          <Pressable disabled={paused} onPress={() => mark('ok')} style={[s.act, { backgroundColor: '#16a34a' }, paused && s.off]}><Text style={s.actIcon}>✓</Text><Text style={s.actText}>{L('Bildi')}</Text></Pressable>
        </View>
        <Pressable onPress={pause} style={s.link}><Text style={s.linkText}>{paused ? L('▶ Devam et') : L('⏸ Duraklat')}</Text></Pressable>
        {paused ? <Pressable onPress={toMenu} style={s.link}><Text style={s.linkText}>{L('Oyundan çık')}</Text></Pressable> : null}
      </>
    );
  }

  if (phase === 'turn') {
    const n = turnScore(marks.map((x) => x.m));
    return (
      <>
        <ScreenHeader emoji="⏰" title={L('Süre bitti!')} subtitle={L('{0}: {1}{2} puan', name(team), n > 0 ? '+' : '', n)} />
        <Card title={L('Bu turun kartları')} hint={L('Yanlış bastıysan üstüne dokunup düzelt.')}>
          {marks.length === 0 ? <Text style={s.tip}>{L('Bu turda kart işaretlenmedi.')}</Text> : null}
          {marks.map((x, k) => (
            <Pressable key={k} onPress={() => cycle(k)} style={s.row}>
              <Text style={s.rowWord}>{cardOf(CARDS[x.i], wordLang, banLang).word}</Text>
              <Text style={[s.rowMark, { color: x.m === 'ok' ? C.success : x.m === 'ban' ? C.danger : C.warn }]}>{x.m === 'ok' ? L('✓ Bildi') : x.m === 'ban' ? L('✗ Yasak') : L('↷ Pas')}</Text>
            </Pressable>
          ))}
        </Card>
        <Pressable onPress={confirmTurn} style={[s.btn, { backgroundColor: t.accent }]}><Text style={s.btnText}>{L('Tamam, devam  →')}</Text></Pressable>
      </>
    );
  }

  const winner = scores[0] === scores[1] ? -1 : scores[0] > scores[1] ? 0 : 1;
  return (
    <>
      <LinearGradient colors={winner < 0 ? ['#7c3aed', '#db2777'] : TEAM_COLORS[winner]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.ready}>
        <Text style={s.readyEmoji}>{winner < 0 ? '🤝' : '🏆'}</Text>
        <Text style={s.readyTitle}>{winner < 0 ? L('Berabere!') : L('{0} kazandı!', name(winner))}</Text>
      </LinearGradient>
      {scoreBoard}
      <View style={{ gap: 10 }}>
        <Pressable onPress={gated(() => { setPhase('menu'); })} style={[s.btn, { backgroundColor: t.accent }]}><Text style={s.btnText}>{L('Yeni oyun')}</Text></Pressable>
        <ProNudge pro={pro} onBuy={onBuy} />
      </View>
      <AdBanner pro={pro} />
    </>
  );
}

const s = StyleSheet.create({
  label: { color: C.muted, fontSize: 12, fontWeight: '800', marginTop: 10, marginBottom: 8 },
  input: { color: '#fff', fontSize: 16, fontWeight: '800', borderWidth: 2, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10, marginTop: 8, backgroundColor: 'rgba(255,255,255,0.06)' },
  tip: { color: C.muted, fontSize: 13.5, lineHeight: 21 },
  btn: { borderRadius: 18, paddingVertical: 15, alignItems: 'center' },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '800' },
  link: { alignItems: 'center', paddingVertical: 10 },
  linkText: { color: C.muted, fontSize: 14, fontWeight: '700' },
  board: { flexDirection: 'row', gap: 10, marginTop: 8, marginBottom: 12 },
  score: { flex: 1, borderRadius: 20, paddingVertical: 12, alignItems: 'center' },
  scoreName: { color: '#fff', fontSize: 13, fontWeight: '800', paddingHorizontal: 8 },
  scoreNum: { color: '#fff', fontSize: 32, fontWeight: '900' },
  ready: { borderRadius: 30, padding: 28, alignItems: 'center', marginTop: 8, marginBottom: 10 },
  readyEmoji: { fontSize: 56 },
  readyTitle: { color: '#fff', fontSize: 26, fontWeight: '900', marginTop: 8, textAlign: 'center' },
  readySub: { color: 'rgba(255,255,255,0.92)', fontSize: 15, marginTop: 8, textAlign: 'center', lineHeight: 22 },
  white: { backgroundColor: '#fff', borderRadius: 22, paddingHorizontal: 44, paddingVertical: 16, marginTop: 20 },
  whiteText: { fontSize: 19, fontWeight: '900' },
  countBox: { minHeight: 420, justifyContent: 'center' },
  countNum: { color: '#fff', fontSize: 150, fontWeight: '900', marginVertical: 10 },
  countGo: { color: '#fff', fontSize: 68, fontWeight: '900', marginVertical: 50 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8, marginBottom: 8, gap: 10 },
  teamName: { color: '#fff', fontSize: 16, fontWeight: '800', flex: 1 },
  time: { color: '#fff', fontSize: 24, fontWeight: '900' },
  barBg: { height: 10, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.14)', overflow: 'hidden', marginBottom: 14 },
  barFill: { height: 10, borderRadius: 5 },
  taboo: { backgroundColor: C.card, borderRadius: 28, borderWidth: 1, borderColor: C.cardBorder, overflow: 'hidden', paddingBottom: 12, minHeight: 300 },
  pausedBox: { alignItems: 'center', justifyContent: 'center' },
  wordBox: { paddingVertical: 24, paddingHorizontal: 16, alignItems: 'center', marginBottom: 8 },
  word: { color: '#fff', fontSize: 38, fontWeight: '900', textAlign: 'center' },
  banned: { color: '#fecaca', fontSize: 22, fontWeight: '700', textAlign: 'center', paddingVertical: 7 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 14 },
  act: { flex: 1, borderRadius: 20, paddingVertical: 14, alignItems: 'center' },
  off: { opacity: 0.4 },
  actIcon: { color: '#fff', fontSize: 26, fontWeight: '900' },
  actText: { color: '#fff', fontSize: 15, fontWeight: '800' },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.08)' },
  rowWord: { color: '#fff', fontSize: 16, fontWeight: '800' },
  rowMark: { fontSize: 14, fontWeight: '800' },
});
