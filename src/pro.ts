import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  fetchProducts, finishTransaction, getAvailablePurchases, initConnection,
  purchaseErrorListener, purchaseUpdatedListener, requestPurchase, restorePurchases,
} from 'expo-iap';
import { PRO_SKU } from './config';

const KEY = 'pro.v1';

export async function loadPro(): Promise<boolean> {
  return (await AsyncStorage.getItem(KEY)) === '1';
}

async function setPro(v: boolean) {
  await AsyncStorage.setItem(KEY, v ? '1' : '0');
}

/**
 * Google Play Faturalandırma bağlantısını açar. Uygulama Play'den (en az test kanalından)
 * kurulmadıysa ya da ürün henüz tanımlı değilse sessizce başarısız olur; uygulama çalışmaya devam eder.
 */
export async function initBilling(onPro: (v: boolean) => void): Promise<{ price: string | null; cleanup: () => void }> {
  let price: string | null = null;
  const subs: { remove: () => void }[] = [];
  try {
    await initConnection();
    subs.push(
      purchaseUpdatedListener(async (p) => {
        if (p.productId !== PRO_SKU) return;
        try { await finishTransaction({ purchase: p, isConsumable: false }); } catch {}
        await setPro(true);
        onPro(true);
      }),
    );
    subs.push(purchaseErrorListener(() => {}));
    const products = (await fetchProducts({ skus: [PRO_SKU], type: 'in-app' })) as any[] | null;
    price = products?.[0]?.displayPrice ?? null;
    const owned = await getAvailablePurchases();
    if (owned.some((p) => p.productId === PRO_SKU)) {
      await setPro(true);
      onPro(true);
    }
  } catch {
    // Faturalandırma kullanılamıyor (ör. Play dışından kurulum)
  }
  return { price, cleanup: () => subs.forEach((s) => s.remove()) };
}

export async function buyPro(): Promise<void> {
  await requestPurchase({
    request: { google: { skus: [PRO_SKU] }, apple: { sku: PRO_SKU } },
    type: 'in-app',
  });
}

export async function restorePro(): Promise<boolean> {
  try {
    await restorePurchases();
    const owned = await getAvailablePurchases();
    if (owned.some((p) => p.productId === PRO_SKU)) {
      await setPro(true);
      return true;
    }
  } catch {}
  return false;
}
