"""'En sık 1000' listesindeki seviyesiz kelimeleri A1-B2 arasına dağıtır (kısa/temel kelimeler alt seviyeye).
Seviye ataması yaklaşıktır; kelime uzunluğuna göre sıralanır. Tek seferlik çalıştırılır."""
import json
w = json.load(open('data/words.json', encoding='utf-8'))
top = sorted([x for x in w if x['level'] == 'TOP'], key=lambda x: (len(x['en'].replace('to ', '')), x['en']))
sizes = [('A1', 180), ('A2', 175), ('B1', 175), ('B2', 174)]
i = 0
for lv, n in sizes:
    for x in top[i:i + n]: x['level'] = lv
    i += n
for x in top[i:]: x['level'] = 'B2'
json.dump(w, open('data/words.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
from collections import Counter
print(Counter(x['level'] for x in w), len(w))
