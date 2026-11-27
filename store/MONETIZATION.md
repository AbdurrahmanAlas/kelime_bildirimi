# Para kazanma planı

Dürüst beklenti: Dil öğrenme uygulamaları çok kalabalık bir pazar. Gelir; kullanıcı sayısına, ürünün kalitesine ve pazarlamaya bağlıdır. Garantisi yoktur.

## Seçenekler

| Yöntem | Nasıl çalışır | Gerekenler |
|---|---|---|
| **Reklam (AdMob)** | Kelimeler ekranında küçük banner. Widget ve bildirimde reklam OLMAZ. | AdMob hesabı (ücretsiz), `react-native-google-mobile-ads` |
| **Pro sürüm (tek seferlik)** | Ücretsiz: 2 dil, A1-A2, 3 tema. Pro: tüm diller, tüm seviyeler, tüm renk ve arka plan seçenekleri, 5 dk sıklık. | Play Console'da uygulama içi ürün + `react-native-iap` veya RevenueCat |
| **Abonelik** | Aylık/yıllık, ek kelime paketleri (Almanca iş, yolculuk vb.) için | Aynı + düzenli içerik üretimi |

## Önerilen sıra
1. Uygulamayı ücretsiz yayınla, 1-2 hafta gerçek kullanıcı geri bildirimi topla.
2. Kullanıcı sayısı artınca **Pro (tek seferlik)** ekle: en az sürtünme, düşük destek yükü.
3. İstersen sonra küçük bir banner reklam ekle.

## Para kazanmak için gerekenler (senin yapacakların)
- Google Play Console hesabı (25$ tek sefer), ödeme profili ve vergi bilgileri
- Paket adını kalıcı olarak seçmek (yayından sonra değişmez)
- AdMob veya satın alma için ilgili hesaplar

Reklam ya da satın alma eklendiğinde gizlilik politikası ve Play "Veri güvenliği" formu güncellenmelidir.
