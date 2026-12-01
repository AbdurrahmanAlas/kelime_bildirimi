# Play Store yayın rehberi (adım adım)

Menü adları Play Console'da zaman zaman değişir; yakın bir başlık göreceksin.
Kod, mağaza metinleri, görseller, gizlilik sayfası ve paket adı hazır. Senin yapacakların **SENİN:** ile işaretli.

## 0. Önce (bir kere)
- **SENİN:** GitHub Pages'i aç (Settings → Pages → `main` / `/docs`). Gizlilik adresi: `https://abdurrahmanalas.github.io/kelime_bildirimi/privacy.html`
- **SENİN:** Play Console hesabı: play.google.com/console → kayıt, 25$, kimlik doğrulama (birkaç gün sürebilir).

## 1. Uygulamayı oluştur
Play Console → **Uygulama oluştur**
- Uygulama adı: `Kelime Widget: Dil Öğren`
- Varsayılan dil: Türkçe
- Uygulama / Oyun: **Uygulama**
- Ücretsiz / Ücretli: **Ücretsiz**
- Beyanları işaretle (geliştirici programı politikaları, ABD ihracat yasaları).

## 2. AAB paketini al
- **SENİN:** expo.dev → projen → **GitHub'dan derleyin** → Branch `main`, Platform **Android**, Profil **production** (Türkçe arayüzde "üretme"), "mağazaya gönder" **işaretsiz**.
- Build bitince Yapılar listesinde **AAB** dosyasını indir.
- Not: Paket adı değiştiği için eski build'ler kullanılamaz, yeni bir tane al.

## 3. Dahili test (kendi hesapların, bekleme yok)
Test et → **Dahili test** → Yeni sürüm oluştur → AAB'yi yükle → Test kullanıcıları: kendi Gmail adreslerin → Kaydet → Yayına al.
Gelen bağlantıdan uygulamayı Play üzerinden kur. Burada şunları dene: bildirim, widget, cümleler, **"Kelime Pro" satın alması** (ürün önce oluşturulmalı, bkz. adım 6).

## 4. Kapalı test (14 günlük sayaç)
Test et → **Kapalı test** → Yeni sürüm → aynı AAB → Test kullanıcıları: en az **12 farklı kişinin Gmail adresi** → ülkeleri seç (Türkiye) → Kaydet → Yayına al.
Test bağlantısını (`store/TEST_DAVET_MESAJI_TR.md` mesajıyla) kişilere gönder. Her biri bağlantıdan katılıp uygulamayı kurmalı ve **14 gün kurulu tutmalı**. Sayaç ilk 12 kişi katıldığında işler; erken çıkan sayılmaz.

## 5. Mağaza girişi
Ana mağaza girişi → metinleri `store/LISTING_TR.md` dosyasından yapıştır.
- Simge: `store/play-icon-512.png`
- Özellik grafiği: `store/feature-graphic-1024x500.png`
- Telefon ekran görüntüleri: **SENİN:** kurulu uygulamadan 2-8 tane al (aşağıdaki liste).
- Kategori: Eğitim. İletişim e-postası: `yazilimci.alas@gmail.com`.

### Ekran görüntüsü listesi
1. Bugün ekranı (büyük kelime kartı)
2. Ana ekranda widget (cümleli, renkli arka plan)
3. İçerik ekranı (diller, kelime + cümle seçimi)
4. Görünüm ekranı (önizleme ve temalar)
5. Kilit ekranında bildirimler
6. Kelimeler listesi (arama)

## 6. Uygulama içeriği ve formlar
Politika → **Uygulama içeriği** bölümünde sırayla: gizlilik politikası adresi, reklamlar (Evet), uygulama erişimi, içerik derecelendirme, hedef kitle (13+), veri güvenliği, reklam kimliği. Ne yazılacağı `store/PLAY_FORMS_TR.md` dosyasında.
Para kazanma → **Ürünler** → Uygulama içi ürünler → Oluştur: kimlik **`kelime_pro`**, ad "Kelime Pro", açıklama "Tüm seviyeler (B1-C2, YDS, IELTS), günlük konuşma cümleleri + reklamsız", tür tek seferlik, fiyatı sen belirle, etkinleştir.

## 7. AdMob
- **SENİN:** admob.google.com → hesap → Uygulama ekle (Android) → bir **banner** birimi oluştur.
- Bana uygulama kimliğini (`ca-app-pub-...~...`) ve banner kimliğini (`ca-app-pub-.../...`) yaz, ben koda yazıp yeni bir sürüm hazırlarım (`app.json` + `src/config.ts`, `USE_TEST_ADS=false`).
- Uygulama Play'de yayınlandıktan sonra AdMob'da mağaza bağlantısını yap.

## 8. Üretime geçiş
14 gün dolunca Play Console → Kontrol paneli → **Üretime erişim için başvur** → soruları cevapla → inceleme (genelde 7 gün) → **Üretim** kanalına sürümü yükle → yayın.

## Güncelleme sırası (her yeni sürümde)
Kodda değişiklik → Expo'da yeni production build → Play Console'da aynı kanala yeni sürüm. Sürüm numarası otomatik artar.
