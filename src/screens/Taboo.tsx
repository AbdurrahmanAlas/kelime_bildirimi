import React, { useEffect, useRef, useState } from 'react';
import { Animated, AppState, Pressable, StyleSheet, Text, TextInput, Vibration, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { C } from '../theme';
import { Card, Chip, Row, ScreenHeader } from '../ui';
import { ScreenProps } from './types';
import { GameHero } from '../gameUi';
import { AdBanner, ExtraPlayButton, ProNudge, afterGame, noteGameDone } from '../ads';
import { playSfx, startMusic, stopMusic } from '../sfx';
import { CARDS, Diff, Mark, PASS_LIMIT, cardCount, TLang, TabooStats, cardOf, grantTabooExtra, loadTaboo, loadTabooMusic, saveTabooMusic, seenCard, shuffledDeck, startTabooMatch, tabooLeft, turnScore } from '../taboo';
import { L, lz, nativeLang } from '../i18n';

type Phase = 'menu' | 'ready' | 'count' | 'play' | 'turn' | 'end';
const TEAM_COLORS: [string, string][] = [['#2563eb', '#06b6d4'], ['#db2777', '#f97316']];
const FLAG: Record<TLang, string> = lz({ tr: '🇹🇷 Türkçe', en: '🇬🇧 İngilizce' });

/** Ayar satırı: solda adı, sağda − değer + */
function Stepper<T extends number>({ label, values, value, show, onChange }: { label: string; values: T[]; value: T; show: (v: T) => string; onChange: (v: T) => void }) {
  const i = values.indexOf(value);
  const btn = (to: number, icon: 'remove' | 'add') => {
    const off = to < 0 || to >= values.length;
    return (
      <Pressable disabled={off} onPress={() => onChange(values[to])} hitSlop={8} style={[s.stepBtn, off && s.off]}>
        <Ionicons name={icon} size={20} color="#fff" />
      </Pressable>
    );
  };
  return (
    <View style={s.stepRow}>
      <Text style={s.stepLabel}>{label}</Text>
      {btn(i - 1, 'remove')}
      <Text style={s.stepValue}>{show(value)}</Text>
      {btn(i + 1, 'add')}
    </View>
  );
}

const DIFFS: { id: Diff | 0; label: string; color: string; icon: keyof typeof Ionicons.glyphMap }[] = lz([
  { id: 1, label: 'Kolay', color: '#22c55e', icon: 'leaf' },
  { id: 2, label: 'Orta', color: '#f59e0b', icon: 'flame' },
  { id: 3, label: 'Zor', color: '#ef4444', icon: 'skull' },
  { id: 0, label: 'Karışık', color: '#8b5cf6', icon: 'shuffle' },
]);

/** Kart yazıları büyük harfle (Türkçede i → İ). */
const upper = (x: string, l: TLang) => (l === 'tr' ? x.replace(/i/g, 'İ').replace(/ı/g, 'I') : x).toUpperCase();

export function TabooGame({ st, t, pro, onBuy, onPlay }: ScreenProps & { onPlay?: (playing: boolean) => void }) {
  const [stats, setStats] = useState<TabooStats | null>(null);
  const [phase, setPhase] = useState<Phase>('menu');
  const [wordLang, setWordLang] = useState<TLang>('en');
  const [banLang, setBanLang] = useState<TLang>(nativeLang() === 'tr' ? 'tr' : 'en');
  const [secs, setSecs] = useState(60);
  const [turns, setTurns] = useState(3);
  const [diff, setDiff] = useState<Diff | 0>(0);
  const [passes, setPasses] = useState(PASS_LIMIT);
  const [penalty, setPenalty] = useState(1);
  const [alarm, setAlarm] = useState(false);
  const alarmTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(alarmTimer.current), []);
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
  const passLeft = passes - marks.filter((x) => x.m === 'pass').length;
  const card = () => cardOf(CARDS[deck.current[pos % deck.current.length]], wordLang, banLang);

  // Oynanırken ekrana gelen her kart "görüldü" sayılır
  useEffect(() => { if (phase === 'play' && deck.current.length) seenCard(deck.current[pos % deck.current.length]); }, [phase, pos]);

  const startMatch = async () => {
    if (!stats || left <= 0) return;
    if (!pro) setStats(await startTabooMatch());
    deck.current = shuffledDeck(diff); setPos(0); setScores([0, 0]); setTurn(0); setPhase('ready');
  };
  const countDown = () => { markRef.current = []; setMarks([]); setPaused(false); setCount(3); setPhase('count'); };
  const startTurn = () => {
    markRef.current = []; setMarks([]); setPaused(false); setAlarm(false); setRemain(secs);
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
    if (m === 'ban') {
      // "Yasak yedin": zil, titreşim ve ekranda kırmızı uyarı
      void playSfx('buzz', st.sfx, 1); Vibration.vibrate([0, 250, 100, 250]);
      setAlarm(true); clearTimeout(alarmTimer.current); alarmTimer.current = setTimeout(() => setAlarm(false), 900);
    }
    setPos(pos + 1);
  };
  const pause = () => {
    if (paused) deadline.current = Date.now() + remain * 1000;
    setPaused(!paused);
  };
  // Yanlış basıldıysa tur sonunda dokunarak düzeltilir
  const cycle = (k: number) => setMarks(marks.map((x, j) => (j !== k ? x : { ...x, m: x.m === 'ok' ? 'ban' : x.m === 'ban' ? 'pass' : 'ok' })));
  const confirmTurn = () => {
    const next = scores.slice(); next[team] += turnScore(marks.map((x) => x.m), penalty); setScores(next);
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
          note={!pro && stats ? L('Bugün {0} maç hakkın var', left) : L('{0} kart', cardCount(diff))} />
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
        <Card title={L('Zorluk')} hint={L('{0} kart', cardCount(diff))}>
          <View style={s.diffRow}>
            {DIFFS.map((d) => {
              const on = diff === d.id;
              return (
                <Pressable key={d.id} onPress={() => setDiff(d.id)} style={[s.diff, on && { backgroundColor: d.color, borderColor: d.color }]}>
                  <Ionicons name={d.icon} size={20} color={on ? '#fff' : d.color} />
                  <Text style={s.diffText} numberOfLines={1}>{d.label}</Text>
                </Pressable>
              );
            })}
          </View>
        </Card>
        <Card title={L('Oyun ayarları')}>
          <Stepper label={L('Tur süresi')} values={[30, 60, 90, 120, 150, 180, 240, 300, 420, 600]} value={secs} show={(n) => (n > 180 ? L('{0} dk', n / 60) : L('{0} sn', n))} onChange={setSecs} />
          <Stepper label={L('Takım başına tur')} values={[1, 2, 3, 5, 7, 10]} value={turns} show={String} onChange={setTurns} />
          <Stepper label={L('Pas hakkı')} values={[0, 3, 5, 999]} value={passes} show={(n) => (n === 999 ? '∞' : String(n))} onChange={setPasses} />
          <Stepper label={L('Yasak cezası')} values={[1, 2, 3]} value={penalty} show={(n) => `−${n}`} onChange={setPenalty} />
        </Card>
        <Card title={L('Nasıl oynanır?')} icon="help-circle">
          <Text style={s.tip}>{L('• Telefonu anlatan kişi tutar. Takım arkadaşları ekranı görmez.')}</Text>
          <Text style={s.tip}>{L('• Rakip takımdan biri yasak sözleri takip eder.')}</Text>
          <Text style={s.tip}>{L('• Bildi: +1 puan · Yasak sözü söyleyen ceza yer: zil çalar, puan gider.')}</Text>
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
    const low = remain <= 5;
    return (
      <>
        <View style={s.top}>
          <View style={{ flex: 1 }}>
            <Text style={s.teamName} numberOfLines={1}>{name(team)}</Text>
            <Text style={s.teamScore}>{L('{0} puan', turnScore(marks.map((x) => x.m), penalty))}</Text>
          </View>
          <View style={[s.clock, { borderColor: low ? C.danger : TEAM_COLORS[team][1] }]}>
            <Text style={[s.time, low && { color: C.danger }]}>{remain}</Text>
          </View>
          <Pressable onPress={pause} style={s.round}><Ionicons name={paused ? 'play' : 'pause'} size={22} color="#fff" /></Pressable>
        </View>
        <View style={s.barBg}><View style={[s.barFill, { width: `${(remain / secs) * 100}%`, backgroundColor: low ? C.danger : TEAM_COLORS[team][1] }]} /></View>
        {paused ? (
          <View style={[s.taboo, s.pausedBox]}><Ionicons name="pause-circle" size={64} color="#9ca3af" /><Text style={s.pausedText}>{L('Duraklatıldı')}</Text></View>
        ) : (
          <View style={s.taboo}>
            <LinearGradient colors={TEAM_COLORS[team]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.wordBox}>
              <Text style={s.word} numberOfLines={2} adjustsFontSizeToFit>{upper(c.word, wordLang)}</Text>
            </LinearGradient>
            <View style={s.banList}>
              {c.banned.map((b, k) => <Text key={b} style={[s.banned, k > 0 && s.sep]} numberOfLines={1} adjustsFontSizeToFit>{upper(b, banLang)}</Text>)}
            </View>
          </View>
        )}
        {alarm ? (
          <View pointerEvents="none" style={s.alarm}><Ionicons name="warning" size={72} color="#fff" /><Text style={s.alarmText}>{L('YASAK!')}</Text><Text style={s.alarmSub}>{L('−{0} puan', penalty)}</Text></View>
        ) : null}
        <View style={s.actions}>
          {([
            ['ban', 'close', L('YASAK!'), '#dc2626', paused],
            ['pass', 'play-skip-forward', L('Pas ({0})', passes === 999 ? '∞' : passLeft), '#d97706', paused || passLeft <= 0],
            ['ok', 'checkmark', L('Bildi'), '#16a34a', paused],
          ] as const).map(([m, icon, label, color, off]) => (
            <Pressable key={m} disabled={off} onPress={() => mark(m)} style={({ pressed }) => [s.act, off && s.off, pressed && s.pressed]}>
              <View style={[s.actCircle, { backgroundColor: color }]}><Ionicons name={icon} size={34} color="#fff" /></View>
              <Text style={s.actText}>{label}</Text>
            </Pressable>
          ))}
        </View>
        {paused ? <Pressable onPress={toMenu} style={s.link}><Text style={s.linkText}>{L('Oyundan çık')}</Text></Pressable> : null}
      </>
    );
  }

  if (phase === 'turn') {
    const n = turnScore(marks.map((x) => x.m), penalty);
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
  top: { flexDirection: 'row', alignItems: 'center', marginTop: 8, marginBottom: 10, gap: 12 },
  teamName: { color: C.muted, fontSize: 13, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 1 },
  teamScore: { color: '#fff', fontSize: 24, fontWeight: '900' },
  clock: { width: 66, height: 66, borderRadius: 33, borderWidth: 4, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.28)' },
  time: { color: '#fff', fontSize: 24, fontWeight: '900', fontVariant: ['tabular-nums'] },
  round: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.12)' },
  barBg: { height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.14)', overflow: 'hidden', marginBottom: 14 },
  barFill: { height: 6, borderRadius: 3 },
  taboo: { backgroundColor: '#fff', borderRadius: 24, overflow: 'hidden', minHeight: 330, elevation: 8, shadowColor: '#000', shadowOpacity: 0.35, shadowRadius: 18, shadowOffset: { width: 0, height: 10 } },
  pausedBox: { alignItems: 'center', justifyContent: 'center' },
  pausedText: { color: '#4b5563', fontSize: 20, fontWeight: '900', marginTop: 8 },
  wordBox: { paddingVertical: 20, paddingHorizontal: 16, alignItems: 'center', minHeight: 92, justifyContent: 'center' },
  word: { color: '#fff', fontSize: 34, fontWeight: '900', textAlign: 'center', letterSpacing: 1.5 },
  banList: { paddingHorizontal: 26, paddingVertical: 8 },
  banned: { color: '#1f2937', fontSize: 20, fontWeight: '800', textAlign: 'center', paddingVertical: 11, letterSpacing: 0.8 },
  sep: { borderTopWidth: 1, borderTopColor: '#e5e7eb' },
  alarm: { position: 'absolute', left: 0, right: 0, top: 96, height: 330, borderRadius: 24, backgroundColor: 'rgba(220,38,38,0.97)', alignItems: 'center', justifyContent: 'center', zIndex: 5, elevation: 10 },
  alarmText: { color: '#fff', fontSize: 52, fontWeight: '900', letterSpacing: 2 },
  alarmSub: { color: '#fff', fontSize: 22, fontWeight: '800' },
  actions: { flexDirection: 'row', justifyContent: 'space-around', marginTop: 18 },
  act: { alignItems: 'center', minWidth: 92 },
  actCircle: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', elevation: 6, borderWidth: 3, borderColor: 'rgba(255,255,255,0.25)' },
  off: { opacity: 0.35 },
  pressed: { transform: [{ scale: 0.93 }] },
  actText: { color: '#fff', fontSize: 13, fontWeight: '900', marginTop: 8, textTransform: 'uppercase', letterSpacing: 0.8 },
  stepRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.08)' },
  stepLabel: { flex: 1, color: '#fff', fontSize: 15, fontWeight: '700' },
  stepBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.14)' },
  stepValue: { color: '#fff', fontSize: 16, fontWeight: '900', minWidth: 68, textAlign: 'center' },
  diffRow: { flexDirection: 'row', gap: 8 },
  diff: { flex: 1, alignItems: 'center', gap: 4, paddingVertical: 12, borderRadius: 16, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.16)', backgroundColor: 'rgba(255,255,255,0.05)' },
  diffText: { color: '#fff', fontSize: 12.5, fontWeight: '800' },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.08)' },
  rowWord: { color: '#fff', fontSize: 16, fontWeight: '800' },
  rowMark: { fontSize: 14, fontWeight: '800' },
});
