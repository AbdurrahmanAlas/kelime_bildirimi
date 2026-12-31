import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Pulse } from '../ui';
import { AdBanner, ExtraPlayButton } from '../ads';
import { CHAPTERS_FREE_PER_DAY, MapState, chapterSec, chaptersLeft, currentChapter, grantChapterExtra, totalStars } from '../wheelMap';
import { L, lz } from '../i18n';

const SECTIONS: { name: string; emoji: string; colors: [string, string] }[] = lz([
  { name: 'Başlangıç', emoji: '🌱', colors: ['#10b981', '#06b6d4'] },
  { name: 'Gelişen', emoji: '🌿', colors: ['#3b82f6', '#6366f1'] },
  { name: 'Orta', emoji: '⚡', colors: ['#f59e0b', '#f97316'] },
  { name: 'İleri', emoji: '🔥', colors: ['#f97316', '#ef4444'] },
  { name: 'Uzman', emoji: '💎', colors: ['#8b5cf6', '#ec4899'] },
  { name: 'Efsane', emoji: '👑', colors: ['#eab308', '#d946ef'] },
]);
const ZIG = [50, 72, 82, 72, 50, 28, 18, 28]; // yolun kıvrımı (ekran genişliğinin yüzdesi)
const xOf = (i: number) => ZIG[i % ZIG.length];

