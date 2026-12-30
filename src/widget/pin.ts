import { Alert, Linking } from 'react-native';
import { requestPinWidget } from 'react-native-android-widget';
import { pinWidgetNative, pinnedWidgetCount } from '../../modules/keepalive';

type Name = 'WordWidget' | 'WheelWidget';
const WAIT_MS = 10000;
export function showWidgetHelp(widgetName: Name = 'WordWidget') {
  Alert.alert(
    'Widget eklenmedi mi?',
    `Elle ekle: ana ekranda boş bir yere uzun bas → Widget'lar → ${widgetName === 'WheelWidget' ? 'Kelime Pop · Mini Çark' : 'Kelime Pop'}'u ana ekrana sürükle.\n\n` +
      'Xiaomi, Oppo, Realme: Uygulama ayarları → İzinler → "Ana ekran kısayolları" iznini aç, sonra tekrar dene.',
    [{ text: 'Uygulama ayarları', onPress: () => { void Linking.openSettings(); } }, { text: 'Tamam' }]
  );
}

/** Telefonun "widget ekle" penceresini açar; açılmaz ya da onay gelmezse elle ekleme adımlarını gösterir. */
export async function addWidgetToHome(widgetName: Name = 'WordWidget'): Promise<void> {
  const before = pinnedWidgetCount(widgetName);
  let ok = pinWidgetNative(widgetName);
  if (!ok) {
    try { ok = await requestPinWidget({ widgetName }); } catch { ok = false; }
  }
  if (!ok) return showWidgetHelp(widgetName);
  // Bazı telefonlar "tamam" deyip hiçbir şey yapmaz: onay gelmediyse yardımı göster.
  setTimeout(() => { if (pinnedWidgetCount(widgetName) <= before) showWidgetHelp(widgetName); }, WAIT_MS);
}
