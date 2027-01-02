# Kelime Pop: Dil Öğren

Çok dilli kelime ve günlük konuşma cümlelerini bildirim ve ana ekran widget'ı ile gösteren Expo (React Native) uygulaması.

- Diller: TR / EN / DE / ES / FR (2-5 seçilebilir)
- İçerik: A1-C2 (her biri 900+ kelime), YDS, IELTS (500+ kelime) ve 💬 günlük konuşma (500+ cümle) — toplam 10.800+; YÖKDİL, TOEFL, TOEIC ve Almanca sınav seviyeleri de var
- Paketler: Ücretsiz (A1'den 150 + A2'den 100 = 250 kelime, reklamlı) ve Kelime Pro (tüm içerik, reklamsız; Ömür boyu ya da isteğe bağlı yıllık abonelik)
- Widget: koyu cam / renkli / şeffaf, oklu, bildirimden bağımsız seviye seçimi (Pro)

## Kelime Koşusu
- Öğren → 🏃 Kelime Koşusu: 3D koşu oyunu (12 harita, jetle Gün Batımı Rotası ve atlı polisle Londra dahil; her mekanda seçilebilen hava, 3 can, kelime panoları, trafik, fren ve manuel vites, kaza hasarı (hepsinde kabartmalı zemin, atmosfer ve canlı ayrıntı), 1453 Fetih sahnesi, Meydanda Gez modu), yıldızlı bölümler ve sonsuz koşu, kelimeyle açılan araç ve binekler, uçuş, turbo, tramvay ve çatı üstü, 4 haneli kodla yarış (mevcut oda sistemi).
- Oyunun kaynağı `kosu/`; uygulamaya gömülen `src/kosu/html.ts` üretilir: **`kosu/` değişince `node kosu/derle.js` çalıştır**.
- `react-native-webview` yerel modül olduğu için yeni bir APK/AAB derlemesi gerekir.

## Geliştirme
- `npm install` (postinstall: `patch-package`, native yamaları uygular)
- `npm run verify`: tip denetimi + veri denetimi + mantık testleri
- Telefonda deneme (Expo hakkı harcamadan): GitHub → Actions → "Android APK (ücretsiz)" → Releases
- Mağaza sürümü: Expo "GitHub'dan derleyin" → `main` → Android → `production` (AAB)
- Rehberler: `store/` klasörü (yayın, fiyatlandırma, Expo hak tasarrufu, form cevapları)

## Native yamalar (`patches/`)
- `expo-notifications`: ekranda en fazla N bildirim (`maxVisible`), süre sonunda silme, bildirimle widget yenileme. `package.json` → `expo.autolinking.android.buildFromSource` ile kaynaktan derlenir (hazır paket yamayı yok sayar).
- `react-native-android-widget`: 5 dakikada bir kendini yenileyen alarm, telefon açılınca/kilit açılınca yenileme alıcısı.
- APK akışı yamaların APK'ya girdiğini derlemede denetler.

## Veri
- `data/words.json`, `data/examples.json` (üretilmiş), `data/more/*.txt` (kaynak listeler), `scripts/` (ekleme ve denetim betikleri)
- `python3 scripts/verify_data.py`: bütünlük denetimi (her seviyede en az 300 kelime vb.)

Paket adı: `com.kelimecumlepopdilogren.app` (eski paket adı com.abdurrahmanalas.kelimebildirimi bırakıldı; yeni Play uygulaması).
