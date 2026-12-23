import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { C } from '../theme';
import { LANGS, LEVEL_SHORT, Lang, Level, Word, emojiPrefix, exampleFor, exampleLangs, tx } from '../words';
import { isFreeLevel } from '../entitlement';
import { Card, Chip, Row, ScreenHeader, Segmented, SpeakButton } from '../ui';
import { speak } from '../speech';
import { langColor } from '../appearance';
import { ScreenProps } from './types';
import { Quiz } from './Quiz';
import { PuzzleGame } from './Puzzle';
import { WheelGame } from './Wheel';
import { ChallengeScreen } from './Challenge';
import { QUIZ_LEVELS, TASTE_SIZE, ROUND_SIZE, levelPool, loadQuiz, pickRound, updateWeak } from '../quiz';
import { recordCards } from '../progress';
import { AdBanner, ProNudge, afterGame, noteGameDone } from '../ads';

/** "Öğren" sekmesi: Kartlar (çevir ve tekrar et) ve Quiz (sınav). */
export function Learn(props: ScreenProps) {
  const [mode, setMode] = useState<'wheel' | 'cards' | 'quiz' | 'puzzle'>('wheel');
  const [duel, setDuel] = useState(false);
  if (duel) return <ChallengeScreen {...props} onBack={() => setDuel(false)} />;
  return (
    <>
      <DuelBanner t={props.t} onPress={() => setDuel(true)} />
      <View style={{ marginBottom: 14 }}>
        <Segmented accent={props.t.accent} value={mode} onChange={setMode} options={[{ id: 'wheel', label: '🎡 Çark' }, { id: 'cards', label: '🃏 Kartlar' }, { id: 'quiz', label: '🎯 Quiz' }, { id: 'puzzle', label: '🧩 Bulmaca' }]} />
      </View>
      {mode === 'wheel' ? <WheelGame {...props} /> : mode === 'cards' ? <Cards {...props} /> : mode === 'quiz' ? <Quiz {...props} /> : <PuzzleGame {...props} />}
    </>
  );
}

/** Dikkat çeken "Arkadaşlarınla yarış" bandı: yavaşça nabız gibi atar, parlar ve "YENİ" rozeti yanıp söner. */
function DuelBanner({ t, onPress }: { t: ScreenProps['t']; onPress: () => void }) {
  const pulse = useRef(new Animated.Value(0)).current;
  const blink = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const a = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 0, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
    ]));
    const b = Animated.loop(Animated.sequence([
      Animated.timing(blink, { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.timing(blink, { toValue: 0.25, duration: 500, useNativeDriver: true }),
    ]));
    a.start(); b.start();
    return () => { a.stop(); b.stop(); };
  }, []);
  return (
    <Pressable onPress={onPress} style={{ marginBottom: 14 }}>
      <Animated.View style={{ transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.025] }) }] }}>
        <Animated.View pointerEvents="none" style={[ds.glow, { backgroundColor: t.g1, opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.15, 0.5] }) }]} />
        <LinearGradient colors={[t.g1, t.g2]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={ds.band}>
          <Text style={ds.sword}>⚔️</Text>
          <View style={{ flex: 1 }}>
            <Text style={ds.title}>Arkadaşlarınla yarış</Text>
            <Text style={ds.sub}>Aynı soruları çöz, skoru karşılaştır</Text>
          </View>
          <Animated.View style={[ds.badge, { opacity: blink }]}><Text style={ds.badgeText}>YENİ</Text></Animated.View>
          <Text style={ds.arrow}>›</Text>
        </LinearGradient>
      </Animated.View>
    </Pressable>
  );
}
const ds = StyleSheet.create({
  glow: { position: 'absolute', left: -4, right: -4, top: -4, bottom: -4, borderRadius: 26 },
  band: { borderRadius: 22, paddingVertical: 14, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12 },
  sword: { fontSize: 28 },
  title: { color: '#fff', fontSize: 16, fontWeight: '900' },
  sub: { color: 'rgba(255,255,255,0.9)', fontSize: 12, marginTop: 2 },
  badge: { backgroundColor: '#ef4444', borderRadius: 10, paddingHorizontal: 9, paddingVertical: 4 },
  badgeText: { color: '#fff', fontSize: 11, fontWeight: '900', letterSpacing: 0.5 },
  arrow: { color: '#fff', fontSize: 28, fontWeight: '700', marginTop: -2 },
});

type Phase = 'menu' | 'play' | 'end';

