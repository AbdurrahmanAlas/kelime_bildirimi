// Oyun akışı: menü, koşu, kelime kutuları/kapıları, seviyeler, garaj ve yarış.
"use strict";
// Uygulama içinde window.KOSU hazır gelir; tarayıcı demosunda KELIMELER listesinden kurulur.
const CFG = window.KOSU || demoAyari();
const EN = CFG.ui === "en";
const M = (tr, en) => EN ? en : tr;
const gonder = m => window.ReactNativeWebView?.postMessage(JSON.stringify(m));
const YARIS = CFG.race;

function demoAyari() {
  const oku = (k, v) => { try { return JSON.parse(localStorage.getItem(k)) ?? v; } catch { return v; } };
  const cfg = KOSU_DEMO[oku("kosu-dil", "en")] || KOSU_DEMO.en;
  return { ...cfg, demo: true, save: oku("kosu-kayit", null) };
}

const kayit = Object.assign({ karakter: "kerem", arac: "yaya", renk: 0, harita: "oto", yol: "seviye", asama: {}, asamaDogru: 0, toplam: 0, rekor: 0, mod: "bolum", secili: {}, yildiz: {}, isim: "", kiyafet: -1, gez: 0, hava: "oto", grafik: "oto", vites: "oto" }, CFG.save || {});
if (!CFG.paths[kayit.yol]) kayit.yol = Object.keys(CFG.paths)[0];
function kaydet() {
  if (CFG.demo) { try { localStorage.setItem("kosu-kayit", JSON.stringify(kayit)); } catch {} }
  gonder({ t: "save", save: kayit });
}
const asamalar = () => CFG.paths[YARIS ? "yaris" : kayit.yol];
// Pro gerektiren ilk seviyenin sırası (yoksa liste sonu)
const kilit = () => { const i = asamalar().findIndex(a => a.locked); return i < 0 ? asamalar().length : i; };
// ---- bölümler: her kelime seviyesi 5 bölüm
const BOLUM = 5, UCUS_SURE = 16;
const bolumModu = () => !YARIS && kayit.mod === "bolum";
const yildiz = n => kayit.yildiz[`${kayit.yol}:${n}`] || 0;
const bolumAsama = n => Math.floor((n - 1) / BOLUM);
// her seviyenin ilk bölümü açıktır (istediğin seviyeden başla), sonrakiler sırayla açılır
const bolumAcik = n => !asamalar()[bolumAsama(n)].locked && ((n - 1) % BOLUM === 0 || yildiz(n - 1) > 0);
const seciliBolum = () => { const n = kayit.secili[kayit.yol] || 1; return n <= asamalar().length * BOLUM && bolumAcik(n) ? n : 1; };
const bolumBoyu = n => 1200 + n * 40;                 // yaklaşık 1-2 dakika
const hedefDogru = n => 5 + Math.min(4, bolumAsama(n) >> 1);
const asamaNo = () => bolumModu() ? bolumAsama(seciliBolum()) : YARIS ? 0 : Math.max(0, Math.min(kayit.asama[kayit.yol] || 0, asamalar().length - 1, kilit() - 1));
const HARITA_SIRA = Object.keys(HARITALAR);
const OTO_SIRA = HARITA_SIRA.filter(k => k !== "rota" && k !== "londra");
const haritaSec = () => YARIS ? OTO_SIRA[YARIS.seed % OTO_SIRA.length] : kayit.harita !== "oto" ? kayit.harita : OTO_SIRA[(bolumModu() ? seciliBolum() - 1 : asamaNo()) % OTO_SIRA.length];
const ASAMA_HEDEF = 8;          // bir sonraki seviyeye geçmek için gereken doğru

