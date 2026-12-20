import React, { useEffect, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { ADMIN_ENABLED } from './admin';
import mobileAds, { AdEventType, AdsConsent, BannerAd, BannerAdSize, RewardedAd, RewardedAdEventType, TestIds } from 'react-native-google-mobile-ads';
import { ADMOB_BANNER_ID, ADMOB_REWARDED_ID, USE_TEST_ADS } from './config';
import { C } from './theme';
import { HOUR, MAX_HOURS, REWARD_HOURS, grantTrial, useTrialLeft } from './trial';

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

/** "Reklam izle, 8 saat tüm seviyeler + reklamsız" kartı. Gerçek Pro kullanıcıya görünmez. */
export function RewardCard({ pro }: { pro: boolean }) {
  const left = useTrialLeft();
  const [busy, setBusy] = useState(false);
  if (pro && left === 0) return null; // gerçek Pro
  const hrs = Math.floor(left / HOUR), mins = Math.floor((left % HOUR) / 60000);
  const full = left >= (MAX_HOURS - 0.05) * HOUR;
  const onPress = async () => {
    if (busy || full) return;
    setBusy(true);
    const ok = await showRewarded();
    setBusy(false);
    if (ok) { await grantTrial(); Alert.alert('Teşekkürler 🎉', `${REWARD_HOURS} saat boyunca tüm seviyeler açık, reklam yok.`); }
    else Alert.alert('Reklam hazır değil', 'Şu an gösterilecek reklam bulunamadı. Biraz sonra tekrar dene.');
  };
  return (
    <Pressable onPress={onPress} disabled={busy || full} style={{ backgroundColor: C.card, borderWidth: 1, borderColor: C.cardBorder, borderRadius: 18, padding: 14, marginBottom: 14, opacity: busy ? 0.6 : 1 }}>
      <Text style={{ color: C.text, fontSize: 15, fontWeight: '800' }}>
        {left > 0 ? `🔓 Tüm seviyeler açık · ${hrs} sa ${mins} dk kaldı` : `▶️ Reklam izle, ${REWARD_HOURS} saat tüm seviyeler açık`}
      </Text>
      <Text style={{ color: C.muted, fontSize: 13, marginTop: 4 }}>
        {full ? 'En fazla süredesin. Süre azalınca tekrar izleyebilirsin.'
          : left > 0 ? `Bir reklam daha izle, ${REWARD_HOURS} saat daha ekle (en fazla ${MAX_HOURS} saat).`
          : busy ? 'Reklam yükleniyor...' : 'B1-C2, YDS, IELTS, YÖKDİL, TOEFL, TOEIC, Almanca sınavları ve günlük konuşma açılır, reklam çıkmaz. Bildirim ve widget da yeni kelimelerle gelir.'}
      </Text>
    </Pressable>
  );
}

/** Uygulama içi banner. Pro kullanıcıya hiç görünmez. Widget ve bildirimde reklam yoktur. */
export function AdBanner({ pro }: { pro: boolean }) {
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!pro) initAds().then(setReady);
  }, [pro]);

  if (pro) return null;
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
