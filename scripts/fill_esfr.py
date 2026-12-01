"""data/esfr_fill.txt (en|es|fr|ES cümle|FR cümle) içeriğini words.json ve cümle dosyasına işler. Tekrar çalıştırılabilir."""
import json
words = json.load(open('data/words.json', encoding='utf-8'))
idx = {w['en'].lower(): w for w in words}
lines = []
for line in open('data/esfr_fill.txt', encoding='utf-8'):
    line = line.strip()
    if not line: continue
    p = [x.strip() for x in line.split('|')]
    assert len(p) == 5, line
    en, es, fr, s_es, s_fr = p
    w = idx[en.lower()]
    w['es'], w['fr'] = es, fr
    lines.append(f'{en}||{s_es}|{s_fr}')
open('data/examples_i18n_zz_esfr.txt', 'w', encoding='utf-8').write('\n'.join(lines) + '\n')
json.dump(words, open('data/words.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('işlenen', len(lines))