// ---- rastgelelik: yarışta herkes aynı parkuru ve aynı soruları görür
function tohumlu(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
let rParkur = Math.random, rSoru = Math.random;
const sec = (a, r) => a[r() * a.length | 0];
const karistir = (a, r) => a.map(x => [r(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);

// ---- ses
let ses;
function bip(f, sure = .08) {
  if (!ses) return;
  const o = ses.createOscillator(), k = ses.createGain();
  o.frequency.value = f; k.gain.setValueAtTime(.08, ses.currentTime);
  k.gain.exponentialRampToValueAtTime(.001, ses.currentTime + sure);
  o.connect(k).connect(ses.destination); o.start(); o.stop(ses.currentTime + sure);
}
const SES_DILI = { tr: "tr-TR", en: "en-GB", de: "de-DE", es: "es-ES", fr: "fr-FR", ar: "ar-SA" };
function soyle(metin) {
  if (window.ReactNativeWebView) return gonder({ t: "speak", text: metin, lang: CFG.to });
  if (!window.speechSynthesis) return;
  try { const u = new SpeechSynthesisUtterance(metin); u.lang = SES_DILI[CFG.to]; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch {}
}

// ---- durum
const O = {};
let engeller = [], sucuklar = [], nesneler = [], surucu = null, durum = "menu";
let serit = 0, y = 0, vy = 0, egilme = 0, adim = 0, hiz = 16;
const oyuncu = new T.Group(); scene.add(oyuncu);
const golge = new T.Mesh(new T.CircleGeometry(.62, 24), new T.MeshBasicMaterial({ color: 0, transparent: true, opacity: .2 }));
golge.rotation.x = -Math.PI / 2; golge.position.y = .05; scene.add(golge);

function surucuKur(arac = O.ucus > 0 ? (ucarMi(O.arac) ? O.arac : "ucak") : yerAraci(O.arac || kayit.arac)) {
  if (surucu) { oyuncu.remove(surucu.kok); surucu.kok.traverse(o => o.userData.ezik && o.geometry.dispose()); }
  const renk = YARIS ? parseInt(YARIS.color.slice(1), 16) : RENKLER[kayit.renk];
  const polis = haritaAd === "londra" && !YARIS;          // Londra'da devriye üniforması giyilir
  surucu = surucuYap(polis ? "polis" : kayit.karakter, arac, renk, YARIS || polis ? null : RENKLER[kayit.kiyafet]); oyuncu.add(surucu.kok);
  suYap(arac === "vapur");
  surucu.canlandir(0, false);
}

const aracBilgi = id => ARACLAR.find(a => a.id === id) || ARACLAR[0];
const ucarMi = id => !!aracBilgi(id).ucar;
// kısa uçuş biletinden inince yerdeki araca dönülür
const yerAraci = id => ucarMi(id) && durum === "kosu" && !(O.ucus > 0) ? "super" : id;
const KATLAR = [3.2, 5, 6.8];   // uçarken yükseklik kademeleri
// sıradaki ödül: "Bisiklet kazanmana 3 kelime kaldı"
function sonrakiOdul() {
  const a = ARACLAR.find(a => a.gerek > kayit.toplam);
  return a ? M(`${a.emoji} ${a.ad} kazanmana ${a.gerek - kayit.toplam} kelime kaldı`, `${a.emoji} ${a.gerek - kayit.toplam} words to unlock the ${a.en}`) : M("🏆 Tüm araçlar senin!", "🏆 All rides are yours!");
}

// ---- engeller
const sucukModel = kangal(new T.Group(), 0, 0, 0, 1.1);
function engelYap(tip) {
  const g = new T.Group();
  if (tip === "atla") {
    for (const y of [.14, .38, .62]) kutu(g, 1.9, .18, .8, 0xa9753f, 0, y, 0);
    for (const x of [-.95, .95]) kutu(g, .12, .78, .86, 0x6f4a28, x, .39, 0);
    for (let i = 0; i < 6; i++) kapsul(g, .11, .55, sucukMat, -.65 + (i % 3) * .65, .82 + (i > 2 ? .12 : 0), i > 2 ? -.1 : .12).rotation.z = Math.PI / 2;
  } else if (tip === "egil") {
    for (const x of [-1.1, 1.1]) silindir(g, .08, .1, 3, 0x6f4a28, x, 1.5, 0, 10);
    silindir(g, .07, .07, 2.4, 0x6f4a28, 0, 2.95, 0, 10).rotation.z = Math.PI / 2;
    for (const x of [-.75, 0, .75]) kangal(g, x, 2.3, 0, 1.3);
    for (const x of [-.38, .38]) kutu(g, .3, 1.1, .14, pastirmaMat, x, 2.3, 0);
  } else {
    const kirmizi = 0xc0291f, camM = boya(0x23384d, .15, .8);
    kutu(g, 2, 2.1, 1.9, 0xf2f2ee, 0, 1.45, 0); kutu(g, 2.04, .6, 1.94, kirmizi, 0, .68, 0);
    kutu(g, 1.75, .95, .08, camM, 0, 1.75, .96);
    for (const x of [-1.01, 1.01]) kutu(g, .05, .8, 1.6, camM, x, 1.75, 0);
    kutu(g, 1.7, .25, 1.6, kirmizi, 0, 2.62, 0);
    const t = tabela("KAYSERİ", 1.3, .3, "#111111"); t.position.set(0, 2.33, .97); g.add(t);
    for (const x of [-.65, .65]) {
      kure(g, .11, new T.MeshBasicMaterial({ color: 0xfff3b0 }), x, .75, .96);
      silindir(g, .28, .28, .2, 0x222222, x, .28, .7).rotation.z = Math.PI / 2;
    }
  }
  return g;
}
const engelKalip = {};
function ekle(liste, n, s, z, yuk, veri) {
  n.position.set(s * SERIT, yuk, z); n.userData = veri; n.traverse(o => o.frustumCulled = false); scene.add(n); liste.push(n); return n;
}
// gökyüzü engelleri: balon ve kuş sürüsü
function havaEngeli(tur) {
  const g = new T.Group();
  if (tur === "balon") {
    const renk = sec([0xe63946, 0xf59e0b, 0x7c3aed, 0x10a37f], rParkur);
    kure(g, .8, boya(renk, .35, .1), 0, .25, 0).scale.y = 1.2;
    kutu(g, .42, .34, .42, 0x8a5a33, 0, -.95, 0);
    for (const x of [-.18, .18]) silindir(g, .012, .012, .6, 0x333333, x, -.6, 0, 4);
  } else {
    for (const [x, y] of [[-.6, .1], [.1, -.2], [.55, .3]]) {
      kapsul(g, .09, .28, 0x2b2f36, x, y, 0).rotation.x = Math.PI / 2;
      for (const yan of [-1, 1]) kutu(g, .42, .03, .18, 0x3b414b, x + yan * .25, y + .08, 0).rotation.z = yan * .4;
    }
  }
  return g;
}
function havaDalgasi() {
  const s = karistir([-1, 0, 1], rParkur), kat = karistir([0, 1, 2], rParkur);
  ekle(engeller, havaEngeli(sec(["balon", "kus"], rParkur)), s[0], -UZAK, KATLAR[kat[0]], { tip: "hava", serit: s[0], kat: kat[0], gelen: 4 });
  for (let i = 0; i < 6; i++) ekle(sucuklar, sucukModel.clone(), s[1], -UZAK - i * 2.5, KATLAR[kat[1]] + .6, { serit: s[1] });
}
// ---- tramvay ve çatı: rampadan çık, üstünde koş
const CATI_Y = 2.5, RAMPA = 7;
let platformlar = [];
function platformYap(tur, boy) {
  const g = new T.Group(), tahta = 0xa9753f, camM = boya(0x23384d, .15, .8);
  const egim = Math.atan2(CATI_Y, RAMPA), uz = Math.hypot(CATI_Y, RAMPA);
  kutu(g, 2, .14, +uz.toFixed(2), tahta, 0, CATI_Y / 2 - .07, -RAMPA / 2).rotation.x = egim;     // rampa
  for (let i = 1; i < 7; i++) kutu(g, 2.02, .06, .14, 0xfacc15, 0, CATI_Y * i / 7 + .02, -RAMPA * i / 7).rotation.x = egim;
  if (tur === "tramvay") {
    for (let z = 0; z < boy; z += 6) {
      const u = Math.min(5.8, boy - z), o = -RAMPA - z - u / 2;
      kutu(g, 2.05, 1.8, u, 0xf2f2ee, 0, 1.45, o); kutu(g, 2.09, .55, u + .02, 0xc0291f, 0, .7, o);
      for (const x of [-1.04, 1.04]) kutu(g, .04, .75, u - .7, camM, x, 1.7, o);
      kutu(g, 2.1, .16, u, 0xc0291f, 0, CATI_Y - .08, o);
      for (const x of [-.85, .85]) for (const k of [-u / 3, u / 3]) silindir(g, .3, .3, .2, 0x222222, x, .3, o + k).rotation.z = Math.PI / 2;
    }
    const t = tabela("KAYSERAY", 1.5, .36, "#111111"); t.position.set(0, 2.1, -RAMPA + .03); g.add(t);
  } else {                                     // çarşı dükkânları, kiremit çatı
    kutu(g, 2.05, CATI_Y - .2, boy, kesmeTas, 0, (CATI_Y - .2) / 2, -RAMPA - boy / 2);
    kutu(g, 2.2, .22, boy, 0xa4452f, 0, CATI_Y - .11, -RAMPA - boy / 2);
    for (let z = 1; z < boy; z += 1.2) kutu(g, 2.22, .05, .12, 0x7f2f1e, 0, CATI_Y + .01, -RAMPA - z);
    for (let z = 2; z < boy; z += 3.5) for (const x of [-1.04, 1.04]) kutu(g, .05, 1.1, 1.3, 0x6b4126, x, .8, -RAMPA - z);
  }
  return g;
}
function platformDalgasi(s) {
  const tur = rParkur() < .5 ? "tramvay" : "cati", boy = 18 + (rParkur() * 3 | 0) * 6;
  const g = birlestir(platformYap(tur, boy));
  ekle(platformlar, g, s, -UZAK, 0, { serit: s, boy });
  for (let z = 3; z < boy; z += 2.6) ekle(sucuklar, sucukModel.clone(), s, -UZAK - RAMPA - z, CATI_Y + 1, { serit: s });
  O.dolu[s + 1] = O.mesafe + RAMPA + boy + 6;
}
// oyuncunun altındaki zemin yüksekliği (platform yoksa 0)
function zeminY(seritNo) {
  for (const p of platformlar) {
    const u = p.position.z;              // rampanın başından bu yana geçilen yol
    if (p.userData.serit === seritNo && u > 0 && u < RAMPA + p.userData.boy) return Math.min(1, u / RAMPA) * CATI_Y;
  }
  return 0;
}

const yolAcik = () => !engeller.some(e => e.position.z < -12 && !e.userData.savrul) && !platformlar.some(p => p.position.z < RAMPA + p.userData.boy);

// ---- turbo
const TURBO_SURE = 5;
function turboDoldur(n) {
  if (O.turbo > 0) return;
  O.enerji = Math.min(100, O.enerji + n);
}
function turboBas() {
  if (durum !== "kosu" || O.soru || O.enerji < 100 || O.turbo > 0) return;
  O.enerji = 0; O.turbo = TURBO_SURE; duyur("⚡ TURBO!", "#ea580c");
  [300, 450, 600, 900].forEach((f, i) => setTimeout(() => bip(f, .15), i * 60));
}
const alevler = [0xfff3b0, 0xf59e0b, 0xef4444].flatMap((renk, i) => [-.3, .3].map(x => {
  const m = new T.Mesh(new T.ConeGeometry(.16 + i * .04, 1.1 + i * .5, 10), new T.MeshBasicMaterial({ color: renk, transparent: true, opacity: .75 - i * .15, depthWrite: false }));
  m.rotation.x = Math.PI / 2; m.position.set(x, .55, 1.4 + i * .3); m.visible = false; scene.add(m); return m;
}));

// parkur mesafeye bağlı üretilir: her dalga aynı sırada aynı yerdedir
function dalga() {
  if (O.ucus > 0) { havaDalgasi(); O.sonraki = O.mesafe + 22; return; }
  if (trafikDalgasi()) return;
  const zorluk = O.asamaNo, s = karistir([-1, 0, 1], rParkur);
  const adet = rParkur() < Math.min(.7, .15 + zorluk * .09 + O.mesafe / 3000) ? 2 : 1;
  // arada bir tramvay/çatı gelir; o şeride platform bitene kadar engel konmaz
  if (O.sKapi > 4 && O.mesafe >= O.platformSonra && O.dolu[s[2] + 1] < O.mesafe) {
    platformDalgasi(s[2]); O.platformSonra = O.mesafe + 90 + rParkur() * 60;
    O.sonraki = O.mesafe + 24; return;
  }
  for (let i = 0; i < adet; i++) {
    if (O.dolu[s[i] + 1] > O.mesafe) continue;
    const tip = sec(["atla", "egil", "kac"], rParkur);
    const gelen = tip === "kac" && rParkur() < Math.min(.6, zorluk * .12) ? 7 : 0;   // ileri seviyede karşıdan gelen tramvay
    engelKalip[tip] ||= birlestir(engelYap(tip));
    ekle(engeller, engelKalip[tip].clone(), s[i], -UZAK, 0, { tip, serit: s[i], gelen });
  }
  if (!(O.dolu[s[2] + 1] > O.mesafe)) for (let i = 0; i < 5; i++) ekle(sucuklar, sucukModel.clone(), s[2], -UZAK - i * 2, 1, { serit: s[2] });
  O.sonraki = O.mesafe + Math.max(17, 24 - zorluk * 1.2) + rParkur() * 6;
}

// ---- kelimeler
let tekrar = [];
const liste = () => asamalar()[O.asamaNo].words;
function yeniKelime() {
  const bekleyen = tekrar.filter(w => !O.gorulen.includes(w));
  let w = bekleyen.length && rSoru() < .5 ? sec(bekleyen, rSoru) : null;
  if (!w) { const kalan = liste().filter(x => !O.gorulen.includes(x)); w = sec(kalan.length ? kalan : liste(), rSoru); }
  O.gorulen.push(w); return w;
}
function soruHazirla() {
  const aday = O.gorulen.filter(w => !O.sorulan.has(w) && liste().includes(w));
  const w = aday.length ? sec(aday, rSoru) : yeniKelime();
  const yanlis = [];
  for (const x of karistir(liste(), rSoru)) {
    if (x[0] !== w[0] && x[1] !== w[1] && !yanlis.some(y => y[1] === x[1])) yanlis.push(x);
    if (yanlis.length === 2) break;
  }
  return { w, secenekler: karistir([w, ...yanlis], rSoru) };
}
function duyur(metin, renk = "#1c2b3a") {
  const e = $("duyuru"); e.textContent = metin; e.style.background = renk; e.hidden = false;
  clearTimeout(e.t); e.t = setTimeout(() => e.hidden = true, 2200);
}
function cevapla(w, dogru) {
  O.sorulan.set(w, dogru);
  gonder({ t: "answer", en: w[3], ok: dogru });
  soyle(w[0]);
  canliSevinc(dogru);
  if (!dogru) { O.seri = 0; tekrar.push(w); bip(160, .35); return; }
  tekrar = tekrar.filter(x => x !== w);
  turboDoldur(34);
  O.dogru++; O.seri++; O.puan += 100 * Math.min(O.seri, 5) * (O.kat > 0 ? 3 : 1); O.kat = 10;
  bip(660, .1); setTimeout(() => bip(990, .18), 90);
  if (!YARIS) setTimeout(() => duyur(sonrakiOdul(), "#0f766e"), 2300);
  if (durum === "kosu" && O.seri % 5 === 0 && !ucarMi(O.arac)) havalan(M("5 doğru üst üste: havalanıyorsun!", "5 in a row: take off!"));
  if (YARIS) {                                // yarışta her 2 doğru cevapta araç yükselir
    const i = Math.min(ARACLAR.length - 1, O.dogru >> 1);
    if (ARACLAR[i].id !== O.arac) aracaBin(ARACLAR[i]);
    return;
  }
  const once = kayit.toplam++;
  const acilan = ARACLAR.find(a => a.gerek > once && a.gerek <= kayit.toplam);
  if (acilan) {
    kayit.arac = acilan.id;
    if (durum === "kosu") aracaBin(acilan);
    else duyur(`${acilan.emoji} ${M("Yeni araç kazandın: ", "New ride: ")}${M(acilan.ad, acilan.en)}!`, "#7c3aed");
  }
  if (durum === "kosu" && !bolumModu() && ++kayit.asamaDogru >= ASAMA_HEDEF) seviyeAtla();
  kaydet();
}
function havalan(mesaj, sure = UCUS_SURE) {
  O.ucus = sure; O.kat_ = 1; egilme = 0; surucuKur(); duyur(`✈️ ${mesaj} ${M("Yukarı/aşağı kaydır!", "Swipe up/down!")}`, "#0369a1");
  for (let i = 0; i < 14; i++) ekle(sucuklar, sucukModel.clone(), serit, -14 - i * 4, KATLAR[1] + .6, { serit });
  [330, 440, 550, 660].forEach((f, i) => setTimeout(() => bip(f, .2), i * 90));
}
function aracaBin(a) {
  O.arac = a.id; surucuKur();
  duyur(`${a.emoji} ${M("Yeni araç: ", "New ride: ")}${M(a.ad, a.en)}!`, "#7c3aed");
  setTimeout(() => bip(1320, .3), 200);
}
function seviyeAtla() {
  kayit.asamaDogru = 0;
  const sonraki = O.asamaNo + 1;
  if (sonraki >= asamalar().length) return;
  if (asamalar()[sonraki].locked) { duyur(M("Sıradaki seviye Kelime Pro ile açılır", "Next level needs Word Pro"), "#b45309"); return; }
  kayit.asama[kayit.yol] = O.asamaNo = sonraki;
  haritaKur(haritaSec());
  setTimeout(() => duyur(`⬆️ ${asamalar()[sonraki].label}`, "#15803d"), 2300);
}

// ---- yol üstü nesneler
function yaziLevha(satirlar, w, h, zemin, renk) {
  const c = document.createElement("canvas"); c.width = 512; c.height = Math.round(512 * h / w);
  const x = c.getContext("2d");
  x.fillStyle = zemin; x.fillRect(0, 0, c.width, c.height);
  x.strokeStyle = renk; x.lineWidth = 14; x.strokeRect(7, 7, c.width - 14, c.height - 14);
  x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = renk;
  const boy = c.height / satirlar.length;
  satirlar.forEach((s, i) => {
    x.font = `bold ${Math.min(boy * .78, 170) | 0}px system-ui,sans-serif`;
    x.fillText(s, c.width / 2, boy * (i + .5), c.width - 40);
  });
  const d = new T.CanvasTexture(c); d.colorSpace = T.SRGBColorSpace;
  const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: d, fog: false }));
  m.userData.ozel = true; return m;
}
function sil(n) {
  scene.remove(n);
  n.traverse(o => { if (o.userData.ozel) { o.material.map.dispose(); o.material.dispose(); o.geometry.dispose(); } });
}
let soruIsareti;
const altinMat = new T.MeshStandardMaterial({ color: 0xd98e04, roughness: .4, metalness: .3 });
function kutuYap() {
  soruIsareti ||= yaziLevha(["?"], .95, .95, "#f2b01e", "#ffffff").material;
  const g = new T.Group(), altin = altinMat;
  g.add(new T.Mesh(geo("surpriz", () => new T.BoxGeometry(.95, .95, .95)), [soruIsareti, soruIsareti, altin, altin, soruIsareti, soruIsareti]));
  return g;
}
function nesne(n, tur, x, yuk, z, veri) {
  n.position.set(x, yuk, z); n.userData.tur = tur; Object.assign(n.userData, veri); n.traverse(o => o.frustumCulled = false); scene.add(n); nesneler.push(n);
}
// kelime, yolun üstünden geçen büyük bir tak ile karşıdan okunur
function yolUstuTabela(w) {
  const g = new T.Group();
  const levha = yaziLevha([`${w[2]} ${w[0]}`.trim(), w[1]], 6.8, 2.6, "#0f3d63", "#ffffff"); levha.position.y = 6; g.add(levha);
  for (const x of [-3.7, 3.7]) silindir(g, .1, .12, 7.3, 0x8a9099, x, 3.65, 0, 8);
  return g;
}
function kapiAc() {
  const q = soruHazirla(); O.kapi = q;
  $("kapiSoru").textContent = `${q.w[2]} ${q.w[0]} = ?\n⬅ ${q.secenekler.map(w => w[1]).join("  |  ")} ➡`;
  $("kapiSoru").hidden = false; $("kart").hidden = true; soyle(q.w[0]);
  q.secenekler.forEach((w, i) => nesne(yaziLevha([w[1]], 2.2, 1.3, "#ffffff", "#14532d"), "kapi", (i - 1) * SERIT, 3.2, -75, {}));
}
function kutuAc() {
  if (durum === "kosu" && rSoru() < .3) {
    const [ad, yap] = sec([
      [M("🧲 Mıknatıs: sucuklar sana gelir!", "🧲 Magnet!"), () => O.miknatis = 10],
      [M("🛡️ Kalkan: bir çarpma affedilir!", "🛡️ Shield!"), () => O.kalkan = 1],
      [M("🎁 +10 sucuk!", "🎁 +10 sausages!"), () => O.sucuk += 10],
      [M("✖️3 Puan 10 saniye üç kat!", "✖️3 Triple score!"), () => O.kat = 10],
      [M("✈️ Uçak bileti!", "✈️ Plane ticket!"), () => havalan(M("Havalanıyorsun!", "Take off!"))],
    ], rSoru);
    yap(); duyur(ad, "#7c3aed"); bip(1200, .2); return;
  }
  soruSor();
}
function soruSor() {
  const q = soruHazirla(); O.soru = { ...q, sure: 8, bitti: 0 };
  $("soruBaslik").textContent = M("Sürpriz soru!", "Surprise question!");
  $("soruKelime").textContent = `${q.w[2]} ${q.w[0]}`;
  $("kart").hidden = true; $("soru").hidden = false; soyle(q.w[0]);
  $("siklar").replaceChildren(...q.secenekler.map(w => {
    const b = document.createElement("button"); b.textContent = w[1]; b._w = w;
    b.onclick = () => soruBitir(w === q.w);
    return b;
  }));
}
function soruBitir(dogru) {
  const q = O.soru; if (!q || q.bitti) return;
  q.bitti = 1.3; cevapla(q.w, dogru); q.odul?.();
  for (const b of $("siklar").children) { b.disabled = true; b.className = b._w === q.w ? "dogru" : "soluk"; }
  $("soruSonuc").textContent = dogru ? M("Doğru! Puan 3 kat 🔥", "Correct! Triple score 🔥") : M("Olmadı, bu kelime tekrar gelecek.", "Not quite, this word will come back.");
}

// ---- koşu
function basla() {
  try { ses ||= new AudioContext(); ses.resume(); } catch {}
  rParkur = YARIS ? tohumlu(YARIS.seed) : Math.random;
  rSoru = YARIS ? tohumlu(YARIS.seed ^ 0x5f3759df) : Math.random;
  temizle();
  Object.assign(O, { asamaNo: asamaNo(), puan: 0, mesafe: 0, sucuk: 0, dogru: 0, seri: 0, kat: 0, miknatis: 0, kalkan: 0, ucus: 0, kat_: 1, koruma: 0, can: CAN, bitiyor: 0, turbo: 0, enerji: 0, zemin: 0, dolu: [0, 0, 0], platformSonra: 120, bitis: false, bekle: YARIS ? 0 : 2.4, bolum: seciliBolum(), sersem: 0, sure: 0, gorulen: [], sorulan: new Map(), soru: null, kapi: null, arac: YARIS ? "yaya" : kayit.arac, sonraki: 40, sKart: 1, sKutu: 6, sKapi: 18, sViraj: 3, viraj: 0, yokus: 0, sBildir: 0 });
  durum = "kosu";
  haritaKur(haritaSec()); surucuKur();
  O.girisSure = fetihte() ? GIRIS : 3;
  O.giris = YARIS ? 0 : O.girisSure;
  if (O.giris && fetihte()) { geceAyari(1); duyur(M("29 Mayıs 1453 · Gemiler karadan yürüyor", "1453 · Ships over land"), "#7f1d1d"); }
  else if (O.giris) duyur("📍 " + HARITALAR[haritaAd].ad, "#14233a");
  serit = 0; y = vy = egilme = 0; oyuncu.position.x = 0; soyle(" ");
  if (haritaAd === "rota" && !YARIS && !ucarMi(O.arac)) O.arac = "jet";
  if (haritaAd === "londra" && !YARIS && O.arac === "yaya") { O.arac = "at"; surucuKur(); }
  if (ucarMi(O.arac) && !YARIS) havalan(M("Uçuş başlıyor!", "Take off!"), Infinity);
  $("menu").hidden = true; $("ust").hidden = false; $("cik").hidden = false; $("basla").blur();
}
function temizle() {
  O.giris = 0;
  [...engeller, ...sucuklar, ...platformlar].forEach(n => scene.remove(n)); nesneler.forEach(sil);
  engeller = []; sucuklar = []; nesneler = []; platformlar = [];
  alevler.forEach(a => a.visible = false); $("turbo").hidden = true; hasarTemizle();
  for (const id of ["kart", "soru", "duyuru", "kapiSoru"]) $(id).hidden = true;
  $("soruSonuc").textContent = "";
}
const puan = () => Math.floor(O.puan + O.sucuk * 10);
const CAN = 3;
function sarsinti() {
  try { navigator.vibrate?.(250); } catch {}
  $("kirmizi").animate([{ opacity: .85 }, { opacity: 0 }], { duration: 700 });
}
// grafik ayarı: "oto" telefonda akıcı, "guzel" gölge ve yüksek çözünürlük
function grafikUygula() {
  const guzel = kayit.grafik === "guzel";
  renderer.setPixelRatio(Math.min(devicePixelRatio, guzel ? 1.75 : 1.25)); boyutla();
  renderer.shadowMap.enabled = guzel;
  scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => m.needsUpdate = true); });
  aynaAcik = true; aynaHedef.setSize(guzel ? 384 : 256, guzel ? 768 : 512);
  kalite = guzel ? 0 : 2;
}
function bitir(carpti, tamam) {
  if (durum !== "kosu") return;
  durum = "menu"; bip(110, .5);
  const p = puan(), dogruS = O.dogru, toplamS = O.sorulan.size, yeni = p > kayit.rekor;
  if (yeni) kayit.rekor = p;
  let yildizlar = 0;
  if (tamam) {                                 // bitirdin + hedef doğru + hatasız
    yildizlar = 1 + (dogruS >= hedefDogru(O.bolum)) + (dogruS > 0 && dogruS === toplamS);
    const k = `${kayit.yol}:${O.bolum}`;
    kayit.yildiz[k] = Math.max(kayit.yildiz[k] || 0, yildizlar);
    const sonraki = O.bolum + 1;
    kayit.secili[kayit.yol] = sonraki <= asamalar().length * BOLUM && bolumAcik(sonraki) ? sonraki : O.bolum;
    [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => bip(f, .25), i * 130));
    konfeti();
  }
  kaydet();
  temizle();
  $("ust").hidden = true; $("cik").hidden = !!CFG.demo; VIRAJ.value.set(0, 0);
  gonder({ t: "end", score: p, right: dogruS, total: toplamS, meters: Math.floor(O.mesafe), ms: Math.floor(O.sure * 1000) });
  O.ucus = 0; y = vy = egilme = 0; oyuncu.position.y = 0; surucuKur(kayit.arac); haritaKur(haritaSec());
  menuCiz(`${carpti ? M("💥 Hakların bitti! ", "💥 Out of lives! ") : ""}${tamam ? `${"⭐".repeat(yildizlar)} ${M("Bölüm", "Level")} ${O.bolum} ${M("tamam!", "done!")} ` : ""}${p} ${M("puan", "pts")} · ${Math.floor(O.mesafe)} m · 🌭 ${O.sucuk} · ✅ ${dogruS}/${toplamS}${yeni ? M(" · Yeni rekor!", " · New record!") : ""}`);
  if (YARIS) { $("menu").hidden = true; }
}

