"""data/esfr_daily_*.txt (en|es|fr|ES cevap|FR cevap) içeriğini günlük konuşma kelimelerine işler. Tekrar çalıştırılabilir."""
import json, glob
words = json.load(open('data/words.json', encoding='utf-8'))
idx = {w['en'].lower(): w for w in words if w['level'] == 'DAILY'}
lines, seen, missing = [], set(), []
for f in sorted(glob.glob('data/esfr_daily_*.txt')):
    for line in open(f, encoding='utf-8'):
        line = line.strip()
        if not line: continue
        p = [x.strip() for x in line.split('|')]
        assert len(p) == 5, line
        en, es, fr, s_es, s_fr = p
        w = idx.get(en.lower())
        if not w: missing.append(en); continue
        w['es'], w['fr'] = es, fr; seen.add(en.lower())
        lines.append(f'{en}||{s_es}|{s_fr}')
open('data/examples_i18n_zz_esfr_daily.txt', 'w', encoding='utf-8').write('\n'.join(lines) + '\n')
json.dump(words, open('data/words.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('işlenen', len(lines), '| anahtar bulunamayan', missing, '| çevirisi eksik kalan', [k for k in idx if k not in seen])
