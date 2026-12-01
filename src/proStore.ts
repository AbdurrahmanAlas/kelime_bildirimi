import AsyncStorage from '@react-native-async-storage/async-storage';

// Yalnızca yerel kayıt (expo-iap içermez): widget'ın arka plan koşusu da güvenle okuyabilsin.
const KEY = 'pro.v1';
export async function loadPro(): Promise<boolean> {
  return (await AsyncStorage.getItem(KEY)) === '1';
}
export async function setPro(v: boolean) {
  await AsyncStorage.setItem(KEY, v ? '1' : '0');
}
