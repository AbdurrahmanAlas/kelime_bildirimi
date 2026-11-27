import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LANGS, LEVELS, Lang, Level } from './src/words';
import { DEFAULTS, Settings, loadSettings, saveSettings } from './src/storage';
import { ensurePermission, rescheduleAll } from './src/scheduler';

const INTERVALS = [
  { label: '10 dk', min: 10 },
  { label: '30 dk', min: 30 },
  { label: '1 saat', min: 60 },
  { label: '2 saat', min: 120 },
];

export default function App() {
  const [s, setS] = useState<Settings>(DEFAULTS);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    loadSettings().then(async (v) => {
      setS(v);
      setReady(true);
      await rescheduleAll(v); // açılışta bildirim listesini yenile
    });
  }, []);

  const update = async (patch: Partial<Settings>) => {
    const next = { ...s, ...patch };
    if (next.enabled && !(await ensurePermission())) {
      Alert.alert('İzin gerekli', 'Bildirimleri ayarlardan açmalısın.');
      next.enabled = false;
    }
    setS(next);
    await saveSettings(next);
    await rescheduleAll(next);
  };

  const toggleLang = (code: Lang) => {
    const has = s.langs.includes(code);
    if (has && s.langs.length <= 2) return Alert.alert('En az 2 dil seçmelisin');
    if (!has && s.langs.length >= 5) return Alert.alert('En fazla 5 dil');
    update({ langs: has ? s.langs.filter((l) => l !== code) : [...s.langs, code] });
  };

  const toggleLevel = (lv: Level) => {
    const has = s.levels.includes(lv);
    if (has && s.levels.length === 1) return;
    update({ levels: has ? s.levels.filter((x) => x !== lv) : [...s.levels, lv] });
  };

  if (!ready) return null;

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <StatusBar style="light" />
      <Text style={styles.title}>Kelime Bildirimi</Text>
      <Text style={styles.sub}>Kilit ekranında yeni kelimeler öğren.</Text>

      <View style={styles.row}>
        <Text style={styles.label}>Bildirimleri aç</Text>
        <Switch value={s.enabled} onValueChange={(enabled) => update({ enabled })} />
      </View>

      <Text style={styles.section}>Diller (ilki ana dil, 2-5 seç)</Text>
      <View style={styles.chips}>
        {LANGS.map((l) => {
          const idx = s.langs.indexOf(l.code);
          return (
            <Pressable key={l.code} onPress={() => toggleLang(l.code)}
              style={[styles.chip, idx >= 0 && styles.chipOn]}>
              <Text style={styles.chipText}>{idx >= 0 ? `${idx + 1}. ` : ''}{l.name}</Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.section}>Seviye</Text>
      <View style={styles.chips}>
        {LEVELS.map((lv) => (
          <Pressable key={lv} onPress={() => toggleLevel(lv)}
            style={[styles.chip, s.levels.includes(lv) && styles.chipOn]}>
            <Text style={styles.chipText}>{lv === 'A1' ? 'Başlangıç (A1)' : 'Orta (B1)'}</Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.section}>Sıklık</Text>
      <View style={styles.chips}>
        {INTERVALS.map((i) => (
          <Pressable key={i.min} onPress={() => update({ intervalMin: i.min })}
            style={[styles.chip, s.intervalMin === i.min && styles.chipOn]}>
            <Text style={styles.chipText}>{i.label}</Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.section}>Saat aralığı</Text>
      <View style={styles.row}>
        <Text style={styles.label}>{s.startHour}:00 – {s.endHour}:00</Text>
        <View style={styles.chips}>
          <Pressable style={styles.chip} onPress={() => update({ startHour: (s.startHour + 1) % 23 })}>
            <Text style={styles.chipText}>Başlangıç +1</Text>
          </Pressable>
          <Pressable style={styles.chip} onPress={() => update({ endHour: s.endHour >= 24 ? 12 : s.endHour + 1 })}>
            <Text style={styles.chipText}>Bitiş +1</Text>
          </Pressable>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0b1220' },
  content: { padding: 24, paddingTop: 72 },
  title: { color: '#fff', fontSize: 30, fontWeight: '800' },
  sub: { color: '#9aa7bd', marginTop: 4, marginBottom: 24 },
  section: { color: '#fff', fontSize: 16, fontWeight: '700', marginTop: 24, marginBottom: 10 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  label: { color: '#fff', fontSize: 16 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: '#1c2638' },
  chipOn: { backgroundColor: '#3b6cf6' },
  chipText: { color: '#fff' },
});
