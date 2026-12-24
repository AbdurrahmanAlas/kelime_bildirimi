import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';

type Native = { setEnabled(on: boolean): boolean; isEnabled(): boolean; scheduleWidgetRefresh?(intervalMin: number): boolean };
const mod: Native | null = Platform.OS === 'android' ? requireOptionalNativeModule<Native>('KeepAlive') : null;

/** Kesintisiz mod (ön plan servisi). Android dışında ya da modül yoksa false döner. */
export const keepAliveSupported = !!mod;
export const keepAliveIsOn = (): boolean => { try { return !!mod?.isEnabled(); } catch { return false; } };
/** Widget'ı her aralığın başında yenileyen sistem alarmı kurar. */
export const widgetAlarmSet = (intervalMin: number): boolean => { try { return !!mod?.scheduleWidgetRefresh?.(Math.max(1, Math.round(intervalMin))); } catch { return false; } };
export const keepAliveSet = (on: boolean): boolean => { try { return !!mod?.setEnabled(on); } catch { return false; } };
