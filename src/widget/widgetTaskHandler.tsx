import React from 'react';
import type { WidgetTaskHandlerProps } from 'react-native-android-widget';
import { bumpOffset, getOffset, loadSettings, setWidgetStamp } from '../storage';
import { loadPro } from '../proStore';
import { setProFlag } from '../entitlement';
import { recentWords } from '../wordPicker';
import { rescheduleAll, scheduledCount } from '../scheduler';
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

  setProFlag(await loadPro());
  const settings = await loadSettings();
  const offset = await getOffset();
  props.renderWidget(<WordWidget words={recentWords(settings, new Date(), offset)} settings={settings} widthDp={props.widgetInfo.width} heightDp={props.widgetInfo.height} />);
  await setWidgetStamp();

  // Bildirimler azalmışsa (uygulama günlerce açılmadıysa) widget yenilemesi sırasında yeniden planlanır.
  // Böylece pil tasarrufu / uygulamayı kapatma gibi durumlarda bildirimler kendiliğinden kesilmez.
  try {
    if (settings.enabled && (await scheduledCount()) < 40) await rescheduleAll(settings);
  } catch {
    // widget çizimi zaten tamamlandı; planlama hatası önemsiz
  }
}
