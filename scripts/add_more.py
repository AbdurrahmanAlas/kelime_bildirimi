"""data/more/<SEVİYE>.txt dosyalarındaki ek kelimeleri words.json'a ve cümle dosyalarına ekler.

Satır biçimi: en|tr|de|İngilizce cümle|Türkçe cümle|Almanca cümle
Zaten var olan (herhangi bir seviyedeki) kelimeler atlanır; tekrar çalıştırılabilir.
Sonra: python3 scripts/build_examples.py
"""
import json, glob, os
words = json.load(open('data/words.json', encoding='utf-8'))
# Eklemelerden önce var olan kelimelerin kendi (tutarlı, çok dilli) cümleleri korunur; ek dosyalardaki cümleler onların üstüne yazılmaz.
original = set(json.load(open('data/original_keys.json', encoding='utf-8')))
seen = {w['en'].lower() for w in words}
idx = {w['en'].lower(): w for w in words}
for path in sorted(glob.glob('data/more/*.txt')):
    lv = os.path.basename(path)[:-4].split('_')[0]
    ex, i18n, added, skipped, moved = [], [], 0, [], 0
    for line in open(path, encoding='utf-8'):
        line = line.strip()
        if not line: continue
        p = [x.strip() for x in line.split('|')]
        assert len(p) == 6, (path, line)
        en, tr, de, s_en, s_tr, s_de = p
        if en.lower() in seen:
            # 'En sık 1000' listesindeki bir kelime bu seviyeye aitse seviyesi güncellenir (çeviri/cümle korunur)
            if idx[en.lower()]['level'] == 'TOP' and lv != 'TOP':
                idx[en.lower()]['level'] = lv; moved += 1
            elif idx[en.lower()]['level'] != lv:
                skipped.append(en); continue
            if en.lower() not in original:
                ex.append(f'{en}|{s_en}|{s_tr}'); i18n.append(f'{en}|{s_de}||')
            continue
        seen.add(en.lower())
        nw = {'tr': tr, 'en': en, 'de': de, 'level': lv}; words.append(nw); idx[en.lower()] = nw
        ex.append(f'{en}|{s_en}|{s_tr}'); i18n.append(f'{en}|{s_de}||'); added += 1
    open(f'data/examples_more_{os.path.basename(path)}', 'w', encoding='utf-8').write('\n'.join(ex) + '\n')
    open(f'data/examples_i18n_more_{os.path.basename(path)}', 'w', encoding='utf-8').write('\n'.join(i18n) + '\n')
    print(f'{lv}: eklenen {added}, TOPtan taşınan {moved}, atlanan {len(skipped)}')
json.dump(words, open('data/words.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
from collections import Counter
print(Counter(w['level'] for w in words), len(words))
