import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';

type Native = { scheduleWidgetRefresh?(intervalMin: number): boolean; pinWidget?(name: string): boolean; pinnedWidgetCount?(name: string): number };
const mod: Native | null = Platform.OS === 'android' ? requireOptionalNativeModule<Native>('KeepAlive') : null;

/** Widget'ı her aralığın başında yenileyen sistem alarmı kurar. */
export const widgetAlarmSet = (intervalMin: number): boolean => { try { return !!mod?.scheduleWidgetRefresh?.(Math.max(1, Math.round(intervalMin))); } catch { return false; } };
/** "Widget ekle" penceresini açar; eklenince telefon onay verir. */
export const pinWidgetNative = (name: string): boolean => { try { return !!mod?.pinWidget?.(name); } catch { return false; } };
/** Eklendiği onaylanmış (ve silinmemiş) widget sayısı. */
export const pinnedWidgetCount = (name: string): number => { try { return mod?.pinnedWidgetCount?.(name) ?? 0; } catch { return 0; } };
