// Mantık testleri: karıştırma, zaman dilimleri, bildirim metni, widget yerleşimi, ayar geçişi.
// Kullanım: node scripts/logic_test.js   (hata varsa çıkış kodu 1)
const { ROOT, load, mem, React } = require('./_loader');
let fails = 0, passes = 0;
const ok = (c, m) => { if (c) passes++; else { fails++; console.log('KALDI  ' + m); } };

const { WORDS, LEVELS, LEVEL_GROUPS, LEVEL_LABEL, LEVEL_SHORT, shortGloss, hasAll, exampleFor, exampleLangs } = load(ROOT + '/src/words.ts');
const { wordAt, recentWords, nextSlots, poolFor } = load(ROOT + '/src/wordPicker.ts');
const { DEFAULTS, loadSettings } = load(ROOT + '/src/storage.ts');
const { formatWord, needsReschedule } = load(ROOT + '/src/scheduler.ts');
const ent = load(ROOT + '/src/entitlement.ts');
const adm = load(ROOT + '/src/admin.ts');
const { planLayout, phraseLines, isPhrase } = load(ROOT + '/src/layoutPlan.ts');
const { buildWidgetTree } = load(ROOT + '/node_modules/react-native-android-widget/src/api/build-widget-tree.ts');
const { WordWidget } = load(ROOT + '/src/widget/WordWidget.tsx');

// ---- Pro / ücretsiz paket
{
  const s0 = { ...DEFAULTS, levels: LEVELS, langs: ['en', 'tr'] };
  ent.setProFlag(false);
  const free = poolFor(s0);
  ok(free.length >= 100, `ücretsiz pakette en az 100 kelime var (${free.length})`);
  ok(free.every((w) => ent.isFreeWord(w)) && free.length === ent.freeTotal(), 'ücretsiz havuzda sadece ücretsiz kelimeler var');
  ok(free.filter((w) => w.level === 'A1').length === 150 && free.filter((w) => w.level === 'A2').length === 100, 'ücretsiz: A1\'den 150 ve A2\'den 70 kelime');
  ok(free.length === 250, 'ücretsiz toplam 250 kelime');
  ok(poolFor({ ...s0, levels: ['YDS', 'IELTS'] }).length === free.length, 'ücretsizde kilitli seviye seçili olsa bile ücretsiz havuza düşer');
  ok(poolFor({ ...s0, levels: ['B2', 'A1'] }).every((w) => w.level === 'A1'), 'karışık seçimde yalnızca açık seviye kalır');
  ent.setProFlag(true);
  const full = poolFor(s0);
  ok(full.length >= 300 && full.length === WORDS.length, `Pro'da tüm kelimeler açık (${full.length})`);
  ok(poolFor({ ...s0, levels: ['C2'] }).every((w) => w.level === 'C2'), "Pro'da seçilen seviye aynen uygulanır");
  ent.setProFlag(false);
  ok(ent.allowedLevels(["DAILY", "B1"]).join() === "A1,A2", 'hiç açık seviye kalmazsa A1+A2');
  const w1 = wordAt(new Date(2026, 5, 1, 12), { ...s0, levels: ['A1', 'A2'], seed: 5, intervalMin: 10 });
  ok(w1 && ent.isFreeWord(w1), 'ücretsizde bildirim kelimesi açık seviyeden');
  ent.setProFlag(true);
}

// ---- Kelime Koşusu
{
  const run = load(ROOT + '/src/kosu/data.ts');
  ent.setProFlag(false);
  const free = run.soloConfig({ ui: 'tr', to: 'en', from: 'tr', langs: ['en', 'tr'], pro: false, save: null });
  ok(free.paths.seviye[0].words.length >= 20 && !free.paths.seviye[0].locked, 'koşu: ücretsizde A1 açık');
  ok(free.paths.seviye.slice(2).every((x) => x.locked && x.words.length === 0), 'koşu: ücretsizde B1 ve sonrası kilitli');
  const full = run.soloConfig({ ui: 'tr', to: 'en', from: 'tr', langs: ['en', 'tr'], pro: true, save: null });
  ok(full.paths.seviye.every((x) => !x.locked) && full.paths.sinif.every((x) => !x.locked), "koşu: Pro'da tüm aşamalar açık");
  const race = () => run.raceConfig({ ui: 'tr', to: 'de', from: 'tr', level: 'B1', seed: 1234, color: '#fff', save: null });
  ok(JSON.stringify(race()) === JSON.stringify(race()), 'koşu yarışı: aynı tohum aynı kelimeler');
  const page = run.injectConfig('<script>/*KOSU_AYAR*/</script>', { ...race(), save: '</script>$&' });
  ok(page.indexOf('</script>') === page.length - 9 && page.includes('window.KOSU='), 'koşu: ayar sayfayı bozmadan yerleşir');
  ent.setProFlag(true);
}

// ---- Koşu yarış odası: oda kurma, katılma ve sıralama (sahte sunucu)
const kosuOdasi = async () => {
  const room = load(ROOT + '/src/room.ts');
  const db = {};
  const realFetch = global.fetch;
  global.fetch = async (url, o = {}) => {
    const keys = url.split('/rooms/')[1].replace('.json', '').split('/');
    const last = keys.pop();
    const parent = keys.reduce((n, k) => (n[k] ??= {}), db);
    const body = o.body && JSON.parse(o.body, (_, v) => (v && v['.sv'] ? Date.now() : v));
    if (o.method === 'PUT') parent[last] = body;
    if (o.method === 'PATCH') parent[last] = { ...parent[last], ...body };
    return { ok: true, json: async () => JSON.parse(JSON.stringify(parent[last] ?? null)) };
  };
  const code = await room.createRoom({ g: 'run', s: 5, l: 'A1', f: 'en', c: 'tr', x: '90', n: '', v: 1 }, 'a', 'Ali');
  await room.joinRoom(code, 'b', 'Veli', 1);
  await room.updatePlayer(code, 'a', { d: 1, s: 900, m: '410|3' });
  await room.updatePlayer(code, 'b', { d: 1, s: 1200, m: '500|7' });
  const r = await room.getRoom(code);
  ok(r.g === 'run' && r.p.a.k !== r.p.b.k, 'koşu odası: iki oyuncu farklı renk alır');
  ok(room.standings(r)[0][0] === 'b', 'koşu odası: yüksek puan önde');
  global.fetch = realFetch;
};

