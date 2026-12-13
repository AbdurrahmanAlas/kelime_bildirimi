"""Aday kelime listesinden (stdin, virgülle ayrılmış) words.json ve data/more'da olmayanları yazdırır."""
import json, glob, sys
seen = {w['en'].lower() for w in json.load(open('data/words.json', encoding='utf-8'))}
for p in glob.glob('data/more/*.txt'):
    for l in open(p, encoding='utf-8'):
        if l.strip(): seen.add(l.split('|')[0].strip().lower())
out = []
for c in sys.stdin.read().replace('\n', ',').split(','):
    c = c.strip()
    if c and c.lower() not in seen:
        seen.add(c.lower()); out.append(c)
print(len(out)); print(', '.join(out))
