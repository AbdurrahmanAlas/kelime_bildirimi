import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { C } from '../theme';
import { Pulse } from '../ui';
import { levelFor, useProgress } from '../progress';
import { L } from '../i18n';

const CONFETTI = ['🎉', '✨', '⭐', '🎊', '💜', '🧡', '💚'];

/** Yukarıdan bir kez düşen konfeti (dokunmayı engellemez). */
function Confetti() {
  const { width } = useWindowDimensions();
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(v, { toValue: 1, duration: 2800, easing: Easing.out(Easing.quad), useNativeDriver: true }).start(); }, [v]);
  return (
    <View pointerEvents="none" style={r.confetti}>
      {Array.from({ length: 26 }, (_, i) => (
        <Animated.Text key={i} style={{
          position: 'absolute', left: ((i * 137) % 100) / 100 * (width - 60), fontSize: 14 + (i % 4) * 5,
          opacity: v.interpolate({ inputRange: [0, 0.75, 1], outputRange: [1, 1, 0] }),
          transform: [
            { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [-40 - (i % 5) * 30, 360 + ((i * 53) % 220)] }) },
            { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${(i % 2 ? 1 : -1) * 360}deg`] }) },
          ],
        }}>{CONFETTI[i % CONFETTI.length]}</Animated.Text>
      ))}
    </View>
  );
}

/** Sırayla "patlayan" yıldız. */
function Star({ on, delay, big }: { on: boolean; delay: number; big: boolean }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.spring(v, { toValue: 1, delay, friction: 4, tension: 90, useNativeDriver: true }).start(); }, [v]);
  return <Animated.Text style={{ fontSize: big ? 76 : 56, marginHorizontal: 2, marginBottom: big ? 12 : 0, opacity: on ? 1 : 0.28, transform: [{ scale: v }] }}>⭐</Animated.Text>;
}

/** 0'dan hedefe sayan sayı. */
function useCount(to: number, ms = 900) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const t0 = Date.now();
    const h = setInterval(() => {
      const k = Math.min(1, (Date.now() - t0) / ms);
      setN(Math.round(to * k));
      if (k >= 1) clearInterval(h);
    }, 40);
    return () => clearInterval(h);
  }, [to]);
  return n;
}

export type Action = { label: string; onPress: () => void };

export function WheelResult({ title, stars, correct, total, xp, note, primary }: {
  title: string; stars: number; correct: number; total: number; xp: number | null; note: string; primary: Action | null;
}) {
  const p = useProgress();
  const lv = levelFor(p.xp);
  const shown = useCount(correct);
  const xpShown = useCount(xp ?? 0, 1200);
  const fill = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(fill, { toValue: lv.into / lv.need, duration: 1100, delay: 500, useNativeDriver: false }).start(); }, [lv.into, lv.need]);
  const [head, colors]: [string, [string, string, string]] =
    correct === total ? [L('KUSURSUZ! 👑'), ['#f59e0b', '#ec4899', '#8b5cf6']]
      : stars >= 3 ? [L('Muhteşem! 🔥'), ['#ec4899', '#8b5cf6', '#3b82f6']]
        : stars === 2 ? [L('Harika gidiyorsun! 🚀'), ['#8b5cf6', '#3b82f6', '#06b6d4']]
          : stars === 1 ? [L('Güzel! Biraz daha 💪'), ['#10b981', '#06b6d4', '#3b82f6']]
            : [L('Pes etmek yok! 🌱'), ['#f97316', '#ef4444', '#ec4899']];
  return (
    <>
      <View style={r.top}>
        <Text style={r.title} numberOfLines={2} adjustsFontSizeToFit>{title} 🏁</Text>
        {primary && (
          <Pulse amount={0.07}>
            <Pressable onPress={primary.onPress}>
              <LinearGradient colors={['#22c55e', '#06b6d4']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={r.again}>
                <Text style={r.againText}>{primary.label}</Text>
              </LinearGradient>
            </Pressable>
          </Pulse>
        )}
      </View>

      <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={r.hero}>
        <Text style={r.head}>{head}</Text>
        <View style={r.stars}>
          <Star on={stars >= 1} delay={150} big={false} />
          <Star on={stars >= 2} delay={450} big />
          <Star on={stars >= 3} delay={750} big={false} />
        </View>
        <Text style={r.score}>{shown}<Text style={r.of}> / {total}</Text></Text>
        <Text style={r.sub}>{L('doğru')}</Text>
        {note ? <Text style={r.note}>{note}</Text> : null}
      </LinearGradient>

      <View style={r.chips}>
        <LinearGradient colors={['#7c3aed', '#4f46e5']} style={r.chip}>
          <Text style={r.chipBig}>{xp === null ? '—' : `+${xpShown}`}</Text><Text style={r.chipLbl}>✨ XP</Text>
        </LinearGradient>
        <LinearGradient colors={['#f97316', '#ef4444']} style={r.chip}>
          <Text style={r.chipBig}>{p.streak}</Text><Text style={r.chipLbl}>{L('🔥 gün seri')}</Text>
        </LinearGradient>
        <LinearGradient colors={['#0d9488', '#0284c7']} style={r.chip}>
          <Text style={r.chipBig}>%{total ? Math.round((correct / total) * 100) : 0}</Text><Text style={r.chipLbl}>{L('🎯 isabet')}</Text>
        </LinearGradient>
      </View>

      <View style={r.level}>
        <View style={r.levelRow}>
          <Text style={r.levelName}>{L('Seviye {0} · {1}', lv.level, lv.name)}</Text>
          <Text style={r.levelNext}>{L('{0} XP kaldı 🎁', lv.need - lv.into)}</Text>
        </View>
        <View style={r.barBg}>
          <Animated.View style={[r.barFill, { width: fill.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }]} />
        </View>
      </View>
      {stars >= 2 && <Confetti />}
    </>
  );
}

const r = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8, marginBottom: 14 },
  title: { flex: 1, color: '#fff', fontSize: 27, fontWeight: '900' },
  again: { borderRadius: 22, paddingHorizontal: 18, paddingVertical: 14, borderWidth: 2, borderColor: 'rgba(255,255,255,0.55)' },
  againText: { color: '#fff', fontSize: 17, fontWeight: '900' },
  hero: { borderRadius: 30, paddingVertical: 20, paddingHorizontal: 16, alignItems: 'center', marginBottom: 12 },
  head: { color: '#fff', fontSize: 24, fontWeight: '900', textAlign: 'center' },
  stars: { flexDirection: 'row', alignItems: 'flex-end', marginTop: 8 },
  score: { color: '#fff', fontSize: 54, fontWeight: '900', lineHeight: 62 },
  of: { fontSize: 26, color: 'rgba(255,255,255,0.75)' },
  sub: { color: 'rgba(255,255,255,0.9)', fontSize: 15, fontWeight: '800' },
  note: { color: '#fff', fontSize: 13, marginTop: 8, textAlign: 'center' },
  chips: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  chip: { flex: 1, borderRadius: 20, paddingVertical: 12, alignItems: 'center' },
  chipBig: { color: '#fff', fontSize: 24, fontWeight: '900' },
  chipLbl: { color: 'rgba(255,255,255,0.9)', fontSize: 12, fontWeight: '700', marginTop: 2 },
  level: { backgroundColor: 'rgba(10,10,30,0.6)', borderRadius: 20, padding: 14, marginBottom: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  levelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  levelName: { color: '#fff', fontWeight: '900', fontSize: 14, flexShrink: 1 },
  levelNext: { color: C.muted, fontWeight: '700', fontSize: 12 },
  barBg: { height: 12, borderRadius: 6, backgroundColor: 'rgba(255,255,255,0.12)', marginTop: 10, overflow: 'hidden' },
  barFill: { height: 12, borderRadius: 6, backgroundColor: '#fbbf24' },
  confetti: { position: 'absolute', left: 0, right: 0, top: 0, height: 0, zIndex: 20, elevation: 20 },
});
