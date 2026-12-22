import * as Speech from 'expo-speech';
import { Lang } from './words';

// Telefonun kendi ses motoru (internet gerekmez; dil paketi yüklüyse çalışır).
// Her dil için cihazdaki en kaliteli yerel ses seçilir; kelimeler biraz yavaş ve net okunur.
const CODES: Record<Lang, string> = { tr: 'tr-TR', en: 'en-US', de: 'de-DE', es: 'es-ES', fr: 'fr-FR', ar: 'ar-SA' };

let voicesP: Promise<Speech.Voice[]> | null = null;
const chosen: Partial<Record<Lang, string | undefined>> = {};

const loadVoices = () => (voicesP ??= Speech.getAvailableVoicesAsync().catch(() => [] as Speech.Voice[]));

function score(v: Speech.Voice, code: string): number {
  const lang = v.language.replace('_', '-').toLowerCase();
  const want = code.toLowerCase();
  let s = 0;
  if (lang === want) s += 100; else if (lang.startsWith(want.slice(0, 2))) s += 40; else return -1;
  if (v.quality === Speech.VoiceQuality.Enhanced) s += 30;
  const n = v.name.toLowerCase();
  if (n.includes('network')) s -= 50; // internet isteyen sesler çevrimdışı sessiz kalabilir
  if (n.includes('local')) s += 10;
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

const opts = (lang: Lang, rate: number): Speech.SpeechOptions => ({ language: CODES[lang], rate, pitch: 1.0, ...(chosen[lang] ? { voice: chosen[lang] } : {}) });

/** Metni verilen dilde okur. Önceki okuma kesilir. */
export function speak(text: string, lang: Lang, rate = 0.85) {
  if (!text) return;
  try {
    Speech.stop();
    Speech.speak(text, opts(lang, rate));
  } catch {}
}

/** Birkaç dili sırayla okur (örn. İngilizce, sonra Türkçe). */
export function speakAll(items: { text: string; lang: Lang }[], rate = 0.85) {
  try {
    Speech.stop();
    items.filter((x) => x.text).forEach((x) => Speech.speak(x.text, opts(x.lang, rate)));
  } catch {}
}

export function stopSpeaking() { try { Speech.stop(); } catch {} }
