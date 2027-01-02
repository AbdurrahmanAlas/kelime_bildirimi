import React, { useEffect, useRef, useState } from 'react';
import { AppState, Pressable, StyleSheet, Text, Vibration, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { C } from '../theme';
import { Card, Chip, Row } from '../ui';
import { playSfx } from '../sfx';
import { AdBanner, afterGame, noteGameDone } from '../ads';
import { DiniQ, DINI, buildDini } from '../dini';
import { ScreenProps } from './types';

// Bu ekran yalnız Türkçe arayüzde açılır; yazılar bilerek çevrilmez.
const OK = '#34d399', BAD = '#f87171', GOLD = '#fbbf24';
const COLORS = ['#047857', '#0f766e'] as const;
const seen = new Set<string>();

export function DiniWheel({ st, t, pro, onPlay }: ScreenProps) {
  const { width, height } = useWindowDimensions();
  const [phase, setPhase] = useState<'menu' | 'play' | 'end'>('menu');
  const [secs, setSecs] = useState(20); // 0 = süresiz
  const [qs, setQs] = useState<DiniQ[]>([]);
  const [idx, setIdx] = useState(0);
  const [res, setRes] = useState<boolean[]>([]);
  const [picked, setPicked] = useState<number | null>(null);
  const [left, setLeft] = useState(0);
  const deadline = useRef(0);

  useEffect(() => { onPlay?.(phase === 'play'); return () => onPlay?.(false); }, [phase]);

  const start = () => {
    setQs(buildDini(seen)); setIdx(0); setRes([]); setPicked(null);
    deadline.current = Date.now() + secs * 1000; setLeft(secs); setPhase('play');
  };

  const answer = (i: number) => {
    if (picked !== null || phase !== 'play') return;
    const ok = i === qs[idx].answer;
    if (!ok) Vibration.vibrate(60);
    void playSfx(ok ? 'ding' : 'buzz', st.sfx);
    setPicked(i); setRes((r) => [...r, ok]);
  };

  const next = () => {
    if (idx + 1 >= qs.length) { void noteGameDone(pro); setPhase('end'); return; }
    setIdx(idx + 1); setPicked(null);
    deadline.current = Date.now() + secs * 1000; setLeft(secs);
  };

  useEffect(() => {
    if (phase !== 'play' || picked !== null || !secs) return;
    const h = setInterval(() => {
      if (AppState.currentState !== 'active') return;
      const r = Math.ceil((deadline.current - Date.now()) / 1000);
      setLeft(Math.max(0, r));
      if (r <= 0) { clearInterval(h); answer(-1); }
    }, 200);
    return () => clearInterval(h);
  }, [phase, idx, picked]);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (a) => { if (a === 'active') deadline.current = Date.now() + secs * 1000; });
    return () => sub.remove();
  }, [secs]);

  const score = res.filter(Boolean).length;

  if (phase === 'menu') {
    return (
      <>
        <LinearGradient colors={COLORS} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.head}>
          <Text style={s.headEmoji}>🕌</Text>
          <Text style={s.headTitle}>Dini Bilgi Çarkı</Text>
          <Text style={s.headSub}>Her harfe bir soru, 3 şık. Cevap o harfle başlar.</Text>
          <Pressable onPress={start} style={s.cta}><Text style={s.ctaText}>Çarkı çevir  ▶</Text></Pressable>
        </LinearGradient>
        <Card title="⏱ Süre" hint={`${DINI.length} soru`}>
          <Row cols={4}>{[10, 20, 30, 0].map((x) => <Chip key={x} accent={t.accent} on={secs === x} onPress={() => setSecs(x)} label={x ? `${x} sn` : 'Süresiz'} />)}</Row>
        </Card>
        <AdBanner pro={pro} />
      </>
    );
  }

  if (phase === 'end') {
    const missed = qs.filter((_, i) => !res[i]);
    return (
      <>
        <LinearGradient colors={COLORS} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.head}>
          <Text style={s.headEmoji}>{score >= qs.length * 0.8 ? '🏆' : '🌱'}</Text>
          <Text style={s.headTitle}>{score} / {qs.length} doğru</Text>
          <Pressable onPress={() => { void afterGame(pro).then(start); }} style={s.cta}><Text style={s.ctaText}>Yeni çark  ▶</Text></Pressable>
        </LinearGradient>
        {missed.length ? (
          <Card title="Doğru cevaplar">
            {missed.map((q) => (
              <View key={q.letter} style={s.miss}>
                <Text style={s.missA}>{q.letter} · {q.options[q.answer]}</Text>
                <Text style={s.missQ}>{q.prompt}</Text>
              </View>
            ))}
          </Card>
        ) : null}
        <Pressable onPress={() => { void afterGame(pro).then(() => setPhase('menu')); }} style={s.link}><Text style={s.linkText}>Menüye dön</Text></Pressable>
        <AdBanner pro={pro} />
      </>
    );
  }

  const q = qs[idx];
  if (!q) return null;
  const S = Math.max(270, Math.min(width - 20, 400, height * 0.46));
  const n = qs.length;
  const d = Math.max(24, Math.min(40, Math.floor(((2 * Math.PI * (S / 2 - 22)) / n) * 0.9)));
  const R = S / 2 - d / 2 - 3;
  const inner = S * 0.7;
  return (
    <>
      <View style={s.top}>
        <Pressable onPress={() => setPhase('menu')} hitSlop={12}><Text style={s.close}>✕</Text></Pressable>
        <Text style={s.score}>✓ {score}</Text>
      </View>
      <View style={{ width: S, height: S, alignSelf: 'center', marginTop: 8 }}>
        {qs.map((x, i) => {
          const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
          const color = i < res.length ? (res[i] ? OK : BAD) : i === idx ? GOLD : null;
          return (
            <View key={x.letter} style={[s.dot, { width: d, height: d, borderRadius: d / 2, left: S / 2 + R * Math.cos(a) - d / 2, top: S / 2 + R * Math.sin(a) - d / 2 }, color !== null && { backgroundColor: color, borderColor: color }]}>
              <Text style={[s.dotText, { fontSize: d * 0.52 }, color !== null && { color: '#0b1020' }]}>{x.letter}</Text>
            </View>
          );
        })}
        <LinearGradient colors={['#064e3b', '#052e2b']} style={[s.center, { width: inner, height: inner, borderRadius: inner / 2, left: (S - inner) / 2, top: (S - inner) / 2 }]}>
          <Text style={s.pill}>{q.letter} harfi · {idx + 1}/{n}</Text>
          <Text style={s.prompt} adjustsFontSizeToFit numberOfLines={5}>{q.prompt}</Text>
          {secs ? <Text style={[s.secs, left <= 5 && { color: BAD }]}>{left}</Text> : null}
        </LinearGradient>
      </View>
      <View style={{ gap: 9, marginTop: 12 }}>
        {q.options.map((o, i) => {
          const right = picked !== null && i === q.answer;
          const wrong = picked === i && i !== q.answer;
          return (
            <Pressable key={o} onPress={() => answer(i)} style={[s.opt, right && { backgroundColor: 'rgba(52,211,153,0.35)', borderColor: OK }, wrong && { backgroundColor: 'rgba(248,113,113,0.35)', borderColor: BAD }]}>
              <Text style={s.optText} numberOfLines={1} adjustsFontSizeToFit>{right ? '✓ ' : wrong ? '✕ ' : ''}{o}</Text>
            </Pressable>
          );
        })}
        {picked !== null ? <Pressable onPress={next} style={[s.next, { borderColor: t.accent }]}><Text style={s.optText}>{idx + 1 >= n ? 'Sonucu gör  ▶' : 'Sonraki soru  ▶'}</Text></Pressable> : null}
      </View>
    </>
  );
}

