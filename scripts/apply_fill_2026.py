#!/usr/bin/env python3
# data/fill_2026/*.txt (sira|es|fr|ar) boş çevirileri doldurur; fix_2026.txt (sira|alan|eski|yeni) hataları düzeltir.
import json, glob, os, collections
root = os.path.join(os.path.dirname(__file__), '..')
p = os.path.join(root, 'data', 'words.json')
w = json.load(open(p, encoding='utf-8'))
filled = 0
for f in sorted(glob.glob(os.path.join(root, 'data', 'fill_2026', 'a1_*.txt'))):
    for line in open(f, encoding='utf-8'):
        i, es, fr, ar = line.rstrip('\n').split('|')
        x = w[int(i)]
        assert x['level'] == 'A1', (i, x['en'])
        for k, v in (('es', es), ('fr', fr), ('ar', ar)):
            if not x.get(k):
                x[k] = v; filled += 1
fixed = 0
for line in open(os.path.join(root, 'data', 'fill_2026', 'fix.txt'), encoding='utf-8'):
    i, k, old, new = line.rstrip('\n').split('|')
    x = w[int(i)]
    if x[k] == new: continue
    assert x[k] == old, (i, k, x[k], old)
    x[k] = new; fixed += 1
json.dump(w, open(p, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
a1 = [x for x in w if x['level'] == 'A1']
print('doldurulan', filled, 'düzeltilen', fixed, 'A1 eksik', sum(1 for x in a1 for k in ('es','fr','ar') if not x.get(k)))
