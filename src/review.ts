import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from 'react-native';
import * as StoreReview from 'expo-store-review';

// Google Play'in kendi "puan ver" penceresi. Yalnız oyunu benimsemiş kullanıcıya, oyun bitince ve seyrek sorulur.
// Pencerenin çıkıp çıkmayacağına Play karar verir (kota); Play dışından kurulan APK'da çıkmaz.
const KEY = 'review.v1';
const DAY = 24 * 3600 * 1000;
export const MIN_GAMES = 8, MIN_DAYS = 2, AGAIN_DAYS = 90;
export type ReviewState = { games: number; first: number; asked: number };

export const shouldAsk = (s: ReviewState, now: number): boolean =>
  s.games >= MIN_GAMES && now - s.first >= MIN_DAYS * DAY && (!s.asked || now - s.asked >= AGAIN_DAYS * DAY);

export async function noteGameForReview(now = Date.now()): Promise<void> {
  try {
    let s: ReviewState = { games: 0, first: now, asked: 0 };
    s = { ...s, ...JSON.parse((await AsyncStorage.getItem(KEY)) ?? '{}') };
    s.games += 1;
    const ask = shouldAsk(s, now) && AppState.currentState !== 'background' && (await StoreReview.isAvailableAsync());
    if (ask) { s.asked = now; s.games = 0; }
    await AsyncStorage.setItem(KEY, JSON.stringify(s));
    // Sonuç ekranı görünsün, pencere ondan sonra açılsın
    if (ask) setTimeout(() => { void StoreReview.requestReview().catch(() => {}); }, 1500);
  } catch {}
}
