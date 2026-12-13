"""data/ar_fill*.txt (en|عربي|جملة) içeriğini words.json'a ve data/arex_fill.txt'ye işler. Tekrar çalıştırılabilir."""
import json, glob
words = json.load(open('data/words.json', encoding='utf-8'))
idx = {w['en'].lower(): w for w in words}
out = []
for f in sorted(glob.glob('data/ar_fill*.txt')):
    for line in open(f, encoding='utf-8'):
        line = line.strip()
        if not line: continue
        p = [x.strip() for x in line.split('|')]
        assert len(p) == 3 and all(p), (f, line)
        w = idx.get(p[0].lower()); assert w, ('kelime yok', p[0])
        w['ar'] = p[1]
        out.append(f"{p[0].lower()}|{p[2]}")
json.dump(words, open('data/words.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
open('data/arex_fill.txt', 'w', encoding='utf-8').write('\n'.join(out) + '\n')
print(len(out), 'ar')
