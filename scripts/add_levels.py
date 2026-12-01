"""data/levels_<SEVİYE>.txt dosyalarını words.json ve cümle dosyalarına çevirir.

Satır biçimi:  en|tr|de|İngilizce cümle|Türkçe cümle|Almanca cümle
Mevcut (başka seviyedeki) bir kelimeyle çakışan satırlar atlanır. Tekrar çalıştırılabilir.
"""
import json, os
LEVELS = ['C1', 'C2', 'YDS', 'IELTS']
words = [w for w in json.load(open('data/words.json', encoding='utf-8')) if w['level'] not in LEVELS]
seen = {w['en'].lower() for w in words}
for lv in LEVELS:
    path = f'data/levels_{lv}.txt'
    ex_lines, i18n_lines, added, skipped = [], [], 0, []
    for line in open(path, encoding='utf-8'):
        line = line.strip()
        if not line: continue
        p = [x.strip() for x in line.split('|')]
        assert len(p) == 6, (path, line)
        en, tr, de, s_en, s_tr, s_de = p
        key = en.lower()
        if key in seen:
            skipped.append(en); continue
        seen.add(key)
        words.append({'tr': tr, 'en': en, 'de': de, 'level': lv})
        ex_lines.append(f'{en}|{s_en}|{s_tr}')
        i18n_lines.append(f'{en}|{s_de}||')
        added += 1
    open(f'data/examples_lvl_{lv}.txt', 'w', encoding='utf-8').write('\n'.join(ex_lines) + '\n')
    open(f'data/examples_i18n_lvl_{lv}.txt', 'w', encoding='utf-8').write('\n'.join(i18n_lines) + '\n')
    print(f'{lv}: eklenen {added}, atlanan (zaten vardı) {len(skipped)} {skipped}')
json.dump(words, open('data/words.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
from collections import Counter
print(Counter(w['level'] for w in words), 'toplam', len(words))
