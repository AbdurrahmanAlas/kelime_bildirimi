# Kelime Widget

Kilit ekranına çok dilli kelime bildirimi gönderen Expo (React Native) uygulaması.

- Diller: TR / EN / DE / ES / FR (2-5 seçilebilir)
- Sıklık: 10 dk, 30 dk, 1 saat, 2 saat
- Planlama: yerel bildirimler (uygulama açılınca yenilenir)

Çalıştırma: `npm install && npx expo start`

Yapılacaklar: ana ekran/kilit ekranı widget'ı, büyük kelime listesi, EAS Build ve mağaza yayını.

## Derleme (EAS Build)

1. expo.dev'de ücretsiz hesap aç → Account settings → Access tokens → token oluştur.
2. GitHub repo → Settings → Secrets and variables → Actions → `EXPO_TOKEN` adıyla ekle.
3. Actions → "EAS Build" → Run workflow (android + preview = telefona kurulabilen APK).
4. Build bitince expo.dev'deki build sayfasından APK'yı indir.

iOS için Apple Developer hesabı gerekir (EAS kimlik bilgilerini ilk build'de ister).
Paket adı: `com.abdurrahmanalas.kelimebildirimi` (Play Store yayınından sonra değiştirilemez).

## Veri
- `data/words.json`: kelimeler (TR/EN/DE hepsinde; ES/FR çekirdek 506 kelimede)
- `data/examples_*.txt`, `data/examples_i18n_*.txt`: örnek cümle kaynakları
- `python3 scripts/build_examples.py`: cümleleri birleştirir (`data/examples.json`) ve kelimenin cümlede geçip geçmediğini denetler
