import React, { useEffect, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ADMIN_ENABLED } from './admin';
import mobileAds, { AdEventType, AdsConsent, BannerAd, BannerAdSize, InterstitialAd, RewardedAd, RewardedAdEventType, TestIds } from 'react-native-google-mobile-ads';
import { ADMOB_BANNER_ID, ADMOB_INTERSTITIAL_ID, ADMOB_REWARDED_ID, OPEN_ALL, USE_TEST_ADS } from './config';
import { C } from './theme';
import { noteGameForReview } from './review';
import { HOUR, MAX_HOURS, REWARD_HOURS, grantTrial, useTrialLeft } from './trial';
import { L } from './i18n';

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
export function showRewarded(): Promise<boolean> {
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

/** "Reklam izle, 1 saat tüm seviyeler + reklamsız" kartı. Gerçek Pro kullanıcıya görünmez. */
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
    if (ok) { await grantTrial(); Alert.alert(L('Teşekkürler 🎉'), L('{0} saat boyunca tüm seviyeler açık, reklam yok.', REWARD_HOURS)); }
    else Alert.alert(L('Reklam hazır değil'), L('Şu an gösterilecek reklam bulunamadı. Biraz sonra tekrar dene.'));
  };
  return (
    <Pressable onPress={onPress} disabled={busy || full} style={{ backgroundColor: C.card, borderWidth: 1, borderColor: C.cardBorder, borderRadius: 18, padding: 14, marginBottom: 14, opacity: busy ? 0.6 : 1 }}>
      <Text style={{ color: C.text, fontSize: 15, fontWeight: '800' }}>
        {left > 0 ? L('🔓 Tüm seviyeler açık · {0} sa {1} dk kaldı', hrs, mins) : L('▶️ Reklam izle, {0} saat tüm seviyeler açık', REWARD_HOURS)}
      </Text>
      <Text style={{ color: C.muted, fontSize: 13, marginTop: 4 }}>
        {full ? L('En fazla süredesin. Süre azalınca tekrar izleyebilirsin.')
          : left > 0 ? L('Bir reklam daha izle, {0} saat daha ekle (en fazla {1} saat).', REWARD_HOURS, MAX_HOURS)
          : busy ? L('Reklam yükleniyor...') : L('B1-C2, YDS, IELTS, YÖKDİL, TOEFL, TOEIC, Almanca sınavları ve günlük konuşma açılır, reklam çıkmaz. Bildirim ve widget da yeni kelimelerle gelir.')}
      </Text>
    </Pressable>
  );
}

/** Uygulama içi banner. Pro kullanıcıya hiç görünmez. Widget ve bildirimde reklam yoktur. */
export function AdBanner({ pro: entitled }: { pro: boolean }) {
  // Test APK'sında her şey açık olsa da alttaki reklam alanı deneme reklamıyla görünür.
  const pro = entitled && !DEMO_ADS;
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!pro) initAds().then(setReady);
  }, [pro]);

  if (pro) return null;
  // Test APK'sında (yönetici modu açık derleme) reklam yüklenemezse nedenini göster.
  if (ADMIN_ENABLED && (failed)) return <Text style={{ color: '#ffb4a8', fontSize: 12, textAlign: 'center', marginVertical: 8 }}>{L('Reklam yüklenemedi: {0}', err)}</Text>;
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

// ---------------------------------------------------------------------------------------------
// Geçiş (interstitial) reklamı: yalnızca oyun BİTTİKTEN sonra, "yeni oyun / menü" düğmesine basılınca.
// Kullanıcıyı sıkmamak için sıkı sınırlar: ilk 24 saat yok, en az 2 oyunda bir, en az 3 dakika arayla.
// Reklam önceden yüklenir; hazır değilse hiç beklenmez (kullanıcı gecikme görmez). Pro/deneme kullanıcısında yok.
const FIRST_KEY = 'ads.first.v1';
const GRACE_MS = 24 * 3600 * 1000, MIN_GAP_MS = 3 * 60 * 1000, EVERY_N_GAMES = 2;
let firstSeen = 0, gamesSince = 0, lastShown = 0, inter: InterstitialAd | null = null, interReady = false;