// ---- Meydanda gez: yürü, kutulara dokun, kelimeyi bil
const meydanAlani = new T.Group(); meydanAlani.visible = false; scene.add(meydanAlani);
let insanlar = [], kutular = [], hedefNokta = null, gezKuruldu = false;
const isinci = new T.Raycaster(), yerDuzlemi = new T.Plane(new T.Vector3(0, 1, 0), 0);
const serbest = () => new T.Vector3((Math.random() - .5) * 24, 0, Math.random() * 20 - 12);
function meydanKur() {
  gezKuruldu = true;
  const g = meydanAlani, tas = doku(256, 256, x => {
    x.fillStyle = "#b9ab95"; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = (i + j) % 2 ? "#cabda6" : "#ad9d86"; x.fillRect(i * 32 + 1, j * 32 + 1, 30, 30); }
  }, 14, 14);
  kutu(g, 90, .2, 90, kaplama(tas), 0, -.1, -8);
  const koy = (yap, x, z, don = 0, olcek = 1) => { const y = birlestir(yap()); y.position.set(x, 0, z); y.rotation.y = don; y.scale.setScalar(olcek); g.add(y); };
  koy(cami, 0, -27, 0, 1.25); koy(saatKulesi, -9, -17); koy(kumbet, 11, -18); koy(sur, -22, -14, Math.PI / 2); koy(sur, -22, 4, Math.PI / 2);
  koy(sucukcu, 22, -10, -Math.PI / 2); koy(apartman, 22, 2, -Math.PI / 2); koy(sucukcu, 22, 12, -Math.PI / 2); koy(apartman, -14, -27); koy(apartman, 14, -27);
  for (const x of [-16, 16]) for (let z = -14; z <= 10; z += 6) koy(z % 12 ? agac : lamba, x, z);
  // fıskiyeli havuz
  silindir(g, 3, 3.2, .6, 0xd8cdb8, 7, .3, -6, 32); silindir(g, 2.7, 2.7, .62, new T.MeshStandardMaterial({ color: 0x3aa7d8, roughness: .1, metalness: .4 }), 7, .33, -6, 32);
  silindir(g, .35, .5, 1.6, 0xd8cdb8, 7, 1, -6, 16); silindir(g, .08, .16, 1.4, selaleMat, 7, 2.4, -6, 12);
  for (const [x, z] of [[-6, 2], [5, 6], [-10, -6]]) { kutu(g, 2.2, .16, .6, 0x8a5a33, x, .55, z); kutu(g, 2.2, .6, .1, 0x8a5a33, x, .95, z - .28); for (const dx of [-.9, .9]) kutu(g, .12, .55, .5, 0x333333, x + dx, .27, z); }
  for (let i = 0; i < 7; i++) {                                   // gezen insanlar
    const model = surucuYap(KARAKTERLER[i % KARAKTERLER.length].id, "yaya", 0, i > 4 ? RENKLER[i - 4] : null);
    model.kok.traverse(o => { o.castShadow = false; o.frustumCulled = false; });
    model.kok.position.copy(serbest()); g.add(model.kok);
    insanlar.push({ model, hedef: serbest(), hiz: 1 + Math.random(), adim: i });
  }
}
function kutuKoy() {
  const k = kutuYap(); k.position.copy(serbest()); k.position.y = .9; k.traverse(o => o.frustumCulled = false); meydanAlani.add(k); kutular.push(k);
}
function gezBasla() {
  try { ses ||= new AudioContext(); ses.resume(); } catch {}
  temizle(); if (!gezKuruldu) meydanKur();
  rSoru = Math.random;
  Object.assign(O, { asamaNo: asamaNo(), puan: 0, sucuk: 0, dogru: 0, seri: 0, kat: 0, ucus: 0, turbo: 0, enerji: 0, koruma: 0, gorulen: [], sorulan: new Map(), soru: null, kapi: null, mesafe: 0, sure: 0, arac: "yaya" });
  durum = "gez"; haritaKur("meydan");
  yol.visible = false; manzara.forEach(m => m.visible = false); daglar.forEach(m => m.visible = true); meydanAlani.visible = true;
  surucuKur("yaya"); oyuncu.position.set(0, 0, 6); hedefNokta = null;
  kutular.forEach(k => meydanAlani.remove(k)); kutular = []; for (let i = 0; i < 6; i++) kutuKoy();
  $("menu").hidden = true; $("ust").hidden = false; $("cik").hidden = false;
  duyur(M("Yürümek için yere, soru için kutuya dokun!", "Tap to walk, tap a box!"), "#0f766e");
}
function gezBitir() {
  durum = "menu"; kaydet(); temizle(); meydanAlani.visible = false; yol.visible = true; manzara.forEach(m => m.visible = true);
  $("ust").hidden = true; $("cik").hidden = !!CFG.demo; oyuncu.position.set(0, 0, 0); haritaKur(haritaSec()); surucuKur(kayit.arac);
  menuCiz(`${M("Meydan turu", "Square walk")}: ✅ ${O.dogru}/${O.sorulan.size} · 🌭 ${O.sucuk}`);
}
addEventListener("pointerup", e => {
  if (durum !== "gez" || O.soru || e.target.tagName !== "CANVAS") return;
  isinci.setFromCamera(new T.Vector2(e.clientX / innerWidth * 2 - 1, -e.clientY / innerHeight * 2 + 1), camera);
  const vurulan = kutular.find(k => isinci.ray.distanceSqToPoint(k.position) < 1.2);
  const p = vurulan ? vurulan.position : isinci.ray.intersectPlane(yerDuzlemi, new T.Vector3());
  if (p) hedefNokta = new T.Vector3(Math.max(-15, Math.min(15, p.x)), 0, Math.max(-16, Math.min(10, p.z)));
});
function yuru(nesne, hedef, hiz, dt) {
  const dx = hedef.x - nesne.position.x, dz = hedef.z - nesne.position.z, uzak = Math.hypot(dx, dz);
  if (uzak < .15) return false;
  const a = Math.min(uzak, hiz * dt);
  nesne.position.x += dx / uzak * a; nesne.position.z += dz / uzak * a; nesne.rotation.y = Math.atan2(-dx, -dz);
  return true;
}
function gezGuncelle(dt) {
  const t = performance.now();
  for (const i of insanlar) { if (!yuru(i.model.kok, i.hedef, i.hiz, dt)) i.hedef = serbest(); i.adim += dt * i.hiz * 4.5; i.model.canlandir(i.adim, false); }
  for (const k of kutular) { k.rotation.y += dt * 1.5; k.position.y = .9 + Math.sin(t / 300 + k.position.x) * .15; }
  if (O.soru) { soruIlerle(dt); return; }
  if (hedefNokta && yuru(oyuncu, hedefNokta, 7, dt)) { adim += dt * 13; surucu.canlandir(adim, false); } else { hedefNokta = null; surucu.canlandir(0, false); }
  const k = kutular.find(k => Math.hypot(k.position.x - oyuncu.position.x, k.position.z - oyuncu.position.z) < 1.4);
  if (k) {
    meydanAlani.remove(k); kutular = kutular.filter(x => x !== k); hedefNokta = null; kutuKoy();
    const once = O.dogru; soruSor(); const cevap = O.soru;
    cevap.odul = () => {
      if (O.dogru === once) return;
      O.sucuk += 5; kayit.gez++; kaydet();
      if (kayit.gez % 5 === 0) { duyur(M(`⬆️ Gezgin seviyesi ${kayit.gez / 5 + 1}! 🎁 +25 sucuk`, `⬆️ Explorer level ${kayit.gez / 5 + 1}!`), "#15803d"); O.sucuk += 25; konfeti(); }
    };
  }
}

