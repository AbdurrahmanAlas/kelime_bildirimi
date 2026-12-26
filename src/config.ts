// ── Para kazanma ayarları ────────────────────────────────────────────────
// Şu an Google'ın TEST kimlikleri kullanılıyor (kendi reklamına tıklamak hesabı kapattırmaz).
// Yayına çıkarken:
//   1) AdMob'dan aldığın gerçek kimlikleri aşağıya ve app.json'daki "androidAppId" alanına yaz,
//   2) USE_TEST_ADS değerini false yap.

// Play (production) derlemesinde false. Arkadaşlara verilen APK'da (GitHub Actions 'friends') true: gerçek reklama tıklama riski yok.
export const USE_TEST_ADS = process.env.EXPO_PUBLIC_TEST_ADS === '1';

// Kapalı test derlemelerinde true: herkese her şey açık (Pro), limit ve reklam yok. Play yayını (production) derlemesinde false.
export const OPEN_ALL = process.env.EXPO_PUBLIC_OPEN_ALL === '1';

/** AdMob'daki gerçek banner reklam birimi kimliği (örn. ca-app-pub-XXXX/YYYY). */
export const ADMOB_BANNER_ID = 'ca-app-pub-1392122152642745/7892040563';

/** AdMob'daki ödüllü reklam birimi kimliği (reklam izle, 1 saat reklamsız). */
export const ADMOB_REWARDED_ID = 'ca-app-pub-1392122152642745/1093061440';

/** AdMob'daki "Geçiş (Interstitial)" reklam birimi kimliği. Boşsa test reklamı kullanılır (gelir olmaz). */
export const ADMOB_INTERSTITIAL_ID = 'ca-app-pub-1392122152642745/9367499642';

/** Play Console'da oluşturacağın tek seferlik ürünün kimliği ("Kelime Pro": tüm seviyeler + reklamsız). */
export const PRO_SKU = 'kelime_pro';

/**
 * İsteğe bağlı yıllık abonelik. Play Console → Para kazanma → Abonelikler'de bu kimlikle bir abonelik
 * ve içinde bir "temel plan" (yıllık) oluşturursan uygulama onu otomatik gösterir; oluşturmazsan sadece
 * "Ömür boyu" seçeneği görünür. Fiyatlar (örn. 39 / 49 / 59 ₺) Play Console'da belirlenir, uygulamada sabit değildir.
 */
export const SUB_SKU = 'kelime_pro_yearly';

/** "Oda kur" yarışmasının sunucusu (Firebase Realtime Database adresi; gizli değildir, erişimi database.rules.json sınırlar). */
export const ROOM_DB = 'https://kelimepop-default-rtdb.europe-west1.firebasedatabase.app';
