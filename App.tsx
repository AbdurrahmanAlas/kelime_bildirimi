import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Animated, AppState, Easing, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { DEFAULTS, Settings, getWidgetStamp, loadSettings, saveSettings } from './src/storage';
import {
  ensurePermission, needsReschedule, permissionGranted, rescheduleAll, scheduledCount, sendTest, showNow } from './src/scheduler';
import { refreshWidgets } from './src/widget/refresh';
import { themeOf } from './src/theme';
import { loadRecent } from './src/recent';
import { Backdrop } from './src/Backdrop';
import { NO_PRICES, Prices, buyPro, buySub, initBilling, loadPro, restorePro } from './src/pro';
import { loadAdmin, setAdmin } from './src/proStore';
import * as Battery from 'expo-battery';
import { fetchRemoteConfig, loadCachedConfig } from './src/remoteConfig';
import { setProFlag } from './src/entitlement';
import { loadAccess, subscribeTrial, trialActive } from './src/trial';
import { Home, Tab } from './src/screens/Home';
import { Content } from './src/screens/Content';
import { Look } from './src/screens/Look';
import { Library } from './src/screens/Library';
import { Learn } from './src/screens/Learn';
import { Journey } from './src/screens/Journey';
import { SubTabs } from './src/ui';
import { widgetAlarmSet } from './modules/keepalive';
import { getProgress, loadProgress, setProgressListener } from './src/progress';
import { setVoiceOverrides, warmUpSpeech } from './src/speech';
import { scheduleStreakReminders } from './src/streak';
import { More } from './src/screens/More';
import { Onboarding } from './src/screens/Onboarding';
import { L, defaultLangs, initLang, lz, onLang, uiLang } from './src/i18n';

const TABS: { id: Tab; label: string; icon: keyof typeof Ionicons.glyphMap; color: string }[] = lz([
  { id: 'learn', label: 'Öğren', icon: 'game-controller', color: '#34d399' },
  { id: 'home', label: 'Bugün', icon: 'sunny', color: '#fbbf24' },
  { id: 'words', label: 'Kelimeler', icon: 'library', color: '#60a5fa' },
  { id: 'journey', label: 'Yolculuk', icon: 'rocket', color: '#c084fc' },
  { id: 'more', label: 'Ayarlar', icon: 'settings', color: '#fb923c' },
]);