addEventListener("pointerdown", () => { if (durum === "kosu" && O.giris > 0 && O.giris < O.girisSure - .5) O.giris = .001; });

function hareket(h) {
  if (durum !== "kosu" || O.soru) return;
  // yerdeyken tramvayın/binanın yanına çarpılmaz: şerit değişimi engellenir
  const gecis = s => { if (!(O.ucus > 0) && zeminY(s) > y + .8) { bip(160, .1); return serit; } return s; };
  if (h === "sol" && serit > -1) serit = gecis(serit - 1);
  if (h === "sag" && serit < 1) serit = gecis(serit + 1);
  if (O.ucus > 0) {
    if (h === "yukari" && O.kat_ < 2) { O.kat_++; bip(520, .1); }
    if (h === "asagi" && O.kat_ > 0) { O.kat_--; bip(300, .1); }
    return;
  }
  if (h === "yukari" && y <= O.zemin + .05) { vy = 11.5; egilme = 0; bip(440, .12); }
  if (h === "asagi") { egilme = .7; if (y > O.zemin + .05) vy = -16; bip(220, .1); }
}
addEventListener("keydown", e => {
  const h = { ArrowLeft: "sol", ArrowRight: "sag", ArrowUp: "yukari", ArrowDown: "asagi", " ": "yukari", a: "sol", d: "sag", w: "yukari", s: "asagi" }[e.key];
  if (e.target.tagName === "INPUT") return;
  if (h && durum === "kosu") { e.preventDefault(); if (!e.repeat) hareket(h); }
});
let bx = null, by = 0;
addEventListener("pointerdown", e => { if (e.target.tagName !== "CANVAS") return; bx = e.clientX; by = e.clientY; });
addEventListener("pointermove", e => {
  if (bx === null) return;
  const dx = e.clientX - bx, dy = e.clientY - by;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 30) return;
  hareket(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "sag" : "sol") : (dy > 0 ? "asagi" : "yukari"));
  bx = null;
});
addEventListener("pointerup", () => bx = null);
addEventListener("pointercancel", () => bx = null);