function Cards({ st, t, update, pro, onBuy }: ScreenProps) {
  const [phase, setPhase] = useState<Phase>('menu');
  const [lv, setLv] = useState<Level | 'ALL'>('ALL');
  const [deck, setDeck] = useState<Word[]>([]);
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [known, setKnown] = useState<string[]>([]);
  const [again, setAgain] = useState<string[]>([]);
  const [taste, setTaste] = useState(false);
  const [xp, setXp] = useState(0);
  const flip = useRef(new Animated.Value(0)).current;
  const a = st.langs[0], b = st.langs[1] ?? st.langs[0];
  const { pool, taste: isTaste } = levelPool(lv, pro, a, b);

  const start = async () => {
    const q = await loadQuiz();
    const n = isTaste ? TASTE_SIZE : ROUND_SIZE;
    setDeck(pickRound(pool, new Set(q.weak), n));
    setTaste(isTaste); setI(0); setKnown([]); setAgain([]); setFlipped(false); flip.setValue(0); setXp(0);
    setPhase('play');
  };
  useEffect(() => {
    if (phase === 'play' && st.autoSpeak && deck[i]) speak(tx(deck[i], a), a);
  }, [phase, i]);
  const doFlip = () => {
    const to = flipped ? 0 : 1;
    setFlipped(!flipped);
    Animated.timing(flip, { toValue: to, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  };
  const answer = async (ok: boolean) => {
    const w = deck[i];
    const k = ok ? [...known, w.en] : known;
    const ag = ok ? again : [...again, w.en];
    setKnown(k); setAgain(ag);
    if (i + 1 >= deck.length) {
      await updateWeak(ag, k);
      const r = await recordCards(k, deck.length);
      setXp(k.length * 3 + (deck.length - k.length) + 10);
      void r;
      void noteGameDone(pro);
      setPhase('end');
      return;
    }
    setI(i + 1); setFlipped(false); flip.setValue(0);
  };

  if (phase === 'menu') {
    return (
      <>
        <ScreenHeader emoji="🃏" title="Kartlar" subtitle="Kartı çevir, bildiysen işaretle. Zorlandıkların daha sık gelir." />
        <LinearGradient colors={[t.g1, t.g2]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.hero}>
          <Text style={s.heroBig}>10 kartlık hızlı tur</Text>
          <Text style={s.heroSub}>{isTaste ? '🔒 Bu seviyeden 5 kartlık ücretsiz tadımlık' : 'Yaklaşık 2 dakika'}</Text>
          <Pressable disabled={pool.length < 12} onPress={start} style={[s.go, pool.length < 12 && { opacity: 0.5 }]}><Text style={s.goText}>Başla  ▶</Text></Pressable>
        </LinearGradient>
        <Card title="Seviye" hint="Hangi seviyeden kart gelsin?">
          <Row cols={3}>
            <Chip accent={t.accent} on={lv === 'ALL'} onPress={() => setLv('ALL')} label="Hepsi" />
            {QUIZ_LEVELS.map((x) => (
              <Chip key={x} accent={t.accent} on={lv === x} onPress={() => setLv(x)} label={`${!pro && !isFreeLevel(x) ? '🔒 ' : ''}${LEVEL_SHORT[x]}`} />
            ))}
          </Row>
        </Card>
      </>
    );
  }

  if (phase === 'end') {
    return (
      <>
        <ScreenHeader emoji="🏁" title="Tur bitti" />
        <LinearGradient colors={[t.g1, t.g2]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.hero}>
          <Text style={s.heroBig}>{known.length} / {deck.length} bildin</Text>
          <Text style={s.heroSub}>{again.length ? `${again.length} kelime tekrar listene eklendi 🌱` : 'Hepsini bildin! 🎉'}</Text>
          <Text style={s.xpPill}>+{xp} XP</Text>
        </LinearGradient>
        <View style={{ gap: 10 }}>
          {taste ? (
            <Pressable onPress={onBuy} style={[s.btn, { backgroundColor: t.accent }]}><Text style={s.btnText}>💎 Bu seviyenin tamamını Pro ile aç</Text></Pressable>
          ) : (
            <Pressable onPress={() => { void afterGame(pro).then(start); }} style={[s.btn, { backgroundColor: t.accent }]}><Text style={s.btnText}>Yeni tur</Text></Pressable>
          )}
          <Pressable onPress={() => { void afterGame(pro).then(() => setPhase('menu')); }} style={s.link}><Text style={s.linkText}>Menüye dön</Text></Pressable>
          <ProNudge pro={pro} onBuy={onBuy} />
        </View>
        <AdBanner pro={pro} />
      </>
    );
  }

  const w = deck[i];
  const others = st.langs.filter((l) => l !== a);
  const ex = exampleFor(w);
  return (
    <>
      <View style={s.top}>
        <Pressable onPress={() => setPhase('menu')} hitSlop={12}><Text style={s.close}>✕</Text></Pressable>
        <View style={s.barBg}><View style={[s.barFill, { backgroundColor: t.accent, width: `${(i / deck.length) * 100}%` }]} /></View>
        <Text style={s.count}>{i + 1}/{deck.length}</Text>
      </View>
      <Pressable onPress={doFlip} style={{ marginTop: 18 }}>
        <Animated.View style={[s.flash, { transform: [{ scale: flip.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 0.94, 1] }) }] }]}>
          <Text style={s.fLang}>{LANGS.find((x) => x.code === a)?.flag} {LANGS.find((x) => x.code === a)?.name}</Text>
          <View style={{ marginTop: 10 }}><SpeakButton onPress={() => speak(tx(w, a), a)} accent={t.accent} size={42} /></View>
          <Text style={[s.fWord, { color: langColor(st, a) }]}>{emojiPrefix(w, st.showEmoji)}{tx(w, a)}</Text>
          {!flipped && <Text style={s.fHint}>Çevirmek için dokun 👆</Text>}
          {flipped && (
            <View style={{ marginTop: 16, alignItems: 'center', gap: 6 }}>
              {others.map((l: Lang) => (
                <Pressable key={l} onPress={() => speak(tx(w, l), l)}><Text style={[s.fAns, { color: langColor(st, l) }]}>{tx(w, l)} 🔊</Text></Pressable>
              ))}
              {ex && st.showExamples ? (
                <View style={s.fEx}>
                  {exampleLangs(st.langs, ex).slice(0, 2).map((l) => (<Text key={l} style={[s.fExText, { color: langColor(st, l) }]}>{ex[l]}</Text>))}
                </View>
              ) : null}
            </View>
          )}
        </Animated.View>
      </Pressable>
      {flipped ? (
        <View style={s.row}>
          <Pressable onPress={() => answer(false)} style={[s.btn, s.btnHalf, { backgroundColor: 'rgba(248,113,113,0.25)', borderColor: C.danger, borderWidth: 1.5 }]}><Text style={s.btnText}>🔁 Tekrar</Text></Pressable>
          <Pressable onPress={() => answer(true)} style={[s.btn, s.btnHalf, { backgroundColor: 'rgba(52,211,153,0.28)', borderColor: C.success, borderWidth: 1.5 }]}><Text style={s.btnText}>✓ Biliyorum</Text></Pressable>
        </View>
      ) : (
        <Pressable onPress={doFlip} style={[s.btn, s.btnGhost, { marginTop: 16 }]}><Text style={s.btnText}>Cevabı göster</Text></Pressable>
      )}
    </>
  );
}

