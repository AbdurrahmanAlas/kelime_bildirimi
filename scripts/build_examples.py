"""data/examples_*.txt (en|İngilizce cümle|Türkçe cümle) dosyalarını data/examples.json'a çevirir.
Anahtar: kelimenin İngilizcesi (küçük harf). words.json ile eşleşme oranını raporlar."""
import json, glob
ex = {}
for f in sorted(glob.glob('data/examples_*.txt')):
    for line in open(f, encoding='utf-8'):
        line = line.strip()
        if not line: continue
        p = line.split('|')
        assert len(p) == 3, (f, line)
        ex.setdefault(p[0].strip().lower(), {'en': p[1].strip(), 'tr': p[2].strip()})  # ilk yazılan korunur
json.dump(ex, open('data/examples.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
words = json.load(open('data/words.json', encoding='utf-8'))
from collections import Counter
have = Counter(); total = Counter()
missing = []
for w in words:
    total[w['level']] += 1
    if w['en'].lower() in ex: have[w['level']] += 1
    elif w['level'] != 'TOP': missing.append(w['en'])
keys = {w['en'].lower() for w in words}
orphan = [k for k in ex if k not in keys]
print({lv: f"{have[lv]}/{total[lv]}" for lv in total})
print('cümlesi eksik (A1-B2):', missing[:40], len(missing))
print('eşleşmeyen anahtarlar:', orphan[:20], len(orphan))
