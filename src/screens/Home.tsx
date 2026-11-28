import React, { useCallback, useEffect, useState } from 'react';
import { AppState, Linking, Platform, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { getWidgetInfo } from 'react-native-android-widget';
import { LinearGradient } from 'expo-linear-gradient';
import { addWidgetToHome } from '../widget/pin';
import { AdBanner } from '../ads';
import { LANGS, LEVEL_LABEL, exampleFor, exampleLangs, tx } from '../words';
import { C } from '../theme';
import { formatWord } from '../scheduler';
import { wordAt } from '../wordPicker';
import { Card, Chip, Row, ScreenHeader } from '../ui';
import { langColor } from '../appearance';
import { ScreenProps } from './types';

export type Tab = 'home' | 'content' | 'look' | 'words' | 'more';

/** "Bugün" ekranı: şu anki kelime + bildirim/widget anahtarları. Ayarlar İçerik ve Görünüm sekmelerinde. */
export function Home({ st, t, update, pro, count, goTo }: ScreenProps & { count: number; goTo: (tab: Tab) => void }) {
  const w = wordAt(new Date(), st);
  const fmt = w ? formatWord(w, st) : null;
  const names = Object.fromEntries(LANGS.map((l) => [l.code, l.name]));

  const [widgetCount, setWidgetCount] = useState(0);
  const loadWidgets = useCallback(async () => {
    if (Platform.OS !== 'android') return;
    try { setWidgetCount((await getWidgetInfo('WordWidget')).length); } catch { setWidgetCount(0); }
  }, []);
  useEffect(() => {
    loadWidgets();
    const sub = AppState.addEventListener('change', (a) => a === 'active' && loadWidgets());
    return () => sub.remove();
  }, [loadWidgets]);
  const addWidget = async () => {
    await addWidgetToHome();
    setTimeout(loadWidgets, 1500);
  };

  const interval = st.intervalMin >= 60 ? `${st.intervalMin / 60} saat` : `${st.intervalMin} dk`;
  const summary = [
    st.langs.map((l) => names[l]).join(' · '),
    st.levels.map((x) => (LEVEL_LABEL[x].split(' · ')[1] ?? 'Sık 1000')).join(', '),
    `${interval}'de bir`,
    st.showExamples ? 'Kelime + cümle' : 'Sadece kelime',
  ];

  return (
    <>
      <ScreenHeader title="Bugün" subtitle="Şu anda ekranında olan kelime" />

      <LinearGradient colors={[t.g1, t.g2]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={h.hero}>
        <Text style={h.heroLabel}>{st.enabled ? 'ŞU ANKİ KELİME' : 'ÖNİZLEME'}</Text>
        <Text style={[h.heroMain, { color: langColor(st, st.langs[0]) }]}>{fmt?.title ?? '—'}</Text>
        {st.langs.slice(1).map((l) => (
          <Text key={l} style={[h.heroLine, { color: langColor(st, l) }]}>{w ? tx(w, l) : ''}</Text>
        ))}
        {st.showExamples && w && exampleFor(w) ? (
          <View style={h.heroExamples}>
            {exampleLangs(st.langs).map((l) => (
              <Text key={l} style={[h.heroExample, { color: langColor(st, l) }]}>{exampleFor(w)![l]}</Text>
            ))}
          </View>
        ) : null}
      </LinearGradient>

      <Card icon="eye" title="Nasıl görünsün?">
        <View style={h.rowBetween}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Text style={h.rowTitle}>Bildirim</Text>
            <Text style={h.rowHint}>{st.enabled ? `Açık · ${count} bildirim planlandı` : 'Kapalı'}</Text>
          </View>
          <Switch value={st.enabled} onValueChange={(enabled) => update({ enabled })}
            trackColor={{ true: t.accent, false: 'rgba(255,255,255,0.2)' }} thumbColor="#fff" />
        </View>

        {Platform.OS === 'android' && (
          <>
            <View style={h.divider} />
            <View style={h.rowBetween}>
              <View style={{ flex: 1, paddingRight: 12 }}>
                <Text style={h.rowTitle}>Widget</Text>
                <Text style={h.rowHint}>{widgetCount > 0 ? `Açık · ana ekranda ${widgetCount} widget` : 'Kapalı · ana ekranda widget yok'}</Text>
              </View>
              <Pressable style={[h.smallBtn, { backgroundColor: widgetCount > 0 ? 'rgba(255,255,255,0.14)' : t.accent }]} onPress={addWidget}>
                <Text style={h.smallBtnText}>{widgetCount > 0 ? 'Bir tane daha' : 'Ekle'}</Text>
              </Pressable>
            </View>
            <View style={h.divider} />
            <Pressable style={h.rowBetween} onPress={() => Linking.openSettings()}>
              <View style={{ flex: 1, paddingRight: 12 }}>
                <Text style={h.rowTitle}>Kilit ekranı</Text>
                <Text style={h.rowHint}>
                  {Number(Platform.Version) >= 36
                    ? 'Destekleniyor: kilit ekranına uzun basıp widget ekleyebilirsin. Bildirimler de görünür.'
                    : 'Kilit ekranında bildirim olarak görünür (widget için Android 16 gerekir).'}
                </Text>
              </View>
              <Text style={[h.link, { color: t.accent }]}>Ayarlar ›</Text>
            </Pressable>
          </>
        )}
      </Card>

      <Card icon="options" title="Şu anki ayarların">
        <Row>
          {summary.map((x) => (
            <View key={x} style={h.tag}><Text style={h.tagText}>{x}</Text></View>
          ))}
        </Row>
        <View style={[h.rowBetween, { marginTop: 14, gap: 10 }]}>
          <Pressable style={[h.pill, { backgroundColor: t.accent }]} onPress={() => goTo('content')}>
            <Text style={h.pillText}>İçeriği düzenle</Text>
          </Pressable>
          <Pressable style={[h.pill, { backgroundColor: 'rgba(255,255,255,0.14)' }]} onPress={() => goTo('look')}>
            <Text style={h.pillText}>Görünümü düzenle</Text>
          </Pressable>
        </View>
      </Card>

      <AdBanner pro={pro} />
    </>
  );
}

const h = StyleSheet.create({
  hero: { borderRadius: 28, padding: 24, marginBottom: 14, minHeight: 150 },
  heroLabel: { color: 'rgba(255,255,255,0.85)', fontSize: 11, letterSpacing: 2, fontWeight: '700' },
  heroMain: { textShadowColor: 'rgba(0,0,0,0.35)', textShadowRadius: 6, textShadowOffset: { width: 0, height: 2 }, fontSize: 42, fontWeight: '800', marginTop: 8 },
  heroLine: { textShadowColor: 'rgba(0,0,0,0.35)', textShadowRadius: 6, textShadowOffset: { width: 0, height: 2 }, fontSize: 24, fontWeight: '700', marginTop: 4 },
  heroExamples: { borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.3)', marginTop: 12, paddingTop: 10, gap: 4 },
  heroExample: { fontStyle: 'italic', fontWeight: '600', fontSize: 15, lineHeight: 21, textShadowColor: 'rgba(0,0,0,0.35)', textShadowRadius: 4 },
  rowBetween: { flexDirection: 'row', alignItems: 'center' },
  rowTitle: { color: C.text, fontSize: 16, fontWeight: '700' },
  rowHint: { color: C.muted, fontSize: 13, marginTop: 3, lineHeight: 18 },
  divider: { height: 1, backgroundColor: 'rgba(255,255,255,0.12)', marginVertical: 14 },
  smallBtn: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 14 },
  smallBtnText: { color: '#fff', fontWeight: '800' },
  link: { fontWeight: '700', fontSize: 14 },
  tag: { backgroundColor: C.chip, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 7, borderWidth: 1, borderColor: C.cardBorder },
  tagText: { color: C.text, fontSize: 13, fontWeight: '600' },
  pill: { flex: 1, paddingVertical: 13, borderRadius: 14, alignItems: 'center' },
  pillText: { color: '#fff', fontWeight: '800', fontSize: 14 },
});
