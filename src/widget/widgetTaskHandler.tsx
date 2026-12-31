import React from 'react';
import type { WidgetTaskHandlerProps } from 'react-native-android-widget';
import { bumpOffset, getOffset, loadSettings, setWidgetStamp } from '../storage';
import { loadAccess } from '../trial';
import { initLang } from '../i18n';
import { setProFlag } from '../entitlement';
import { loadCachedConfig } from '../remoteConfig';
import { topUpNotifications } from '../scheduler';
import { recentWords } from '../wordPicker';
import { WordWidget } from './WordWidget';
import { WheelWidget } from './WheelWidget';
import { loadMini, nextQuestion, pick } from './miniWheel';

export async function widgetTaskHandler(props: WidgetTaskHandlerProps) {
  if (props.widgetAction === 'WIDGET_DELETED') return;
  await initLang();

  if (props.widgetInfo.widgetName === 'WheelWidget') {
    const pro = await loadAccess();
    setProFlag(pro);
    const settings = await loadSettings();
    let state = await loadMini();
    const a = props.widgetAction === 'WIDGET_CLICK' ? props.clickAction : undefined;
    if (a === 'NEXT' || !state.q) state = await nextQuestion(settings, pro);
    else if (a && /^OPT[0-2]$/.test(a)) state = await pick(Number(a.slice(3)));
    props.renderWidget(<WheelWidget state={state} widthDp={props.widgetInfo.width} heightDp={props.widgetInfo.height} />);
    return;
  }
  if (props.widgetInfo.widgetName !== 'WordWidget') return;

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
  await topUpNotifications(settings);
}
