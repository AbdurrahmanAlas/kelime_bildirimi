import React from 'react';
import type { WidgetTaskHandlerProps } from 'react-native-android-widget';
import { bumpOffset, getOffset, loadSettings, setWidgetStamp } from '../storage';
import { loadAccess } from '../trial';
import { setProFlag } from '../entitlement';
import { loadCachedConfig } from '../remoteConfig';
import { recentWords } from '../wordPicker';
import { WordWidget } from './WordWidget';

export async function widgetTaskHandler(props: WidgetTaskHandlerProps) {
  if (props.widgetInfo.widgetName !== 'WordWidget') return;
  if (props.widgetAction === 'WIDGET_DELETED') return;

  if (props.widgetAction === 'WIDGET_CLICK') {
    // Oklar: sıradaki / önceki kelime
    if (props.clickAction === 'NEXT') await bumpOffset(1);
    else if (props.clickAction === 'PREV') await bumpOffset(-1);
    else return;
  }

  setProFlag(await loadAccess());
  await loadCachedConfig();
  const settings = await loadSettings();
  const offset = await getOffset();
  props.renderWidget(<WordWidget words={recentWords(settings, new Date(), offset)} settings={settings} widthDp={props.widgetInfo.width} heightDp={props.widgetInfo.height} />);
  await setWidgetStamp();
}
