// ── Para kazanma ayarları ────────────────────────────────────────────────
// Şu an Google'ın TEST kimlikleri kullanılıyor (kendi reklamına tıklamak hesabı kapattırmaz).
// Yayına çıkarken:
//   1) AdMob'dan aldığın gerçek kimlikleri aşağıya ve app.json'daki "androidAppId" alanına yaz,
//   2) USE_TEST_ADS değerini false yap.

export const USE_TEST_ADS = true;

/** AdMob'daki gerçek banner reklam birimi kimliği (örn. ca-app-pub-XXXX/YYYY). */
export const ADMOB_BANNER_ID = '';

/** Play Console'da oluşturacağın tek seferlik ürünün kimliği ("Kelime Pro": tüm seviyeler + reklamsız). */
export const PRO_SKU = 'kelime_pro';