// ---- yönetici kodu
ok(adm.checkAdminCode('yanlis') === false && adm.checkAdminCode('') === false && adm.checkAdminCode('KW-AAAAAAAA') === false, 'yanlış yönetici kodu reddedilir');
ok(adm.hashCode('abc') === adm.hashCode(' ABC '), 'kod büyük/küçük harf ve boşluktan etkilenmez');

// ---- bildirim ve widget için ayrı seviye (Pro)
{
  const base2 = { ...DEFAULTS, levels: ['A1', 'A2'], langs: ['en', 'tr'], widgetIntervalMin: 10, visibleCount: 3, widgetVisibleCount: 3, seed: 9 };
  const now = new Date(2026, 11, 1, 12, 0, 0);
  ent.setProFlag(true);
  const sep = { ...base2, widgetSeparate: true, widgetLevels: ['YDS', 'IELTS'] };
  ok(recentWords(sep, now).every((w) => w.level === 'YDS' || w.level === 'IELTS'), 'Pro: widget kendi seviyelerinden (YDS/IELTS) kelime alır');
  ok(wordAt(now, sep).level === 'A1' || wordAt(now, sep).level === 'A2', 'Pro: bildirim seviyesi (A1/A2) etkilenmez');
  ok(recentWords({ ...sep, widgetSeparate: false }, now).every((w) => w.level === 'A1' || w.level === 'A2'), 'ayrı seviye kapalıyken widget bildirimle aynı seviyeyi kullanır');
  ent.setProFlag(false);
  ok(recentWords(sep, now).every((w) => w.level === 'A1' || w.level === 'A2'), 'ücretsizde ayrı widget seviyesi çalışmaz');
  ent.setProFlag(true);
}

// ---- günlük konuşma
{
  const lc = load(ROOT + '/src/levelChange.ts');
  const d = WORDS.filter((w) => w.level === 'DAILY');
  ok(d.length >= 500, `günlük konuşmada en az 500 cümle (${d.length})`);
  ok(d.every((w) => w.tr && w.en && w.de), 'günlük konuşma: tr/en/de tam');
  ent.setProFlag(true);
  const sd = { ...DEFAULTS, levels: ['DAILY'], langs: ['en', 'tr'], intervalMin: 10, seed: 3 };
  ok(poolFor(sd).length === d.length && poolFor(sd).every((w) => w.level === 'DAILY'), "günlük konuşma modunda sadece konuşma cümleleri gelir");
  ent.setProFlag(false);
  ok(poolFor(sd).every((w) => w.level !== 'DAILY'), 'ücretsizde günlük konuşma kilitli (A1/A2 gelir)');
  ent.setProFlag(true);
  const ph = d.find((w) => w.en === 'Do you have a smaller size?');
  ok(ph && isPhrase(ph), 'günlük konuşma cümlesi tanınır');
  const pl = phraseLines(ph, { ...DEFAULTS, langs: ['en', 'tr'], fontScale: 1 }, 220, 140);
  ok(pl.length === 2 && pl[0].lang === 'en' && pl[1].lang === 'tr' && pl.every((x) => x.size >= 10), 'widget: tek cümle, ingilizce üstte türkçe altta');
  const pl3 = phraseLines(ph, { ...DEFAULTS, langs: ['de', 'tr', 'en'], fontScale: 1.5 }, 120, 90);
  ok(pl3.length === 3 && pl3.every((x) => x.size >= 8), 'dar ve alçak widget\'ta da 3 dil sığar');
  const nf = load(ROOT + '/src/scheduler.ts').formatWord(ph, { ...DEFAULTS, langs: ['en', 'tr'] });
  ok(nf.title === ph.en && nf.body === ph.tr, 'bildirim: ilk dil başlıkta, çeviri altta');
  const r = lc.levelsPatch(['DAILY'], ['en', 'es', 'fr']);
  ok(!r.droppedLangs && !r.patch.langs, 'günlük konuşmada diller değiştirilmez (es/fr de desteklenir)');
  const dEF = d.filter((w) => w.es && w.fr);
  ok(dEF.length >= 500, `günlük konuşmada es/fr çevirili en az 500 cümle (${dEF.length})`);
  const sf = { ...DEFAULTS, levels: ['DAILY'], langs: ['fr', 'tr'], intervalMin: 10, seed: 3 };
  ok(poolFor(sf).length === dEF.length, 'fransızca + türkçe seçiliyken fransızca çevirisi olan günlük konuşma cümleleri gelir');
  const nfr = phraseLines(ph, { ...DEFAULTS, langs: ['fr', 'tr'], fontScale: 1 }, 220, 140);
  ok(nfr[0].lang === 'fr' && nfr[1].lang === 'tr' && nfr[0].text.length > 0 && nfr[1].text.length > 0, 'widget: fransızca üstte türkçe altta');
  const nes = phraseLines(ph, { ...DEFAULTS, langs: ['es', 'tr'], fontScale: 1 }, 220, 140);
  ok(nes[0].lang === 'es' && nes[0].text.length > 0, 'widget: ispanyolca üstte türkçe altta');
  ok(!lc.levelsPatch(['A1'], ['en', 'es']).droppedLangs, 'seviye seçimi dilleri bozmaz');
}