// ---- yarış: rakipler hayalet olarak yolda görünür
const hayaletler = new Map();
let rakipVeri = [];
window.kosuRakipler = liste => {
  rakipVeri = liste;
  for (const r of liste) {
    let h = hayaletler.get(r.id);
    if (!h || h.arac !== r.veh) {
      if (h) scene.remove(h.g);
      const model = surucuYap("kerem", ARACLAR[r.veh]?.id || "yaya", parseInt(r.color.slice(1), 16));
      const g = model.kok; g.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = .5; o.castShadow = false; o.frustumCulled = false; } });
      const ad = yaziLevha([r.name], 1.6, .42, r.color, "#ffffff"); ad.position.y = 3; g.add(ad);
      scene.add(g); h = { g, model, arac: r.veh, z: 0, serit: (hayaletler.size % 2) * 2 - 1 }; hayaletler.set(r.id, h);
    }
    h.z = Math.max(-90, Math.min(4, O.mesafe - r.dist || 0));
  }
};
function yarisGuncelle(dt) {
  for (const h of hayaletler.values()) {
    h.g.position.x += (h.serit * SERIT - h.g.position.x) * Math.min(1, dt * 3);
    h.g.position.z += (h.z - h.g.position.z) * Math.min(1, dt * 3);
    h.g.visible = h.g.position.z < 2.5; h.model.canlandir(adim, false);
  }
  const hepsi = [{ name: kayit.isim || M("Sen", "You"), score: puan(), color: YARIS.color, ben: true }, ...rakipVeri].sort((a, b) => b.score - a.score);
  $("rakipler").textContent = hepsi.slice(0, 6).map((r, i) => `${i + 1}. ${r.ben ? "▶ " : ""}${r.name}  ${r.score}`).join("\n");
  O.sBildir -= dt;
  if (O.sBildir <= 0) { O.sBildir = 1.5; gonder({ t: "tick", score: puan(), dist: Math.floor(O.mesafe), veh: ARACLAR.findIndex(a => a.id === O.arac), right: O.dogru }); }
}

function konfeti() {
  for (let i = 0; i < 70; i++) {
    const e = document.createElement("i");
    e.style.cssText = `position:fixed;z-index:5;pointer-events:none;width:9px;height:14px;top:-20px;left:${Math.random() * 100}%;background:hsl(${Math.random() * 360} 90% 55%)`;
    document.body.append(e);
    e.animate([{ transform: "none" }, { transform: `translate(${Math.random() * 120 - 60}px,${innerHeight + 40}px) rotate(${Math.random() * 900}deg)` }], { duration: 1600 + Math.random() * 1400, delay: Math.random() * 400 }).onfinish = () => e.remove();
  }
}
function bitisKapisi() {
  const g = new T.Group();
  for (const x of [-3.7, 3.7]) silindir(g, .16, .2, 5, 0xd62828, x, 2.5, 0);
  const t = tabela(M("🏁 BİTİŞ 🏁", "🏁 FINISH 🏁"), 7.4, 1.3, "#111827"); t.position.y = 4.6; g.add(t);
  if (fetihte()) torenKur(g);
  nesne(g, "bitis", 0, 0, -(bolumBoyu(O.bolum) - O.mesafe), {});
}

