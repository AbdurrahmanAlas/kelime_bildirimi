import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_FREE_A2, getFreeA2, setFreeA2 } from './entitlement';

// Yönetici, bu dosyayı GitHub'da değiştirerek tüm kullanıcıların ücretsiz kelime sayısını güncelleyebilir (yeni derleme gerekmez).
const URL = 'https://abdurrahmanalas.github.io/kelime_bildirimi/config.json';
const CACHE = 'remote.config.v1';
const OVERRIDE = 'admin.freeA2.v1';   // yöneticinin yalnızca bu telefonda denediği değer
const STAMP = 'remote.config.stamp';

async function readNumber(key: string): Promise<number | null> {
  const raw = await AsyncStorage.getItem(key);
  if (raw == null) return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

/** Kayıtlı ayarı uygular: önce yöneticinin yerel değeri, yoksa son indirilen uzak değer, yoksa varsayılan. */
export async function loadCachedConfig(): Promise<void> {
  const override = await readNumber(OVERRIDE);
  const cached = await readNumber(CACHE);
  setFreeA2(override ?? cached ?? DEFAULT_FREE_A2);
}

/** Uzak ayar dosyasını indirir (en fazla 4 sn). Değer değiştiyse true döner. Hata olursa sessizce eski değer kalır. */
export async function fetchRemoteConfig(force = false): Promise<boolean> {
  try {
    const last = (await readNumber(STAMP)) ?? 0;
    if (!force && Date.now() - last < 6 * 3600 * 1000) return false;
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 4000);
    const res = await fetch(`${URL}?t=${Math.floor(Date.now() / 600000)}`, { signal: ctrl.signal });
    clearTimeout(t);
    if (!res.ok) return false;
    const data = await res.json();
    const n = Number(data?.freeA2Words);
    if (!Number.isFinite(n) || n < 0 || n > 1000) return false;
    await AsyncStorage.setItem(CACHE, String(Math.round(n)));
    await AsyncStorage.setItem(STAMP, String(Date.now()));
    const before = getFreeA2();
    await loadCachedConfig();
    return getFreeA2() !== before;
  } catch {
    return false;
  }
}

/** Yönetici: bu telefonda ücretsiz A2 sayısını dener (null = sıfırla, uzak değere dön). */
export async function setAdminFreeA2(n: number | null): Promise<void> {
  if (n == null) await AsyncStorage.removeItem(OVERRIDE);
  else await AsyncStorage.setItem(OVERRIDE, String(Math.max(0, Math.min(1000, Math.round(n)))));
  await loadCachedConfig();
}
export async function hasAdminOverride(): Promise<boolean> {
  return (await readNumber(OVERRIDE)) != null;
}
export async function remoteValue(): Promise<number | null> {
  return readNumber(CACHE);
}
