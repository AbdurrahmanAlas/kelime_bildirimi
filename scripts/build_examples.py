"""Örnek cümleleri data/examples.json içinde birleştirir.

Kaynaklar:
  data/examples_*.txt        : en|İngilizce cümle|Türkçe cümle
  data/examples_i18n_*.txt   : en|Almanca|İspanyolca|Fransızca   (ES/FR boş olabilir)
Anahtar: kelimenin İngilizcesi (küçük harf).

Kalite denetimi: her cümlede kelimenin kendi dildeki karşılığının kökü geçmeli; geçmeyenler raporlanır.
"""
import glob, json, re, unicodedata

def norm(s):
    s = unicodedata.normalize('NFKD', s.lower())
    return ''.join(c for c in s if not unicodedata.combining(c))

ex = {}
for f in sorted(glob.glob('data/examples_*.txt')):
    if '_i18n_' in f:
        continue
    for line in open(f, encoding='utf-8'):
        line = line.strip()
        if not line: continue
        p = line.split('|')
        assert len(p) == 3, (f, line)
        ex.setdefault(p[0].strip().lower(), {'en': p[1].strip(), 'tr': p[2].strip()})

for f in sorted(glob.glob('data/examples_i18n_*.txt')):
    for line in open(f, encoding='utf-8'):
        line = line.strip()
        if not line: continue
        p = line.split('|')
        assert len(p) == 4, (f, line)
        k = p[0].strip().lower()
        assert k in ex, ('anahtar yok', f, k)
        for lang, val in zip(('de', 'es', 'fr'), p[1:]):
            if val.strip():
                ex[k][lang] = val.strip()

for f in sorted(glob.glob('data/arex_*.txt')):
    for line in open(f, encoding='utf-8'):
        line = line.strip()
        if not line: continue
        p = line.split('|')
        assert len(p) == 2, (f, line)
        k = p[0].strip().lower()
        assert k in ex, ('anahtar yok', f, k)
        ex[k]['ar'] = p[1].strip()

json.dump(ex, open('data/examples.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

words = json.load(open('data/words.json', encoding='utf-8'))
cov = {}
bad = []
for w in words:
    e = ex.get(w['en'].lower())
    for lang in ('en', 'tr', 'de', 'es', 'fr', 'ar'):
        has_word = bool(w.get(lang))
        has_ex = bool(e and e.get(lang))
        c = cov.setdefault(lang, {'cümle': 0, 'kelime': 0})
        c['kelime'] += has_word
        c['cümle'] += has_ex
        if has_ex and has_word and lang in ('de', 'es', 'fr', 'ar'):
            word = norm(re.sub(r"\(.*?\)", "", w[lang]))
            # fiil mastarı / çok sözcüklü: ilk kelimenin kökü
            first = word.replace('to ', '').split()[0] if word.split() else word
            stem = first[: max(3, len(first) - 3)]
            if stem and stem not in norm(e[lang]) and not any(t[:max(3, len(t) - 3)] in norm(e[lang]) for t in word.split() if len(t) > 3):
                bad.append((lang, w['en'], w[lang], e[lang]))

print({l: f"{v['cümle']}/{v['kelime']}" for l, v in cov.items()})
print('kelimesi cümlede geçmeyen:', len(bad))
for b in bad[:200]:
    print('  ', b)