function soruIlerle(dt) {
  const q = O.soru;
  if (q.bitti) {
    q.bitti -= dt;
    if (q.bitti <= 0) { O.soru = null; $("soru").hidden = true; $("soruSonuc").textContent = ""; O.koruma = durum === "kosu" ? 1.5 : 0; }
  } else {
    q.sure -= dt; $("sureCubuk").style.width = Math.max(0, q.sure / 8 * 100) + "%";
    if (q.sure <= 0) soruBitir(false);
  }
}

// açılış: gece, kuş bakışı; kamera konvoyun üstünden oyuncunun arkasına süzülür
const GIRIS = 5;
function geceAyari(g) {                          // g: 1 gece, 0 şafak
  gunes.intensity = 2 - 1.6 * g; yari.intensity = 1.9 - 1.4 * g; kenar.intensity = 1.1;
  scene.background = gokyuzuFetih[g > .5 ? 1 : 0] ||= gokyuzu(...(g > .5 ? ["#050a1f", "#121d45", "#3a2f4f"] : HARITALAR.fetih.gok));
  scene.fog.color.set(g > .5 ? 0x161a33 : HARITALAR.fetih.sis);
}
const gokyuzuFetih = [];
function guncelle(dt) {
  if (O.giris > 0) {
    O.giris = Math.max(0, O.giris - dt);
    for (const m of manzara) { m.position.z += 5 * dt; if (m.position.z > 18 + (m.userData.pay || 0)) m.position.z -= DONGU; }
    if (!O.giris && fetihte()) geceAyari(0);
    return;
  }
  if (O.bekle > 0) {                           // 3-2-1 geri sayımı
    const once = Math.ceil(O.bekle / .8); O.bekle -= dt; const simdi = Math.ceil(O.bekle / .8);
    if (simdi !== once) { bip(simdi > 0 ? 500 : 1000, .15); duyur(simdi > 0 ? String(simdi) : M("BAŞLA!", "GO!"), "#b91c1c"); }
    return;
  }
  if (O.bitiyor > 0) { if ((O.bitiyor -= dt) <= 0) bitir(true); return; }   // son kaza görünsün
  O.sure += dt;
  if (YARIS && O.sure >= YARIS.seconds) { bitir(false); return; }
  if (O.soru) {
    soruIlerle(dt);
    if (YARIS) yarisGuncelle(dt);
    return;
  }
  const arac = ARACLAR.find(a => a.id === O.arac);
  O.sersem = Math.max(0, O.sersem - dt); O.koruma = Math.max(0, O.koruma - dt);
  O.turbo = Math.max(0, O.turbo - dt);
  hiz = surusHizi(Math.min(34, (YARIS ? 17 + O.sure * .12 : 15 + O.asamaNo * 1.6 + O.sure * .12) * arac.hiz) * (O.sersem ? .55 : 1) * (O.turbo > 0 ? 1.7 : 1), dt);
  const d = hiz * dt;
  O.mesafe += d; adim += d * .9; O.kat = Math.max(0, O.kat - dt); O.miknatis = Math.max(0, O.miknatis - dt);
  O.puan += d * (O.kat > 0 ? 3 : 1);
  // virajlar ve yokuşlar
  O.sViraj -= dt;
  if (O.sViraj <= 0) {
    O.sViraj = 4 + rParkur() * 4;
    const guc = Math.min(1, .55 + O.asamaNo * .12);
    O.viraj = sec([-1, -.6, 0, .6, 1], rParkur) * .0022 * guc; O.yokus = sec([-1, 0, 0, .5], rParkur) * .0009;
    if (haritaAd === "londra") O.viraj = O.yokus = 0;          // dümdüz cadde
    if (islak.visible) O.yokus = 0;                            // yansıma düz zemin ister
  }
  VIRAJ.value.x += (O.viraj - VIRAJ.value.x) * Math.min(1, dt * .9);
  VIRAJ.value.y += (O.yokus - VIRAJ.value.y) * Math.min(1, dt * .7);

  for (const c of cizgiler) c.position.z = (c.position.z + d) % 4.5;
  for (const m of manzara) { m.position.z += d; if (m.position.z > 18 + (m.userData.pay || 0)) m.position.z -= DONGU; }
  if (bolumModu()) {
    if (!O.bitis && bolumBoyu(O.bolum) - O.mesafe <= UZAK) { O.bitis = true; bitisKapisi(); }
    if (O.mesafe >= bolumBoyu(O.bolum)) { bitir(false, true); return; }
  }
  const bitiseYakin = bolumModu() && bolumBoyu(O.bolum) - O.mesafe < UZAK;
  if (O.mesafe >= O.sonraki && !O.kapi && O.sKapi > 0 && !bitiseYakin) dalga();
  if (O.ucus > 0 && (O.ucus -= dt) <= 0) {       // iniş: önündeki engeller temizlenir
    O.ucus = 0; surucuKur(); O.koruma = 2.5;
    sucuklar = sucuklar.filter(m => m.position.y < 2 || (scene.remove(m), false));
  }

  O.sKart -= dt; O.sKutu -= dt; O.sKapi -= dt;
  if (O.sKart <= 0 && !O.kapi) {
    O.sKart = 5.5;
    const w = yeniKelime(), b = document.createElement("b"), s = document.createElement("span");
    b.textContent = `${w[2]} ${w[0]}`; s.textContent = w[1]; $("kart").replaceChildren(b, s); $("kart").hidden = false; soyle(w[0]);
    rSoru();                                  // yarışta rastgele sırası değişmesin
    if (!(O.ucus > 0)) nesne(yolUstuTabela(w), "tabela", 0, 0, -70, {});
  }
  if (O.sKutu <= 0 && !O.kapi && O.sKapi > 0 && !bitiseYakin) {
    O.sKutu = 8 + rSoru() * 3;
    nesne(kutuYap(), "kutu", ((rSoru() * 3 | 0) - 1) * SERIT, 3.1, -55, {});
    duyur(M("🎁 Sürpriz kutu geliyor: zıpla!", "🎁 Surprise box: jump!"), "#b45309");
  }
  // kapı zamanı gelince yeni engel üretilmez; yoldakiler geçilince kapı açılır (hiçbir engel silinmez)
  if (O.sKapi <= 0 && !O.kapi && !bitiseYakin && yolAcik()) { O.sKapi = bolumModu() ? 11 : 18; kapiAc(); }

  if (O.ucus > 0) { y += (KATLAR[O.kat_] - y) * Math.min(1, dt * 4); vy = 0; }
  else {
    O.zemin = zeminY(serit);
    if (O.zemin > y + .8) O.zemin = 0;              // altından geçilemeyen durum: yerde kal
    vy -= 32 * dt; y = Math.max(O.zemin, y + vy * dt); if (y === O.zemin) vy = Math.max(vy, 0);
  }
  egilme = Math.max(0, egilme - dt);
  oyuncu.position.x += (serit * SERIT + cekis() - oyuncu.position.x) * Math.min(1, dt * yolTutusu());

  for (const n of nesneler) {
    n.position.z += d;
    const u = n.userData;
    if (u.tur === "kutu") {
      n.rotation.y = Math.sin(performance.now() / 300) * .35;
      n.position.y = O.ucus > 0 ? KATLAR[1] + .6 : 3.1;
      if (!u.bitti && Math.abs(n.position.z) < 1.2 && Math.abs(oyuncu.position.x - n.position.x) < 1.1 && (O.ucus > 0 ? Math.abs(y - KATLAR[1]) < 1.2 : y > .5)) { u.bitti = true; n.visible = false; kutuAc(); }
    } else if (u.tur === "kapi" && O.kapi && n.position.z < 0) {
      n.position.y = O.ucus > 0 ? y + 1.6 : 3.2;
    } else if (u.tur === "kapi" && O.kapi) {
      const q = O.kapi, dogru = q.secenekler[serit + 1] === q.w; O.kapi = null; $("kapiSoru").hidden = true;
      O.sKart = 3;
      duyur(`${dogru ? "✅" : "❌"} ${q.w[0]} = ${q.w[1]}`, dogru ? "#15803d" : "#b91c1c");
      cevapla(q.w, dogru);
    }
  }
  nesneler = nesneler.filter(n => n.position.z < 9 || (sil(n), false));

  for (const p of platformlar) p.position.z += d;
  platformlar = platformlar.filter(p => p.position.z < RAMPA + p.userData.boy + 12 || (scene.remove(p), false));
  for (const e of engeller) {
    const u = e.userData;
    e.position.z += d + u.gelen * dt;
    const temas = Math.abs(e.position.z) < (u.tip === "kac" ? 1.2 : .6) && Math.abs(oyuncu.position.x - u.serit * SERIT) < 1.3;
    if (u.savrul) { e.position.y += 14 * dt; e.position.x += u.savrul * 12 * dt; e.rotation.z -= u.savrul * 7 * dt; continue; }
    if (!temas || u.gecti) continue;
    if (u.tip === "hava") { if (!(O.ucus > 0) || Math.abs(y - KATLAR[u.kat]) > 1.1) continue; }
    else if (O.ucus > 0 || y > 2.2 || (u.tip === "atla" && y > .85) || (u.tip === "egil" && egilme > 0 && y < .4)) continue;
    const savur = () => u.savrul = u.serit || (serit > 0 ? 1 : -1);
    if (O.koruma > 0) continue;                                  // kısa koruma: karakter yanıp söner
    u.gecti = true;
    if (!(O.turbo > 0) && !O.kalkan) carpisma(e);
    if (O.turbo > 0) { savur(); O.puan += 50; bip(200, .1); }    // turboda engeller savrulur
    else if (O.kalkan) { O.kalkan = 0; savur(); duyur(M("🛡️ Kalkan seni korudu!", "🛡️ Shield saved you!"), "#7c3aed"); }
    else if (YARIS) { O.sersem = 1.5; O.puan = Math.max(0, O.puan - 150); O.seri = 0; savur(); bip(110, .4); duyur("💥 -150", "#b91c1c"); }
    else if (--O.can <= 0) { savur(); sarsinti(); bip(110, .6); O.bitiyor = 1.2; duyur(M("💥 Kaza yaptın!", "💥 Crash!"), "#b91c1c"); return; }
    else {                                                    // kaza: bir hak gider, kısa koruma
      savur(); O.koruma = 2.5; O.seri = 0; sarsinti(); bip(110, .4);
      duyur(M(`💥 Kaza yaptın! ${O.can} hakkın kaldı`, `💥 Crash! ${O.can} ${O.can > 1 ? "lives" : "life"} left`), "#b91c1c");
    }
  }
  for (const m of sucuklar) {
    m.position.z += d; m.rotation.y += dt * 4;
    if (O.miknatis > 0 && m.position.z > -18) m.position.x += (oyuncu.position.x - m.position.x) * Math.min(1, dt * 8);
    if (m.visible && Math.abs(m.position.z) < 1 && Math.abs(oyuncu.position.x - m.position.x) < 1 && Math.abs(y + 1 - m.position.y) < 1.6) { m.visible = false; O.sucuk++; turboDoldur(4); bip(880); }
  }
  const at = n => n.position.z < 10 || (scene.remove(n), false);
  engeller = engeller.filter(at); sucuklar = sucuklar.filter(at);
  if (YARIS) yarisGuncelle(dt);
}

