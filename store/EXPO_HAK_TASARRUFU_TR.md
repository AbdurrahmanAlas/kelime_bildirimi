# Expo build hakkını boşa harcamamak için

1. **Önce ücretsiz kontrolleri bekle.** GitHub → Actions → "Kontrol (ücretsiz)" yeşil olmalı. Bu kontrol kod tipini, kelime verisini, mantık testlerini, Android paketlemeyi ve native proje üretimini dener.
2. **Telefonda denemek için Expo kullanma.** Actions → "Android APK (ücretsiz)" → Run workflow. APK, repo'nun "Releases" sayfasında çıkar. (Debug imzalıdır; Play'den kurulu sürümü önce sil.)
3. **Expo'da sadece mağaza sürümünü derle:** "GitHub'dan derleyin" → dal `main` → Android → profil `production` (AAB). Sürüm numarasını (versionCode) Expo kendisi artırır.
4. **Derleme gerektirenler** (bunlar için yeni build lazım): AdMob gerçek Uygulama ID'si, uygulama adı/ikon/izinler, yeni native kütüphane. Bunları tek seferde topla.
5. **Derleme gerektirmeyenler:** Play Console ürünleri, fiyat, mağaza metni, ekran görüntüleri, gizlilik politikası.
