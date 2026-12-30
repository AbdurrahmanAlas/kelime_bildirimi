import { Alert, Linking } from 'react-native';
import { getWidgetInfo, requestPinWidget } from 'react-native-android-widget';

type Name = 'WordWidget' | 'WheelWidget';
const WAIT_MS = 6000;
const count = async (widgetName: Name) => { try { return (await getWidgetInfo(widgetName)).length; } catch { return 0; } };

function showHelp(widgetName: Name) {
  Alert.alert(
    'Widget eklenmedi mi?',
    `Elle ekle: ana ekranda boş bir yere uzun bas → Widget'lar → ${widgetName === 'WheelWidget' ? 'Kelime Pop · Mini Çark' : 'Kelime Pop'}'u ana ekrana sürükle.\n\n` +
      'Xiaomi / Redmi: Ayarlar → Diğer izinler → "Ana ekran kısayolları" iznini aç, sonra tekrar dene.',
    [{ text: 'Uygulama ayarları', onPress: () => { void Linking.openSettings(); } }, { text: 'Tamam' }]
  );
}

/** Telefonun "widget ekle" penceresini açar; açılmaz ya da widget eklenmezse elle ekleme adımlarını gösterir. */
export async function addWidgetToHome(widgetName: Name = 'WordWidget'): Promise<void> {
  const before = await count(widgetName);
  let ok = false;
  try {
    ok = await requestPinWidget({ widgetName });
  } catch {
    ok = false;
  }
  if (!ok) return showHelp(widgetName);
  // Bazı telefonlar (Xiaomi gibi) "tamam" deyip hiçbir şey yapmaz: biraz sonra gerçekten eklendi mi diye bak.
  setTimeout(() => { void count(widgetName).then((n) => { if (n <= before) showHelp(widgetName); }); }, WAIT_MS);
}
