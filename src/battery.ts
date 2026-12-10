import { Linking, Platform } from 'react-native';

const PKG = 'com.abdurrahmanalas.kelimebildirimi';

/**
 * Pil kısıtlamasını kaldırma ekranını açar. Android bunu uygulamanın kendi başına yapmasına izin vermez;
 * kullanıcı listeden "Kelime Pop"ı seçip "Kısıtlama yok / İzin ver" der.
 */
export async function openBatterySettings(): Promise<void> {
  if (Platform.OS !== 'android') return Linking.openSettings();
  try {
    await Linking.sendIntent('android.settings.IGNORE_BATTERY_OPTIMIZATION_SETTINGS');
  } catch {
    await Linking.openSettings();
  }
}

/** Telefonun "Pil tasarrufu" ayar ekranını açar (kapatmak için). */
export async function openBatterySaverSettings(): Promise<void> {
  if (Platform.OS !== 'android') return Linking.openSettings();
  try {
    await Linking.sendIntent('android.settings.BATTERY_SAVER_SETTINGS');
  } catch {
    await Linking.openSettings();
  }
}

/**
 * Xiaomi / Redmi / POCO (MIUI, HyperOS) "Otomatik başlat" ekranını açar; olmazsa uygulama ayarlarına düşer.
 * Bu ayar kapalıysa telefon uygulamayı kapatınca widget ve bildirim zamanlayıcıları da silinir.
 */
export async function openAutoStartSettings(): Promise<void> {
  if (Platform.OS !== 'android') return Linking.openSettings();
  const actions = ['miui.intent.action.OP_AUTO_START', 'miui.intent.action.POWER_HIDE_MODE_APP_LIST'];
  for (const a of actions) {
    try {
      await Linking.sendIntent(a, [{ key: 'package_name', value: PKG }]);
      return;
    } catch {}
  }
  await Linking.openSettings();
}
