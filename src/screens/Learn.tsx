import { clueFor } from '../storage';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { C } from '../theme';
import { LANGS, LEVEL_SHORT, Lang, Level, Word, emojiPrefix, exampleFor, exampleLangs, tx } from '../words';
import { isFreeLevel } from '../entitlement';
import { Card, Chip, Row, ScreenHeader, SpeakButton } from '../ui';
import { speak } from '../speech';
import { langColor } from '../appearance';
import { ScreenProps } from './types';
import { Quiz } from './Quiz';
import { PuzzleGame } from './Puzzle';
import { WheelGame } from './Wheel';
import { MatchGame } from './Match';
import { ListenGame } from './Listen';
import { TabooGame } from './Taboo';
import { ChallengeScreen } from './Challenge';
import { KosuScreen } from './Kosu';
import { Mistakes, loadMistakes } from './Mistakes';
import { QUIZ_LEVELS, TASTE_SIZE, ROUND_SIZE, levelPool, loadQuiz, pickRound, updateWeak } from '../quiz';
import { recordCards } from '../progress';
import { AdBanner, ProNudge, afterGame, noteGameDone } from '../ads';
import { L, lz } from '../i18n';

export type GameMode = 'wheel' | 'match' | 'quiz' | 'puzzle' | 'listen' | 'taboo';
let nextMode: GameMode = 'wheel';
/** Başka bir sekmeden belli bir oyunu açmak için: önce bunu çağır, sonra Öğren sekmesine geç. */
export const openGame = (m: GameMode) => { nextMode = m; };

const MODES: [GameMode, string, string][] = lz([['wheel', '🎡', 'Çark'], ['match', '🔗', 'Eşleştir'], ['listen', '🎧', 'Dinle'], ['quiz', '🎯', 'Quiz'], ['puzzle', '🧩', 'Bulmaca'], ['taboo', '🤫', 'Yasak']]);

