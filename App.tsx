import { useCallback, useEffect, useState } from 'react';
import {
  Alert, AppState, Linking, Platform, Pressable, ScrollView, StatusBar as RNStatusBar,
  StyleSheet, Switch, Text, View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LANGS, LEVELS, Lang, Level } from './src/words';
import { DEFAULTS, Settings, loadSettings, saveSettings } from './src/storage';
import {
  ensurePermission, formatWord, permissionGranted, rescheduleAll, scheduledCount, sendTest,
} from './src/scheduler';
import { wordAt } from './src/wordPicker';
import { refreshWidgets } from './src/widget/refresh';
import { C } from './src/theme';

const INTERVALS = [
  { label: '10 dk', min: 10 },
  { label: '30 dk', min: 30 },
  { label: '1 saat', min: 60 },
  { label: '2 saat', min: 120 },
];
const LEVEL_LABEL: Record<Level, string> = { A1: 'Başlangıç · A1', B1: 'Orta · B1' };

function Card({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <View style={s.card}>
      <Text style={s.cardTitle}>{title}</Text>
      {hint ? <Text style={s.cardHint}>{hint}</Text> : null}
      <View style={{ marginTop: 12 }}>{children}</View>
    </View>
  );
}

function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[s.chip, on && s.chipOn]}>
      <Text style={[s.chipText, on && s.chipTextOn]}>{label}</Text>
    </Pressable>
  );
}

function Stepper({ label, value, onMinus, onPlus }: {
  label: string; value: number; onMinus: () => void; onPlus: () => void;
}) {
  return (
    <View style={s.stepper}>
      <Text style={s.stepLabel}>{label}</Text>
      <View style={s.stepRow}>
        <Pressable style={s.stepBtn} onPress={onMinus}><Text style={s.stepBtnText}>−</Text></Pressable>
        <Text style={s.stepValue}>{String(value).padStart(2, '0')}:00</Text>
        <Pressable style={s.stepBtn} onPress={onPlus}><Text style={s.stepBtnText}>+</Text></Pressable>
      </View>
    </View>
  );
}

