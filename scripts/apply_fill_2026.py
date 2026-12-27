#!/usr/bin/env python3
# data/fill_2026/*.txt (sira|es|fr|ar) boş çevirileri doldurur; fix_2026.txt (sira|alan|eski|yeni) hataları düzeltir.
import json, glob, os, collections
root = os.path.join(os.path.dirname(__file__), '..')
p = os.path.join(root, 'data', 'words.json')
w = json.load(open(p, encoding='utf-8'))
filled = 0
for f in sorted(glob.glob(os.path.join(root, 'data', 'fill_2026', '*_[0-9]*.txt'))):
    for line in open(f, encoding='utf-8'):
        i, es, fr, ar = line.rstrip('\n').split('|')
        x = w[int(i)]
        for k, v in (('es', es), ('fr', fr), ('ar', ar)):
            if v and not x.get(k):
                x[k] = v; filled += 1
fixed = 0
for line in open(os.path.join(root, 'data', 'fill_2026', 'fix.txt'), encoding='utf-8'):
    i, k, old, new = line.rstrip('\n').split('|')
    x = w[int(i)]
    if x[k] == new: continue
    assert x[k] == old, (i, k, x[k], old)
    x[k] = new; fixed += 1
json.dump(w, open(p, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
left = collections.Counter(x['level'] for x in w if not (x.get('es') and x.get('fr') and x.get('ar')))
print('doldurulan', filled, 'düzeltilen', fixed, 'eksik', dict(left))