/** "Öğren" sekmesi: Kartlar (çevir ve tekrar et) ve Quiz (sınav). */
export function Learn(props: ScreenProps) {
  const [mode, setMode] = useState<GameMode>(nextMode);
  useEffect(() => { nextMode = 'wheel'; }, []);
  const [duel, setDuel] = useState(false);
  const [kosu, setKosu] = useState(false);
  const [joinCode, setJoinCode] = useState<string | undefined>();
  const [entry, setEntry] = useState('');
  const [playing, setPlaying] = useState(false);
  const [mistakes, setMistakes] = useState(false);
  const [wrongCount, setWrongCount] = useState(0);
  useEffect(() => { void loadMistakes(props.st.langs[0], clueFor(props.st, props.st.langs[0])).then((l) => setWrongCount(l.length)); }, [mistakes, playing, mode, props.st]);
  if (duel) return <ChallengeScreen {...props} joinCode={joinCode} onBack={() => { setDuel(false); setJoinCode(undefined); }} />;
  if (mistakes) return <Mistakes {...props} onBack={() => setMistakes(false)} />;
  return (
    <>
      {kosu && <KosuScreen {...props} onClose={() => setKosu(false)} />}
      {!playing && (
        <Pressable onPress={() => setKosu(true)} style={{ marginBottom: 10 }}>
          <LinearGradient colors={['#f59e0b', '#ef4444']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={ds.band}>
            <Text style={ds.sword}>🏃</Text>
            <View style={{ flex: 1 }}>
              <Text style={ds.title}>{L('Kelime Koşusu')}</Text>
              <Text style={ds.sub}>{L('Koş, kelime öğren, araç kazan')}</Text>
            </View>
            <Text style={ds.arrow}>›</Text>
          </LinearGradient>
        </Pressable>
      )}
      {!playing && <DuelBanner t={props.t} onPress={() => setDuel(true)} />}
      {!playing && (
        <View style={ds.joinRow}>
          <TextInput value={entry} onChangeText={(v) => setEntry(v.replace(/\D/g, '').slice(0, 4))} keyboardType="number-pad" maxLength={4} placeholder={L('Oda kodu (4 rakam)')} placeholderTextColor={C.muted} style={ds.joinInput} />
          <Pressable disabled={entry.length !== 4} onPress={() => { setJoinCode(entry); setEntry(''); setDuel(true); }} style={[ds.joinBtn, { backgroundColor: props.t.accent }, entry.length !== 4 && { opacity: 0.5 }]}>
            <Text style={ds.joinText}>{L('Odaya katıl')}</Text>
          </Pressable>
        </View>
      )}
      {!playing && (
        <View style={ds.modes}>
          {MODES.map(([id, emoji, label]) => (
            <Pressable key={id} onPress={() => { setPlaying(false); setMode(id); }} style={[ds.mode, mode === id && { backgroundColor: props.t.accent }]}>
              <Text style={[ds.modeText, mode === id && { color: '#fff' }]} numberOfLines={1}>{emoji} {label}</Text>
            </Pressable>
          ))}
        </View>
      )}
      {!playing && wrongCount > 0 && (
        <Pressable onPress={() => setMistakes(true)} style={ds.mistakes}>
          <Text style={ds.joinText}>{L('🌱 Yanlışlarım · {0} kelime', wrongCount)}</Text>
          <Text style={ds.joinText}>{L('Tekrar et ›')}</Text>
        </Pressable>
      )}
      {mode === 'wheel' ? <WheelGame {...props} onPlay={setPlaying} /> : mode === 'match' ? <MatchGame {...props} onPlay={setPlaying} /> : mode === 'listen' ? <ListenGame {...props} onPlay={setPlaying} /> : mode === 'taboo' ? <TabooGame {...props} onPlay={setPlaying} /> : mode === 'quiz' ? <Quiz {...props} /> : <PuzzleGame {...props} />}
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
    <Pressable onPress={onPress} style={{ marginBottom: 10 }}>
      <Animated.View style={{ transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.025] }) }] }}>
        <Animated.View pointerEvents="none" style={[ds.glow, { backgroundColor: t.g1, opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.15, 0.5] }) }]} />
        <LinearGradient colors={[t.g1, t.g2]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={ds.band}>
          <Text style={ds.sword}>⚔️</Text>
          <View style={{ flex: 1 }}>
            <Text style={ds.title}>{L('Arkadaşlarınla yarış')}</Text>
            <Text style={ds.sub}>{L('Oda kur, 4 haneli kodla yarış')}</Text>
          </View>
          <Animated.View style={[ds.badge, { opacity: blink }]}><Text style={ds.badgeText}>{L('YENİ')}</Text></Animated.View>
          <Text style={ds.arrow}>›</Text>
        </LinearGradient>
      </Animated.View>
    </Pressable>
  );
}
const ds = StyleSheet.create({
  mistakes: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: C.card, borderRadius: 16, borderWidth: 1, borderColor: '#4ade80', paddingHorizontal: 16, paddingVertical: 11, marginBottom: 10 },
  joinRow: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  joinInput: { flex: 1, color: '#fff', fontSize: 17, fontWeight: '800', backgroundColor: C.card, borderRadius: 16, borderWidth: 1, borderColor: C.cardBorder, paddingHorizontal: 14, paddingVertical: 10 },
  joinBtn: { borderRadius: 16, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center' },
  joinText: { color: '#fff', fontSize: 15, fontWeight: '900' },
  modes: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 6, marginBottom: 10, backgroundColor: C.chip, borderRadius: 16, padding: 5, borderWidth: 1, borderColor: C.cardBorder },
  mode: { width: '32.5%', paddingVertical: 11, borderRadius: 12, alignItems: 'center' },
  modeText: { color: 'rgba(255,255,255,0.75)', fontWeight: '800', fontSize: 14 },
  glow: { position: 'absolute', left: -4, right: -4, top: -4, bottom: -4, borderRadius: 26 },
  band: { borderRadius: 20, paddingVertical: 9, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12 },
  sword: { fontSize: 24 },
  title: { color: '#fff', fontSize: 16, fontWeight: '900' },
  sub: { color: 'rgba(255,255,255,0.9)', fontSize: 12, marginTop: 2 },
  badge: { backgroundColor: '#ef4444', borderRadius: 10, paddingHorizontal: 9, paddingVertical: 4 },
  badgeText: { color: '#fff', fontSize: 11, fontWeight: '900', letterSpacing: 0.5 },
  arrow: { color: '#fff', fontSize: 28, fontWeight: '700', marginTop: -2 },
});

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
