import AsyncStorage from '@react-native-async-storage/async-storage';

// Yalnızca yerel kayıt (expo-iap içermez): widget'ın arka plan koşusu da güvenle okuyabilsin.
const KEY = 'pro.v1';
const ADMIN = 'admin.v1';
export async function loadPurchased(): Promise<boolean> {
  return (await AsyncStorage.getItem(KEY)) === '1';
}
export async function loadAdmin(): Promise<boolean> {
  return (await AsyncStorage.getItem(ADMIN)) === '1';
}
/** Pro açık mı: satın alma ya da yönetici kilidi. */
export async function loadPro(): Promise<boolean> {
  return (await loadPurchased()) || (await loadAdmin());
}
export async function setPro(v: boolean) {
  await AsyncStorage.setItem(KEY, v ? '1' : '0');
}
export async function setAdmin(v: boolean) {
  await AsyncStorage.setItem(ADMIN, v ? '1' : '0');
}
