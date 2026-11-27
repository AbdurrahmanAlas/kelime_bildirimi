import React from 'react';
import { Platform } from 'react-native';
import { requestWidgetUpdate } from 'react-native-android-widget';
import { Settings } from '../storage';
import { wordAt } from '../wordPicker';
import { WordWidget } from './WordWidget';

export async function refreshWidgets(settings: Settings) {
  if (Platform.OS !== 'android') return;
  try {
    await requestWidgetUpdate({
      widgetName: 'WordWidget',
      renderWidget: () => <WordWidget word={wordAt(new Date(), settings)} settings={settings} />,
    });
  } catch {
    // widget eklenmemişse sessizce geç
  }
}
