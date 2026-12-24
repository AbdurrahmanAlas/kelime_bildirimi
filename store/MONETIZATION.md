# Para kazanma: reklam + "Kelime Pro"

Kod hazır. Şu an Google'ın TEST kimlikleri kullanılıyor. Gerçek gelir için aşağıdaki adımları sırayla yap.

## Nasıl çalışıyor
- Uygulamanın kendi ekranlarında (Kelimeler, Görünüm, Ayarlar) küçük bir AdMob banner gösterilir. Widget ve bildirimde reklam yoktur (Google Play politikası).
- Ayarlar ekranındaki "Pro'ya geç" ile tek seferlik satın alma yapılır. Ücretsiz paket A1'den ilk 150 ve A2'den ilk 100 kelime (250 kelime) ve reklamlıdır; Pro tüm 10.000+ kelime ve cümleyi (B1-C2, YDS, IELTS, günlük konuşma) açar ve reklamları kaldırır.
- Avrupa kullanıcılarına reklam izni penceresi otomatik gösterilir.

## Senin yapacakların
1. **Play Console hesabı** aç (25$, tek sefer) ve uygulamayı oluştur. Paket adını kalıcı seç (`app.json` → `android.package`, şu an `com.kelimecumlepopdilogren.app`).
2. **AdMob hesabı** aç (ücretsiz): admob.google.com → Uygulamalar → Uygulama ekle (Android). Bir **banner** reklam birimi oluştur.
   - Uygulama kimliği: `ca-app-pub-XXXXXXXXXXXXXXXX~YYYYYYYYYY`
   - Banner birimi kimliği: `ca-app-pub-XXXXXXXXXXXXXXXX/ZZZZZZZZZZ`
3. **Play Console → Para kazanma → Uygulama içi ürünler** bölümünde tek seferlik bir ürün oluştur. Ürün kimliği: `kelime_pro` (farklı yazarsan `src/config.ts` içindeki `PRO_SKU`'yu da değiştir). Fiyatı belirle ve etkinleştir.
4. Kimlikleri koda yaz:
   - `app.json` → `react-native-google-mobile-ads` → `androidAppId`: gerçek uygulama kimliği
   - `src/config.ts` → `ADMOB_BANNER_ID`: gerçek banner kimliği, `USE_TEST_ADS = false`
5. Yeni build al, Play Console'da **dahili test** kanalına yükle ve test hesabıyla satın almayı dene.
6. Play'deki formlar: "Reklamlar içeriyor: Evet", Veri güvenliği (reklam kimliği), gizlilik politikası (`store/PRIVACY_POLICY.md`).

## Önemli uyarılar
- **Geliştirirken kendi reklamına asla tıklama.** AdMob hesabını kapatır. Test kimlikleri açıkken sorun yok.
- Satın alma testi için uygulama Play Console'daki bir test kanalından kurulmalı; APK'yı doğrudan kurarsan satın alma düğmesi "kullanılamıyor" der.
- AdMob ödemesi 100$ birikince yapılır; adres PIN doğrulaması ve vergi bilgisi gerekir.
- Gelir tahmini garanti değildir; Türkiye'de reklam geliri düşüktür. Kullanıcı sayısı asıl belirleyicidir.


## Reklam yerleşimi (kullanıcıyı sıkmayan düzen)
- **Banner:** Menü ve sonuç ekranlarında (Bugün, Kelimeler, Quiz/Çark/Bulmaca menüleri ve oyun sonu). **Oyun sırasında hiç reklam yok.**
- **Geçiş reklamı (interstitial):** Yalnızca oyun bittikten sonra, "Yeni oyun / Menüye dön" düğmesine basılınca. İlk 24 saat yok, en az 3 oyunda bir, en az 4 dakika arayla. Reklam önceden yüklenir, hazır değilse beklenmez. Pro ve deneme kullanıcısında yok.
- **Ödüllü reklam (isteğe bağlı):** (1) Günlük hak bitince "Kısa reklam izle, +1 hak"; (2) Bugün ekranında "Reklam izle, 1 saat tüm seviyeler + reklamsız" (üst üste en fazla 3 saat); (3) Kilitli seviyede "Reklam izle, bu seviyeyi bugünlük aç". Kullanıcı kendi isteğiyle izler, bu yüzden en az rahatsız eden ve en çok kazandıran türdür.
- **Pro hatırlatması:** Oyun sonunda küçük, nazik bir "Reklamsız ve sınırsız oyna" satırı + hak bitince Pro düğmesi.

### AdMob'da yapılacak (geçiş reklamı için)
1. AdMob → Uygulamalar → Kelime Pop → **Reklam birimleri** → **Reklam birimi ekle** → **Geçiş (Interstitial)**.
2. Oluşan kimliği (`ca-app-pub-1392122152642745/XXXXXXXXXX`) `src/config.ts` içindeki `ADMOB_INTERSTITIAL_ID` alanına yaz (ya da bana ilet).
3. Kimlik boşken uygulama Google'ın test reklamını gösterir (gelir olmaz ama zarar da vermez).
