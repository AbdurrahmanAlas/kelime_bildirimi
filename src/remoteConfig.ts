import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_FREE, FreeLevel, getFree, setFree } from './entitlement';

// Yönetici, bu dosyayı GitHub'da değiştirerek tüm kullanıcıların ücretsiz kelime sayısını güncelleyebilir (yeni derleme gerekmez).
const URL = 'https://abdurrahmanalas.github.io/kelime_bildirimi/config.json';
const CACHE = 'remote.config.v2';        // son indirilen uzak ayar: {"A1": n, "A2": n}
const OVERRIDE = 'admin.free.v2';        // yöneticinin yalnızca bu telefonda denediği değerler
const STAMP = 'remote.config.stamp';
const LEVELS: FreeLevel[] = ['A1', 'A2'];

type Counts = Partial<Record<FreeLevel, number>>;

async function readCounts(key: string): Promise<Counts | null> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return null;
    const o = JSON.parse(raw);
    return o && typeof o === 'object' ? o : null;
  } catch { return null; }
}
const valid = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= 1000;

/** Kayıtlı ayarı uygular: önce yöneticinin yerel değeri, yoksa son indirilen uzak değer, yoksa varsayılan. */
export async function loadCachedConfig(): Promise<void> {
  const override = (await readCounts(OVERRIDE)) ?? {};
  const cached = (await readCounts(CACHE)) ?? {};
  for (const lv of LEVELS) setFree(lv, valid(override[lv]) ? override[lv]! : valid(cached[lv]) ? cached[lv]! : DEFAULT_FREE[lv]);
}

const snapshot = () => `${getFree('A1')}/${getFree('A2')}`;

/** Uzak ayar dosyasını indirir (en fazla 4 sn). Değer değiştiyse true döner. Hata olursa sessizce eski değer kalır. */
export async function fetchRemoteConfig(force = false): Promise<boolean> {
  try {
    const last = Number((await AsyncStorage.getItem(STAMP)) ?? 0) || 0;
    if (!force && Date.now() - last < 6 * 3600 * 1000) return false;
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 4000);
    const res = await fetch(`${URL}?t=${Math.floor(Date.now() / 600000)}`, { signal: ctrl.signal });
    clearTimeout(t);
    if (!res.ok) return false;
    const data = await res.json();
    const next: Counts = { ...((await readCounts(CACHE)) ?? {}) };
    let any = false;
    if (valid(data?.freeA1Words)) { next.A1 = Math.round(data.freeA1Words); any = true; }
    if (valid(data?.freeA2Words)) { next.A2 = Math.round(data.freeA2Words); any = true; }
    if (!any) return false;
    await AsyncStorage.setItem(CACHE, JSON.stringify(next));
    await AsyncStorage.setItem(STAMP, String(Date.now()));
    const before = snapshot();
    await loadCachedConfig();
    return snapshot() !== before;
  } catch {
    return false;
  }
}

/** Yönetici: bu telefonda ücretsiz sayıları dener. Boş bırakılan seviye uzak değere döner; ikisi de null ise sıfırlanır. */
export async function setAdminFree(counts: Counts | null): Promise<void> {
  if (!counts) { await AsyncStorage.removeItem(OVERRIDE); await loadCachedConfig(); return; }
  const cur = (await readCounts(OVERRIDE)) ?? {};
  for (const lv of LEVELS) if (valid(counts[lv])) cur[lv] = Math.round(counts[lv]!);
  await AsyncStorage.setItem(OVERRIDE, JSON.stringify(cur));
  await loadCachedConfig();
}
export async function hasAdminOverride(): Promise<boolean> {
  const o = await readCounts(OVERRIDE);
  return !!o && LEVELS.some((lv) => valid(o[lv]));
}
export async function remoteValue(): Promise<Counts | null> {
  return readCounts(CACHE);
}
