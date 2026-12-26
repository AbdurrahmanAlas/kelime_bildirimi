#!/usr/bin/env python3
# data/new_2026/<SEVIYE>_*.txt satırları: en|tr|de|es|fr|ar. İngilizcesi listede olan kelime atlanır.
import json, glob, os, re, collections
root = os.path.join(os.path.dirname(__file__), '..')
p = os.path.join(root, 'data', 'words.json')
w = json.load(open(p, encoding='utf-8'))
norm = lambda s: re.sub(r'^(to|a|an|the) ', '', re.sub(r'\s*\(.*?\)', '', s.lower())).strip()
have = {norm(x['en']) for x in w}
added, skipped, bad = 0, 0, []
for f in sorted(glob.glob(os.path.join(root, 'data', 'new_2026', '*.txt'))):
    level = os.path.basename(f).split('_')[0]
    for line in open(f, encoding='utf-8'):
        c = [v.strip() for v in line.rstrip('\n').split('|')]
        if len(c) != 6 or not all(c): bad.append((os.path.basename(f), line.strip())); continue
        en, tr, de, es, fr, ar = c
        if norm(en) in have: skipped += 1; continue
        have.add(norm(en))
        w.append({'tr': tr, 'en': en, 'de': de, 'es': es, 'fr': fr, 'level': level, 'ar': ar}); added += 1
json.dump(w, open(p, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('eklenen', added, 'atlanan', skipped, 'toplam', len(w), 'bozuk', bad[:5])
