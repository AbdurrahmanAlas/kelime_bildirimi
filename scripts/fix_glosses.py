"""Denetimde bulunan kelime-anlam düzeltmeleri (tek seferlik, tekrar çalıştırılabilir)."""
import json
fix = {
  'full': {'tr': 'dolu, tam'},
  'once': {'tr': 'bir kez, bir zamanlar'},
  'point': {'tr': 'nokta, puan'},
  'concern': {'tr': 'endişe, kaygı'},
  'majority': {'de': 'Mehrheit'},
  'impact': {'de': 'Auswirkung'},
  'event': {'tr': 'olay, etkinlik'},
  'watch': {'tr': 'izlemek', 'es': 'mirar, ver', 'fr': 'regarder'},
  'dead': {'tr': 'ölü, bitmiş'}, 'painting': {'tr': 'resim, tablo'}, 'collection': {'tr': 'koleksiyon, toplama'},
  'yelling': {'tr': 'bağırma'}, 'wife': {'tr': 'eş, karı'}, 'condition': {'tr': 'durum, şart'},
  'property': {'tr': 'mülk, gayrimenkul'}, 'job': {'tr': 'iş, meslek'}, 'memory': {'tr': 'hafıza, anı'},
  'agent': {'tr': 'ajan, acente'}, 'item': {'tr': 'ürün, öğe'}, 'drug': {'tr': 'ilaç, uyuşturucu'},
  'heat': {'tr': 'sıcak, sıcaklık'}, 'theory': {'tr': 'teori, kuram'}, 'effect': {'tr': 'etki, efekt'},
  'season': {'tr': 'mevsim, sezon'}, 'kind': {'tr': 'tür, çeşit'}, 'sort': {'tr': 'tür, çeşit'},
  'amount': {'tr': 'miktar, tutar'}, 'certain': {'tr': 'kesin, emin'}, 'pressure': {'tr': 'baskı, basınç'},
  'story': {'tr': 'hikâye, öykü'}, 'truth': {'tr': 'gerçek, doğru'}, 'little': {'tr': 'küçük, az'},
  'why': {'tr': 'neden, niçin'}, 'inside': {'tr': 'içeride, iç'}, 'into': {'tr': 'içine'},
}
words = json.load(open('data/words.json', encoding='utf-8'))
for w in words:
    for f, v in fix.get(w['en'].lower(), {}).items():
        w[f] = v
for w in words:
    # Türkçe karşılık küçük harfle başlar (özel isim olan birkaç kelime hariç)
    if w['tr'][:1].isupper() and w['en'].lower() not in ('zodiac',):
        w['tr'] = w['tr'][:1].replace('İ', 'i').lower() + w['tr'][1:]
json.dump(words, open('data/words.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('düzeltildi')
