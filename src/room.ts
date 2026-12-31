import AsyncStorage from '@react-native-async-storage/async-storage';
import { ROOM_DB } from './config';
import { Challenge } from './challenge';
import { L } from './i18n';

// Oda: 4 haneli kodla girilen yarışma. Oda, oyunun tohumunu ve ayarlarını tutar (herkes AYNI soruları görür),
// oyuncular da ilerlemelerini yazar. Firebase REST ile; ek kütüphane yok, hesap yok.
export const ROOM_LIFE = 24 * 3600 * 1000;
export const COUNTDOWN = 4000;
export const MAX_PLAYERS = 50;
export const COLORS = ['#38bdf8', '#f472b6', '#facc15', '#a78bfa', '#4ade80', '#fb923c', '#f87171', '#2dd4bf'];
/** 8'den fazla oyuncuda renkler baştan döner. */
export const colorOf = (k: number) => COLORS[k % COLORS.length];

/** n: ad, k: renk sırası, b: oyuna başladı, m: soru soru sonuç ('o' doğru, 'x' yanlış), d: bitirdi, s: puan, r/o: doğru/toplam, ms: süre */
export type Player = { n: string; k: number; t?: number; b?: number; m?: string; d?: number; s?: number; r?: number; o?: number; ms?: number };
export type Room = Omit<Challenge, 'n'> & { at: number; host: string; start?: number; p?: Record<string, Player> };

export class RoomError extends Error {}

const TS = { '.sv': 'timestamp' };
let skew = 0; // sunucu saati - telefon saati
export const serverNow = () => Date.now() + skew;
const syncClock = (saved: { t?: unknown } | null) => { if (typeof saved?.t === 'number') skew = saved.t - Date.now(); };

async function api(path: string, method = 'GET', body?: unknown): Promise<any> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 8000);
  try {
    const res = await fetch(`${ROOM_DB}/rooms/${path}.json`, { method, body: body === undefined ? undefined : JSON.stringify(body), signal: ctl.signal });
    if (!res.ok) throw new RoomError(res.status === 401 || res.status === 403 ? L('Sunucu izin vermedi.') : L('Sunucu hatası ({0}).', res.status));
    return await res.json();
  } catch (e) {
    throw e instanceof RoomError ? e : new RoomError(L('Bağlantı yok. İnternetini kontrol et.'));
  } finally { clearTimeout(timer); }
}

export const getRoom = (code: string): Promise<Room | null> => api(code);

export async function createRoom(ch: Challenge, pid: string, name: string, rnd: () => number = Math.random): Promise<string> {
  for (let i = 0; i < 8; i++) {
    const code = String(1000 + Math.floor(rnd() * 9000));
    const old = await getRoom(code);
    if (old && Date.now() + skew - old.at < ROOM_LIFE) continue;
    const { n: _n, ...game } = ch;
    const saved = await api(code, 'PUT', { ...game, host: pid, at: TS, p: { [pid]: { n: name, k: 0 } } });
    if (typeof saved?.at === 'number') skew = saved.at - Date.now();
    return code;
  }
  throw new RoomError(L('Boş oda bulunamadı, tekrar dene.'));
}

export async function joinRoom(code: string, pid: string, name: string, version: number): Promise<Room> {
  const room = await getRoom(code);
  if (!room || serverNow() - room.at > ROOM_LIFE) throw new RoomError(L('Bu kodla açık oda yok.'));
  if (room.v !== version) throw new RoomError(L('Uygulama sürümleri farklı. Herkes uygulamayı güncellesin.'));
  const players = room.p ?? {};
  if (players[pid]) {
    syncClock(await api(`${code}/p/${pid}`, 'PATCH', { t: TS }));
    return room;
  }
  const used = Object.values(players).map((p) => p.k);
  if (used.length >= MAX_PLAYERS) throw new RoomError(L('Oda dolu (en çok {0} kişi).', MAX_PLAYERS));
  let k = 0;
  while (used.includes(k)) k++;
  const me: Player = { n: name, k };
  syncClock(await api(`${code}/p/${pid}`, 'PUT', { ...me, t: TS }));
  return { ...room, p: { ...players, [pid]: me } };
}

export async function startRoom(code: string): Promise<void> {
  const at = await api(`${code}/start`, 'PUT', TS);
  if (typeof at === 'number') skew = at - Date.now();
}
export const updatePlayer = (code: string, pid: string, patch: Partial<Player>) => api(`${code}/p/${pid}`, 'PATCH', patch);

/** Bitirenler puana göre (eşitse kısa süre), sonra hâlâ oynayanlar doğru sayısına göre. */
export const standings = (room: Room): [string, Player][] => {
  const right = (p: Player) => (p.m ?? '').split('o').length - 1;
  return Object.entries(room.p ?? {}).sort(([, a], [, b]) =>
    (b.d ?? 0) - (a.d ?? 0) || (b.s ?? 0) - (a.s ?? 0) || (a.ms ?? 0) - (b.ms ?? 0) || right(b) - right(a) || a.k - b.k);
};

const KEY = 'room.v1';
export type Me = { pid: string; name: string; code?: string };
export async function loadMe(): Promise<Me> {
  let me: Partial<Me> = {};
  try { me = JSON.parse((await AsyncStorage.getItem(KEY)) ?? '{}'); } catch {}
  return { pid: me.pid ?? Math.random().toString(36).slice(2, 12), name: me.name ?? '', code: me.code };
}
export const saveMe = (me: Me) => AsyncStorage.setItem(KEY, JSON.stringify(me)).catch(() => {});
