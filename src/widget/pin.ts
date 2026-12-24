import { Alert } from 'react-native';
import { requestPinWidget } from 'react-native-android-widget';

/** Telefonun "widget ekle" penceresini açar; desteklemiyorsa elle ekleme adımlarını gösterir. */
export async function addWidgetToHome(widgetName: 'WordWidget' | 'WheelWidget' = 'WordWidget'): Promise<void> {
  let ok = false;
  try {
    ok = await requestPinWidget({ widgetName });
  } catch {
    ok = false;
  }
  if (!ok) {
    Alert.alert(
      'Widget ekle',
      `Ana ekranda boş bir yere uzun bas → Widget'lar → ${widgetName === 'WheelWidget' ? 'Kelime Pop · Mini Çark' : 'Kelime Pop'}'u seç ve ana ekrana sürükle.`
    );
  }
}
