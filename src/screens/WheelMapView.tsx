import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { C } from '../theme';
import { GAME_COLORS } from '../gameUi';
import { AdBanner, ExtraPlayButton } from '../ads';
import { CHAPTERS, CHAPTERS_FREE_PER_DAY, MapState, chapterSec, chaptersLeft, currentChapter, grantChapterExtra, totalStars } from '../wheelMap';

/** Bölüm haritası: 4'lü ızgara; geçilenler yıldızlı, sıradaki parlak, ileridekiler kilitli. */
export function WheelMapView({ map, lang, pro, accent, msg, onPlay, onBack, onBuy, onRefresh }: {
  map: MapState; lang: string; pro: boolean; accent: string; msg: string;
  onPlay: (n: number) => void; onBack: () => void; onBuy: () => void; onRefresh: () => void;
}) {
  const cur = currentChapter(map, lang);
  const left = chaptersLeft(map, pro);
  const shown = Math.min(CHAPTERS, Math.ceil((cur + 6) / 4) * 4);
  const play = (n: number) => (left > 0 ? onPlay(n) : undefined);
  return (
    <>
      <View style={m.head}>
        <Pressable onPress={onBack} hitSlop={12}><Text style={m.back}>‹ Geri</Text></Pressable>
        <Text style={m.total}>⭐ {totalStars(map, lang)}</Text>
      </View>
      <LinearGradient colors={GAME_COLORS.wheel} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={m.hero}>
        <Text style={m.heroTitle}>🗺 Bölüm {cur}</Text>
        <Text style={m.heroSub}>10 soru · soru başı {chapterSec(cur)} saniye · geçmek için 6 doğru</Text>
        <Pressable disabled={left <= 0} onPress={() => play(cur)} style={[m.cta, left <= 0 && { opacity: 0.5 }]}>
          <Text style={m.ctaText}>{left > 0 ? 'Oyna  ▶' : 'Bugünlük bitti'}</Text>
        </Pressable>
        {!pro && <Text style={m.note}>Bugün {left} bölüm hakkı kaldı</Text>}
      </LinearGradient>
      {msg ? <Text style={m.warn}>{msg}</Text> : null}
      {!pro && left <= 0 && (
        <View style={{ gap: 10, marginBottom: 14 }}>
          <ExtraPlayButton accent={accent} onGrant={async () => { await grantChapterExtra(); onRefresh(); }} />
          <Pressable onPress={onBuy} style={[m.buy, { backgroundColor: accent }]}><Text style={m.buyText}>💎 Bugünkü {CHAPTERS_FREE_PER_DAY} bölüm bitti · Sınırsız için Pro</Text></Pressable>
        </View>
      )}
      <View style={m.grid}>
        {Array.from({ length: shown }, (_, i) => i + 1).map((n) => {
          const stars = map.stars[lang]?.[n - 1] ?? 0;
          const open = n <= cur;
          return (
            <View key={n} style={m.cell}>
              <Pressable disabled={!open} onPress={() => play(n)} style={[m.node, stars > 0 && m.done, n === cur && m.cur, !open && m.locked]}>
                <Text style={m.num}>{open ? n : '🔒'}</Text>
                <Text style={m.stars}>{stars > 0 ? '⭐'.repeat(stars) : open ? `${chapterSec(n)} sn` : n}</Text>
              </Pressable>
            </View>
          );
        })}
      </View>
      <AdBanner pro={pro} />
    </>
  );
}

const m = StyleSheet.create({
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  back: { color: C.muted, fontSize: 17, fontWeight: '800' },
  total: { color: '#fbbf24', fontSize: 17, fontWeight: '900' },
  hero: { borderRadius: 26, padding: 20, alignItems: 'center', marginBottom: 14 },
  heroTitle: { color: '#fff', fontSize: 28, fontWeight: '900' },
  heroSub: { color: 'rgba(255,255,255,0.92)', fontSize: 13, marginTop: 4, textAlign: 'center' },
  cta: { backgroundColor: '#fff', borderRadius: 18, paddingHorizontal: 40, paddingVertical: 13, marginTop: 14 },
  ctaText: { color: '#f97316', fontSize: 18, fontWeight: '900' },
  note: { color: 'rgba(255,255,255,0.9)', fontSize: 12, marginTop: 8 },
  warn: { color: '#fbbf24', textAlign: 'center', marginBottom: 10 },
  buy: { borderRadius: 18, padding: 14, alignItems: 'center' },
  buyText: { color: '#fff', fontWeight: '800', textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -5 },
  cell: { width: '25%', padding: 5 },
  node: { aspectRatio: 1, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 2, borderColor: 'rgba(255,255,255,0.18)' },
  done: { backgroundColor: 'rgba(52,211,153,0.22)', borderColor: '#34d399' },
  cur: { backgroundColor: '#f97316', borderColor: '#fed7aa' },
  locked: { opacity: 0.4 },
  num: { color: '#fff', fontSize: 22, fontWeight: '900' },
  stars: { color: 'rgba(255,255,255,0.85)', fontSize: 11, marginTop: 2 },
});
