import React, { useEffect, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ADMIN_ENABLED } from './admin';
import mobileAds, { AdEventType, AdsConsent, BannerAd, BannerAdSize, RewardedAd, RewardedAdEventType, TestIds } from 'react-native-google-mobile-ads';
import { ADMOB_BANNER_ID, ADMOB_REWARDED_ID, USE_TEST_ADS } from './config';
import { C } from './theme';

let initPromise: Promise<boolean> | null = null;

/** Önce (gerekiyorsa) reklam izni penceresini gösterir, sonra reklam servisini başlatır. */
export function initAds(): Promise<boolean> {
  if (!initPromise) {
    initPromise = (async () => {
      try {
        try { await AdsConsent.gatherConsent(); } catch {}
        await mobileAds().initialize();
        return true;
      } catch {
        return false;
      }
    })();
  }
  return initPromise;
}

// ── Ödüllü reklam: izleyen kullanıcıya 1 saat reklamsız kullanım ─────────────
const AD_FREE_KEY = 'adFreeUntil';
const HOUR = 3600000;
const MAX_AHEAD = 3 * HOUR; // üst üste en fazla 3 saat biriktirilebilir
let adFreeUntil = 0;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((f) => f());
AsyncStorage.getItem(AD_FREE_KEY).then((v) => { adFreeUntil = parseInt(v ?? '0', 10) || 0; notify(); }).catch(() => {});

/** Reklamsız sürenin kalan milisaniyesi (0 = reklamlar açık). Süre dolunca kendiliğinden güncellenir. */
export function useAdFreeLeft(): number {
  const [, force] = useState(0);
  useEffect(() => {
    const f = () => force((n) => n + 1);
    listeners.add(f);
    const id = setInterval(f, 20000);
    return () => { listeners.delete(f); clearInterval(id); };
  }, []);
  return Math.max(0, adFreeUntil - Date.now());
}

async function grantAdFree() {
  adFreeUntil = Math.min(Math.max(Date.now(), adFreeUntil) + HOUR, Date.now() + MAX_AHEAD);
  try { await AsyncStorage.setItem(AD_FREE_KEY, String(adFreeUntil)); } catch {}
  notify();
}

/** Ödüllü reklamı yükler ve gösterir. İzleme tamamlanırsa true döner. */
function showRewarded(): Promise<boolean> {
  return new Promise((resolve) => {
    initAds().then((ok) => {
      if (!ok) return resolve(false);
      const unit = USE_TEST_ADS || !ADMOB_REWARDED_ID ? TestIds.REWARDED : ADMOB_REWARDED_ID;
      const ad = RewardedAd.createForAdRequest(unit);
      let earned = false, done = false, loaded = false;
      const offs: Array<() => void> = [];
      const finish = (v: boolean) => { if (done) return; done = true; offs.forEach((o) => o()); resolve(v); };
      offs.push(ad.addAdEventListener(RewardedAdEventType.LOADED, () => { loaded = true; ad.show().catch(() => finish(false)); }));
      offs.push(ad.addAdEventListener(RewardedAdEventType.EARNED_REWARD, () => { earned = true; }));
      offs.push(ad.addAdEventListener(AdEventType.CLOSED, () => finish(earned)));
      offs.push(ad.addAdEventListener(AdEventType.ERROR, () => finish(false)));
      ad.load();
      setTimeout(() => { if (!loaded) finish(false); }, 25000);
    });
  });
}

/** "Reklam izle, 1 saat reklamsız" kartı. Pro kullanıcıya görünmez. */
export function RewardCard({ pro }: { pro: boolean }) {
  const left = useAdFreeLeft();
  const [busy, setBusy] = useState(false);
  if (pro) return null;
  const mins = Math.ceil(left / 60000);
  const onPress = async () => {
    if (busy) return;
    setBusy(true);
    const ok = await showRewarded();
    setBusy(false);
    if (ok) { await grantAdFree(); Alert.alert('Teşekkürler 🎉', '1 saat boyunca reklam görmeyeceksin.'); }
    else Alert.alert('Reklam hazır değil', 'Şu an gösterilecek reklam bulunamadı. Biraz sonra tekrar dene.');
  };
  return (
    <Pressable onPress={onPress} disabled={busy} style={{ backgroundColor: C.card, borderWidth: 1, borderColor: C.cardBorder, borderRadius: 18, padding: 14, marginBottom: 14, opacity: busy ? 0.6 : 1 }}>
      <Text style={{ color: C.text, fontSize: 15, fontWeight: '800' }}>
        {left > 0 ? `✨ Reklamsızsın · ${mins} dk kaldı` : '▶️ Reklam izle, 1 saat reklamsız kullan'}
      </Text>
      <Text style={{ color: C.muted, fontSize: 13, marginTop: 4 }}>
        {left > 0 ? 'Süre dolmadan bir reklam daha izleyip süreyi uzatabilirsin.' : busy ? 'Reklam yükleniyor...' : 'Kısa bir reklam izle, 1 saat boyunca uygulamada reklam çıkmasın.'}
      </Text>
    </Pressable>
  );
}

/** Uygulama içi banner. Pro kullanıcıya hiç görünmez. Widget ve bildirimde reklam yoktur. */
export function AdBanner({ pro }: { pro: boolean }) {
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [err, setErr] = useState('');
  const adFreeLeft = useAdFreeLeft();

  useEffect(() => {
    if (!pro) initAds().then(setReady);
  }, [pro]);

  if (pro || adFreeLeft > 0) return null;
  // Test APK'sında (yönetici modu açık derleme) reklam yüklenemezse nedenini göster.
  if (ADMIN_ENABLED && (failed)) return <Text style={{ color: '#ffb4a8', fontSize: 12, textAlign: 'center', marginVertical: 8 }}>Reklam yüklenemedi: {err}</Text>;
  if (!ready || failed) return null;
  const unitId = USE_TEST_ADS || !ADMOB_BANNER_ID ? TestIds.ADAPTIVE_BANNER : ADMOB_BANNER_ID;
  return (
    <View style={{ alignItems: 'center', marginVertical: 12 }}>
      <BannerAd
        unitId={unitId}
        size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
        onAdFailedToLoad={(e: any) => { setErr(String(e?.code ?? '') + ' ' + String(e?.message ?? '')); setFailed(true); }}
      />
    </View>
  );
}
