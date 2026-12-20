import * as Speech from 'expo-speech';
import { Lang } from './words';

// Telefonun kendi ses motoru (internet gerekmez; dil paketi yüklüyse çalışır).
const CODES: Record<Lang, string> = { tr: 'tr-TR', en: 'en-US', de: 'de-DE', es: 'es-ES', fr: 'fr-FR', ar: 'ar-SA' };

/** Metni verilen dilde okur. Önceki okuma kesilir. */
export function speak(text: string, lang: Lang, rate = 0.9) {
  if (!text) return;
  try {
    Speech.stop();
    Speech.speak(text, { language: CODES[lang], rate });
  } catch {}
}

/** Birkaç dili sırayla okur (örn. İngilizce, sonra Türkçe). */
export function speakAll(items: { text: string; lang: Lang }[], rate = 0.9) {
  try {
    Speech.stop();
    items.filter((x) => x.text).forEach((x) => Speech.speak(x.text, { language: CODES[x.lang], rate }));
  } catch {}
}

export function stopSpeaking() { try { Speech.stop(); } catch {} }
