import { useCallback, useEffect, useState } from 'react';
import { Alert, AppState, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { DEFAULTS, Settings, loadSettings, saveSettings } from './src/storage';
import {
  ensurePermission, permissionGranted, rescheduleAll, scheduledCount, sendTest,
} from './src/scheduler';
import { refreshWidgets } from './src/widget/refresh';
import { themeOf } from './src/theme';
import { buyPro, initBilling, loadPro, restorePro } from './src/pro';
import { Home } from './src/screens/Home';
import { Look } from './src/screens/Look';
import { Library } from './src/screens/Library';
import { More } from './src/screens/More';
import { Onboarding } from './src/screens/Onboarding';

type Tab = 'home' | 'look' | 'words' | 'more';
const TABS: { id: Tab; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { id: 'home', label: 'Bugün', icon: 'sunny' },
  { id: 'look', label: 'Görünüm', icon: 'color-palette' },
  { id: 'words', label: 'Kelimeler', icon: 'library' },
  { id: 'more', label: 'Ayarlar', icon: 'settings' },
];

export default function App() {
  return (
    <SafeAreaProvider>
      <Main />
    </SafeAreaProvider>
  );
}

function Main() {
  const insets = useSafeAreaInsets();
  const [st, setSt] = useState<Settings>(DEFAULTS);
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState<Tab>('home');
  const [granted, setGranted] = useState<boolean | null>(null);
  const [count, setCount] = useState(0);
  const [pro, setPro] = useState(false);
  const [price, setPrice] = useState<string | null>(null);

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
    loadPro().then(setPro);
    let cleanup = () => {};
    initBilling(setPro).then((b) => { setPrice(b.price); cleanup = b.cleanup; });
    return () => { sub.remove(); cleanup(); };
  }, [refreshStatus]);

  const update = useCallback(async (patch: Partial<Settings>) => {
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
  }, [st, refreshStatus]);

  const onTest = async () => {
    if (!(await ensurePermission())) return Alert.alert('Bildirim izni verilmedi');
    await sendTest(st);
    Alert.alert('Test gönderildi', '5 saniye içinde sessiz bir bildirim gelmeli. Ekranı kilitleyip kilit ekranında da bak.');
  };

  if (!ready) return null;
  const t = themeOf(st.theme);
  const props = { st, t, update, pro };
  if (!st.onboarded) {
    return (
      <>
        <StatusBar style="light" />
        <Onboarding {...props} onDone={refreshStatus} />
      </>
    );
  }
  const onBuy = async () => {
    try { await buyPro(); } catch { Alert.alert('Satın alma şu an kullanılamıyor', 'Uygulamayı Google Play üzerinden kurduğundan emin ol ve tekrar dene.'); }
  };
  const onRestore = async () => {
    const ok = await restorePro();
    if (ok) setPro(true);
    Alert.alert(ok ? 'Satın alımın geri yüklendi' : 'Geri yüklenecek satın alım bulunamadı');
  };

  return (
    <LinearGradient colors={[t.bg1, t.bg2]} style={[s.root, { paddingTop: insets.top }]}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {tab === 'home' && <Home {...props} count={count} />}
        {tab === 'look' && <Look {...props} />}
        {tab === 'words' && <Library {...props} />}
        {tab === 'more' && <More {...props} granted={granted} count={count} onTest={onTest} price={price} onBuy={onBuy} onRestore={onRestore} />}
      </ScrollView>

      <View style={[s.tabBar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        {TABS.map((x) => {
          const on = tab === x.id;
          return (
            <Pressable key={x.id} style={s.tab} onPress={() => setTab(x.id)}>
              <Ionicons name={on ? x.icon : (`${x.icon}-outline` as any)} size={24} color={on ? t.accent : 'rgba(255,255,255,0.55)'} />
              <Text style={[s.tabText, on && { color: t.accent }]}>{x.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </LinearGradient>
  );
}

const s = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 20, paddingBottom: 24 },
  tabBar: { flexDirection: 'row', backgroundColor: 'rgba(0,0,0,0.35)', borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.1)', paddingTop: 10 },
  tab: { flex: 1, alignItems: 'center', gap: 2 },
  tabText: { color: 'rgba(255,255,255,0.55)', fontSize: 11, fontWeight: '600' },
});
