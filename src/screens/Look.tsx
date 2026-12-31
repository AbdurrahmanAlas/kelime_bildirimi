import React from 'react';
import { Text, View } from 'react-native';
import { LANGS } from '../words';
import { THEMES, ThemeId, C } from '../theme';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet } from 'react-native';
import { Card, Chip, Row, ScreenHeader, Stepper, Swatches } from '../ui';
import { PALETTE, langColor } from '../appearance';
import { recentWords } from '../wordPicker';
import { WidgetPreview } from '../WidgetPreview';
import { WidgetBg } from '../storage';
import { ScreenProps } from './types';
import { AdBanner } from '../ads';
import { L, lz } from '../i18n';

const BGS: { id: WidgetBg; label: string }[] = lz([
  { id: 'clear', label: 'Şeffaf' },
  { id: 'dark', label: 'Koyu cam' },
  { id: 'color', label: 'Renkli' },
  { id: 'solid', label: 'Düz renk' },
]);

export function Look({ st, t, update, pro }: ScreenProps) {
  const names = Object.fromEntries(LANGS.map((l) => [l.code, l.name]));
  const words = recentWords(st);
  const pct = Math.round(st.fontScale * 100);
  const setScale = (v: number) => update({ fontScale: Math.round(Math.max(0.6, Math.min(2.0, v)) * 10) / 10 });
  const setOpacity = (v: number) => update({ widgetOpacity: Math.max(0, Math.min(100, v)) });

  return (
    <>
      <ScreenHeader emoji="🎨" title={L('Görünüm')} subtitle={L('Değişiklikler anında widget\'a ve bildirime yansır.')} />

      <WidgetPreview st={st} words={words} />

      <Card icon="text" title={L('Yazı boyutu')} hint={L('Widget ve önizlemedeki yazıları büyütüp küçültür')}>
        <Stepper valueText={`%${pct}`} onMinus={() => setScale(st.fontScale - 0.1)} onPlus={() => setScale(st.fontScale + 0.1)} />
      </Card>

      <Card icon="color-fill" title={L('Widget arka planı')}>
        <Row cols={2}>
          {BGS.map((b) => (
            <Chip key={b.id} accent={t.accent} label={b.label} on={st.widgetBg === b.id} onPress={() => update({ widgetBg: b.id })} />
          ))}
        </Row>
        {st.widgetBg !== 'clear' && (
          <View style={{ marginTop: 16 }}>
            <Text style={l.label}>{L('Saydamlık: %{0}', st.widgetOpacity)}</Text>
            <Stepper valueText={`%${st.widgetOpacity}`} onMinus={() => setOpacity(st.widgetOpacity - 10)} onPlus={() => setOpacity(st.widgetOpacity + 10)} />
          </View>
        )}
        {st.widgetBg === 'solid' && (
          <View style={{ marginTop: 16 }}>
            <Text style={l.label}>{L('Arka plan rengi')}</Text>
            <Swatches colors={PALETTE} value={st.widgetSolid} onPick={(c) => update({ widgetSolid: c })} />
          </View>
        )}
        {st.widgetBg === 'color' && (
          <Text style={[l.label, { marginTop: 14 }]}>{L('Renkli arka plan, aşağıdaki temanın renklerini kullanır.')}</Text>
        )}
      </Card>

      <Card icon="color-palette" title={L('Dil renkleri')} hint={L('Her dil için ayrı renk seç')}>
        {st.langs.map((code) => (
          <View key={code} style={{ marginBottom: 14 }}>
            <Text style={[l.langName, { color: langColor(st, code) }]}>{names[code]}</Text>
            <Swatches colors={PALETTE} value={langColor(st, code)}
              onPick={(c) => update({ langColors: { ...st.langColors, [code]: c } })} />
          </View>
        ))}
      </Card>

      <Card icon="grid" title={L('Yerleşim')} hint={L('Kelimeler yan yana (thousand | bin), altında çizgi ve örnek cümleler alt alta')}>
        <Row cols={2}>
          <Chip accent={t.accent} label={L('Yan yana')} on={st.layout === 'row'} onPress={() => update({ layout: 'row' })} />
          <Chip accent={t.accent} label={L('Alt alta')} on={st.layout === 'column'} onPress={() => update({ layout: 'column' })} />
        </Row>
        <View style={{ height: 12 }} />
        <Row cols={2}>
          <Chip accent={t.accent} label={L('Oklar açık')} on={st.showArrows} onPress={() => update({ showArrows: true })} />
          <Chip accent={t.accent} label={L('Oklar kapalı')} on={!st.showArrows} onPress={() => update({ showArrows: false })} />
        </Row>
        <View style={{ height: 12 }} />
        <Row cols={2}>
          <Chip accent={t.accent} label={L('Çizgiler açık')} on={st.showLines} onPress={() => update({ showLines: true })} />
          <Chip accent={t.accent} label={L('Çizgiler kapalı')} on={!st.showLines} onPress={() => update({ showLines: false })} />
        </Row>
        <View style={{ height: 12 }} />
        <Row cols={2}>
          <Chip accent={t.accent} label={L('Emoji açık 😀')} on={st.showEmoji !== false} onPress={() => update({ showEmoji: true })} />
          <Chip accent={t.accent} label={L('Emoji kapalı')} on={st.showEmoji === false} onPress={() => update({ showEmoji: false })} />
        </Row>
        <Text style={[l.label, { marginTop: 10 }]}>{L('‹ › oklarına dokununca önceki / sıradaki kelime gelir. Cümleler yalnızca widget yeterince yüksekse görünür: widget\'ı uzun basıp yukarı doğru büyüt. Cümle ve kelime sayısı İçerik sekmesinde.')}</Text>
      </Card>

      <Card icon="brush" title={L('Yazı stili')}>
        <Row cols={2}>
          <Chip accent={t.accent} label={L('Gölge açık')} on={st.shadow} onPress={() => update({ shadow: true })} />
          <Chip accent={t.accent} label={L('Gölge kapalı')} on={!st.shadow} onPress={() => update({ shadow: false })} />
        </Row>
        <View style={{ height: 12 }} />
        <Row cols={2}>
          <Chip accent={t.accent} label={L('Ortala')} on={st.align === 'center'} onPress={() => update({ align: 'center' })} />
          <Chip accent={t.accent} label={L('Sola yasla')} on={st.align === 'left'} onPress={() => update({ align: 'left' })} />
        </Row>
      </Card>

      <Card icon="sparkles" title={L('Tema')} hint={L('Uygulama, renkli widget ve bildirim vurgu rengi')}>
        <View style={l.themes}>
          {THEMES.map((th) => (
            <Pressable key={th.id} onPress={() => update({ theme: th.id as ThemeId })} style={l.themeItem}>
              <LinearGradient colors={[th.g1, th.g2]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                style={[l.swatch, st.theme === th.id && l.swatchOn]} />
              <Text style={[l.themeName, st.theme === th.id && { color: C.text }]}>{th.name}</Text>
            </Pressable>
          ))}
        </View>
      </Card>

      <Card icon="help-circle" title={L('Widget nasıl eklenir?')}
        hint={L('Ana ekranda boş bir yere uzun bas → Widget\'lar → Kelime Pop. Android 16 ve üstünde kilit ekranına da eklenebilir.')} />

      <AdBanner pro={pro} />
    </>
  );
}

const l = StyleSheet.create({
  title: { color: C.text, fontSize: 30, fontWeight: '800', marginTop: 12 },
  sub: { color: C.muted, fontSize: 14, marginTop: 6, marginBottom: 18, lineHeight: 20 },
  label: { color: C.muted, fontSize: 13, marginBottom: 8 },
  langName: { fontSize: 15, fontWeight: '700', marginBottom: 8 },
  themes: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  themeItem: { alignItems: 'center', width: 62 },
  swatch: { width: 54, height: 54, borderRadius: 18, borderWidth: 2, borderColor: 'transparent' },
  swatchOn: { borderColor: '#fff' },
  themeName: { color: C.muted, fontSize: 11, marginTop: 6, textAlign: 'center' },
});
