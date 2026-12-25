import * as Speech from 'expo-speech';
import { Lang } from './words';

// Telefonun kendi ses motoru (internet gerekmez; dil paketi yüklüyse çalışır).
// Her dil için cihazdaki en kaliteli yerel ses seçilir; kelimeler biraz yavaş ve net okunur.
const CODES: Record<Lang, string> = { tr: 'tr-TR', en: 'en-US', de: 'de-DE', es: 'es-ES', fr: 'fr-FR', ar: 'ar-SA' };

let voicesP: Promise<Speech.Voice[]> | null = null;
const chosen: Partial<Record<Lang, string | undefined>> = {};

const loadVoices = () => (voicesP ??= Speech.getAvailableVoicesAsync().catch(() => [] as Speech.Voice[]));

/** Kullanıcının seçtiği sesler (Ayarlar → Ses seçimi). Boşsa otomatik seçilen kullanılır. */
let overrides: Partial<Record<Lang, string>> = {};
export function setVoiceOverrides(o: Partial<Record<Lang, string>> | undefined) { overrides = o ?? {}; }

const FEMALE = /female|kad[ıi]n|-x-(tpf|sfg|tpc|iog|cfs|nfh|dec|dea)-/i; // kadın sesi olduğu bilinen Google ses kodları (varsayılan tercih)

function score(v: Speech.Voice, code: string): number {
  const lang = v.language.replace('_', '-').toLowerCase();
  const want = code.toLowerCase();
  let s = 0;
  if (lang === want) s += 100; else if (lang.startsWith(want.slice(0, 2))) s += 40; else return -1;
  if (v.quality === Speech.VoiceQuality.Enhanced) s += 30;
  const n = v.name.toLowerCase();
  if (n.includes('network')) s -= 50; // internet isteyen sesler çevrimdışı sessiz kalabilir
  if (n.includes('local')) s += 10;
  if (FEMALE.test(v.name)) s += 25;
  return s;
}

/** Uygulama açılırken çağır: sesleri önceden seçer, ilk okuma gecikmez. */
export async function warmUpSpeech() {
  const voices = await loadVoices();
  (Object.keys(CODES) as Lang[]).forEach((l) => {
    const best = voices.map((v) => ({ v, s: score(v, CODES[l]) })).filter((x) => x.s >= 0).sort((a, b) => b.s - a.s || a.v.name.localeCompare(b.v.name))[0];
    chosen[l] = best?.v.identifier;
  });
}

const opts = (lang: Lang, rate: number): Speech.SpeechOptions => {
  const voice = overrides[lang] ?? chosen[lang];
  return { language: CODES[lang], rate, pitch: 1.0, ...(voice ? { voice } : {}) };
};

/** Cihazdaki o dile ait sesler, en iyiden başlayarak (Ayarlar'daki ses seçimi için). */
export async function listVoices(lang: Lang): Promise<{ id: string; name: string; hq: boolean; female: boolean }[]> {
  const voices = await loadVoices();
  return voices.map((v) => ({ v, s: score(v, CODES[lang]) })).filter((x) => x.s >= 0 && !x.v.name.toLowerCase().includes('network')).sort((a, b) => b.s - a.s || a.v.name.localeCompare(b.v.name))
    .map((x) => ({ id: x.v.identifier, name: x.v.name, hq: x.v.quality === Speech.VoiceQuality.Enhanced, female: FEMALE.test(x.v.name) }));
}

// Android'de stop() ile hemen ardından gelen speak() bazen yutulur (ses hiç çıkmaz). Bu yüzden:
// konuşuyorsa durdur → kısa bekle → oku; okuma hiç başlamazsa bir kez daha, seçili ses olmadan dene.
let seq = 0;
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

async function quiet() {
  try { if (await Speech.isSpeakingAsync()) { await Speech.stop(); await sleep(120); } } catch {}
}

function say(text: string, lang: Lang, rate: number, fin: () => void = () => {}) {
  const my = ++seq;
  void (async () => {
    await quiet();
    if (my !== seq) return fin();
    let attempt = 0;
    let started = false;
    const go = (withVoice: boolean) => {
      const a = ++attempt;
      const o = opts(lang, rate);
      if (!withVoice) delete o.voice;
      const end = () => { if (a === attempt) fin(); };
      try {
        Speech.speak(text, { ...o, onStart: () => { started = true; }, onDone: end, onStopped: end,
          onError: () => { if (a !== attempt) return; if (withVoice && my === seq) go(false); else fin(); } });
      } catch { fin(); }
    };
    go(true);
    setTimeout(async () => {
      if (started || my !== seq || attempt !== 1) return;
      attempt += 1; // eski denemenin geri çağrıları yok sayılsın
      try { await Speech.stop(); } catch {}
      await sleep(120);
      if (my === seq) go(false); else fin();
    }, 1200);
  })();
}

/** Okuma BİTENE kadar bekler (en fazla 6 sn). Çarkta cevap yarıda kesilmesin diye. */
export function speakAsync(text: string, lang: Lang, rate = 0.85): Promise<void> {
  return new Promise((resolve) => {
    if (!text) return resolve();
    let done = false;
    const fin = () => { if (done) return; done = true; resolve(); };
    say(text, lang, rate, fin);
    setTimeout(fin, 6000);
  });
}

/** Metni verilen dilde okur. Önceki okuma kesilir. */
export function speak(text: string, lang: Lang, rate = 0.85) {
  if (text) say(text, lang, rate);
}

/** Birkaç dili sırayla okur (örn. İngilizce, sonra Türkçe). */
export function speakAll(items: { text: string; lang: Lang }[], rate = 0.85) {
  const my = ++seq;
  void (async () => {
    await quiet();
    if (my !== seq) return;
    try { items.filter((x) => x.text).forEach((x) => Speech.speak(x.text, opts(x.lang, rate))); } catch {}
  })();
}

export function stopSpeaking() { seq += 1; try { void Speech.stop(); } catch {} }
