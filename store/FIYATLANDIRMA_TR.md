# Fiyatlandırma ve abonelik (Play Console)

Fiyatları **sen Play Console'dan** belirlersin. Uygulamada sabit fiyat yok: uygulama, Play'in o ülke için
gösterdiği fiyatı kendisi çeker. Fiyatı değiştirmek için **yeni derleme gerekmez**, birkaç dakika içinde yansır.

## Ürünler
| Ürün | Tür | Kimlik | Öneri |
|---|---|---|---|
| Ömür boyu Pro | Uygulama içi ürün, tek seferlik | `kelime_pro` | 49,99 ₺ (39,99 ₺ ile 59,99 ₺ arası denenebilir) |
| Yıllık abonelik (isteğe bağlı) | Abonelik, temel plan: yıllık | `kelime_pro_yearly` | 39,99 ₺ / yıl |

- İkinci ürünü (abonelik) açmazsan uygulama yalnızca "Ömür boyu Pro" gösterir; hata vermez.
- Abonelik açarsan Ayarlar'da iki düğme görünür. Abonelik bitince/iptal edilince Pro otomatik kapanır (her açılışta kontrol edilir).
- Ömür boyu satın alan kullanıcı sonsuza kadar Pro kalır.

## 39 / 49 / 59 ₺ nasıl denenir
1. İlk hafta **39,99 ₺** ile başla, puan ve yorum topla.
2. Satın alma oranına bak (Play Console → İstatistikler → Gelir).
3. Oran iyiyse **49,99 ₺**, çok iyiyse **59,99 ₺** yap. Düşükse tekrar indir.
4. Ülkeye göre fiyat: Play Console, Türkiye için ayrı fiyat girmeni ister; diğer ülkeler otomatik çevrilir, istersen elle düzenlersin.

## Yönetici (sen) olarak
- Ayarlar'da "Sürüm"e 7 kez dokunup yönetici kodunu girersen Pro açılır ve Play'den gelen güncel fiyatlar görünür.
- Kendi satın alma testlerin için Play Console → Ayarlar → Lisans testi bölümüne Gmail adreslerini ekle: satın almalar sana ücretsiz olur.

## Ücretsiz kelime sayısı (yönetici)
- Ücretsiz pakette A1'in tamamı + A2'den ilk **N** kelime açık. N varsayılan **200**.
- **Herkes için değiştirmek:** GitHub → `docs/config.json` → `{ "freeA2Words": 200 }` içindeki sayıyı değiştir (0–543 arası mantıklı; en fazla 1000) → Commit. Kullanıcılar uygulamayı açtıklarında en geç 6 saat içinde yeni sayıyı alır; yeni derleme gerekmez. (İstersen bana söyle, ben değiştirip gönderirim.)
- **Yalnızca kendi telefonunda denemek:** Ayarlar → "Sürüm"e 7 dokun → yönetici kodu → "−50 / +50". Yönetici modunu kapatınca ücretsiz kullanıcının görüşünü bu sayıyla görürsün. "Uzak değere dön" yerel değeri siler.
- Sayıyı azaltmak mevcut kullanıcıları kızdırabilir; ilk yayında sıkı başla, sonra artır.
