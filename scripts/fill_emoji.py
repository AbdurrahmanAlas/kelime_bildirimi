"""data/emoji_*.txt (en|emoji) içeriğini words.json'a işler (alan: emoji). Tekrar çalıştırılabilir."""
import json, glob
DROP = {'dirty','neck','stomach','hate','iron','glue','towel','comb','earring','bracelet','microwave','fig','tunnel','belt','pocket','wardrobe','cage','fly'}
words = json.load(open('data/words.json', encoding='utf-8'))
idx = {w['en'].lower(): w for w in words}
n = 0
for w in words: w.pop('emoji', None)
for f in sorted(glob.glob('data/emoji_*.txt')):
    for line in open(f, encoding='utf-8'):
        line = line.strip()
        if not line: continue
        en, em = [x.strip() for x in line.split('|')]
        if en.lower() in DROP: continue
        w = idx.get(en.lower())
        if not w: print('yok:', en); continue
        w['emoji'] = em; n += 1
json.dump(words, open('data/words.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(n, 'emoji')
