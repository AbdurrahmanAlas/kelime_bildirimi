import {
  fetchProducts, finishTransaction, getAvailablePurchases, initConnection,
  purchaseErrorListener, purchaseUpdatedListener, requestPurchase, restorePurchases,
} from 'expo-iap';
import { PRO_SKU, SUB_SKU } from './config';
import { loadPro, setPro, setSub } from './proStore';

export { loadPro };

export type Prices = { lifetime: string | null; yearly: string | null };
export const NO_PRICES: Prices = { lifetime: null, yearly: null };

// Aboneliği satın alırken gereken teklif kodu (Play'den gelir)
let yearlyOfferToken: string | null = null;

/** Play'deki aktif satın almaları okuyup yerel durumu eşitler. Okunamazsa mevcut durum korunur. */
async function syncOwned(): Promise<void> {
  const owned = (await getAvailablePurchases()) as { productId: string }[];
  if (owned.some((p) => p.productId === PRO_SKU)) await setPro(true);
  // Abonelik iptal edilir/biterse kilit yeniden kapanır (liste başarıyla okunduysa)
  await setSub(owned.some((p) => p.productId === SUB_SKU));
}

/**
 * Google Play Faturalandırma bağlantısını açar. Uygulama Play'den (en az test kanalından)
 * kurulmadıysa ya da ürün henüz tanımlı değilse sessizce başarısız olur; uygulama çalışmaya devam eder.
 * Pro durumu her değiştiğinde onChange çağrılır (uygulama durumu yeniden okur).
 */
export async function initBilling(onChange: () => void): Promise<{ prices: Prices; cleanup: () => void }> {
  const prices: Prices = { lifetime: null, yearly: null };
  const subs: { remove: () => void }[] = [];
  try {
    await initConnection();
    subs.push(
      purchaseUpdatedListener(async (p) => {
        if (p.productId !== PRO_SKU && p.productId !== SUB_SKU) return;
        try { await finishTransaction({ purchase: p, isConsumable: false }); } catch {}
        if (p.productId === PRO_SKU) await setPro(true);
        else await setSub(true);
        onChange();
      }),
    );
    subs.push(purchaseErrorListener(() => {}));
    try {
      const products = (await fetchProducts({ skus: [PRO_SKU], type: 'in-app' })) as any[] | null;
      prices.lifetime = products?.[0]?.displayPrice ?? null;
    } catch {}
    try {
      const subsList = (await fetchProducts({ skus: [SUB_SKU], type: 'subs' })) as any[] | null;
      const sub = subsList?.[0];
      const offer = sub?.subscriptionOffers?.[0];
      yearlyOfferToken = offer?.offerTokenAndroid ?? null;
      prices.yearly = yearlyOfferToken ? (offer?.displayPrice ?? sub?.displayPrice ?? null) : null;
    } catch {}
    try { await syncOwned(); onChange(); } catch {}
  } catch {
    // Faturalandırma kullanılamıyor (ör. Play dışından kurulum)
  }
  return { prices, cleanup: () => subs.forEach((s) => s.remove()) };
}

/** Ömür boyu (tek seferlik) satın alma. */
export async function buyPro(): Promise<void> {
  await requestPurchase({
    request: { google: { skus: [PRO_SKU] }, apple: { sku: PRO_SKU } },
    type: 'in-app',
  });
}

/** Yıllık abonelik. Play'de abonelik tanımlı değilse hata verir. */
export async function buySub(): Promise<void> {
  if (!yearlyOfferToken) throw new Error('subscription-unavailable');
  await requestPurchase({
    request: { google: { skus: [SUB_SKU], subscriptionOffers: [{ sku: SUB_SKU, offerToken: yearlyOfferToken }] }, apple: { sku: SUB_SKU } },
    type: 'subs',
  } as any);
}

export async function restorePro(): Promise<boolean> {
  try {
    await restorePurchases();
    await syncOwned();
  } catch {}
  return loadPro();
}