function hudYaz() {
  if (durum === "gez") {
    $("skor").textContent = "✅ " + O.dogru; $("manti").textContent = "🌭 " + O.sucuk; $("turbo").hidden = true;
    $("asama").textContent = `${M("Meydanda gez", "Square")} · ${M("Seviye", "Level")} ${Math.floor(kayit.gez / 5) + 1} · ${asamalar()[O.asamaNo].label}`;
    $("seviyeCubuk").firstChild.style.width = (kayit.gez % 5) * 20 + "%"; $("rozet").textContent = ""; $("odul").textContent = sonrakiOdul(); return;
  }
  if (durum !== "kosu") { $("skor").textContent = "🏆 " + kayit.rekor; $("manti").textContent = "✅ " + kayit.toplam; return; }
  $("skor").textContent = puan(); $("manti").textContent = "🌭 " + O.sucuk;
  const a = asamalar()[O.asamaNo];
  $("asama").textContent = bolumModu() ? `${M("Bölüm", "Level")} ${O.bolum} · ${a.label} · ✅ ${O.dogru}/${hedefDogru(O.bolum)}` : YARIS ? `⏱ ${Math.max(0, Math.ceil(YARIS.seconds - O.sure))} · ${a.label}` : `${a.label} · ${HARITALAR[haritaAd].ad}`;
  $("seviyeCubuk").firstChild.style.width = (bolumModu() ? Math.min(1, O.mesafe / bolumBoyu(O.bolum)) : YARIS ? O.sure / YARIS.seconds : kayit.asamaDogru / ASAMA_HEDEF) * 100 + "%";
  const tb = $("turbo"); tb.hidden = false;
  tb.style.setProperty("--dolu", (O.turbo > 0 ? O.turbo / TURBO_SURE * 100 : O.enerji) + "%");
  tb.classList.toggle("hazir", O.enerji >= 100);
  $("can").textContent = YARIS ? "" : "❤️".repeat(Math.max(0, O.can)) + "🖤".repeat(CAN - Math.max(0, O.can));
  $("odul").textContent = YARIS ? "" : sonrakiOdul();
  $("rozet").textContent = [O.kat > 0 && `✖️3 ${Math.ceil(O.kat)}`, O.miknatis > 0 && `🧲 ${Math.ceil(O.miknatis)}`, O.kalkan && "🛡️", O.seri > 1 && `🔥${O.seri}`].filter(Boolean).join("  ");
}

// ---- menü
let sekme = "oyna";
const dugme = (metin, secili, tikla, kilitli) => {
  const b = document.createElement("button"); b.className = "cip" + (secili ? " sec" : "") + (kilitli ? " kilit" : ""); b.textContent = metin; b.onclick = tikla; return b;
};
const serit_ = cocuklar => { const d = document.createElement("div"); d.className = "serit"; d.append(...cocuklar); return d; };
const yazi = metin => { const d = document.createElement("div"); d.className = "satir"; d.textContent = metin; return d; };
function menuCiz(sonuc) {
  $("menu").hidden = false;
  $("baslik").textContent = HARITALAR[haritaAd].ad;
  if (sonuc !== undefined) {
    $("sonuc").textContent = sonuc;
    $("ozet").replaceChildren(...(O.gorulen || []).slice(-10).map(w => {
      const li = document.createElement("li"); li.textContent = `${O.sorulan.has(w) ? (O.sorulan.get(w) ? "✅" : "❌") : "•"} ${w[0]} = ${w[1]}`; li.onclick = () => soyle(w[0]); return li;
    }));
  }
  $("basla").textContent = kayit.mod === "gez" ? M("🚶 GEZMEYE BAŞLA", "🚶 START WALKING") : bolumModu() ? `${M("BÖLÜM", "LEVEL")} ${seciliBolum()} ▶` : $("sonuc").textContent ? M("TEKRAR KOŞ", "RUN AGAIN") : M("KOŞ!", "RUN!");
  $("sekmeler").replaceChildren(...[["oyna", M("Yol", "Road")], ["karakter", M("Karakter", "Runner")], ["garaj", M("Garaj", "Garage")]].map(([id, ad]) => dugme(ad, sekme === id, () => { sekme = id; menuCiz(); })));
  const ic = [];
  if (sekme === "oyna") {
    ic.push(yazi(sonrakiOdul()));
    ic.push(serit_([["bolum", M("🗺️ Bölümler", "🗺️ Levels")], ["sonsuz", M("♾️ Sonsuz", "♾️ Endless")], ["gez", M("🚶 Gez", "🚶 Walk")]].map(([id, ad]) => dugme(ad, kayit.mod === id, () => { kayit.mod = id; yenile(); }))));
    const izgara = document.createElement("div"); izgara.id = "secimler";
    if (kayit.mod !== "gez") {
      izgara.append(
        acilir(M("📍 Mekan", "📍 Place"), [["oto", M("Otomatik", "Auto")], ...HARITA_SIRA.map(id => [id, HARITALAR[id].kisa])], kayit.harita, v => kayit.harita = v),
        acilir(M("🌦️ Hava", "🌦️ Weather"), [["oto", M("Otomatik", "Auto")], ["gunbatimi", M("Gün batımı", "Sunset")], ["yagmur", M("Yağmurlu", "Rain")], ["kar", M("Karlı", "Snow")]], kayit.hava, v => { kayit.hava = HAVA = v; haritaAd = ""; }),
        acilir(M("⚙️ Grafik", "⚙️ Graphics"), [["oto", M("Akıcı (önerilen)", "Smooth")], ["guzel", M("En güzel", "Best looking")]], kayit.grafik, v => { kayit.grafik = v; grafikUygula(); haritaAd = ""; }),
        acilir(M("🕹️ Vites", "🕹️ Gears"), [["oto", M("Otomatik", "Automatic")], ["elle", M("Manuel", "Manual")]], kayit.vites, v => kayit.vites = v),
        acilir(M("🚗 Araç", "🚗 Ride"), ARACLAR.map(a => [a.id, `${a.emoji} ${M(a.ad, a.en)}${kayit.toplam < a.gerek ? ` 🔒${a.gerek}` : ""}`, kayit.toplam < a.gerek]), kayit.arac, v => kayit.arac = v));
    }
    if (Object.keys(CFG.paths).length > 1) izgara.append(acilir(M("🎓 Yol", "🎓 Path"), [["seviye", "A1 → IELTS"], ["sinif", M("Sınıflar", "School years")]], kayit.yol, v => { kayit.yol = v; kayit.asamaDogru = 0; }));
    izgara.append(acilir(M("📚 Seviye", "📚 Level"), asamalar().map((a, i) => [i, (a.locked ? "🔒 " : "") + a.label]), asamaNo(), v => {
      const i = +v;
      if (asamalar()[i].locked) return gonder({ t: "buy" });
      if (kayit.mod === "bolum") kayit.secili[kayit.yol] = i * BOLUM + 1; else { kayit.asama[kayit.yol] = i; kayit.asamaDogru = 0; }
    }));
    const diller = CFG.demo ? [["en", "English"], ["de", "Deutsch"]] : CFG.targets || [];
    if (diller.length > 1) izgara.append(acilir(M("🌍 Dil", "🌍 Language"), diller, CFG.to, id => {
      if (!CFG.demo) return gonder({ t: "lang", lang: id });
      try { localStorage.setItem("kosu-dil", JSON.stringify(id)); } catch {}
      location.reload();
    }));
    ic.push(izgara);
    if (kayit.mod === "bolum") ic.push(...bolumHaritasi());
  } else if (sekme === "karakter") {
    ic.push(serit_(KARAKTERLER.map(k => dugme(M(k.ad, k.en || k.ad), kayit.karakter === k.id, () => { kayit.karakter = k.id; yenile(); }))));
    ic.push(yazi(M("Kıyafet rengi", "Outfit colour")), renkSecici(kayit.kiyafet, i => kayit.kiyafet = i));
  } else {
    ic.push(yazi(sonrakiOdul()), serit_(ARACLAR.map(a => {
      const kilit = kayit.toplam < a.gerek;
      return dugme(`${a.emoji} ${M(a.ad, a.en)}${kilit ? ` 🔒${a.gerek}` : ""}`, kayit.arac === a.id, () => { if (!kilit) { kayit.arac = a.id; yenile(); } }, kilit);
    })), yazi(M(`Doğru bildiğin kelime: ${kayit.toplam}. Kilitli araçlar bu sayıya ulaşınca açılır.`, `Words you got right: ${kayit.toplam}. Rides unlock at these counts.`)), renkSecici(kayit.renk, i => kayit.renk = i));
  }
  $("icerik").replaceChildren(...ic);
}
// açılır liste ve renk noktaları
function acilir(baslik, secenekler, deger, degisti) {
  const l = document.createElement("label"), s = document.createElement("select");
  l.append(baslik, s);
  for (const [v, ad, kapali] of secenekler) { const o = new Option(ad, v); o.disabled = !!kapali; s.add(o); }
  s.value = deger; s.onchange = () => { degisti(s.value); yenile(); };
  return l;
}
function renkSecici(secili, sec) {
  return serit_(RENKLER.map((r, i) => {
    const b = dugme("", false, () => { sec(i); yenile(); }); b.className = "nokta" + (secili === i ? " sec" : ""); b.style.background = "#" + r.toString(16).padStart(6, "0"); return b;
  }));
}
// seçili kelime seviyesinin 5 bölümü
function bolumHaritasi() {
  const sec = seciliBolum(), asama = bolumAsama(sec);
  const harita = document.createElement("div"); harita.id = "bolumler";
  for (let i = 1; i <= BOLUM; i++) {
    const n = asama * BOLUM + i, b = document.createElement("button");
    b.className = "bolum" + (n === sec ? " sec" : ""); b.disabled = !bolumAcik(n);
    b.innerHTML = `<b>${bolumAcik(n) ? n : "🔒"}</b><small>${"★".repeat(yildiz(n))}${"☆".repeat(3 - yildiz(n))}</small>`;
    b.onclick = () => { kayit.secili[kayit.yol] = n; yenile(); };
    harita.append(b);
  }
  return [harita, yazi(M(`Bölüm ${sec}: ${bolumBoyu(sec)} m koş, ⭐⭐ için ${hedefDogru(sec)} doğru, ⭐⭐⭐ için hatasız.`, `Level ${sec}: run ${bolumBoyu(sec)} m. 2★: ${hedefDogru(sec)} correct. 3★: no mistakes.`))];
}
function yenile() { haritaKur(haritaSec()); O.arac = null; surucuKur(kayit.arac); kaydet(); menuCiz(); }

