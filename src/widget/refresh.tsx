import React from 'react';
import { Platform } from 'react-native';
import { requestWidgetUpdate } from 'react-native-android-widget';
import { Settings } from '../storage';
import { recentWords } from '../wordPicker';
import { WordWidget } from './WordWidget';

export async function refreshWidgets(settings: Settings) {
  if (Platform.OS !== 'android') return;
  try {
    await requestWidgetUpdate({
      widgetName: 'WordWidget',
      renderWidget: () => <WordWidget words={recentWords(settings)} settings={settings} />,
    });
  } catch {
    // widget eklenmemişse sessizce geç
  }
}