// ---- quiz
{
  const qz = load(ROOT + '/src/quiz.ts');
  ent.setProFlag(true);
  const qs0 = { ...DEFAULTS, levels: ['A1', 'B1'], langs: ['en', 'tr'] };
  const pool = qz.quizPool(qs0, true, 'en', 'tr');
  ok(pool.length > 500 && pool.every((w) => (w.level === 'A1' || w.level === 'B1') && w.en && w.tr), `quiz havuzu seçili seviyelerden (${pool.length})`);
  const round = qz.buildRound(pool, new Set(), 'en', 'tr', true);
  ok(round.length === 10, 'tur 10 soru');
  ok(round.every((q) => q.options.length === 4 && new Set(q.options.map((o) => o.toLowerCase())).size === 4), 'her soruda 4 farklı şık');
  ok(round.every((q) => q.answer >= 0 && q.options[q.answer] === shortGloss(q.word[q.to], 32)), 'doğru şık işaretli');
  ok(round.some((q) => q.from === 'tr') && round.some((q) => q.from === 'en'), 'karışık modda iki yön de var');
  ok(new Set(round.map((q) => q.word)).size === 10, 'turda aynı kelime tekrarlanmaz');
  const weak = new Set(pool.slice(0, 40).map((w) => w.en));
  const r2 = qz.pickRound(pool, weak);
  ok(r2.filter((w) => weak.has(w.en)).length >= 3, 'zayıf kelimeler turda daha sık çıkar');
  ok(qz.starsFor(10, 10) === 3 && qz.starsFor(7, 10) === 2 && qz.starsFor(5, 10) === 1 && qz.starsFor(2, 10) === 0, 'yıldız hesabı');
  ent.setProFlag(false);
  const fp = qz.quizPool({ ...qs0, levels: ['YDS'] }, false, 'en', 'tr');
  ok(fp.length > 0 && fp.every((w) => ent.isFreeWord(w)), 'ücretsizde quiz sadece açık kelimelerden');
  ok(qz.roundsLeft({ today: 5 }, false) === 0 && qz.roundsLeft({ today: 5 }, true) > 0, 'ücretsiz günlük tur sınırı, Pro sınırsız');
  // seviye seçimi: her seviyede quiz, ücretsizde kilitli seviye tadımlık
  ent.setProFlag(true);
  for (const lv of qz.QUIZ_LEVELS) ok(qz.levelPool(lv, true, 'en', 'tr').pool.length >= 12, `Pro: ${lv} seviyesinde quiz havuzu var`);
  ent.setProFlag(false);
  const lk = qz.levelPool('YOKDIL', false, 'en', 'tr');
  ok(lk.taste && lk.pool.length >= 12 && lk.pool.every((w) => w.level === 'YOKDIL'), 'ücretsizde kilitli seviye tadımlık (tüm seviyeden)');
  const fr = qz.levelPool('A1', false, 'en', 'tr');
  ok(!fr.taste && fr.pool.every((w) => ent.isFreeWord(w)), 'ücretsizde A1 quizi yalnızca açık kelimelerden');
  ok(qz.buildRound(lk.pool, new Set(), 'en', 'tr', false, Math.random, qz.TASTE_SIZE).length === 5, 'tadımlık tur 5 soru');
  ok(qz.tasteUsed({ tastes: {} }, 'TOEFL') === false, 'tadımlık henüz kullanılmadı');
  ent.setProFlag(true);
}

// ---- öğrenme yolculuğu (XP, seri, rozet)
(async () => {
  const pr = load(ROOT + '/src/progress.ts');
  ok(pr.levelFor(0).level === 1 && pr.levelFor(100).level === 2 && pr.levelFor(99).level === 1, 'XP seviyesi eşikleri');
  const d1 = new Date(2026, 0, 10, 12), d2 = new Date(2026, 0, 11, 12), d4 = new Date(2026, 0, 14, 12);
  await pr.addXp(10, d1);
  ok(pr.getProgress().streak === 1, 'ilk gün seri 1');
  await pr.addXp(10, d1);
  ok(pr.getProgress().streak === 1 && pr.getProgress().todayXp === 20, 'aynı gün seri artmaz, XP birikir');
  await pr.addXp(5, d2);
  ok(pr.getProgress().streak === 2 && pr.getProgress().todayXp === 5, 'ertesi gün seri 2, günlük XP sıfırdan');
  await pr.addXp(5, d4);
  ok(pr.getProgress().streak === 1 && pr.getProgress().bestStreak === 2, 'ara verince seri 1\'e döner, en iyi korunur');
  const bd = pr.badgesFor(pr.getProgress());
  ok(bd.find((b) => b.id === 'first').ok && !bd.find((b) => b.id === 's7').ok, 'rozetler doğru açılır');
})();

// ---- seviye tanımları
ok(LEVEL_GROUPS.flatMap((g) => g.levels).sort().join() === [...LEVELS].sort().join(), 'seviye grupları tüm seviyeleri tam kapsıyor');
ok(LEVELS.every((l) => LEVEL_LABEL[l] && LEVEL_SHORT[l]), 'her seviyenin etiketi var');
ok(LEVELS.filter((l) => l !== 'CIKMIS').every((l) => WORDS.filter((w) => w.level === l).length >= (['YOKDIL', 'TOEFL', 'TOEIC', 'GOETHE'].includes(l) ? 200 : 500)), 'her seviyede yeterli kelime var'); // CIKMIS ek liste, ayrıca sınanır

// ---- kısaltma
ok(shortGloss('yapmak, uygulamak, yerine getirmek') === 'yapmak, uygulamak', 'shortGloss uzun karşılığı kısaltıyor');
ok(shortGloss('kısa') === 'kısa' && shortGloss('a, b') === 'a, b', 'shortGloss kısa metne dokunmuyor');
ok(shortGloss('abcdefghijklmnopqrstuvwxyz1234') === 'abcdefghijklmnopqrstuvwxyz1234', 'shortGloss virgülsüz uzun metni bozmuyor');

// ---- karıştırma: her tur havuzun tamamı, ardışık tekrar yok
const base = { ...DEFAULTS, intervalMin: 10, startHour: 0, endHour: 24, seed: 987654, visibleCount: 3, widgetVisibleCount: 3, exampleCount: 2 };
const tz = new Date().getTimezoneOffset() * 60000;
const at = (slot) => new Date(slot * 600000 + tz);
for (const [levels, langs] of [[['A1'], ['en', 'tr']], [['YDS', 'IELTS'], ['en', 'tr', 'de']], [LEVELS, ['en', 'tr']], [['A1', 'B2'], ['de', 'es', 'fr']], [['C2'], ['tr', 'en']]]) {
  const s = { ...base, levels, langs };
  const n = poolFor(s).length;
  ok(n > 0, `havuz boş değil ${levels.join('+')} ${langs.join('/')}`);
  const K = 4000;
  for (const c of [K, K + 1, K + 2]) {
    const seen = new Set();
    for (let i = 0; i < n; i++) seen.add(wordAt(at(c * n + i), s).en);
    ok(seen.size === n, `tur tam: ${levels.join('+')} (${n}) tur ${c - K}`);
  }
  let adj = 0, prev = null;
  for (let i = 0; i < n * 2 + 4; i++) { const w = wordAt(at(K * n + i), s).en; if (w === prev) adj++; prev = w; }
  ok(adj === 0, `ardışık tekrar yok: ${levels.join('+')}`);
}
// es/fr seçiliyken sadece es/fr çevirisi olan kelimeler gelir
{
  const s = { ...base, levels: LEVELS, langs: ['en', 'es'] };
  ok(poolFor(s).every((w) => w.es), 'es seçiliyken havuzda sadece İspanyolcası olanlar var');
  ok(poolFor(s).length === WORDS.filter((w) => w.es).length, 'es havuzu = es çevirisi olan kelime sayısı');
}

