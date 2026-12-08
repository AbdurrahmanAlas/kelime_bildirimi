import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, AppState, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { DEFAULTS, Settings, getWidgetStamp, loadSettings, saveSettings } from './src/storage';
import {
  ensurePermission, needsReschedule, permissionGranted, rescheduleAll, scheduledCount, sendTest,
} from './src/scheduler';
import { refreshWidgets } from './src/widget/refresh';
import { themeOf } from './src/theme';
import { Backdrop } from './src/Backdrop';
import { NO_PRICES, Prices, buyPro, buySub, initBilling, loadPro, restorePro } from './src/pro';
import { loadAdmin, setAdmin } from './src/proStore';
import * as Battery from 'expo-battery';
import { fetchRemoteConfig, loadCachedConfig } from './src/remoteConfig';
import { setProFlag } from './src/entitlement';
import { Home, Tab } from './src/screens/Home';
import { Content } from './src/screens/Content';
import { Look } from './src/screens/Look';
import { Library } from './src/screens/Library';
import { More } from './src/screens/More';
import { Onboarding } from './src/screens/Onboarding';

const TABS: { id: Tab; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { id: 'home', label: 'Bugün', icon: 'sunny' },
  { id: 'content', label: 'İçerik', icon: 'options' },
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
  const [prices, setPrices] = useState<Prices>(NO_PRICES);
  const [lowPower, setLowPower] = useState(false);
  const [widgetStamp, setStamp] = useState(0);
  // Her zaman en güncel ayar (hızlı art arda dokunuşlarda eski kopyayla ezilmesin)
  const stRef = useRef<Settings>(DEFAULTS);

  const refreshStatus = useCallback(async () => {
    setGranted(await permissionGranted());
    setCount(await scheduledCount());
    setStamp(await getWidgetStamp());
  }, []);

  const [admin, setAdminState] = useState(false);
  const proRef = useRef(false);
  // Pro durumu değişince (satın alma / geri yükleme) kelime havuzu değişir: widget ve bildirimler yenilenir.
  const applyPro = useCallback(async (v: boolean) => {
    if (proRef.current === v) return;
    proRef.current = v;
    setProFlag(v);
    setPro(v);
    if (readyRef.current) {
      await refreshWidgets(stRef.current);
      await rescheduleAll(stRef.current);
      await refreshStatus();
    }
  }, [refreshStatus]);
  const readyRef = useRef(false);

  // Uzak ayar değiştiyse kelime havuzu değişir: ekran, widget ve bildirimler yenilenir
  const applyRemote = useCallback(async (force = false) => {
    if (await fetchRemoteConfig(force)) {
      setSt({ ...stRef.current });
      await refreshWidgets(stRef.current);
      await rescheduleAll(stRef.current);
      await refreshStatus();
    }
  }, [refreshStatus]);

  useEffect(() => {
    (async () => {
      // Pro durumu, kelime seçiminden önce bilinmeli (ilk bildirim planı doğru havuzdan yapılsın).
      setAdminState(await loadAdmin());
      const p = await loadPro();
      proRef.current = p;
      setProFlag(p);
      setPro(p);
      await loadCachedConfig();
      const v = await loadSettings();
      stRef.current = v;
      setSt(v);
      setReady(true);
      readyRef.current = true;
      await refreshWidgets(v);
      await rescheduleAll(v);
      await refreshStatus();
      // Yöneticinin uzaktan belirlediği ücretsiz kelime sayısı (en fazla 6 saatte bir indirilir)
      applyRemote();
    })();
    const sub = AppState.addEventListener('change', (a) => {
      if (a !== 'active') return;
      refreshStatus();
      // Uygulama açılınca widget da güncel kelimeyle yenilenir
      if (readyRef.current) { refreshWidgets(stRef.current); applyRemote(); }
    });
    let cleanup = () => {};
    initBilling(async () => { applyPro(await loadPro()); }).then((b) => { setPrices(b.prices); cleanup = b.cleanup; });
    // Pil tasarrufu: açılıp kapanınca uyarı gösterilir; kapanınca widget ve bildirimler hemen toparlanır
    let lowSub: { remove: () => void } | null = null;
    Battery.isLowPowerModeEnabledAsync().then(setLowPower).catch(() => {});
    try {
      lowSub = Battery.addLowPowerModeListener(({ lowPowerMode }) => {
        setLowPower(lowPowerMode);
        if (!lowPowerMode && readyRef.current) { refreshWidgets(stRef.current); rescheduleAll(stRef.current); }
      });
    } catch {}
    return () => { sub.remove(); cleanup(); lowSub?.remove(); };
  }, [refreshStatus, applyPro, applyRemote]);

  const update = useCallback(async (patch: Partial<Settings>) => {
    let denied = false;
    if (patch.enabled && !(await ensurePermission())) {
      denied = true;
      Alert.alert('İzin gerekli', 'Bildirimleri telefon ayarlarından açmalısın.', [
        { text: 'Vazgeç' }, { text: 'Ayarları aç', onPress: () => Linking.openSettings() },
      ]);
    }
    const before = stRef.current;
    const next: Settings = { ...before, ...patch, ...(denied ? { enabled: false } : {}) };
    stRef.current = next;
    setSt(next);
    await saveSettings(next);
    // Widget hemen güncellenir; yavaş olan bildirim planlaması arkasından, hata verse bile widget etkilenmez.
    await refreshWidgets(next);
    if (needsReschedule(before, next)) await rescheduleAll(next);
    await refreshStatus();
  }, [refreshStatus]);

  const onTest = async () => {
    if (!(await ensurePermission())) return Alert.alert('Bildirim izni verilmedi');
    await sendTest(st);
    Alert.alert('Test gönderildi', '5 saniye içinde sessiz bir bildirim gelmeli. Ekranı kilitleyip kilit ekranında da bak.');
  };

  if (!ready) return null;
  const t = themeOf(st.theme);
  // "Pro'yu gör": kurulum bittiyse Ayarlar'daki Pro kartına götürür (orada seçenekler ve fiyatlar var)
  const onBuy = () => {
    if (!stRef.current.onboarded) Alert.alert('Kelime Pro', "Kurulumu bitirdikten sonra Ayarlar sekmesinden Pro'ya geçebilirsin.");
    else setTab('more');
  };
  const unavailable = () => Alert.alert('Satın alma şu an kullanılamıyor', 'Uygulamayı Google Play üzerinden kurduğundan emin ol ve tekrar dene.');
  const onBuyLifetime = async () => { try { await buyPro(); } catch { unavailable(); } };
  const onBuySub = async () => { try { await buySub(); } catch { unavailable(); } };
  const onAdminChange = () => { setSt({ ...stRef.current }); refreshWidgets(stRef.current); rescheduleAll(stRef.current); };
  const props = { st, t, update, pro, onBuy, admin, onAdminChange };
  if (!st.onboarded) {
    return (
      <>
        <StatusBar style="light" />
        <Onboarding {...props} onDone={refreshStatus} />
      </>
    );
  }
  const onAdmin = async (on: boolean) => {
    await setAdmin(on);
    setAdminState(on);
    await applyPro(await loadPro());
  };
  const onRestore = async () => {
    const ok = await restorePro();
    await applyPro(ok);
    Alert.alert(ok ? 'Satın alımın geri yüklendi' : 'Geri yüklenecek satın alım bulunamadı');
  };

  return (
    <LinearGradient colors={[t.bg1, t.bg2]} style={[s.root, { paddingTop: insets.top }]}>
      <StatusBar style="light" />
      <Backdrop t={t} />
      <ScrollView contentContainerStyle={[s.content, { paddingBottom: 110 + insets.bottom }]} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {tab === 'home' && <Home {...props} count={count} goTo={setTab} lowPower={lowPower} />}
        {tab === 'content' && <Content {...props} />}
        {tab === 'look' && <Look {...props} />}
        {tab === 'words' && <Library {...props} />}
        {tab === 'more' && <More {...props} granted={granted} count={count} onTest={onTest} onAdmin={onAdmin} prices={prices} onBuyLifetime={onBuyLifetime} onBuySub={onBuySub} onRestore={onRestore} widgetStamp={widgetStamp} onRefreshWidget={async () => { await refreshWidgets(stRef.current); await refreshStatus(); }} />}
      </ScrollView>

      <View pointerEvents="box-none" style={[s.tabWrap, { bottom: Math.max(insets.bottom, 8) + 8 }]}>
        <View style={s.tabBar}>
          {TABS.map((x) => {
            const on = tab === x.id;
            return (
              <Pressable key={x.id} style={s.tab} onPress={() => setTab(x.id)}>
                <View style={[s.tabPill, on && { backgroundColor: `${t.accent}33` }]}>
                  <Ionicons name={on ? x.icon : (`${x.icon}-outline` as any)} size={22} color={on ? t.accent : 'rgba(255,255,255,0.6)'} />
                </View>
                <Text style={[s.tabText, on && { color: t.accent }]}>{x.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </LinearGradient>
  );
}

const s = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 20 },
  tabWrap: { position: 'absolute', left: 14, right: 14 },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: 'rgba(16,16,30,0.94)',
    borderRadius: 30,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    paddingVertical: 8,
    paddingHorizontal: 4,
    elevation: 12,
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
  },
  tab: { flex: 1, alignItems: 'center', gap: 2 },
  tabPill: { width: 48, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  tabText: { color: 'rgba(255,255,255,0.55)', fontSize: 10.5, fontWeight: '700' },
});
