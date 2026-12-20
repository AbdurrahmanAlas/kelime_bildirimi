"""Veri bütünlüğü denetimi. Hata varsa çıkış kodu 1 döner.  Kullanım: python3 scripts/verify_data.py"""
import json, re, sys, unicodedata

def norm(s):
    s = unicodedata.normalize('NFKD', s.lower())
    return ''.join(c for c in s if not unicodedata.combining(c))

LEVELS = {'A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'YDS', 'IELTS', 'YOKDIL', 'TOEFL', 'TOEIC', 'GOETHE', 'DAILY'}
words = json.load(open('data/words.json', encoding='utf-8'))
ex = json.load(open('data/examples.json', encoding='utf-8'))
errors, warns = [], []

seen = {}
for w in words:
    k = w['en'].lower()
    if k in seen: errors.append(f"tekrar eden kelime: {w['en']} ({seen[k]} / {w['level']})")
    seen[k] = w['level']
    if w['level'] not in LEVELS: errors.append(f"geçersiz seviye: {w['en']} {w['level']}")
    for f in ('tr', 'en', 'de'):
        if not str(w.get(f, '')).strip(): errors.append(f"boş {f}: {w['en']}")
    if bool(w.get('es')) != bool(w.get('fr')): errors.append(f"es/fr tutarsız: {w['en']}")
    for f in ('tr', 'en', 'de', 'es', 'fr', 'ar'):
        v = w.get(f)
        if v and (v != v.strip() or '  ' in v or '|' in v or '{{' in v): errors.append(f"bozuk metin ({f}): {w['en']} -> {v!r}")

keys = {w['en'].lower() for w in words}
for k in ex:
    if k not in keys: errors.append(f"cümlesi var ama kelimesi yok: {k}")

for w in words:
    e = ex.get(w['en'].lower())
    if not e: errors.append(f"cümle yok: {w['en']}"); continue
    need = ['en', 'tr', 'de'] + (['es', 'fr'] if w.get('es') else []) + (['ar'] if w.get('ar') else [])
    for l in need:
        s = (e.get(l) or '').strip()
        if not s: errors.append(f"cümle eksik ({l}): {w['en']}"); continue
        if '|' in s or '{{' in s: errors.append(f"bozuk cümle ({l}): {w['en']}")
        if len(s) > 95: warns.append(f"uzun cümle ({l}, {len(s)}): {w['en']}")
        if not re.search(r'[.!?…"”]$', s): warns.append(f"noktalama yok ({l}): {w['en']}: {s}")
    # İngilizce cümle İngilizce kelimeyi içermeli (yumuşak denetim)
    base = norm(w['en']).replace('to ', '', 1).split()[0] if norm(w['en']).split() else norm(w['en'])
    stem = base[: max(3, len(base) - 3)]
    if stem not in norm(e['en']) and len(base) > 3 and not w['en'][0].isupper() and ' ' not in w['en'].replace('to ', '', 1):
        warns.append(f"EN cümlede kelime yok: {w['en']}: {e['en']}")

from collections import Counter
lv = Counter(w['level'] for w in words)
print('kelime:', len(words), dict(lv))
print('cümle: en/tr/de', sum(1 for w in words if ex.get(w['en'].lower(), {}).get('de')), '| es/fr', sum(1 for w in words if ex.get(w['en'].lower(), {}).get('es')))
for lv in ['A1','A2','B1','B2','C1','C2','YDS','IELTS','YOKDIL','TOEFL','TOEIC','GOETHE','DAILY']:
    n = sum(1 for w in words if w['level'] == lv)
    mn = 200 if lv in ('YOKDIL','TOEFL','TOEIC','GOETHE') else 500
    if n < mn: errors.append(f'{lv} seviyesinde {n} kelime var (en az {mn} olmalı)')
print(f'HATA: {len(errors)}  UYARI: {len(warns)}')
for e in errors[:40]: print('  HATA ', e)
for w in warns[:25]: print('  uyarı', w)
sys.exit(1 if errors else 0)
