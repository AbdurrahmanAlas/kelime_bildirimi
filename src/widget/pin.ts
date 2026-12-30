import { Alert, Linking } from 'react-native';
import { getWidgetInfo, requestPinWidget } from 'react-native-android-widget';
import { placedWidgetCount } from '../../modules/keepalive';

type Name = 'WordWidget' | 'WheelWidget';
const WAIT_MS = 6000;
/** Ana ekrandaki widget sayısı. Telefonun ekrana koymadığı "hayalet" widget'lar sayılmaz. */
export async function widgetCountOnHome(widgetName: Name = 'WordWidget'): Promise<number> {
  const placed = placedWidgetCount(widgetName);
  if (placed >= 0) return placed;
  try { return (await getWidgetInfo(widgetName)).length; } catch { return 0; }
}

function showHelp(widgetName: Name) {
  Alert.alert(
    'Widget eklenmedi mi?',
    `Elle ekle: ana ekranda boş bir yere uzun bas → Widget'lar → ${widgetName === 'WheelWidget' ? 'Kelime Pop · Mini Çark' : 'Kelime Pop'}'u ana ekrana sürükle.\n\n` +
      'Xiaomi, Oppo, Realme: Uygulama ayarları → İzinler → "Ana ekran kısayolları" iznini aç, sonra tekrar dene.',
    [{ text: 'Uygulama ayarları', onPress: () => { void Linking.openSettings(); } }, { text: 'Tamam' }]
  );
}

/** Telefonun "widget ekle" penceresini açar; açılmaz ya da widget eklenmezse elle ekleme adımlarını gösterir. */
export async function addWidgetToHome(widgetName: Name = 'WordWidget'): Promise<void> {
  const before = await widgetCountOnHome(widgetName);
  let ok = false;
  try {
    ok = await requestPinWidget({ widgetName });
  } catch {
    ok = false;
  }
  if (!ok) return showHelp(widgetName);
  // Bazı telefonlar (Xiaomi gibi) "tamam" deyip hiçbir şey yapmaz: biraz sonra gerçekten eklendi mi diye bak.
  setTimeout(() => { void widgetCountOnHome(widgetName).then((n) => { if (n <= before) showHelp(widgetName); }); }, WAIT_MS);
}
