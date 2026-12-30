import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';

type Native = { scheduleWidgetRefresh?(intervalMin: number): boolean; placedWidgetCount?(name: string): number };
const mod: Native | null = Platform.OS === 'android' ? requireOptionalNativeModule<Native>('KeepAlive') : null;

/** Widget'ı her aralığın başında yenileyen sistem alarmı kurar. */
export const widgetAlarmSet = (intervalMin: number): boolean => { try { return !!mod?.scheduleWidgetRefresh?.(Math.max(1, Math.round(intervalMin))); } catch { return false; } };
/** Ana ekrana gerçekten yerleşmiş widget sayısı; bilinmiyorsa -1. */
export const placedWidgetCount = (name: string): number => { try { return mod?.placedWidgetCount?.(name) ?? -1; } catch { return -1; } };