// ---- zaman dilimleri
{
  const s = { ...base, levels: ['A1'], langs: ['en', 'tr'], startHour: 9, endHour: 18, intervalMin: 30 };
  const slots = nextSlots(s, 60, new Date(2026, 11, 1, 8, 7, 33));
  ok(slots.length === 60, 'nextSlots 60 zaman üretiyor');
  ok(slots.every((d) => d.getHours() >= 9 && d.getHours() < 18), 'zamanlar saat aralığında');
  ok(slots.every((d) => d.getMinutes() % 30 === 0 && d.getSeconds() === 0), 'zamanlar 30 dakikalık ızgaraya hizalı');
  ok(slots.every((d, i) => i === 0 || d > slots[i - 1]), 'zamanlar artan sırada');
  ok(slots[0].getTime() > new Date(2026, 11, 1, 8, 7, 33).getTime(), 'ilk zaman gelecekte');
}

// ---- bildirim metni
{
  const w = WORDS.find((x) => x.en === 'safe');
  const s = { ...base, langs: ['en', 'tr'], showExamples: true };
  const f = formatWord(w, s);
  ok(f.title === 'safe  |  güvenli', 'bildirim başlığı: kelimeler yan yana');
  ok(f.body === 'The city is very safe.  |  Şehir çok güvenli.', 'bildirim gövdesi: cümleler yan yana');
  ok(formatWord(w, { ...s, showExamples: false }).body === '', 'sadece kelime modunda gövde boş');
  const f3 = formatWord(w, { ...s, langs: ['de', 'en', 'tr'] });
  ok(f3.title.split('  |  ').length === 3 && f3.body.split('  |  ').length === 3, '3 dilde başlık ve gövde 3 parça');
  const long = WORDS.find((x) => x.tr.length > 30);
  if (long) ok(formatWord(long, s).title.length < 60, 'çok uzun karşılık bildirim başlığında kısalıyor');
  ok(needsReschedule(s, { ...s, fontScale: 2 }) === false, 'yazı boyutu bildirimi yeniden planlatmaz');
  ok(needsReschedule(s, { ...s, intervalMin: 5 }) === true, 'sıklık bildirimi yeniden planlatır');
}

// ---- widget için son N kelime + ok navigasyonu
{
  const s = { ...base, levels: ['B1'], langs: ['en', 'tr'], widgetIntervalMin: 10, visibleCount: 3, widgetVisibleCount: 3 };
  const now = new Date(2026, 11, 1, 12, 0, 0);
  const r = recentWords(s, now);
  ok(r.length === 3 && new Set(r.map((w) => w.en)).size === 3, 'recentWords 3 farklı kelime');
  ok(recentWords(s, now, 1)[0].en === wordAt(new Date(now.getTime() + 600000), { ...s, intervalMin: 10 }).en, 'ok ileri: bir sonraki zamanın kelimesi');
  ok(recentWords(s, now, 1)[1].en === r[0].en, 'ok ileri: eski en yeni artık ikinci sırada');
  ok(recentWords({ ...s, visibleCount: 0, widgetVisibleCount: 0 }, now).length === 1, 'sınırsız (0) iken widget en az 1 kelime gösterir');
}

// ---- yerleşim planı ve widget ağacı
{
  const s = { ...base, levels: ['B1'], langs: ['en', 'tr'], showExamples: true, exampleCount: 2, visibleCount: 5, widgetVisibleCount: 5, layout: 'row' };
  const words = recentWords(s, new Date(2026, 11, 1, 12, 0, 0));
  const small = planLayout(words, s, 200, 90);
  ok(small.length >= 1 && small[0].example === null, 'alçak widget: en az 1 kelime, cümle yok');
  const big = planLayout(words, s, 220, 420);
  ok(big.length >= 2 && big.filter((i) => i.example).length === 2, 'yüksek widget: 2 kelimede cümle');
  const noEx = planLayout(words, { ...s, showExamples: false }, 220, 420);
  ok(noEx.every((i) => i.example === null), 'sadece kelime modunda hiç cümle yok');
  let bad = 0, runs = 0;
  for (const layout of ['row', 'column']) for (const showArrows of [true, false]) for (const showLines of [true, false])
  for (const langs of [['en', 'tr'], ['tr', 'en', 'de'], ['de', 'es', 'fr', 'en', 'tr']]) for (const h of [80, 160, 300]) for (const wd of [160, 320]) {
    const ss = { ...s, layout, showArrows, showLines, langs, widgetBg: 'color' };
    const ws = recentWords(ss, new Date(2026, 11, 1, 9, 0, 0));
    runs++;
    try { buildWidgetTree(React.createElement(WordWidget, { words: ws, settings: ss, widthDp: wd, heightDp: h })); } catch (e) { bad++; if (bad < 3) console.log('  hata:', e.message); }
  }
  ent.setProFlag(true);
  for (const layout of ['row', 'column']) for (const showArrows of [true, false]) for (const h of [90, 180, 320]) for (const wd of [160, 320]) {
    const ss = { ...s, levels: ['DAILY'], langs: ['en', 'tr', 'de'], layout, showArrows, widgetBg: 'color', visibleCount: 5, widgetVisibleCount: 5 };
    const ws = recentWords(ss, new Date(2026, 11, 1, 9, 0, 0));
    runs++;
    try { buildWidgetTree(React.createElement(WordWidget, { words: ws, settings: ss, widthDp: wd, heightDp: h })); } catch (e) { bad++; if (bad < 3) console.log('  hata:', e.message); }
  }
  ok(bad === 0, `widget ağacı ${runs} kombinasyonda hatasız`);
}

