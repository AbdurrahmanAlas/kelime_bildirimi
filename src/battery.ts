import { Linking, Platform } from 'react-native';

/**
 * Pil kısıtlamasını kaldırma ekranını açar. Android bunu uygulamanın kendi başına yapmasına izin vermez;
 * kullanıcı listeden "Kelime Widget"ı seçip "Kısıtlama yok / İzin ver" der.
 */
export async function openBatterySettings(): Promise<void> {
  if (Platform.OS !== 'android') return Linking.openSettings();
  try {
    await Linking.sendIntent('android.settings.IGNORE_BATTERY_OPTIMIZATION_SETTINGS');
  } catch {
    await Linking.openSettings();
  }
}
