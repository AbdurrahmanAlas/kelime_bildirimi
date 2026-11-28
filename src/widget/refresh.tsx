import React from 'react';
import { Platform } from 'react-native';
import { requestWidgetUpdate } from 'react-native-android-widget';
import { Settings, getOffset, setWidgetStamp } from '../storage';
import { recentWords } from '../wordPicker';
import { WordWidget } from './WordWidget';

export async function refreshWidgets(settings: Settings) {
  if (Platform.OS !== 'android') return;
  try {
    const offset = await getOffset();
    await requestWidgetUpdate({
      widgetName: 'WordWidget',
      renderWidget: (info) => <WordWidget words={recentWords(settings, new Date(), offset)} settings={settings} widthDp={info.width} heightDp={info.height} />,
    });
    await setWidgetStamp();
  } catch {
    // widget eklenmemişse sessizce geç
  }
}
