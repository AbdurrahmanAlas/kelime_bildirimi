import { ADMIN_ENABLED } from './admin';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Yalnızca yerel kayıt (expo-iap içermez): widget'ın arka plan koşusu da güvenle okuyabilsin.
const KEY = 'pro.v1';       // tek seferlik satın alma (Ömür boyu)
const SUB = 'sub.v1';       // yıllık abonelik aktif mi (her açılışta Play'den doğrulanır)
const ADMIN = 'admin.v1';   // yönetici kilidi
export async function loadPurchased(): Promise<boolean> {
  return (await AsyncStorage.getItem(KEY)) === '1';
}
export async function loadSub(): Promise<boolean> {
  return (await AsyncStorage.getItem(SUB)) === '1';
}
export async function loadAdmin(): Promise<boolean> {
  return ADMIN_ENABLED && (await AsyncStorage.getItem(ADMIN)) === '1';
}
/** Pro açık mı: satın alma, aktif abonelik ya da yönetici kilidi. */
export async function loadPro(): Promise<boolean> {
  return (await loadPurchased()) || (await loadSub()) || (await loadAdmin());
}
export async function setPro(v: boolean) {
  await AsyncStorage.setItem(KEY, v ? '1' : '0');
}
export async function setSub(v: boolean) {
  await AsyncStorage.setItem(SUB, v ? '1' : '0');
}
export async function setAdmin(v: boolean) {
  await AsyncStorage.setItem(ADMIN, v ? '1' : '0');
}