export default function App() {
  const [st, setSt] = useState<Settings>(DEFAULTS);
  const [ready, setReady] = useState(false);
  const [granted, setGranted] = useState<boolean | null>(null);
  const [count, setCount] = useState(0);

  const refreshStatus = useCallback(async () => {
    setGranted(await permissionGranted());
    setCount(await scheduledCount());
  }, []);

  useEffect(() => {
    loadSettings().then(async (v) => {
      setSt(v);
      setReady(true);
      await rescheduleAll(v);
      await refreshWidgets(v);
      await refreshStatus();
    });
    const sub = AppState.addEventListener('change', (a) => a === 'active' && refreshStatus());
    return () => sub.remove();
  }, [refreshStatus]);

  const update = async (patch: Partial<Settings>) => {
    const next = { ...st, ...patch };
    if (patch.enabled && !(await ensurePermission())) {
      Alert.alert('İzin gerekli', 'Bildirimleri telefon ayarlarından açmalısın.', [
        { text: 'Vazgeç' }, { text: 'Ayarları aç', onPress: () => Linking.openSettings() },
      ]);
      next.enabled = false;
    }
    setSt(next);
    await saveSettings(next);
    await rescheduleAll(next);
    await refreshWidgets(next);
    await refreshStatus();
  };

  const toggleLang = (code: Lang) => {
    const has = st.langs.includes(code);
    if (has && st.langs.length <= 2) return Alert.alert('En az 2 dil seçmelisin');
    if (!has && st.langs.length >= 5) return Alert.alert('En fazla 5 dil seçebilirsin');
    update({ langs: has ? st.langs.filter((l) => l !== code) : [...st.langs, code] });
  };
  const setPrimary = (code: Lang) =>
    update({ langs: [code, ...st.langs.filter((l) => l !== code)] });
  const toggleLevel = (lv: Level) => {
    const has = st.levels.includes(lv);
    if (has && st.levels.length === 1) return;
    update({ levels: has ? st.levels.filter((x) => x !== lv) : [...st.levels, lv] });
  };

  const onTest = async () => {
    if (!(await ensurePermission())) return Alert.alert('Bildirim izni verilmedi');
    await sendTest(st);
    Alert.alert('Test gönderildi', '5 saniye içinde bildirim gelmeli. Ekranı kilitleyip kilit ekranında da bak.');
  };

  if (!ready) return null;

  const preview = wordAt(new Date(), st);
  const fmt = preview ? formatWord(preview, st) : null;
  const names = Object.fromEntries(LANGS.map((l) => [l.code, l.name]));

  return (
    <View style={s.root}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        <Text style={s.brand}>KELİME</Text>
        <Text style={s.title}>Her gün yeni kelimeler</Text>
        <Text style={s.sub}>Kelimeler bildirim ve widget olarak telefonuna gelir.</Text>

        <View style={s.hero}>
          <Text style={s.heroLabel}>{st.enabled ? 'ŞU ANKİ KELİME' : 'ÖNİZLEME'}</Text>
          <Text style={s.heroMain}>{fmt?.title ?? '—'}</Text>
          {fmt?.body.split('\n').map((line) => (
            <Text key={line} style={s.heroLine}>{line}</Text>
          ))}
        </View>

        <View style={[s.card, s.rowCard]}>
          <View style={{ flex: 1 }}>
            <Text style={s.cardTitle}>Kelime bildirimleri</Text>
            <Text style={s.cardHint}>
              {st.enabled ? `Açık · ${count} bildirim planlandı` : 'Kapalı'}
            </Text>
          </View>
          <Switch
            value={st.enabled}
            onValueChange={(enabled) => update({ enabled })}
            trackColor={{ true: C.accent, false: C.border }}
            thumbColor="#fff"
          />
        </View>

        <Card title="Diller" hint="2 ile 5 dil arasında seç">
          <View style={s.chips}>
            {LANGS.map((l) => (
              <Chip key={l.code} label={l.name} on={st.langs.includes(l.code)} onPress={() => toggleLang(l.code)} />
            ))}
          </View>
          <Text style={s.subLabel}>Ana dil (bildirim başlığında görünür)</Text>
          <View style={s.chips}>
            {st.langs.map((code, i) => (
              <Chip key={code} label={`${i === 0 ? '★ ' : ''}${names[code]}`} on={i === 0} onPress={() => setPrimary(code)} />
            ))}
          </View>
        </Card>

        <Card title="Seviye">
          <View style={s.chips}>
            {LEVELS.map((lv) => (
              <Chip key={lv} label={LEVEL_LABEL[lv]} on={st.levels.includes(lv)} onPress={() => toggleLevel(lv)} />
            ))}
          </View>
        </Card>

        <Card title="Sıklık" hint="Ne kadar sürede bir yeni kelime gelsin">
          <View style={s.chips}>
            {INTERVALS.map((i) => (
              <Chip key={i.min} label={i.label} on={st.intervalMin === i.min} onPress={() => update({ intervalMin: i.min })} />
            ))}
          </View>
        </Card>

        <Card title="Saat aralığı" hint="Sadece bu saatler arasında bildirim gelir">
          <View style={s.stepRowWrap}>
            <Stepper label="Başlangıç" value={st.startHour}
              onMinus={() => update({ startHour: Math.max(0, st.startHour - 1) })}
              onPlus={() => update({ startHour: Math.min(st.endHour - 1, st.startHour + 1) })} />
            <Stepper label="Bitiş" value={st.endHour}
              onMinus={() => update({ endHour: Math.max(st.startHour + 1, st.endHour - 1) })}
              onPlus={() => update({ endHour: Math.min(24, st.endHour + 1) })} />
          </View>
        </Card>

        <Card title="Bildirim durumu">
          <View style={s.statusRow}>
            <View style={[s.dot, { backgroundColor: granted ? C.success : C.danger }]} />
            <Text style={s.statusText}>
              {granted ? 'Bildirim izni verildi' : 'Bildirim izni yok'}
            </Text>
          </View>
          <View style={s.btnRow}>
            <Pressable style={s.btnPrimary} onPress={onTest}>
              <Text style={s.btnPrimaryText}>Test bildirimi gönder</Text>
            </Pressable>
            <Pressable style={s.btnGhost} onPress={() => Linking.openSettings()}>
              <Text style={s.btnGhostText}>Telefon ayarları</Text>
            </Pressable>
          </View>
          {Platform.OS === 'android' && (
            <Text style={s.tip}>
              Bildirim gelmiyorsa: Telefon ayarları → Pil → bu uygulama için "Kısıtlama yok" seç ve
              "Otomatik başlatma"ya izin ver (Xiaomi, Oppo, Huawei vb.).
            </Text>
          )}
        </Card>

        <Card title="Widget" hint="Ana ekranda boş bir yere uzun bas → Widget'lar → Kelime Bildirimi. Android 16 ve üstünde kilit ekranına da eklenebilir.">
          <View />
        </Card>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg, paddingTop: RNStatusBar.currentHeight ?? 44 },
  content: { padding: 20, paddingBottom: 48 },
  brand: { color: C.accent, fontSize: 12, fontWeight: '800', letterSpacing: 3, marginTop: 12 },
  title: { color: C.text, fontSize: 30, fontWeight: '800', marginTop: 6 },
  sub: { color: C.muted, fontSize: 15, marginTop: 6, marginBottom: 20 },
  hero: { backgroundColor: C.cardAlt, borderRadius: 24, padding: 22, borderWidth: 1, borderColor: C.border, marginBottom: 14 },
  heroLabel: { color: C.muted, fontSize: 11, letterSpacing: 2, fontWeight: '700' },
  heroMain: { color: C.text, fontSize: 34, fontWeight: '800', marginTop: 8 },
  heroLine: { color: '#9DB4FF', fontSize: 16, marginTop: 6 },
  card: { backgroundColor: C.card, borderRadius: 20, padding: 18, borderWidth: 1, borderColor: C.border, marginBottom: 14 },
  rowCard: { flexDirection: 'row', alignItems: 'center' },
  cardTitle: { color: C.text, fontSize: 17, fontWeight: '700' },
  cardHint: { color: C.muted, fontSize: 13, marginTop: 4, lineHeight: 18 },
  subLabel: { color: C.muted, fontSize: 13, marginTop: 16, marginBottom: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 14, backgroundColor: C.bg, borderWidth: 1, borderColor: C.border },
  chipOn: { backgroundColor: C.accent, borderColor: C.accent },
  chipText: { color: C.muted, fontWeight: '600' },
  chipTextOn: { color: '#fff' },
  stepRowWrap: { flexDirection: 'row', gap: 12 },
  stepper: { flex: 1 },
  stepLabel: { color: C.muted, fontSize: 13, marginBottom: 8 },
  stepRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: C.bg, borderRadius: 14, borderWidth: 1, borderColor: C.border, padding: 6 },
  stepBtn: { width: 38, height: 38, borderRadius: 10, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center' },
  stepBtnText: { color: C.text, fontSize: 20, fontWeight: '700' },
  stepValue: { color: C.text, fontSize: 17, fontWeight: '700' },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  statusText: { color: C.text, fontSize: 15 },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 14, flexWrap: 'wrap' },
  btnPrimary: { backgroundColor: C.accent, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 14 },
  btnPrimaryText: { color: '#fff', fontWeight: '700' },
  btnGhost: { borderWidth: 1, borderColor: C.border, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 14 },
  btnGhostText: { color: C.text, fontWeight: '600' },
  tip: { color: C.warn, fontSize: 13, marginTop: 14, lineHeight: 19 },
});