$("basla").onclick = () => kayit.mod === "gez" ? gezBasla() : basla();
$("turbo").onpointerdown = e => { e.preventDefault(); turboBas(); };
addEventListener("keydown", e => { if (e.key === "t" && durum === "kosu") turboBas(); });
$("isim").value = kayit.isim || CFG.name || "";
$("isim").placeholder = M("Adını yaz", "Your name");
$("isim").oninput = () => { kayit.isim = $("isim").value.slice(0, 14); kaydet(); };
$("cik").onclick = () => durum === "gez" ? gezBitir() : YARIS || durum === "menu" ? gonder({ t: "exit" }) : bitir(false);
$("cik").hidden = !!CFG.demo;
$("yarisBtn").hidden = false;
$("yarisBtn").textContent = M("⚔️ Arkadaşınla yarış", "⚔️ Race a friend");
$("yarisBtn").onclick = () => CFG.demo ? duyur(M("Arkadaşla yarış Kelime Pop uygulamasında: oda kur, kodu gönder.", "Racing is in the Word Pop app."), "#7c3aed") : gonder({ t: "race" });

HAVA = YARIS ? "oto" : kayit.hava || "oto";
grafikUygula();
haritaKur(haritaSec());
surucuKur(kayit.arac);
menuCiz("");
if (YARIS) { $("menu").hidden = true; basla(); }

let once = 0;
renderer.setAnimationLoop(t => {
  const dt = Math.min((t - once) / 1000, .05); once = t;
  if (durum === "kosu") guncelle(dt);
  else if (durum === "gez") gezGuncelle(dt);
  selaleDoku.offset.y = t / 900 % 1;
  fetihCanlandir(t, dt);
  const ucan = durum === "kosu" && O.ucus > 0;
  rotaCanlandir(t, dt, ucan && O.arac === "jet", durum === "kosu" && O.turbo > 0, oyuncu.position);
  yol.visible = durum !== "gez" && !(ucan && haritaAd === "rota");
  atmosferCanlandir(t, dt, durum === "kosu" ? nesneler.find(n => n.userData.tur === "bitis")?.position : null);
  if (durum !== "menu") kaliteAyarla(dt);
  const kosuyor = durum === "kosu" && !O.soru && !(O.bekle > 0);
  oyuncu.position.y = y + (kosuyor && y === 0 && egilme === 0 && O.arac === "yaya" ? Math.abs(Math.cos(adim)) * .08 : 0);
  oyuncu.scale.y = egilme > 0 ? .55 : 1;
  oyuncu.rotation.z = durum === "kosu" ? (serit * SERIT - oyuncu.position.x) * -.07 : 0;
  oyuncu.visible = !(durum === "kosu" && O.koruma > 0 && Math.floor(t / 90) % 2);
  golge.position.z = durum === "gez" ? oyuncu.position.z : 0;
  golge.position.x = oyuncu.position.x; golge.position.y = (durum === "kosu" ? O.zemin || 0 : 0) + .05;
  const turbo = durum === "kosu" && O.turbo > 0;
  alevler.forEach((a, i) => { a.visible = turbo; a.position.x = oyuncu.position.x + (i % 2 ? .28 : -.28); a.position.y = y + .5; a.scale.y = .7 + Math.random() * .6; });
  const fov = (camera.aspect < .7 ? 70 : 60) + (turbo ? 12 : 0);
  if (Math.abs(camera.fov - fov) > .2) { camera.fov += (fov - camera.fov) * .12; camera.updateProjectionMatrix(); }
  if (durum === "kosu") {
    if (kosuyor) surucu.canlandir(adim, y > 0);
    oyuncu.rotation.y = 0;
    const uzak = O.arac === "yaya" ? 0 : ["otobus", "vapur", "helikopter", "ucak", "jet"].includes(O.arac) || O.ucus > 0 ? 2.6 : .8;
    camera.position.set(oyuncu.position.x * .45, 4.4 + uzak * .45 + y * .65, 7 + uzak);
    const bak = vek(camera.position.x, 1.7 + y * .55, -8);
    if (O.giris > 0) {
      const a = (O.giris / O.girisSure) ** 1.5;
      camera.position.lerp(vek(Math.sin(O.giris) * 7, fetihte() ? 34 : 20, 24), a); bak.lerp(vek(0, 0, -55), a);
    } else { camera.position.x += Math.sin(t / 2300) * .25; camera.position.y += Math.sin(t / 1700) * .15; }   // kamera hiç durmaz
    camera.lookAt(bak);
  } else if (durum === "gez") {
    camera.position.set(oyuncu.position.x, 8.5, oyuncu.position.z + 10.5); camera.lookAt(oyuncu.position.x, 1.2, oyuncu.position.z - 2);
  } else {                                 // menüde seçilen karakter/araç önden döner
    oyuncu.position.x = 0; oyuncu.rotation.y = Math.PI + Math.sin(t / 1400) * .9;
    camera.position.set(0, 2.3, 7.2); camera.lookAt(0, -1.05, 0);
  }
  hudYaz();
  londraCanlandir(t, dt, hiz, kosuyor);
  panoCanlandir();
  gercekCanlandir(t, dt);
  canliCanlandir(t, dt);
  miniHarita(durum === "kosu" && !(O.ucus > 0));
  yansimaCiz();
  if (islak.visible) { VIRAJ.value.y = 0; if (haritaAd === "londra") VIRAJ.value.x = 0; aynaCiz(); }
  renderer.render(scene, camera);
});
