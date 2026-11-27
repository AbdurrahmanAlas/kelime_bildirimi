import React from 'react';
import { Alert, Platform, Pressable, Switch, Text, View } from 'react-native';
import { requestPinWidget } from 'react-native-android-widget';
import { LinearGradient } from 'expo-linear-gradient';
import { LANGS, LEVELS, LEVEL_LABEL, Lang, Level, tx } from '../words';
import { LANG_COLORS, C } from '../theme';
import { formatWord } from '../scheduler';
import { wordAt } from '../wordPicker';
import { Card, Chip, Row, Stepper } from '../ui';
import { langColor } from '../appearance';
import { ScreenProps } from './types';
import { StyleSheet } from 'react-native';

const INTERVALS = [
  { label: '5 dk', min: 5 },
  { label: '10 dk', min: 10 },
  { label: '15 dk', min: 15 },
  { label: '30 dk', min: 30 },
  { label: '1 saat', min: 60 },
  { label: '2 saat', min: 120 },
];

export function Home({ st, t, update, count }: ScreenProps & { count: number }) {
  const names = Object.fromEntries(LANGS.map((l) => [l.code, l.name]));
  const w = wordAt(new Date(), st);
  const fmt = w ? formatWord(w, st) : null;

  const toggleLang = (code: Lang) => {
    const has = st.langs.includes(code);
    if (has && st.langs.length <= 2) return Alert.alert('En az 2 dil seçmelisin');
    if (!has && st.langs.length >= 5) return Alert.alert('En fazla 5 dil seçebilirsin');
    update({ langs: has ? st.langs.filter((l) => l !== code) : [...st.langs, code] });
  };
  const setPrimary = (code: Lang) => update({ langs: [code, ...st.langs.filter((l) => l !== code)] });
  const toggleLevel = (lv: Level) => {
    const has = st.levels.includes(lv);
    if (has && st.levels.length === 1) return;
    update({ levels: has ? st.levels.filter((x) => x !== lv) : [...st.levels, lv] });
  };

  const addWidget = async () => {
    let ok = false;
    try { ok = await requestPinWidget({ widgetName: 'WordWidget' }); } catch { ok = false; }
    if (!ok) {
      Alert.alert(
        'Widget ekle',
        "Ana ekranda boş bir yere uzun bas → Widget'lar → Kelime Bildirimi'ni seç ve ana ekrana sürükle."
      );
    }
  };

  return (
    <>
      <Text style={[h.brand, { color: t.g2 }]}>KELİME</Text>
      <Text style={h.title}>Her gün yeni kelimeler</Text>
      <Text style={h.sub}>Kelimeler bildirim ve widget olarak telefonuna gelir.</Text>

      <LinearGradient colors={[t.g1, t.g2]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={h.hero}>
        <Text style={h.heroLabel}>{st.enabled ? 'ŞU ANKİ KELİME' : 'ÖNİZLEME'}</Text>
        <Text style={[h.heroMain, { color: langColor(st, st.langs[0]) }]}>{fmt?.title ?? '—'}</Text>
        {st.langs.slice(1).map((l) => (
          <Text key={l} style={[h.heroLine, { color: langColor(st, l) }]}>{w ? tx(w, l) : ''}</Text>
        ))}
      </LinearGradient>

      {Platform.OS === 'android' && (
        <Card title="Ana ekranda göster" hint="Kelimeler bildirim gibi değil, duvar kâğıdının bir parçası gibi ana ekranda durur. Boyut, renk ve arka planı Görünüm sekmesinden ayarla.">
          <Pressable style={[h.addBtn, { backgroundColor: t.accent }]} onPress={addWidget}>
            <Text style={h.addBtnText}>Widget'ı ana ekrana ekle</Text>
          </Pressable>
        </Card>
      )}

      <Card>
        <View style={h.rowBetween}>
          <View style={{ flex: 1 }}>
            <Text style={h.rowTitle}>Kelime bildirimleri</Text>
            <Text style={h.rowHint}>{st.enabled ? `Açık · ${count} bildirim planlandı` : 'Kapalı · sadece widget kullanabilirsin'}</Text>
          </View>
          <Switch value={st.enabled} onValueChange={(enabled) => update({ enabled })}
            trackColor={{ true: t.accent, false: 'rgba(255,255,255,0.2)' }} thumbColor="#fff" />
        </View>
      </Card>

      <Card title="Diller" hint="2 ile 5 dil arasında seç">
        <Row>
          {LANGS.map((l) => (
            <Chip key={l.code} accent={t.accent} label={l.name} on={st.langs.includes(l.code)} onPress={() => toggleLang(l.code)} />
          ))}
        </Row>
        <Text style={h.subLabel}>Ana dil (en büyük yazılır)</Text>
        <Row>
          {st.langs.map((code, i) => (
            <Chip key={code} accent={t.accent} label={`${i === 0 ? '★ ' : ''}${names[code]}`} on={i === 0} onPress={() => setPrimary(code)} />
          ))}
        </Row>
      </Card>

      <Card title="Seviye" hint={st.langs.some((l) => l === 'es' || l === 'fr') ? "Bir ya da birkaç seviye seç. Not: 'Sık kullanılan 1000' kelimelerinin İspanyolca ve Fransızcası henüz yok, o dillerle sadece A1-B2 kelimeleri gelir." : "Bir ya da birkaç seviye seç"}>
        <Row>
          {LEVELS.map((lv) => (
            <Chip key={lv} accent={t.accent} label={LEVEL_LABEL[lv]} on={st.levels.includes(lv)} onPress={() => toggleLevel(lv)} />
          ))}
        </Row>
      </Card>

      <Card title="Sıklık" hint="Ne kadar sürede bir yeni kelime gelsin">
        <Row>
          {INTERVALS.map((i) => (
            <Chip key={i.min} accent={t.accent} label={i.label} on={st.intervalMin === i.min} onPress={() => update({ intervalMin: i.min })} />
          ))}
        </Row>
      </Card>

      <Card title="Yazı boyutu" hint="Widget ve bildirimdeki kelimeleri büyütüp küçültür. Daha fazla ayar için Görünüm sekmesi.">
        <Stepper valueText={`%${Math.round(st.fontScale * 100)}`}
          onMinus={() => update({ fontScale: Math.round(Math.max(0.6, st.fontScale - 0.1) * 10) / 10 })}
          onPlus={() => update({ fontScale: Math.round(Math.min(2.0, st.fontScale + 0.1) * 10) / 10 })} />
      </Card>

      <Card title="Ekranda kalacak kelime" hint={st.visibleCount > 0
        ? `Aynı anda en fazla ${st.visibleCount} kelime görünür (widget ve bildirim), eskiler kendiliğinden silinir (döngü)`
        : 'Sınırsız: bildirimler sen silene kadar birikir'}>
        <Stepper valueText={st.visibleCount > 0 ? String(st.visibleCount) : 'Sınırsız'}
          onMinus={() => update({ visibleCount: Math.max(0, st.visibleCount - 1) })}
          onPlus={() => update({ visibleCount: Math.min(10, st.visibleCount + 1) })} />
      </Card>

      <Card title="Saat aralığı" hint="Sadece bu saatler arasında bildirim gelir">
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Stepper label="Başlangıç" valueText={`${String(st.startHour).padStart(2, '0')}:00`}
            onMinus={() => update({ startHour: Math.max(0, st.startHour - 1) })}
            onPlus={() => update({ startHour: Math.min(st.endHour - 1, st.startHour + 1) })} />
          <Stepper label="Bitiş" valueText={`${String(st.endHour).padStart(2, '0')}:00`}
            onMinus={() => update({ endHour: Math.max(st.startHour + 1, st.endHour - 1) })}
            onPlus={() => update({ endHour: Math.min(24, st.endHour + 1) })} />
        </View>
      </Card>
    </>
  );
}

const h = StyleSheet.create({
  brand: { fontSize: 12, fontWeight: '800', letterSpacing: 3, marginTop: 12 },
  title: { color: C.text, fontSize: 30, fontWeight: '800', marginTop: 6 },
  sub: { color: C.muted, fontSize: 15, marginTop: 6, marginBottom: 20 },
  hero: { borderRadius: 28, padding: 24, marginBottom: 14, minHeight: 150 },
  heroLabel: { color: 'rgba(255,255,255,0.85)', fontSize: 11, letterSpacing: 2, fontWeight: '700' },
  heroMain: { textShadowColor: 'rgba(0,0,0,0.35)', textShadowRadius: 6, textShadowOffset: { width: 0, height: 2 }, fontSize: 42, fontWeight: '800', marginTop: 8 },
  heroLine: { textShadowColor: 'rgba(0,0,0,0.35)', textShadowRadius: 6, textShadowOffset: { width: 0, height: 2 }, fontSize: 24, fontWeight: '700', marginTop: 4 },
  addBtn: { paddingVertical: 14, borderRadius: 16, alignItems: 'center' },
  addBtnText: { color: '#fff', fontWeight: '800', fontSize: 16 },
  rowBetween: { flexDirection: 'row', alignItems: 'center' },
  rowTitle: { color: C.text, fontSize: 17, fontWeight: '700' },
  rowHint: { color: C.muted, fontSize: 13, marginTop: 4 },
  subLabel: { color: C.muted, fontSize: 13, marginTop: 16, marginBottom: 8 },
});