const s = StyleSheet.create({
  head: { borderRadius: 24, padding: 20, marginBottom: 14, alignItems: 'center', gap: 6 },
  headEmoji: { fontSize: 44 },
  headTitle: { color: '#fff', fontSize: 24, fontWeight: '900' },
  headSub: { color: 'rgba(255,255,255,0.92)', fontSize: 13, textAlign: 'center' },
  cta: { backgroundColor: '#fff', borderRadius: 18, paddingVertical: 13, alignSelf: 'stretch', alignItems: 'center', marginTop: 10 },
  ctaText: { color: COLORS[0], fontSize: 17, fontWeight: '900' },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  close: { color: C.muted, fontSize: 22, fontWeight: '700' },
  score: { color: OK, fontSize: 16, fontWeight: '800' },
  dot: { position: 'absolute', alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.35)', backgroundColor: 'rgba(255,255,255,0.06)' },
  dotText: { color: '#fff', fontWeight: '800' },
  center: { position: 'absolute', borderWidth: 4, borderColor: GOLD, alignItems: 'center', justifyContent: 'center', padding: 18 },
  pill: { color: GOLD, fontSize: 13, fontWeight: '800' },
  prompt: { color: '#fff', fontSize: 19, fontWeight: '800', textAlign: 'center', marginTop: 8 },
  secs: { color: GOLD, fontSize: 24, fontWeight: '900', marginTop: 6 },
  opt: { borderRadius: 20, paddingVertical: 13, paddingHorizontal: 12, alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.10)', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.22)' },
  optText: { color: '#fff', fontSize: 20, fontWeight: '800', textAlign: 'center' },
  next: { borderRadius: 18, paddingVertical: 13, alignItems: 'center', borderWidth: 2 },
  miss: { paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.08)' },
  missA: { color: GOLD, fontSize: 16, fontWeight: '800' },
  missQ: { color: C.muted, fontSize: 13, marginTop: 2 },
  link: { alignItems: 'center', paddingVertical: 10 },
  linkText: { color: C.muted, fontSize: 14, fontWeight: '700' },
});