async function loadFirstSeen() {
  if (firstSeen) return;
  try {
    const v = await AsyncStorage.getItem(FIRST_KEY);
    firstSeen = v ? Number(v) : Date.now();
    if (!v) await AsyncStorage.setItem(FIRST_KEY, String(firstSeen));
  } catch { firstSeen = Date.now(); }
}
// Test APK'sı: her şey açık olsa da deneme reklamları görünür, ilk gün beklemesi de yoktur.
const DEMO_ADS = OPEN_ALL && USE_TEST_ADS;
export const interstitialEligible = (pro: boolean, now = Date.now()) =>
  (!pro || DEMO_ADS) && firstSeen > 0 && (DEMO_ADS || now - firstSeen >= GRACE_MS) && gamesSince >= EVERY_N_GAMES && now - lastShown >= MIN_GAP_MS;

function preloadInterstitial() {
  if (inter || interReady) return;
  initAds().then((ok) => {
    if (!ok) return;
    const unit = USE_TEST_ADS || !ADMOB_INTERSTITIAL_ID ? TestIds.INTERSTITIAL : ADMOB_INTERSTITIAL_ID;
    const ad = InterstitialAd.createForAdRequest(unit);
    inter = ad;
    ad.addAdEventListener(AdEventType.LOADED, () => { interReady = true; });
    ad.addAdEventListener(AdEventType.ERROR, () => { inter = null; interReady = false; });
    ad.load();
  });
}

/** Bir oyun/tur bitince çağır: sayacı artırır ve uygunsa sonraki reklamı arka planda yükler. */
export async function noteGameDone(pro: boolean) {
  void noteGameForReview(); // Pro olsun olmasın: ara sıra Play puan penceresi
  if (pro && !DEMO_ADS) return;
  await loadFirstSeen();
  gamesSince++;
  if (interstitialEligible(pro)) preloadInterstitial();
}

/** "Yeni oyun / menüye dön" düğmelerinde çağır. Reklam gösterilirse kapanınca, gösterilmezse hemen döner. */
export function afterGame(pro: boolean): Promise<void> {
  return new Promise((resolve) => {
    if (!interstitialEligible(pro) || !inter || !interReady) return resolve();
    const ad = inter;
    inter = null; interReady = false; gamesSince = 0; lastShown = Date.now();
    let done = false;
    const fin = () => { if (done) return; done = true; resolve(); setTimeout(preloadInterstitialLater, 60000); };
    ad.addAdEventListener(AdEventType.CLOSED, fin);
    ad.addAdEventListener(AdEventType.ERROR, fin);
    ad.show().catch(fin);
    setTimeout(fin, 60000);
  });
}
const preloadInterstitialLater = () => { if (gamesSince >= EVERY_N_GAMES - 1) preloadInterstitial(); };

/** Günlük hak bitince: "Reklam izle, +3 hak". Kullanıcı isteyerek izler, zorlanmaz. */
export function ExtraPlayButton({ onGrant, accent, label }: { onGrant: () => void | Promise<void>; accent: string; label?: string }) {
  const [busy, setBusy] = useState(false);
  const go = async () => {
    if (busy) return;
    setBusy(true);
    const ok = await showRewarded();
    setBusy(false);
    if (ok) await onGrant();
    else Alert.alert(L('Reklam hazır değil'), L('Şu an gösterilecek reklam bulunamadı. Biraz sonra tekrar dene.'));
  };
  return (
    <Pressable onPress={go} disabled={busy} style={{ borderRadius: 18, paddingVertical: 15, alignItems: 'center', borderWidth: 2, borderColor: accent, backgroundColor: 'rgba(255,255,255,0.06)', opacity: busy ? 0.6 : 1 }}>
      <Text style={{ color: '#fff', fontSize: 16, fontWeight: '800' }}>{busy ? L('Reklam yükleniyor…') : label ?? L('▶️ Kısa reklam izle, +3 hak kazan')}</Text>
    </Pressable>
  );
}

/** Oyun sonu ekranında, ücretsiz kullanıcıya küçük ve nazik Pro hatırlatması. */
export function ProNudge({ pro, onBuy }: { pro: boolean; onBuy: () => void }) {
  if (pro) return null;
  return (
    <Pressable onPress={onBuy} style={{ alignItems: 'center', paddingVertical: 8 }}>
      <Text style={{ color: C.muted, fontSize: 13, fontWeight: '700' }}>{L('💎 Reklamsız ve sınırsız oyna ·')}{' '}<Text style={{ color: '#fed7aa' }}>{L('Pro\'yu gör')}</Text></Text>
    </Pressable>
  );
}
