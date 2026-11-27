import React from 'react';
import type { WidgetTaskHandlerProps } from 'react-native-android-widget';
import { loadSettings } from '../storage';
import { recentWords } from '../wordPicker';
import { WordWidget } from './WordWidget';

export async function widgetTaskHandler(props: WidgetTaskHandlerProps) {
  if (props.widgetInfo.widgetName !== 'WordWidget') return;
  if (props.widgetAction === 'WIDGET_DELETED' || props.widgetAction === 'WIDGET_CLICK') return;
  const settings = await loadSettings();
  props.renderWidget(<WordWidget words={recentWords(settings)} settings={settings} />);
}
