import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import mobileAds, { AdsConsent, BannerAd, BannerAdSize, TestIds } from 'react-native-google-mobile-ads';
import { ADMOB_BANNER_ID, USE_TEST_ADS } from './config';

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

/** Uygulama içi banner. Pro kullanıcıya hiç görünmez. Widget ve bildirimde reklam yoktur. */
export function AdBanner({ pro }: { pro: boolean }) {
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!pro) initAds().then(setReady);
  }, [pro]);

  if (pro || !ready || failed) return null;
  const unitId = USE_TEST_ADS || !ADMOB_BANNER_ID ? TestIds.ADAPTIVE_BANNER : ADMOB_BANNER_ID;
  return (
    <View style={{ alignItems: 'center', marginVertical: 12 }}>
      <BannerAd
        unitId={unitId}
        size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
        onAdFailedToLoad={() => setFailed(true)}
      />
    </View>
  );
}