// ---- eski ayarlardan geçiş (migration)
(async () => {
  for (const k of Object.keys(mem)) delete mem[k];
  mem['settings.v1'] = JSON.stringify({ langs: ['en', 'tr'], intervalMin: 15, levels: ['A1', 'A2', 'TOP'], enabled: true, theme: 'ocean', widgetBg: 'color' });
  const m = await loadSettings();
  ok(!m.levels.includes('TOP') && m.levels.includes('A1') && m.levels.includes('A2'), 'eski kullanıcı: kaldırılan "Sık 1000" seçimi temizlendi, A1/A2 korundu');
  ok(m.widgetIntervalMin === 15, 'eski kullanıcı: widget süresi bildirim süresiyle başlar');
  ok(m.onboarded === true, 'eski kullanıcıya sihirbaz gösterilmez');
  ok(typeof m.seed === 'number' && m.seed > 0, 'karıştırma tohumu üretildi');
  ok(m.theme === 'ocean' && m.enabled === true, 'eski ayarlar korundu');
  ok(m.widgetBg === 'dark', 'eski kullanıcı: renkli widget varsayılanı koyu cama geçti');
  mem['settings.v1'] = JSON.stringify({ ...JSON.parse(mem['settings.v1']), widgetBg: 'clear', dataVersion: 4 });
  ok((await loadSettings()).widgetBg === 'clear', 'v4 sonrası kullanıcının seçtiği arka plan korunur');
  for (const k of Object.keys(mem)) delete mem[k];
  const f = await loadSettings();
  ok(f.onboarded === false && f.seed > 0 && f.levels.includes('A1'), 'yeni kullanıcı: sihirbaz gösterilir, tohum üretilir');
  ok(f.widgetBg === 'dark' && f.exampleCount >= 1, 'yeni kullanıcı: widget arka planı koyu cam');

  // ---- uzak ayar: ücretsiz kelime sayıları
  {
    const rc = load(ROOT + '/src/remoteConfig.ts');
    for (const k of Object.keys(mem)) delete mem[k];
    ent.setFree('A1', 100); ent.setFree('A2', 50);
    ok(ent.freeTotal() === 150, 'ücretsiz sayılar değişince ücretsiz havuz değişir');
    ent.setFree('A1', 150); ent.setFree('A2', 100);
    const resp = (v) => async () => ({ ok: true, json: async () => v });
    global.fetch = resp({ freeA1Words: 200, freeA2Words: 90 });
    ok((await rc.fetchRemoteConfig(true)) === true && ent.getFree('A1') === 200 && ent.getFree('A2') === 90, 'uzak ayar indirilir ve uygulanır');
    for (const bad of [{ freeA1Words: -5 }, { freeA1Words: 'abc' }, { freeA1Words: 5000 }, {}]) { global.fetch = resp(bad); await rc.fetchRemoteConfig(true); }
    ok(ent.getFree('A1') === 200 && ent.getFree('A2') === 90, 'geçersiz uzak değerler yok sayılır');
    global.fetch = resp({ freeA2Words: 120 });
    await rc.fetchRemoteConfig(true);
    ok(ent.getFree('A1') === 200 && ent.getFree('A2') === 120, 'yalnızca bir seviye gelirse diğeri korunur');
    global.fetch = async () => { throw new Error('ağ yok'); };
    ok((await rc.fetchRemoteConfig(true)) === false && ent.getFree('A2') === 120, 'ağ hatasında son değer korunur');
    await rc.setAdminFree({ A1: 300, A2: 400 });
    ok(ent.getFree('A1') === 300 && ent.getFree('A2') === 400 && (await rc.hasAdminOverride()), 'yönetici yerel değeri uzak değerin önüne geçer');
    await rc.setAdminFree(null);
    ent.setFree('A1', 150); ent.setFree('A2', 100); await rc.loadCachedConfig();
    ok(ent.getFree('A1') === 200 && ent.getFree('A2') === 120 && !(await rc.hasAdminOverride()), 'yerel değer silinince uzak değere dönülür');
    for (const k of Object.keys(mem)) delete mem[k];
    await rc.loadCachedConfig();
    ok(ent.getFree('A1') === 150 && ent.getFree('A2') === 100, 'hiç ayar yoksa varsayılan A1 150, A2 100');
  }

  // ---- kelime bulmaca
  {
    const pz = load(ROOT + '/src/puzzle.ts');
    const rnd = pz.seeded(42);
    const pool = WORDS.filter((w) => w.level === 'B1' && w.en && w.tr);
    for (const d of pz.DIFFS) {
      const p = pz.generate(pool, 'en', 'tr', d.id, 'B1', pz.seeded(7));
      ok(p && p.words.length >= Math.max(4, d.words - 2), `bulmaca ${d.id}: yeterli kelime yerleşti`);
      if (!p) continue;
      ok(p.grid.length === d.size && p.grid.every((r) => r.length === d.size && r.every((c) => c)), `bulmaca ${d.id}: ızgara tam dolu`);
      ok(p.words.every((w) => w.cells.map(([r, c]) => p.grid[r][c]).join('') === w.text), `bulmaca ${d.id}: kelimeler ızgarada yazıldığı gibi duruyor`);
      const found = new Set();
      ok(p.words.every((w, i) => pz.matchPath(p, w.cells, found) === i), `bulmaca ${d.id}: yol eşleşmesi kelimeyi buluyor`);
      ok(pz.matchPath(p, [...p.words[0].cells].reverse(), found) === 0, `bulmaca ${d.id}: tersten seçim de geçerli`);
    }
    const a = pz.generate(pool, 'en', 'tr', 'mid', 'B1', pz.seeded(pz.seedOf('2026-1-1')));
    const b = pz.generate(pool, 'en', 'tr', 'mid', 'B1', pz.seeded(pz.seedOf('2026-1-1')));
    ok(JSON.stringify(a.grid) === JSON.stringify(b.grid), 'günün bulmacası aynı tohumla aynı');
    ok(pz.norm('çiçek ışık', 'tr') === 'ÇİÇEK IŞIK' && pz.norm('Café', 'fr') === 'CAFE' && pz.norm('Straße', 'de') === 'STRASSE', 'harf normalleştirme');
    const sp = pz.snapPath(8, [2, 2], [2, 6]);
    ok(sp.length === 5 && sp[4][1] === 6, 'snapPath yatay');
    ok(pz.snapPath(8, [2, 2], [5, 5]).length === 4, 'snapPath çapraz');
    ok(pz.starsForPuzzle(0) === 3 && pz.starsForPuzzle(2) === 2 && pz.starsForPuzzle(5) === 1, 'bulmaca yıldızları');
    const pr2 = load(ROOT + '/src/progress.ts');
    const xb = pr2.getProgress().xp;
    await pr2.recordPuzzle(['apple'], 40);
    ok(pr2.getProgress().xp === xb + 40 && pr2.getProgress().puzzles >= 1, 'bulmaca XP ve sayaç');
    const ss = await pz.savePuzzle({ stars: 3, daily: false, diff: 'easy' });
    ok(ss.today === 1 && pz.puzzlesLeft(ss, false) === 2 && pz.puzzlesLeft(ss, true) === 99, 'günlük bulmaca hakkı');
  }

  // ---- sınıf seviyeleri
  {
    const gr = load(ROOT + '/src/grades.ts'), qz = load(ROOT + '/src/quiz.ts'), en = load(ROOT + '/src/entitlement.ts'), wh = load(ROOT + '/src/wheel.ts');
    const sizes = gr.GRADES.map((g) => gr.gradeWords(g.id).size);
    ok(sizes[0] > 150 && sizes.slice(1).every((n) => n > 300), `sınıflar dolu (${sizes.join(',')})`);
    const all = new Set(); let dup = 0;
    for (const g of gr.GRADES) for (const w of gr.gradeWords(g.id)) { if (all.has(w)) dup++; all.add(w); }
    ok(dup === 0, 'sınıflar birbirini kesmez');
    ok(en.isFreeLevel('G2') === true && en.isFreeLevel('G11') === false, 'ücretsiz sınıf: ilkokul açık, lise 2 kilitli');
    for (const g of gr.GRADES) {
      const pro = qz.levelPool(g.id, true, 'en', 'tr');
      const free = qz.levelPool(g.id, false, 'en', 'tr');
      ok(pro.pool.length > (g.id === 'G1' ? 150 : 300) && !pro.taste, `${g.id}: pro havuz (${pro.pool.length})`);
      ok(free.taste === !en.isFreeLevel(g.id) && free.pool.length > 0, `${g.id}: ücretsiz havuz/tadımlık`);
      ok(wh.buildWheel(pro.pool, 'en', 'tr').length >= 15, `${g.id}: çark kurulabiliyor`);
    }
  }

  // ---- aynı kelimeler tekrar etmesin
  {
    const wh = load(ROOT + '/src/wheel.ts'), qz = load(ROOT + '/src/quiz.ts');
    const pool = qz.levelPool('B1', true, 'en', 'tr').pool;
    const r1 = qz.buildRound(pool, new Set(), 'en', 'tr', false), r2 = qz.buildRound(pool, new Set(), 'en', 'tr', false);
    const a = new Set(r1.map((q) => q.prompt));
    ok(r2.every((q) => !a.has(q.prompt)), 'quiz: art arda turlarda aynı kelime yok');
    const w1 = wh.buildWheel(pool, 'en', 'tr'), w2 = wh.buildWheel(pool, 'en', 'tr');
    const used = new Set(w1.map((q) => q.word.en));
    ok(w2.filter((q) => used.has(q.word.en)).length <= 3, 'çark: art arda turlar neredeyse hep yeni kelime');
  }

  // ---- resimli çark seviyeleri
  {
    const wh = load(ROOT + '/src/wheel.ts');
    const n = wh.PIC_LEVELS.map((x) => [x.id, wh.buildWheel(wh.picturePool(x.id), 'en', 'tr').length, wh.buildWheel(wh.picturePool(x.id), 'tr', 'en').length]);
    ok(n.every(([, en, tr]) => en >= 10 && tr >= 10), `resimli çark her seviyede kuruluyor (${n.map((x) => x.join(':')).join(' ')})`);
  }

  // ---- puan isteme kuralı
  {
    const rv = load(ROOT + '/src/review.ts');
    const day = 24 * 3600 * 1000, now = 1000 * day;
    ok(rv.shouldAsk({ games: 8, first: now - 3 * day, asked: 0 }, now) && !rv.shouldAsk({ games: 7, first: now - 3 * day, asked: 0 }, now) && !rv.shouldAsk({ games: 20, first: now - day, asked: 0 }, now) && !rv.shouldAsk({ games: 20, first: 0, asked: now - 10 * day }, now), 'puan penceresi: 8 oyun, 2 gün, 90 günde bir');
  }

  // ---- YDS Çıkmış seviyesi
  {
    const wd = load(ROOT + '/src/words.ts'), qz2 = load(ROOT + '/src/quiz.ts'), wh2 = load(ROOT + '/src/wheel.ts');
    const list = wd.WORDS.filter((w) => wd.inLevel(w, 'CIKMIS'));
    const pool = qz2.levelPool('CIKMIS', true, 'tr', 'en').pool;
    ok(list.length === 126 && pool.length > 100 && wh2.buildWheel(pool, 'en', 'tr').length >= 15 && list.every((w) => wd.exampleFor(w)), `YDS Çıkmış: ${list.length} kelime, hepsi cümleli, çark kuruluyor`);
  }

  // ---- arayüz dili
  {
    const i18n = load(ROOT + '/src/i18n.ts'), en = require(ROOT + '/data/ui_en.json');
    const holes = (x) => [...new Set(x.match(/\{\d\}/g) || [])];
    ok(Object.entries(en).every(([k, v]) => v && holes(v).every((h) => holes(k).includes(h))), 'İngilizce arayüz: boş metin yok, yer tutucular uyumlu');
    const fsx = require('fs');
    const files = ['App.tsx', ...fsx.readdirSync(ROOT + '/src', { recursive: true }).filter((f) => /\.tsx?$/.test(f) && f !== 'i18n.ts' && !/admin/i.test(f)).map((f) => 'src/' + f)];
    const missing = [];
    for (const f of files) for (const m of fsx.readFileSync(ROOT + '/' + f, 'utf8').matchAll(/\bL\('((?:[^'\\\n]|\\.)*)'/g)) {
      const k = m[1].replace(/\\n/g, '\n').replace(/\\(.)/g, '$1');
      if (!(k in en)) missing.push(k);
    }
    ok(missing.length === 0, `tüm L() metinlerinin İngilizcesi var ${missing.slice(0, 5).join(' | ')}`);
    ok(i18n.L('Seviye {0} · {1}', 2, 'x') === 'Seviye 2 · x', 'varsayılan dil Türkçe, yer tutucu dolar');
    await i18n.setUiPref('en');
    ok(i18n.L('Ayarlar') === 'Settings' && load(ROOT + '/src/words.ts').LEVEL_LABEL.GOETHE === 'German exams', 'İngilizce seçilince menüler ve seviye adları çevrilir');
    const sg = load(ROOT + '/src/storage.ts');
    const foreign = i18n.defaultLangs();
    ok(!foreign.includes('tr') && foreign.length === 2 && foreign[0] !== foreign[1], `yabancıda Türkçesiz dil seçimi: ${foreign}`);
    ok(['en', 'de', 'es', 'fr', 'ar'].every((f) => { const c = sg.clueFor({ langs: foreign }, f); return c !== 'tr' && c !== f; }), 'yabancıda soru dili Türkçe olmaz');
    await i18n.setUiPref('tr');
    ok(i18n.L('Ayarlar') === 'Ayarlar', 'Türkçeye dönülür');
    ok(i18n.defaultLangs().join() === 'en,tr' && sg.clueFor({}, 'en') === 'tr' && sg.clueFor({}, 'tr') === 'en', 'Türkte diller değişmedi');
  }

  // ---- bölüm haritası
  {
    const mp = load(ROOT + '/src/wheelMap.ts'), wh = load(ROOT + '/src/wheel.ts'), pz = load(ROOT + '/src/puzzle.ts');
    ok(mp.chapterSec(1) === 10 && mp.chapterSec(6) === 7 && mp.chapterSec(11) === 5 && mp.chapterSec(21) === 3, 'bölüm süreleri');
    ok(mp.chapterStars(5, 10) === 0 && mp.chapterStars(6, 10) === 1 && mp.chapterStars(8, 10) === 2 && mp.chapterStars(10, 10) === 3, 'bölüm yıldızları');
    const full = wh.buildWheel(wh.picturePool(), 'en', 'tr', pz.seeded(3));
    ok(mp.pickChapter(full, pz.seeded(4)).length === 10, 'bölümde 10 soru');
    let st = await mp.loadMap();
    ok(mp.currentChapter(st, 'en') === 1, 'harita 1. bölümden başlar');
    st = await mp.saveChapter('en', 1, 0);
    ok(mp.currentChapter(st, 'en') === 1, 'geçemeyince açılmaz');
    st = await mp.saveChapter('en', 1, 2);
    st = await mp.saveChapter('en', 1, 1);
    ok(mp.currentChapter(st, 'en') === 2 && mp.totalStars(st, 'en') === 2 && mp.currentChapter(st, 'de') === 1, 'geçince açılır, en iyi yıldız kalır');
    ok(mp.chaptersLeft(st, false) === 2, 'günlük bölüm hakkı sayılır');
  }

  // ---- çark süresi
  {
    const wh = load(ROOT + '/src/wheel.ts');
    ok(wh.wheelSecOf('8') === 8 && wh.wheelSecOf('15') === 15 && wh.wheelSecOf('0') === 6 && wh.wheelSecOf('1') === 4 && wh.wheelSecOf('2') === 3 && wh.wheelSecOf('x') === 5, 'çark süresi (eski kodlar dahil)');
  }

  // ---- resimli çark
  {
    const wh = load(ROOT + '/src/wheel.ts'), pz = load(ROOT + '/src/puzzle.ts');
    const byEn = new Map(wh.picturePool().map((w) => [w.en, w]));
    for (const lang of ['en', 'de', 'es', 'fr', 'ar']) {
      const q = wh.buildWheel(wh.picturePool(), lang, 'tr', pz.seeded(11));
      ok(q.length >= 10 && q.every((x) => !!x.word.emoji), `resimli çark ${lang}: ${q.length} harf, hepsinde resim`);
    }
    ok(byEn.size > 500, 'resimli kelime havuzu');
  }

  // ---- eşleştir
  {
    const mt = load(ROOT + '/src/match.ts'), pz = load(ROOT + '/src/puzzle.ts'), cg = load(ROOT + '/src/challenge.ts');
    for (const [lang, clue] of [['en', 'tr'], ['de', 'tr'], ['tr', 'en'], ['ar', 'tr']]) {
      const rs = mt.buildMatch(WORDS.filter((w) => w.level !== 'DAILY'), lang, clue, pz.seeded(5));
      ok(rs.length === 3 && rs.every((r) => r.pairs.length === 6 && [...r.left].sort().join() === '0,1,2,3,4,5' && [...r.right].sort().join() === '0,1,2,3,4,5'), `eşleştir ${lang}: 3 tur x 6 çift`);
      const all = rs.flatMap((r) => r.pairs.map((p) => p.a.toLowerCase()));
      ok(new Set(all).size === all.length, `eşleştir ${lang}: tekrar eden kelime yok`);
    }
    const a = JSON.stringify(mt.buildMatch(WORDS, 'en', 'tr', pz.seeded(9))), b = JSON.stringify(mt.buildMatch(WORDS, 'en', 'tr', pz.seeded(9)));
    ok(a === b, 'eşleştir: aynı tohum aynı turlar');
    ok(mt.matchScore(18, 60, 2) === 1810 && mt.matchStars(0, 18, 18) === 3 && mt.matchStars(5, 18, 18) === 2 && mt.matchStars(0, 4, 18) === 0, 'eşleştir puan/yıldız');
    const ch = cg.newChallenge('match', 'ALL', 'en', 'tr', '0', 'Ali');
    ok(ch.g === 'match' && ch.v > 0, 'eşleştir meydanı');
  }

  // ---- harf çarkı
  {
    const wh = load(ROOT + '/src/wheel.ts');
    for (const [lang, clue] of [['en', 'tr'], ['de', 'tr'], ['tr', 'en']]) {
      const q = wh.buildWheel(WORDS.filter((w) => w.level !== 'DAILY'), lang, clue, require('./_loader').mem ? Math.random : Math.random);
      ok(q.length >= 15, `çark ${lang}: yeterli harf (${q.length})`);
      ok(q.every((x) => x.options.length === 3 && new Set(x.options).size === 3 && x.answer >= 0 && x.answer < 3), `çark ${lang}: 3 farklı şık, doğru indeks`);
      ok(q.every((x) => x.options.every((o) => o.length && o.toUpperCase().length)), `çark ${lang}: şıklar dolu`);
    }
    {
      const q = wh.buildWheel(WORDS.filter((w) => w.level !== 'DAILY' && w.ar), 'ar', 'tr');
      ok(q.length >= 15 && q.every((x) => x.options.length === 3 && new Set(x.options).size === 3), `çark ar: harf ve şıklar tamam (${q.length})`);
      const pz = load(ROOT + '/src/puzzle.ts');
      ok(pz.norm('أَهْلاً', 'ar') === 'اهلا', 'arapça normalleştirme');
      const p = pz.generate(WORDS.filter((w) => w.ar && w.tr), 'ar', 'tr', 'mid', 'ALL', pz.seeded(3));
      ok(p && p.words.length >= 6 && p.words.every((w) => w.cells.map(([r, c]) => p.grid[r][c]).join('') === w.text), 'arapça bulmaca üretiliyor');
    }
    ok(wh.wheelStars(26, 26) === 3 && wh.wheelStars(10, 26) === 1 && wh.wheelStars(2, 26) === 0, 'çark yıldızları');
    ok(wh.wheelXp(26, 26, false) === 26 * 3 + 35 && wh.wheelXp(5, 26, true) === 15 + 15 + 20, 'çark XP');
    const ws = await wh.saveWheel({ correct: 20, daily: false });
    ok(ws.today === 1 && wh.wheelLeft(ws, false) === 2 && wh.wheelLeft(ws, true) === 99, 'çark günlük hak');
  }

  // ---- meydan okuma
  {
    const cg = load(ROOT + '/src/challenge.ts');
    const ch = cg.newChallenge('wheel', 'B1', 'en', 'tr', '1', 'Ayşe');
    ok(cg.puzzleScore(8, 1, 90000) === 670 && cg.quizScore(8, 20000) === 880 && cg.wheelScore(10, 35) === 1035, 'meydan puanları');
    // oda (sahte sunucu)
    const rm = load(ROOT + '/src/room.ts');
    const db = {};
    const realFetch = global.fetch;
    global.fetch = async (url, { method, body }) => {
      const path = url.split('.app/')[1].replace('.json', '').split('/');
      let v = body === undefined ? undefined : JSON.parse(body, (k, x) => (x && x['.sv'] ? Date.now() + 5000 : x));
      let node = db;
      for (const k of path.slice(0, -1)) node = node[k] ||= {};
      const last = path[path.length - 1];
      if (method === 'PUT') node[last] = v;
      if (method === 'PATCH') { Object.assign((node[last] ||= {}), v); }
      return { ok: true, json: async () => JSON.parse(JSON.stringify((method === 'PATCH' ? v : node[last]) ?? null)) };
    };
    const kod = await rm.createRoom(ch, 'a1', 'Ayşe');
    ok(/^[0-9]{4}$/.test(kod) && db.rooms[kod].s === ch.s && db.rooms[kod].n === undefined, 'oda kurulur, 4 haneli kod');
    const rj = await rm.joinRoom(kod, 'b2', 'Ömer', ch.v);
    ok(rj.p.b2.k === 1 && Math.abs(rm.serverNow() - Date.now() - 5000) < 1000, 'odaya katılınır, renk ayrı, saat eşitlenir');
    await rm.joinRoom(kod, 'b2', 'Ömer', ch.v);
    ok(Object.keys(db.rooms[kod].p).length === 2, 'tekrar giriş yeni oyuncu eklemez');
    ok(await rm.joinRoom(kod, 'c3', 'X', ch.v + 1).then(() => false, (e) => /sürüm/.test(e.message)), 'farklı sürüm giremez');
    ok(await rm.joinRoom(kod === '1111' ? '2222' : '1111', 'c3', 'X', ch.v).then(() => false, (e) => /yok/.test(e.message)), 'olmayan oda');
    for (let i = 3; i <= 50; i++) await rm.joinRoom(kod, 'x' + i, 'O' + i, ch.v);
    const ks = Object.values(db.rooms[kod].p).map((p) => p.k);
    ok(ks.length === 50 && new Set(ks).size === 50 && rm.COLORS.includes(rm.colorOf(49)), 'odaya 50 kişi girer, her renk geçerli');
    ok(await rm.joinRoom(kod, 'x51', 'Fazla', ch.v).then(() => false, (e) => /dolu/.test(e.message)), '51. kişi giremez');
    await rm.startRoom(kod);
    await rm.updatePlayer(kod, 'a1', { m: 'oox', d: 1, s: 200, ms: 9000 });
    await rm.updatePlayer(kod, 'b2', { m: 'ooo', d: 1, s: 300, ms: 9000 });
    ok(rm.standings(await rm.getRoom(kod))[0][0] === 'b2' && db.rooms[kod].start > 0, 'oda sıralaması');
    global.fetch = async () => { throw new Error('ağ yok'); };
    ok(await rm.getRoom(kod).then(() => false, (e) => /Bağlantı/.test(e.message)), 'bağlantı hatası anlaşılır');
    global.fetch = realFetch;
    // aynı tohum = aynı sorular
    const wh = load(ROOT + '/src/wheel.ts'), pz = load(ROOT + '/src/puzzle.ts'), qz = load(ROOT + '/src/quiz.ts');
    const pool = qz.levelPool('B1', true, 'en', 'tr').pool;
    const w1 = wh.buildWheel(pool, 'en', 'tr', pz.seeded(ch.s)), w2 = wh.buildWheel(pool, 'en', 'tr', pz.seeded(ch.s));
    ok(JSON.stringify(w1) === JSON.stringify(w2) && w1.length > 10, 'çark: aynı tohum aynı sorular');
    const q1 = qz.buildRound(pool, new Set(), 'tr', 'en', false, pz.seeded(ch.s), 10), q2 = qz.buildRound(pool, new Set(), 'tr', 'en', false, pz.seeded(ch.s), 10);
    ok(JSON.stringify(q1) === JSON.stringify(q2), 'quiz: aynı tohum aynı sorular');
  }

  {
    const ls = load(ROOT + '/src/listen.ts');
    let s = await ls.saveListen(7);
    s = await ls.saveListen(5); s = await ls.saveListen(9);
    ok(ls.listenLeft(s, false) === 0 && s.best === 9 && ls.listenLeft(s, true) === 99, 'dinle: günde 3 ücretsiz tur');
    await ls.grantListenExtra();
    ok(ls.listenLeft(await ls.loadListen(), false) === 3, 'dinle: reklam +3 hak');
    const tt = await ls.saveListen(3, 'B1');
    ok(ls.listenTasteUsed(tt, 'B1') && ls.listenLeft(tt, false) === 3, 'dinle: tadımlık haktan düşmez');
  }

  {
    const tb = load(ROOT + '/src/taboo.ts');
    ok(tb.CARDS.length > 500 && new Set(tb.CARDS.map((c) => c[0])).size === tb.CARDS.length, `yasak kelime: ${tb.CARDS.length} tekrarsız kart`);
    const all = tb.CARDS.flatMap((c) => ['tr', 'en'].flatMap((w) => ['tr', 'en'].map((b) => tb.cardOf(c, w, b))));
    ok(all.every((k) => k.word && k.banned.length >= 3 && new Set(k.banned).size === k.banned.length), 'yasak kelime: her kartta en az 3 farklı yasak söz');
    ok(tb.turnScore(['ok', 'ok', 'ban', 'pass']) === 1, 'yasak kelime: puan');
    let s = await tb.startTabooMatch(); s = await tb.startTabooMatch(); s = await tb.startTabooMatch();
    ok(tb.tabooLeft(s, false) === 0 && tb.tabooLeft(await tb.grantTabooExtra(), false) === 3, 'yasak kelime: günde 3 maç, reklam +3');
  }

  await kosuOdasi();
  console.log(`\nmantık testleri: ${passes} geçti, ${fails} kaldı`);
  process.exit(fails ? 1 : 0);
})();