/** Alt sekme düğmesi: seçilince simge yaylanarak büyür ve renklenir. */
function TabButton({ icon, label, on, accent, onPress }: { icon: keyof typeof Ionicons.glyphMap; label: string; on: boolean; accent: string; onPress: () => void }) {
  // accent: bu sekmenin kendi rengi
  const sc = useRef(new Animated.Value(on ? 1 : 0)).current;
  useEffect(() => {
    Animated.spring(sc, { toValue: on ? 1 : 0, friction: 5, tension: 180, useNativeDriver: true }).start();
  }, [on, sc]);
  return (
    <Pressable style={s.tab} onPress={onPress}>
      <Animated.View style={[s.tabPill, on && { backgroundColor: `${accent}40`, borderWidth: 1, borderColor: `${accent}88` }, { transform: [{ scale: sc.interpolate({ inputRange: [0, 1], outputRange: [1, 1.18] }) }, { translateY: sc.interpolate({ inputRange: [0, 1], outputRange: [0, -3] }) }] }]}>
        <Ionicons name={on ? icon : (`${icon}-outline` as any)} size={22} color={on ? accent : `${accent}cc`} />
      </Animated.View>
      <Text style={[s.tabText, on && { color: accent, fontWeight: '900' }]}>{label}</Text>
    </Pressable>
  );
}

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
  useEffect(() => { setVoiceOverrides(st.voices); }, [st.voices]);
  useEffect(() => { widgetAlarmSet(st.widgetIntervalMin ?? st.intervalMin); }, [st.widgetIntervalMin, st.intervalMin]);
  const [ready, setReady] = useState(false);
  const [lang, setLang] = useState(uiLang());
  const [racing, setRacing] = useState(false);
  const [tab, setTabRaw] = useState<Tab>('learn');
  const [sub, setSub] = useState<'content' | 'look' | 'more'>('content');
  // İçerik ve Görünüm artık Ayarlar sekmesinin içinde; eski yönlendirmeler buraya düşer
  const setTab = useCallback((x: Tab) => {
    if (x === 'content' || x === 'look') { setSub(x); setTabRaw('more'); }
    else if (x === 'quiz') setTabRaw('learn');
    else { if (x === 'more') setSub('more'); setTabRaw(x); }
  }, []);
  const pageAnim = useRef(new Animated.Value(1)).current;
  const scrollRef = useRef<any>(null);
  // Sekme değişince sayfa yumuşakça kayarak gelir ve en üste döner
  useEffect(() => {
    pageAnim.setValue(0);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
    Animated.timing(pageAnim, { toValue: 1, duration: 320, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [tab, pageAnim]);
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
      setLang(await initLang());
      // Pro durumu, kelime seçiminden önce bilinmeli (ilk bildirim planı doğru havuzdan yapılsın).
      setAdminState(await loadAdmin());
      const p = await loadAccess();
      proRef.current = p;
      setProFlag(p);
      setPro(p);
      await loadCachedConfig();
      await loadRecent();
      let v = await loadSettings();
      // Ayar "açık" ama izin yok (ör. silip yeniden yükleyince eski ayar geri geldi): izni hemen iste.
      let firstNow = false;
      if (v.enabled && v.onboarded && !(await permissionGranted())) {
        if (await ensurePermission()) firstNow = true;
        else { v = { ...v, enabled: false }; await saveSettings(v); }
      }
      stRef.current = v;
      setSt(v);
      setReady(true);
      readyRef.current = true;
      void warmUpSpeech();
      loadProgress().then(() => scheduleStreakReminders(stRef.current));
      setProgressListener(() => { scheduleStreakReminders(stRef.current); });
      await refreshWidgets(v);
      await rescheduleAll(v);
      if (firstNow) await showNow(v);
      await refreshStatus();
      // Yöneticinin uzaktan belirlediği ücretsiz kelime sayısı (en fazla 6 saatte bir indirilir)
      applyRemote();
    })();
    const sub = AppState.addEventListener('change', (a) => {
      if (a !== 'active') return;
      refreshStatus();
      recheck();
      if (readyRef.current) scheduleStreakReminders(stRef.current);
      // Uygulama açılınca widget da güncel kelimeyle yenilenir
      if (readyRef.current) { refreshWidgets(stRef.current); applyRemote(); }
    });
    // Ödüllü reklamla verilen süreli erişim: verilince ya da dolunca kelime havuzu yenilenir
    const recheck = async () => { if (readyRef.current) applyPro(await loadAccess()); };
    const unTrial = subscribeTrial(recheck);
    const trialTimer = setInterval(recheck, 60000);
    let cleanup = () => {};
    initBilling(async () => { applyPro(await loadAccess()); }).then((b) => { setPrices(b.prices); cleanup = b.cleanup; });
    // Pil tasarrufu: açılıp kapanınca uyarı gösterilir; kapanınca widget ve bildirimler hemen toparlanır
    let lowSub: { remove: () => void } | null = null;
    Battery.isLowPowerModeEnabledAsync().then(setLowPower).catch(() => {});
    try {
      lowSub = Battery.addLowPowerModeListener(({ lowPowerMode }) => {
        setLowPower(lowPowerMode);
        if (!lowPowerMode && readyRef.current) { refreshWidgets(stRef.current); rescheduleAll(stRef.current); }
      });
    } catch {}
    return () => { sub.remove(); cleanup(); lowSub?.remove(); unTrial(); clearInterval(trialTimer); };
  }, [refreshStatus, applyPro, applyRemote]);

  // Uygulama dili değişince ekran yeniden kurulur; widget ve bildirimler de yeni dilde hazırlanır
  useEffect(() => onLang((l) => {
    setLang(l);
    void (async () => {
      // Kurulum bitmeden dil değişirse öğrenilecek diller de ona göre ayarlanır
      if (!stRef.current.onboarded) {
        stRef.current = { ...stRef.current, langs: defaultLangs() };
        setSt(stRef.current);
        await saveSettings(stRef.current);
      }
      await refreshWidgets(stRef.current);
      await rescheduleAll(stRef.current);
      await scheduleStreakReminders(stRef.current);
      await refreshStatus();
    })();
  }), [refreshStatus]);

  const update = useCallback(async (patch: Partial<Settings>) => {
    let denied = false;
    const hadPermission = patch.enabled ? await permissionGranted() : true;
    if (patch.enabled && !(await ensurePermission())) {
      denied = true;
      Alert.alert(L('İzin gerekli'), L('Bildirimleri telefon ayarlarından açmalısın.'), [
        { text: L('Vazgeç') }, { text: L('Ayarları aç'), onPress: () => Linking.openSettings() },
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
    // Bildirim yeni açıldıysa (ya da izin yeni verildiyse) ilk kelime hemen gelir
    if (patch.enabled && !denied && (!before.enabled || !hadPermission)) await showNow(next);
    if (patch.streakReminder !== undefined || patch.reminderHour !== undefined || patch.enabled) await scheduleStreakReminders(next);
    await refreshStatus();
  }, [refreshStatus]);

  const onTest = async () => {
    if (!(await ensurePermission())) return Alert.alert(L('Bildirim izni verilmedi'));
    await sendTest(st);
    Alert.alert(L('Test gönderildi'), L('5 saniye içinde sessiz bir bildirim gelmeli. Ekranı kilitleyip kilit ekranında da bak.'));
  };

  if (!ready) return null;
  const t = themeOf(st.theme);
  // "Pro'yu gör": kurulum bittiyse Ayarlar'daki Pro kartına götürür (orada seçenekler ve fiyatlar var)
  const onBuy = () => {
    if (!stRef.current.onboarded) Alert.alert(L('Kelime Pro'), L('Kurulumu bitirdikten sonra Ayarlar sekmesinden Pro\'ya geçebilirsin.'));
    else { setSub('more'); setTabRaw('more'); }
  };
  const unavailable = () => Alert.alert(L('Satın alma şu an kullanılamıyor'), L('Uygulamayı Google Play üzerinden kurduğundan emin ol ve tekrar dene.'));
  const onBuyLifetime = async () => { try { await buyPro(); } catch { unavailable(); } };
  const onBuySub = async () => { try { await buySub(); } catch { unavailable(); } };
  const onAdminChange = () => { setSt({ ...stRef.current }); refreshWidgets(stRef.current); rescheduleAll(stRef.current); };
  const props = { st, t, update, pro, onBuy, admin, onAdminChange };
  if (!st.onboarded) {
    return (
      <>
        <StatusBar style="light" />
        <Onboarding key={lang} {...props} onDone={refreshStatus} />
      </>
    );
  }
  const onAdmin = async (on: boolean) => {
    await setAdmin(on);
    setAdminState(on);
    await applyPro(await loadAccess());
  };
  const onRestore = async () => {
    const ok = await restorePro();
    await applyPro(ok || trialActive());
    Alert.alert(ok ? L('Satın alımın geri yüklendi') : L('Geri yüklenecek satın alım bulunamadı'));
  };

  return (
    <LinearGradient key={lang} colors={[t.bg1, t.bg2]} style={[s.root, { paddingTop: insets.top }]}>
      <StatusBar style="light" />
      <Backdrop t={t} />
      {tab === 'more' && (
        <View style={s.subBar}>
          <SubTabs value={sub} onChange={setSub} options={[{ id: 'content', label: L('İçerik'), icon: 'albums', color: '#38bdf8' }, { id: 'look', label: L('Görünüm'), icon: 'color-palette', color: '#f472b6' }, { id: 'more', label: L('Ayarlar'), icon: 'settings', color: '#fb923c' }]} />
        </View>
      )}
      <ScrollView ref={scrollRef} contentContainerStyle={[s.content, { paddingBottom: 110 + insets.bottom }]} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <Animated.View style={{ opacity: pageAnim, transform: [{ translateX: pageAnim.interpolate({ inputRange: [0, 1], outputRange: [28, 0] }) }] }}>
        {tab === 'home' && <Home {...props} count={count} goTo={setTab} lowPower={lowPower} />}
        {tab === 'words' && <Library {...props} />}
        {tab === 'learn' && <Learn {...props} onRace={setRacing} />}
        {tab === 'journey' && <Journey {...props} />}
        {tab === 'more' && (
          <>
            {sub === 'content' && <Content {...props} />}
            {sub === 'look' && <Look {...props} />}
            {sub === 'more' && <More {...props} granted={granted} count={count} onTest={onTest} onAdmin={onAdmin} prices={prices} onBuyLifetime={onBuyLifetime} onBuySub={onBuySub} onRestore={onRestore} widgetStamp={widgetStamp} onRefreshWidget={async () => { await refreshWidgets(stRef.current); await refreshStatus(); }} />}
          </>
        )}
        </Animated.View>
      </ScrollView>

      {!racing && <View pointerEvents="box-none" style={[s.tabWrap, { bottom: Math.max(insets.bottom, 8) + 8 }]}>
        <View style={s.tabBar}>
          {TABS.map((x) => {
            const on = tab === x.id;
            return (
              <TabButton key={x.id} icon={x.icon} label={x.label} on={on} accent={x.color} onPress={() => setTab(x.id)} />
            );
          })}
        </View>
      </View>}
    </LinearGradient>
  );
}

const s = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 20 },
  subBar: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 6 },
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
  tabPill: { width: 44, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  tabText: { color: 'rgba(255,255,255,0.55)', fontSize: 10.5, fontWeight: '700' },
});