const s = StyleSheet.create({
  hero: { borderRadius: 26, padding: 22, marginBottom: 14, alignItems: 'center' },
  heroBig: { color: '#fff', fontSize: 24, fontWeight: '800', textAlign: 'center' },
  heroSub: { color: 'rgba(255,255,255,0.92)', fontSize: 14, marginTop: 6, textAlign: 'center' },
  go: { backgroundColor: 'rgba(0,0,0,0.28)', borderRadius: 18, paddingHorizontal: 34, paddingVertical: 14, marginTop: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,0.4)' },
  goText: { color: '#fff', fontSize: 18, fontWeight: '800' },
  xpPill: { color: '#fff', fontWeight: '800', marginTop: 12, backgroundColor: 'rgba(0,0,0,0.28)', paddingHorizontal: 14, paddingVertical: 6, borderRadius: 14, overflow: 'hidden' },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 8 },
  close: { color: C.muted, fontSize: 22, fontWeight: '700' },
  barBg: { flex: 1, height: 10, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.14)', overflow: 'hidden' },
  barFill: { height: 10, borderRadius: 5 },
  count: { color: C.muted, fontSize: 13, fontWeight: '700', width: 38, textAlign: 'right' },
  flash: { backgroundColor: C.card, borderRadius: 28, borderWidth: 1, borderColor: C.cardBorder, padding: 26, alignItems: 'center', minHeight: 280, justifyContent: 'center' },
  fLang: { color: C.muted, fontSize: 12, fontWeight: '700', letterSpacing: 1 },
  fWord: { fontSize: 34, fontWeight: '800', textAlign: 'center', marginTop: 12 },
  fHint: { color: C.muted, marginTop: 24, fontSize: 13 },
  fAns: { fontSize: 24, fontWeight: '800', textAlign: 'center' },
  fEx: { borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.14)', marginTop: 12, paddingTop: 10, gap: 2 },
  fExText: { fontStyle: 'italic', fontSize: 14, textAlign: 'center', lineHeight: 20 },
  row: { flexDirection: 'row', gap: 12, marginTop: 16 },
  btn: { borderRadius: 18, paddingVertical: 15, alignItems: 'center' },
  btnHalf: { flex: 1 },
  btnGhost: { backgroundColor: 'rgba(255,255,255,0.14)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)' },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '800' },
  link: { alignItems: 'center', paddingVertical: 8 },
  linkText: { color: C.muted, fontSize: 14, fontWeight: '700' },
});
