# Play Console formları: ne yazılacak

## Gizlilik politikası bağlantısı
GitHub Pages ile yayınlanır (aşağıya bak). Bağlantı:
`https://abdurrahmanalas.github.io/kelime_bildirimi/privacy.html`

### GitHub Pages'i açma (bir kere)
1. GitHub'da `kelime_bildirimi` reposu → **Settings** → **Pages**.
2. **Source:** "Deploy from a branch". **Branch:** `main`, klasör: `/docs`. **Save**.
3. 1-2 dakika sonra yukarıdaki bağlantı açılır. Telefonda açıp e-postanın göründüğünü kontrol et.

## Uygulama içeriği
| Soru | Cevap |
|---|---|
| Kategori | Eğitim |
| Uygulama mı, oyun mu | Uygulama |
| Ücretsiz mi | Ücretsiz (uygulama içi satın alma ve reklam var) |
| Reklam içeriyor mu | **Evet** |
| Hedef kitle | **13 yaş ve üzeri** (13 yaş altı seçilirse çocuk politikaları devreye girer) |
| Reklam kimliği kullanıyor mu | **Evet**, reklam amacıyla |
| Uygulama erişimi (giriş gerekir mi) | Hayır, kısıtlama yok |
| Haber, sağlık, finans uygulaması mı | Hayır |

## İçerik derecelendirme anketi
Kategori: **Referans, haber veya eğitim**. Şiddet, cinsellik, kumar, uyuşturucu, kaba dil, kullanıcı etkileşimi, konum paylaşımı sorularının hepsine **Hayır**.

## Veri güvenliği formu
- Uygulama kendisi kişisel veri **toplamaz**. Ama reklam kütüphanesi (AdMob) bazı veriler toplar, bunlar beyan edilmelidir.
- **En güvenli yol:** Google'ın AdMob için yayınladığı "Play veri açıklaması" rehberini aç ve oradaki listeyi aynen işaretle: https://developers.google.com/admob/android/privacy/play-data-disclosure (güncel hali için bağlantıyı kontrol et).
- Genel olarak işaretlenecekler:
  - **Cihaz veya diğer kimlikler** (reklam kimliği): toplanıyor, **reklam ve pazarlama** amacıyla, **üçüncü taraflarla paylaşılıyor** (AdMob).
  - Yaklaşık konum, uygulama etkileşimi ve tanılama verileri AdMob rehberinde belirtildiği gibi.
- **Veri aktarımı şifreli mi:** Evet.
- **Kullanıcı veri silme talep edebilir mi:** Uygulama hesap tutmadığı için "Hayır, hesap yok" olarak belirt ve gizlilik politikasına bağlantı ver.

## Uygulama içi ürün
- Ürün kimliği: `kelime_pro` (tek seferlik "Ömür boyu Pro": tüm seviyeler + reklamsız). İsteğe bağlı: abonelik `kelime_pro_yearly` (yıllık). Ayrıntı: `store/FIYATLANDIRMA_TR.md`.
- Fiyatı sen belirlersin.

## Mağaza sayfası
- Metinler: `store/LISTING_TR.md`
- Simge: `store/play-icon-512.png`, kapak: `store/feature-graphic-1024x500.png`
- Ekran görüntüleri: uygulamayı telefonda kurduktan sonra 2-8 tane.

## Ön plan hizmeti (Foreground service) bildirimi
Play Console → Uygulama içeriği → "Ön plan hizmeti izinleri" formunda:
- Tür: **Özel kullanım (specialUse)**
- Açıklama: "Kullanıcı Ayarlar'dan 'Kesintisiz mod'u açarsa, telefon arka plandaki uygulamayı kapatıp widget ve kelime bildirimlerini durdurmasın diye sessiz bir ön plan hizmeti çalışır. Varsayılan olarak kapalıdır; kullanıcı istediği an kapatabilir."
- Video: Ayarlar → Kesintisiz mod düğmesini açıp üstteki "Kelime Pop çalışıyor" bildirimini gösteren kısa ekran kaydı.
