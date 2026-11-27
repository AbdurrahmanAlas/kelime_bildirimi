export type Lang = 'tr' | 'en' | 'de' | 'es' | 'fr';

export const LANGS: { code: Lang; name: string }[] = [
  { code: 'tr', name: 'Türkçe' },
  { code: 'en', name: 'English' },
  { code: 'de', name: 'Deutsch' },
  { code: 'es', name: 'Español' },
  { code: 'fr', name: 'Français' },
];

export type Word = Record<Lang, string> & { note?: string };

// Başlangıç listesi. Daha sonra büyük bir JSON dosyasına taşınabilir.
export const WORDS: Word[] = [
  { tr: 'uyuklamak', en: 'doze off', de: 'einnicken', es: 'quedarse dormido', fr: "s'assoupir" },
  { tr: 'merhaba', en: 'hello', de: 'hallo', es: 'hola', fr: 'bonjour' },
  { tr: 'teşekkürler', en: 'thank you', de: 'danke', es: 'gracias', fr: 'merci' },
  { tr: 'su', en: 'water', de: 'Wasser', es: 'agua', fr: 'eau' },
  { tr: 'ekmek', en: 'bread', de: 'Brot', es: 'pan', fr: 'pain' },
  { tr: 'ev', en: 'house', de: 'Haus', es: 'casa', fr: 'maison' },
  { tr: 'arkadaş', en: 'friend', de: 'Freund', es: 'amigo', fr: 'ami' },
  { tr: 'kitap', en: 'book', de: 'Buch', es: 'libro', fr: 'livre' },
  { tr: 'zaman', en: 'time', de: 'Zeit', es: 'tiempo', fr: 'temps' },
  { tr: 'sevgi', en: 'love', de: 'Liebe', es: 'amor', fr: 'amour' },
  { tr: 'gün', en: 'day', de: 'Tag', es: 'día', fr: 'jour' },
  { tr: 'gece', en: 'night', de: 'Nacht', es: 'noche', fr: 'nuit' },
  { tr: 'okul', en: 'school', de: 'Schule', es: 'escuela', fr: 'école' },
  { tr: 'yol', en: 'road', de: 'Straße', es: 'camino', fr: 'route' },
  { tr: 'güneş', en: 'sun', de: 'Sonne', es: 'sol', fr: 'soleil' },
  { tr: 'yardım', en: 'help', de: 'Hilfe', es: 'ayuda', fr: 'aide' },
  { tr: 'hızlı', en: 'fast', de: 'schnell', es: 'rápido', fr: 'rapide' },
  { tr: 'öğrenmek', en: 'to learn', de: 'lernen', es: 'aprender', fr: 'apprendre' },
  { tr: 'çalışmak', en: 'to work', de: 'arbeiten', es: 'trabajar', fr: 'travailler' },
  { tr: 'güzel', en: 'beautiful', de: 'schön', es: 'hermoso', fr: 'beau' },
];