/** Bölüm haritası: kıvrılan yol; 10 bölümlük renkli kısımlar. */
export function WheelMapView({ map, lang, pro, accent, msg, onPlay, onBack, onBuy, onRefresh }: {
  map: MapState; lang: string; pro: boolean; accent: string; msg: string;
  onPlay: (n: number) => void; onBack: () => void; onBuy: () => void; onRefresh: () => void;
}) {
  const cur = currentChapter(map, lang);
  const left = chaptersLeft(map, pro);
  const curSec = Math.floor((cur - 1) / 10);
  const [sel, setSel] = useState(curSec);
  useEffect(() => { setSel(curSec); }, [curSec]);
  const S = SECTIONS[sel];
  const first = sel * 10 + 1;
  const stars = map.stars[lang] ?? [];
  const secStars = Array.from({ length: 10 }, (_, i) => stars[first - 1 + i] ?? 0).reduce((a, b) => a + b, 0);
  const play = (n: number) => { if (left > 0) onPlay(n); };
  return (
    <>
      <View style={m.head}>
        <Pressable onPress={onBack} hitSlop={12} style={m.pill}><Text style={m.back}>{L('‹ Geri')}</Text></Pressable>
        <View style={m.pill}><Text style={m.total}>⭐ {totalStars(map, lang)}</Text></View>
        {!pro && <View style={m.pill}><Text style={m.back}>🎟 {left}</Text></View>}
      </View>

      <View style={m.tabs}>
        {SECTIONS.map((x, i) => (
          <Pressable key={x.name} onPress={() => setSel(i)} style={[m.tab, i === sel && { backgroundColor: x.colors[0], borderColor: '#fff' }]}>
            <Text style={[m.tabText, i > curSec && i !== sel && { opacity: 0.35 }]}>{x.emoji}</Text>
          </Pressable>
        ))}
      </View>

      <LinearGradient colors={S.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={m.hero}>
        <Text style={m.bg}>{S.emoji}</Text>
        <Text style={m.heroTitle}>{S.emoji} {S.name}</Text>
        <Text style={m.heroSub}>{L('Bölüm {0}–{1} · geçmek için 10\'da 6', first, first + 9)}</Text>
        <View style={m.barBg}><View style={[m.barFill, { width: `${(secStars / 30) * 100}%` }]} /></View>
        <Text style={m.barText}>⭐ {secStars} / 30</Text>
      </LinearGradient>

      {msg ? <Text style={m.warn}>{msg}</Text> : null}
      {!pro && left <= 0 && (
        <View style={{ gap: 10, marginBottom: 14 }}>
          <ExtraPlayButton accent={accent} onGrant={async () => { await grantChapterExtra(); onRefresh(); }} />
          <Pressable onPress={onBuy} style={[m.buy, { backgroundColor: accent }]}><Text style={m.buyText}>{L('💎 Bugünkü {0} bölüm bitti · Sınırsız için Pro', CHAPTERS_FREE_PER_DAY)}</Text></Pressable>
        </View>
      )}

      <View style={m.road}>
        {Array.from({ length: 10 }, (_, i) => {
          const n = first + i;
          const got = stars[n - 1] ?? 0;
          const open = n <= cur;
          const isCur = n === cur;
          const node = (
            <Pressable disabled={!open} onPress={() => play(n)} style={[m.ring, isCur && m.ringCur, { borderColor: isCur ? '#fff' : open ? S.colors[0] : 'rgba(255,255,255,0.14)' }]}>
              {open ? (
                <LinearGradient colors={S.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={m.node}><Text style={m.num}>{n}</Text></LinearGradient>
              ) : (
                <View style={[m.node, m.locked]}><Text style={m.lock}>🔒</Text></View>
              )}
            </Pressable>
          );
          return (
            <View key={n}>
              <View style={[m.row, { height: isCur ? 118 : 94 }]}>
                <View style={[m.stop, { left: `${xOf(i)}%` }]}>
                  {isCur && <Text style={m.flag}>{L('▼ SIRADAKİ')}</Text>}
                  {isCur ? <Pulse amount={0.08}>{node}</Pulse> : node}
                  <Text style={[m.under, got > 0 && { color: '#fbbf24' }]}>{got > 0 ? '★'.repeat(got) + '☆'.repeat(3 - got) : L('{0} sn', chapterSec(n))}</Text>
                </View>
              </View>
              {i < 9 && (
                <View style={m.path}>
                  {[0.25, 0.5, 0.75].map((f) => (
                    <View key={f} style={[m.dot, { left: `${xOf(i) + (xOf(i + 1) - xOf(i)) * f}%`, top: f * 22 - 4, backgroundColor: n < cur ? S.colors[0] : 'rgba(255,255,255,0.18)' }]} />
                  ))}
                </View>
              )}
            </View>
          );
        })}
      </View>

      <Pressable disabled={left <= 0} onPress={() => play(cur)} style={[m.cta, left <= 0 && { opacity: 0.5 }]}>
        <LinearGradient colors={SECTIONS[curSec].colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={m.ctaIn}>
          <Text style={m.ctaText}>{left > 0 ? L('Bölüm {0} · Oyna  ▶', cur) : L('Bugünlük bitti')}</Text>
          <Text style={m.ctaSub}>{L('10 soru · soru başı {0} saniye', chapterSec(cur))}</Text>
        </LinearGradient>
      </Pressable>
      <AdBanner pro={pro} />
    </>
  );
}

const m = StyleSheet.create({
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  pill: { backgroundColor: 'rgba(255,255,255,0.09)', borderRadius: 16, paddingHorizontal: 14, paddingVertical: 7 },
  back: { color: '#fff', fontSize: 15, fontWeight: '800' },
  total: { color: '#fbbf24', fontSize: 16, fontWeight: '900' },
  tabs: { flexDirection: 'row', gap: 7, marginBottom: 12 },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.07)', borderWidth: 1.5, borderColor: 'transparent' },
  tabText: { fontSize: 19 },
  hero: { borderRadius: 26, padding: 20, overflow: 'hidden', marginBottom: 14 },
  bg: { position: 'absolute', right: -10, top: -12, fontSize: 110, opacity: 0.2 },
  heroTitle: { color: '#fff', fontSize: 27, fontWeight: '900' },
  heroSub: { color: 'rgba(255,255,255,0.92)', fontSize: 13, marginTop: 2 },
  barBg: { height: 10, borderRadius: 5, backgroundColor: 'rgba(0,0,0,0.28)', marginTop: 14, overflow: 'hidden' },
  barFill: { height: 10, borderRadius: 5, backgroundColor: '#fde047' },
  barText: { color: '#fff', fontWeight: '800', fontSize: 12, marginTop: 6 },
  warn: { color: '#fbbf24', textAlign: 'center', marginBottom: 10 },
  buy: { borderRadius: 18, padding: 14, alignItems: 'center' },
  buyText: { color: '#fff', fontWeight: '800', textAlign: 'center' },
  road: { backgroundColor: 'rgba(10,10,30,0.55)', borderRadius: 28, paddingVertical: 14, marginBottom: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  row: { justifyContent: 'center' },
  stop: { position: 'absolute', width: 120, marginLeft: -60, alignItems: 'center' },
  flag: { color: '#fff', fontSize: 11, fontWeight: '900', letterSpacing: 1, marginBottom: 6 },
  ring: { borderWidth: 3, borderRadius: 40, padding: 3 },
  ringCur: { elevation: 12, shadowColor: '#fff', shadowOpacity: 0.8, shadowRadius: 14, backgroundColor: 'rgba(255,255,255,0.18)' },
  node: { width: 58, height: 58, borderRadius: 29, alignItems: 'center', justifyContent: 'center' },
  locked: { backgroundColor: 'rgba(255,255,255,0.07)' },
  num: { color: '#fff', fontSize: 22, fontWeight: '900' },
  lock: { fontSize: 18, opacity: 0.55 },
  under: { color: 'rgba(255,255,255,0.55)', fontSize: 12, fontWeight: '800', marginTop: 3 },
  path: { height: 22 },
  dot: { position: 'absolute', width: 8, height: 8, marginLeft: -4, borderRadius: 4 },
  cta: { borderRadius: 24, overflow: 'hidden', marginBottom: 14 },
  ctaIn: { paddingVertical: 15, alignItems: 'center' },
  ctaText: { color: '#fff', fontSize: 20, fontWeight: '900' },
  ctaSub: { color: 'rgba(255,255,255,0.9)', fontSize: 12, marginTop: 2 },
});
