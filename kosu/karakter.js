// Karakterler ve araçlar (hepsi özgün çizim; gerçek marka yok).
"use strict";
const standart = {};
const boya = (renk, puruz = .75, metal = 0) => standart[`${renk},${puruz},${metal}`] ||= new T.MeshStandardMaterial({ color: renk, roughness: puruz, metalness: metal });

const KARAKTERLER = [
  { id: "kerem", ad: "Kerem", ten: 0xd9a07a, ust: 0x1d6a86, alt: 0x2f4468, sac: 0x33221a, tip: "kisa", aksan: 0xd62828 },
  { id: "elif", ad: "Elif", ten: 0xe8b592, ust: 0xc2375f, alt: 0x27303f, sac: 0x5a3018, tip: "atkuyrugu", aksan: 0xffd166 },
  { id: "zeynep", ad: "Zeynep", ten: 0xe0aa84, ust: 0x6d4a8c, alt: 0x3b3b4f, sac: 0x0f766e, tip: "esarp", aksan: 0xf4f1de },
  { id: "mert", ad: "Mert", ten: 0xb97a52, ust: 0x222222, alt: 0x8a7a5c, sac: 0x141010, tip: "kasket", aksan: 0xf59e0b },
  { id: "defne", ad: "Defne", ten: 0xf0c4a4, ust: 0x2e8b57, alt: 0x4a5a80, sac: 0xc9862f, tip: "uzun", aksan: 0x2563eb },
  { id: "haci", ad: "Hacı Dayı", en: "Uncle Haci", ten: 0xcf9470, ust: 0x6b5138, alt: 0x3a3f45, sac: 0xb9b9b9, tip: "dayi", aksan: 0x374151 },
  { id: "polis", ad: "Atlı Polis", en: "Mounted police", ten: 0xd9a07a, ust: 0x14213d, alt: 0x10182b, sac: 0x33221a, tip: "kisa", aksan: 0x14213d, polis: true },
];

function insanYap(k) {
  const govde = new T.Group();
  const ten = boya(k.ten, .6), ust = boya(k.ust), alt = boya(k.alt, .85), sac = boya(k.sac, .55), aksan = boya(k.aksan);
  // gövde: döndürülmüş profil (omuz geniş, bel dar)
  const profil = [[0, 0], [.25, .02], [.22, .18], [.25, .38], [.33, .56], [.36, .68], [.32, .76], [.2, .82], [.09, .85], [0, .86]].map(([x, y]) => new T.Vector2(x, y));
  parca(govde, geo("torso", () => new T.LatheGeometry(profil, 28)), ust, 0, 1.02, 0).scale.z = .66;
  kapsul(govde, .23, .12, alt, 0, 1.02, 0).scale.set(1.15, .75, .8);
  silindir(govde, .085, .1, .18, ten, 0, 1.92, 0);
  silindir(govde, .26, .27, .07, boya(0x1b1b1b, .4), 0, 1.08, 0, 24).scale.z = .68;
  const bas = new T.Group(); bas.position.y = 2.18; bas.scale.setScalar(.98); govde.add(bas);
  kure(bas, .17, ten, 0, -.085, -.045).scale.set(1.05, .85, 1.05);       // çene
  kure(bas, .24, ten, 0, 0, 0).scale.set(.98, 1.08, .96);
  const iris = boya(k.goz || 0x3b2414, .15), isik = new T.MeshBasicMaterial({ color: 0xffffff });
  const gozler = new T.Group(), kaslar = new T.Group(); gozler.position.y = .018; bas.add(gozler, kaslar);
  for (const x of [-.087, .087]) {                                        // büyük, parlak, kırpışan gözler
    kure(gozler, .048, boya(0xf8f5ee, .2), x, 0, -.198).scale.set(1.08, 1, .65);
    kure(gozler, .028, iris, x * .96, -.002, -.222).scale.z = .6;
    kure(gozler, .014, boya(0x0b0b0b, .1), x * .95, -.002, -.237).scale.z = .5;
    kure(gozler, .008, isik, x * .95 + .01, .012, -.242);
    kapsul(kaslar, .014, .075, sac, x * 1.05, .105, -.218).rotation.z = Math.PI / 2 + (x < 0 ? .14 : -.14);
    kure(bas, .035, boya(0xe58f7c, .8), x * 1.75, -.07, -.185).scale.set(1, .6, .4);   // yanak
  }
  kure(bas, .033, ten, 0, -.052, -.232);
  parca(bas, geo("gulus", () => new T.TorusGeometry(.068, .014, 8, 20, Math.PI)), boya(0xa8322d, .4), 0, -.092, -.222).rotation.z = Math.PI;
  kutu(bas, .09, .022, .012, boya(0xffffff, .3), 0, -.106, -.224);                          // dişler
  for (const x of [-.225, .225]) kure(bas, .048, ten, x, -.01, 0);
  const tepe = (r, renk, y = .045, z = .025) => parca(bas, geo(`tepe${r}`, () => new T.SphereGeometry(r, 24, 16, 0, Math.PI * 2, 0, Math.PI * .5)), renk, 0, y, z);
  const ense = (r, renk, y, z) => kure(bas, r, renk, 0, y, z);
  if (k.tip === "kisa") { tepe(.252, sac).rotation.x = .25; ense(.19, sac, .02, .09); for (let i = 0; i < 7; i++) kure(bas, .07, sac, -.15 + i * .05, .24 - Math.abs(i - 3) * .018, -.09); }
  const ucusan = [];
  const salkim = (ana, y, z) => { const p = new T.Group(); p.position.set(0, y, z); ana.add(p); ucusan.push(p); return p; };
  if (k.tip === "uzun") { tepe(.265, sac).rotation.x = .2; kapsul(salkim(bas, .02, .13), .2, .3, sac, 0, -.16, 0).scale.set(1.15, 1, .6); }
  if (k.tip === "atkuyrugu") { tepe(.258, sac).rotation.x = .3; kure(bas, .08, aksan, 0, .08, .25); kapsul(salkim(bas, .08, .26), .085, .36, sac, 0, -.24, .08).rotation.x = -.35; }
  if (k.tip === "esarp") { tepe(.272, sac, .03, .03).rotation.x = .22; ense(.235, sac, -.04, .08); parca(bas, geo("esarpUc", () => new T.ConeGeometry(.3, .5, 20)), sac, 0, -.33, .08).scale.z = .6; }
  if (k.tip === "kasket") { ense(.2, sac, 0, .08); tepe(.262, aksan, .08, .01); kutu(bas, .28, .035, .2, aksan, 0, .09, -.29); }
  if (k.tip === "dayi") { ense(.215, sac, -.03, .075); tepe(.255, aksan, .11, .02); kutu(bas, .3, .045, .17, aksan, 0, .115, -.26); kapsul(bas, .032, .11, sac, 0, -.09, -.228).rotation.z = Math.PI / 2; }
  // yaka, fermuar ve sırt çantası
  parca(govde, geo("yaka", () => new T.TorusGeometry(.13, .055, 10, 24)), aksan, 0, 1.84, 0).rotation.x = Math.PI / 2;
  kutu(govde, .022, .6, .02, boya(0xd9d9d9, .3, .8), 0, 1.45, -.225);
  kure(govde, .19, ust, 0, 1.76, .17).scale.set(1.25, .75, .7);            // kapüşon
  for (const x of [-.07, .07]) kapsul(govde, .012, .2, aksan, x, 1.65, -.232);  // bağcık
  if (!k.polis) {
  const canta = boya(0xc7772e);
  kapsul(govde, .17, .24, canta, 0, 1.44, .29).scale.set(1.2, 1, .65);
  kapsul(govde, .1, .08, canta, 0, 1.3, .39).scale.set(1.5, 1, .5);
  for (const x of [-.2, .2]) kutu(govde, .065, .55, .03, boya(0x7a4518), x, 1.55, .215);
  }
  const uzuv = (x, y, r1, r2, r3, u, a, renk, altRenk, ayak) => {
    const kok = new T.Group(); kok.position.set(x, y, 0); govde.add(kok);
    kure(kok, r1, renk, 0, 0, 0); silindir(kok, r1, r2, u, renk, 0, -u / 2, 0, 16); kure(kok, r2, renk, 0, -u, 0);
    const eklem = new T.Group(); eklem.position.y = -u; kok.add(eklem);
    silindir(eklem, r2, r3, a, altRenk, 0, -a / 2, 0, 16);
    if (ayak) {
      kapsul(eklem, .125, .2, boya(0xf6f6f6, .35), 0, -a - .02, -.09).rotation.x = Math.PI / 2;
      kapsul(eklem, .1, .24, aksan, 0, -a - .09, -.09).rotation.x = Math.PI / 2;
      kure(eklem, .085, aksan, 0, -a + .02, .02);
    } else {
      kure(eklem, r3, altRenk, 0, -a, 0); kure(eklem, .07, ten, 0, -a - .07, 0).scale.set(.8, 1.2, .6);
      kapsul(eklem, .022, .05, ten, x < 0 ? .05 : -.05, -a - .06, -.02);
    }
    return { kok, eklem };
  };
  const bacaklar = [-.15, .15].map(x => uzuv(x, 1.01, .14, .1, .075, .46, .42, alt, alt, true));
  const kollar = [-.39, .39].map(x => uzuv(x, 1.69, .095, .076, .056, .38, .34, ust, ust, false));
  if (!k.polis) {                                                      // rüzgârda uçuşan atkı
    const atki = salkim(govde, 1.84, .15);
    kutu(atki, .11, .34, .025, aksan, .1, -.17, .04); kutu(atki, .09, .22, .025, aksan, -.03, -.11, .06);
  }
  return { govde, bacaklar, kollar, ucusan, bas, gozler, kaslar };
}

// ---- araçlar: kaç doğru kelimeyle açıldığı "gerek" alanında
const ARACLAR = [
  { id: "yaya", ad: "Koşarak", en: "On foot", gerek: 0, hiz: 1, emoji: "🏃" },
  { id: "scooter", ad: "Scooter", en: "Scooter", gerek: 3, hiz: 1.05, emoji: "🛴" },
  { id: "bisiklet", ad: "Bisiklet", en: "Bicycle", gerek: 0, hiz: 1.08, emoji: "🚲" },
  { id: "esek", ad: "Eşek", en: "Donkey", gerek: 14, hiz: 1.09, emoji: "🫏" },
  { id: "at", ad: "At", en: "Horse", gerek: 22, hiz: 1.13, emoji: "🐎" },
  { id: "aslan", ad: "Aslan", en: "Lion", gerek: 32, hiz: 1.16, emoji: "🦁" },
  { id: "motor", ad: "Motosiklet", en: "Motorbike", gerek: 45, hiz: 1.18, emoji: "🏍️" },
  { id: "sehir", ad: "Araba", en: "Car", gerek: 0, hiz: 1.2, emoji: "🚗" },
  { id: "otobus", ad: "Otobüs", en: "Bus", gerek: 80, hiz: 1.2, emoji: "🚌" },
  { id: "vapur", ad: "Vapur", en: "Ferry", gerek: 100, hiz: 1.2, emoji: "⛴️" },
  { id: "spor", ad: "Spor araba", en: "Sports car", gerek: 125, hiz: 1.28, emoji: "🏎️" },
  { id: "super", ad: "Süper araba", en: "Supercar", gerek: 155, hiz: 1.35, emoji: "🚀" },
  { id: "helikopter", ad: "Helikopter", en: "Helicopter", gerek: 190, hiz: 1.3, emoji: "🚁", ucar: true },
  { id: "ucak", ad: "Uçak", en: "Plane", gerek: 230, hiz: 1.45, emoji: "✈️", ucar: true },
  { id: "jet", ad: "Savaş Jeti", en: "Fighter jet", gerek: 260, hiz: 1.55, emoji: "🛩️", ucar: true },
];
const RENKLER = [0xd11f2f, 0x1565d8, 0xf5b700, 0x10a37f, 0x7c3aed, 0x111317, 0xf4f6f8, 0xf26522];

const siyah = () => boya(0x17181b, .55), krom = () => boya(0xd8dde3, .22, .9);
function teker(g, x, y, z, r, en, ince) {
  const t = new T.Group(); t.position.set(x, y, z); g.add(t);
  if (ince) {
    parca(t, geo(`lastik${r}`, () => new T.TorusGeometry(r, .055, 10, 32)), siyah()).rotation.y = Math.PI / 2;
    for (let i = 0; i < 4; i++) kutu(t, .02, r * 2, .025, krom(), 0, 0, 0).rotation.x = i * Math.PI / 4;
  } else {
    const kalin = r * .28;
    parca(t, geo(`tl${r}`, () => new T.TorusGeometry(r - kalin, kalin, 16, 40)), siyah()).rotation.y = Math.PI / 2;
    silindir(t, r * .5, r * .5, en * .5, boya(0x2a2d31, .4, .7), 0, 0, 0, 32).rotation.z = Math.PI / 2;
    parca(t, geo(`jant${r}`, () => new T.TorusGeometry(r * .58, .028, 10, 36)), krom(), x < 0 ? -en * .36 : en * .36).rotation.y = Math.PI / 2;
    for (let i = 0; i < 5; i++) {
      const kol = new T.Group(); kol.rotation.x = i * Math.PI * .4; t.add(kol);
      kutu(kol, .04, r * .56, .07, krom(), x < 0 ? -en * .34 : en * .34, r * .29, 0);
    }
    silindir(t, r * .14, r * .14, en * .9, krom(), 0, 0, 0, 16).rotation.z = Math.PI / 2;
  }
  return t;
}
// yan profilden (z, y) kalınlık verilip yuvarlatılmış, yukarı doğru daralan kaporta
function kaporta(g, ad, sekil, en, daralma, y0, malzeme) {
  return parca(g, geo(ad, () => {
    const s = new T.Shape(); sekil(s);
    const e = new T.ExtrudeGeometry(s, { depth: en - .24, bevelEnabled: true, bevelThickness: .12, bevelSize: .025, bevelOffset: -.025, bevelSegments: 8, curveSegments: 40 });
    e.translate(0, 0, -(en - .24) / 2); e.rotateY(-Math.PI / 2);
    const p = e.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const burun = Math.max(0, Math.abs(p.getZ(i)) - 1) * .16;      // ön ve arka uçlar incelir
      p.setX(i, p.getX(i) * (1 - Math.max(0, p.getY(i) - y0) * daralma - burun));
    }
    e.computeVertexNormals();
    return e;
  }), malzeme);
}
const V = (z, y) => new T.Vector2(z, y);
const boyaliMat = {};
const arabaBoyasi = renk => boyaliMat[renk] ||= new T.MeshPhysicalMaterial({ color: renk, roughness: .32, metalness: .45, clearcoat: 1, clearcoatRoughness: .06, envMapIntensity: 1.1 });
let camMat;
function arabaYap(tur, renk) {
  const g = new T.Group(), tekerler = [], govdeMat = arabaBoyasi(renk);
  camMat ||= new T.MeshPhysicalMaterial({ color: 0x14283c, roughness: .04, metalness: .7, clearcoat: 1, envMapIntensity: 1.6, transparent: true, opacity: .55 });
  const P = {
    sehir: { r: .34, on: -1.55, arka: 1.5, ust: [V(1.5, .78), V(1.25, .98), V(.6, 1.0), V(-.6, .96), V(-1.25, .84), V(-1.55, .62)], cam: [V(-.85, .92), V(-.35, 1.45), V(.35, 1.55), V(.95, 1.45), V(1.32, .95)], tavan: [1.53, .25], k: 0 },
    spor: { r: .36, on: -1.75, arka: 1.62, ust: [V(1.62, .82), V(1.2, .94), V(.3, .84), V(-.7, .8), V(-1.4, .66), V(-1.75, .46)], cam: [V(-.65, .78), V(-.05, 1.19), V(.35, 1.27), V(.75, 1.18), V(1.25, .86)], tavan: [1.25, .3], k: 1 },
    super: { r: .38, on: -1.9, arka: 1.7, ust: [V(1.7, .82), V(1.15, .9), V(.2, .74), V(-.8, .68), V(-1.5, .5), V(-1.9, .32)], cam: [V(-.85, .64), V(-.1, 1.05), V(.3, 1.11), V(.7, 1.0), V(1.3, .78)], tavan: [1.09, .28], k: 2 },
  }[tur];
  const zt = 1.08, yay = P.r + .07;
  kaporta(g, "govde-" + tur, s => {
    s.moveTo(P.on, .26);
    for (const z of [-zt, zt]) { s.lineTo(z - yay, .26); s.absarc(z, P.r, yay, Math.PI, 0, true); s.lineTo(z + yay, .26); }
    s.lineTo(P.arka, .32); s.lineTo(P.arka + .05, .6);
    s.splineThru(P.ust);
  }, 1.82, .09, .5, govdeMat);
  kaporta(g, "cam-" + tur, s => { s.moveTo(P.cam[0].x, P.cam[0].y); s.splineThru(P.cam.slice(1)); }, 1.5, .34, .8, camMat);
  // iç mekân: koltuklar, torpido, direksiyon ve sürücü
  const dosemeY = P.cam[0].y;
  for (const x of [-.36, .36]) { kutu(g, .42, .5, .14, 0x2b2320, x, dosemeY + .08, .62); kutu(g, .42, .1, .42, 0x2b2320, x, dosemeY - .1, .4); }
  kutu(g, 1.3, .12, .24, 0x15171a, 0, dosemeY + .02, P.cam[0].x + .3);
  parca(g, geo("direksiyon", () => new T.TorusGeometry(.15, .025, 8, 20)), siyah(), -.36, dosemeY + .1, P.cam[0].x + .5).rotation.x = -.35;
  kure(g, .13, 0xd7a07a, -.36, dosemeY + .28, .45); kapsul(g, .13, .16, 0x2f5d8a, -.36, dosemeY + .06, .48);
  // tavan paneli ve direkler
  kapsul(g, .045, P.tavan[1] * 2.2, govdeMat, -.4, P.tavan[0], .36).rotation.x = Math.PI / 2;
  kapsul(g, .045, P.tavan[1] * 2.2, govdeMat, .4, P.tavan[0], .36).rotation.x = Math.PI / 2;
  kutu(g, .82, .05, P.tavan[1] * 2.4, govdeMat, 0, P.tavan[0] - .02, .36);
  // iç çamurluk, marşpiyel
  kutu(g, 1.3, .34, 2.5, siyah(), 0, .45, 0);
  for (const x of [-.86, .86]) kutu(g, .1, .12, 2 * zt - 2 * yay + .08, siyah(), x, .29, 0);
  for (const z of [-zt, zt]) for (const x of [-.82, .82]) tekerler.push(teker(g, x, P.r, z, P.r, .3));
  const stop = new T.MeshBasicMaterial({ color: 0xff1f1f }), far = new T.MeshBasicMaterial({ color: 0xfff8d8 });
  const arkaY = P.k === 0 ? .72 : .68;
  kutu(g, 1.3, .045, .05, stop, 0, arkaY, P.arka + .1);
  for (const x of [-.55, .55]) {
    kapsul(g, .05, .22, stop, x, arkaY, P.arka + .09).rotation.z = Math.PI / 2;
    kapsul(g, .05, .2, far, x * 1.05, P.ust[5].y - .02, P.on - .04).rotation.z = Math.PI / 2;
    kapsul(g, .07, .12, govdeMat, x * 1.72, P.cam[0].y + .12, P.cam[0].x + .2).rotation.z = Math.PI / 2;
    silindir(g, .075, .075, .14, krom(), x * .9, .37, P.arka + .02, 18).rotation.x = Math.PI / 2;
    silindir(g, .05, .05, .15, siyah(), x * .9, .37, P.arka + .025, 18).rotation.x = Math.PI / 2;
  }
  const plaka = tabela("38 KP 038", .66, .17, "#1d4ed8"); plaka.position.set(0, .52, P.arka + .15); g.add(plaka);
  kutu(g, 1.1, .1, .1, siyah(), 0, .3, P.arka + .03);          // difüzör
  kutu(g, .8, .12, .05, siyah(), 0, .34, P.on - .05);          // ön ızgara
  if (P.k) {
    const h = P.ust[0].y + (P.k === 2 ? .3 : .14);
    for (const x of [-.55, .55]) kutu(g, .05, h - P.ust[0].y + .1, .12, siyah(), x, (h + P.ust[0].y) / 2, P.arka - .2);
    kapsul(g, .035, 1.55, P.k === 2 ? siyah() : govdeMat, 0, h, P.arka - .18).rotation.z = Math.PI / 2;
  }
  return { g, tekerler };
}
function ucakYap(renk) {
  const g = new T.Group(), govde = arabaBoyasi(renk), beyaz = arabaBoyasi(0xf4f6f8);
  kapsul(g, .42, 2.1, govde, 0, .9, 0).rotation.x = Math.PI / 2;
  kapsul(g, .3, .5, new T.MeshPhysicalMaterial({ color: 0x0b1622, roughness: .05, metalness: .7, clearcoat: 1 }), 0, 1.2, -.45).rotation.x = Math.PI / 2;
  const kanat = (ad, aciklik, kok, uc, y, z, m) => parca(g, geo(ad, () => {
    const s = new T.Shape([[-aciklik, uc], [-aciklik, 0], [0, -kok / 2], [aciklik, 0], [aciklik, uc], [0, kok / 2]].map(([a, b]) => new T.Vector2(a, b)));
    const e = new T.ExtrudeGeometry(s, { depth: .05, bevelEnabled: true, bevelSize: .04, bevelThickness: .04, bevelSegments: 3 });
    e.rotateX(Math.PI / 2); return e;
  }), m, 0, y, z);
  kanat("anaKanat", 2.3, 1.0, .35, .85, .05, beyaz);
  kanat("kuyrukKanat", .95, .55, .22, 1.0, 1.3, beyaz);
  kutu(g, .08, .75, .5, govde, 0, 1.55, 1.35).rotation.x = .35;
  for (const x of [-1.1, 1.1]) { kapsul(g, .16, .35, govde, x, .62, -.1).rotation.x = Math.PI / 2; kure(g, .08, krom(), x, .62, -.5); }
  const pervaneler = [-1.1, 1.1].map(x => {
    const p = new T.Group(); p.position.set(x, .62, -.56); g.add(p);
    kutu(p, .9, .07, .02, siyah(), 0, 0, 0); kutu(p, .07, .9, .02, siyah(), 0, 0, 0); return p;
  });
  return { g, tekerler: [], pervaneler };
}
// savaş jeti: metal gövde, delta kanat, çift dikey kuyruk, cam kokpit, parlayan egzoz
function jetYap(renk) {
  const g = new T.Group();
  const metal = new T.MeshPhysicalMaterial({ color: 0x8d97a6, roughness: .28, metalness: .95, clearcoat: .4 });
  const boyali = arabaBoyasi(renk), cam = new T.MeshPhysicalMaterial({ color: 0x1a2a3c, roughness: .03, metalness: .9, clearcoat: 1 });
  const profil = [[0, -2.4], [.09, -2.05], [.22, -1.4], [.36, -.6], [.42, .3], [.38, 1.1], [.3, 1.55]].map(([r, y]) => new T.Vector2(r, y));
  parca(g, geo("jetgovde", () => new T.LatheGeometry(profil, 24).rotateX(Math.PI / 2)), metal, 0, .9, 0);
  kure(g, .24, cam, 0, 1.2, -.85).scale.set(.9, .85, 2.6);
  const levha = (ad, noktalar, m, y) => parca(g, geo(ad, () => new T.ExtrudeGeometry(new T.Shape(noktalar.map(([a, b]) => new T.Vector2(a, b))), { depth: .05, bevelEnabled: true, bevelSize: .025, bevelThickness: .025 }).rotateX(Math.PI / 2)), m, 0, y, 0);
  levha("jetkanat", [[0, -1], [2.25, .75], [2.25, 1.05], [.45, 1.15], [-.45, 1.15], [-2.25, 1.05], [-2.25, .75]], metal, .9);
  levha("jetarka", [[0, .7], [1.15, 1.55], [1.15, 1.8], [-1.15, 1.8], [-1.15, 1.55]], boyali, .96);
  for (const x of [-1, 1]) {
    const k = parca(g, geo("jetdikey", () => new T.ExtrudeGeometry(new T.Shape([[0, 0], [.95, 0], [1.05, .9], [.7, .9]].map(([a, b]) => new T.Vector2(a, b))), { depth: .05, bevelEnabled: false }).rotateY(-Math.PI / 2)), boyali, x * .34, 1.15, .7);
    k.rotation.z = -x * .3;
    kutu(g, .24, .3, 1.5, metal, x * .46, .82, .2);
    silindir(g, .17, .2, .45, 0x2b2d33, x * .24, .88, 1.65, 16).rotation.x = Math.PI / 2;
    parca(g, geo("jetalev", () => new T.CircleGeometry(.14, 16)), new T.MeshBasicMaterial({ color: 0xffa94d }), x * .24, .88, 1.89);
    kapsul(g, .07, .8, boyali, x * 2.28, .88, .85).rotation.x = Math.PI / 2;
  }
  return { g, tekerler: [] };
}
// binek hayvanları: aynı iskelet, renk ve ayrıntı farklı
function hayvanYap(tur) {
  const g = new T.Group();
  const H = { esek: { post: 0x8d8a86, koyu: 0x4a4744, o: .9 }, at: { post: 0x8a4b24, koyu: 0x2a1608, o: 1 }, aslan: { post: 0xd29a45, koyu: 0x7a3f12, o: .95 } }[tur];
  const post = boya(H.post, .85), koyu = boya(H.koyu, .9);
  kapsul(g, .34, .85, post, 0, 1.12, .05).rotation.x = Math.PI / 2;
  const boyun = new T.Group(); boyun.position.set(0, 1.25, -.55); g.add(boyun);
  kapsul(boyun, .17, tur === "aslan" ? .15 : .45, post, 0, .24, -.14).rotation.x = -.55;
  const bas = new T.Group(); bas.position.set(0, tur === "aslan" ? .38 : .6, -.36); boyun.add(bas);
  if (tur === "aslan") {
    kure(bas, .42, koyu, 0, 0, .06).scale.set(1, 1, .75);
    for (let i = 0; i < 16; i++) kure(bas, .15, koyu, Math.cos(i * .39) * .36, Math.sin(i * .39) * .36, .04);
    kure(bas, .26, post, 0, 0, -.18); kapsul(bas, .12, .06, boya(0xf0d9a8, .8), 0, -.09, -.38).rotation.z = Math.PI / 2;
    kure(bas, .05, siyah(), 0, -.04, -.5);
  } else {
    kapsul(bas, .15, .3, post, 0, -.08, -.1).rotation.x = 1.15;
    kure(bas, .12, koyu, 0, -.17, -.3);
    for (let i = 0; i < 7; i++) kure(boyun, .09, koyu, 0, .62 - i * .09, -.2 + i * .065);
  }
  for (const x of [-.11, .11]) {
    kure(bas, .03, siyah(), x * 1.2, .06, tur === "aslan" ? -.42 : -.22);
    koni(bas, tur === "aslan" ? .09 : .065, tur === "esek" ? .42 : .2, post, x * (tur === "aslan" ? 2 : 1), tur === "aslan" ? .34 : tur === "esek" ? .3 : .2, 0, 10).rotation.z = -x * 1.6;
  }
  const kuyruk = new T.Group(); kuyruk.position.set(0, 1.25, .72); g.add(kuyruk);
  kapsul(kuyruk, tur === "at" ? .09 : .045, .55, tur === "aslan" ? post : koyu, 0, -.28, .12).rotation.x = -.4;
  if (tur !== "at") kure(kuyruk, .1, koyu, 0, -.6, .25);
  kutu(g, .62, .1, .6, boya(0xb3261e, .8), 0, 1.45, .05);      // eyer örtüsü
  const ayaklar = [[-.22, -.42], [.22, -.42], [-.22, .5], [.22, .5]].map(([x, z]) => {
    const a = new T.Group(); a.position.set(x, 1.02, z); g.add(a);
    silindir(a, .12, .075, .5, post, 0, -.24, 0, 12); silindir(a, .075, .065, .48, post, 0, -.71, 0, 12);
    silindir(a, .085, tur === "aslan" ? .11 : .095, .1, tur === "aslan" ? post : siyah(), 0, -.97, 0, 12);
    return a;
  });
  g.scale.setScalar(H.o);
  return { g, tekerler: [], ayaklar };
}
function otobusYap(renk) {
  const g = new T.Group(), tekerler = [], govde = arabaBoyasi(renk), cam = arabaBoyasi(0x1b2b3d), beyaz = arabaBoyasi(0xf4f6f8);
  kapsul(g, .2, 1.6, beyaz, 0, 2.45, 0).rotation.x = Math.PI / 2;
  kutu(g, 2, .42, 3.4, beyaz, 0, 2.38, 0); kutu(g, 2.1, 1.2, 3.5, govde, 0, 1.05, 0);
  for (const x of [-1, 1]) for (let z = -1.3; z <= 1.31; z += .65) kutu(g, .06, .65, .55, cam, x, 1.92, z);
  for (const x of [-.98, .98]) for (const z of [-1.68, 1.68]) kutu(g, .1, .75, .1, beyaz, x, 1.92, z);
  kutu(g, 1.85, .72, 3.3, cam, 0, 1.9, 0);
  for (const x of [-.7, .7]) { kutu(g, .3, .18, .05, new T.MeshBasicMaterial({ color: 0xff2222 }), x, .9, 1.77); kutu(g, .3, .16, .05, new T.MeshBasicMaterial({ color: 0xfff6c8 }), x, .8, -1.77); }
  const t = tabela("38 • TALAS", 1.5, .34, "#111111"); t.position.set(0, 2.4, 1.73); g.add(t);
  for (const z of [-1.15, 1.15]) for (const x of [-.98, .98]) tekerler.push(teker(g, x, .42, z, .42, .3));
  return { g, tekerler };
}
function vapurYap(renk) {
  const g = new T.Group(), beyaz = arabaBoyasi(0xf4f6f8), govde = arabaBoyasi(renk);
  const tekne = (ad, en, boy, h, m, y) => parca(g, geo(ad, () => {
    const s = new T.Shape(); s.moveTo(-en, boy); s.lineTo(en, boy); s.quadraticCurveTo(en * 1.1, -boy * .5, 0, -boy * 1.35); s.quadraticCurveTo(-en * 1.1, -boy * .5, -en, boy);
    const e = new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelSize: .06, bevelThickness: .06, bevelSegments: 3, curveSegments: 24 });
    e.rotateX(Math.PI / 2); e.translate(0, h, 0); return e;
  }), m, 0, y, 0);
  tekne("tekneAlt", 1.1, 1.5, .55, govde, .08); tekne("tekneUst", 1.08, 1.48, .14, beyaz, .66);
  kutu(g, 1.5, .7, 1.7, beyaz, 0, 1.15, .2); kutu(g, 1.1, .5, 1, beyaz, 0, 1.75, .1);
  for (let z = -.4; z <= .81; z += .4) for (const x of [-.76, .76]) kure(g, .11, boya(0x1b2b3d, .2, .6), x, 1.18, z);
  silindir(g, .2, .24, .8, govde, 0, 2.35, .35); silindir(g, .21, .21, .18, siyah(), 0, 2.8, .35);
  const duman = [0, 1, 2].map(i => kure(g, .14 + i * .05, boya(0xdfe5ec, 1), 0, 3.05 + i * .3, .45 + i * .25));
  return { g, tekerler: [], duman };
}
function helikopterYap(renk) {
  const g = new T.Group(), govde = arabaBoyasi(renk);
  kure(g, .65, govde, 0, 1, -.1).scale.set(.95, .95, 1.35);
  kure(g, .52, new T.MeshPhysicalMaterial({ color: 0x0b1622, roughness: .04, metalness: .7, clearcoat: 1 }), 0, 1.08, -.55);
  silindir(g, .1, .2, 1.7, govde, 0, 1.12, 1.35).rotation.x = Math.PI / 2;
  kutu(g, .08, .7, .4, govde, 0, 1.35, 2.15);
  silindir(g, .07, .07, .4, siyah(), 0, 1.75, -.1);
  const ana = new T.Group(); ana.position.set(0, 1.97, -.1); g.add(ana);
  kutu(ana, 4, .04, .18, siyah(), 0, 0, 0); kutu(ana, .18, .04, 4, siyah(), 0, 0, 0);
  const kuyruk = new T.Group(); kuyruk.position.set(.12, 1.35, 2.15); g.add(kuyruk);
  kutu(kuyruk, .03, .85, .09, siyah(), 0, 0, 0); kutu(kuyruk, .03, .09, .85, siyah(), 0, 0, 0);
  for (const x of [-.55, .55]) {
    kapsul(g, .05, 1.3, krom(), x, .2, -.1).rotation.x = Math.PI / 2;
    for (const z of [-.4, .25]) silindir(g, .035, .035, .42, krom(), x * .85, .4, z);
  }
  return { g, tekerler: [], rotor: [ana, kuyruk] };
}
function aracYap(id, renk) {
  if (id === "at" || id === "esek" || id === "aslan") return { ...atYap(id === "at" ? atRengi : id), otur: "binek" };
  if (id === "yok") return { ...hayvanYap(id), otur: "binek" };
  if (id === "otobus") return { ...otobusYap(renk), otur: "ic" };
  if (id === "vapur") return { ...vapurYap(renk), otur: "ic" };
  if (id === "helikopter") return { ...helikopterYap(renk), otur: "ic" };
  if (id === "ucak") return { ...ucakYap(renk), otur: "ic" };
  if (id === "jet") return { ...jetYap(renk), otur: "ic" };
  if (id === "sehir" || id === "spor" || id === "super") return { ...arabaYap(id, renk), otur: "ic" };
  const g = new T.Group(), tekerler = [], govdeMat = boya(renk, .3, .15);
  const boru = (a, b, r = .045, m = govdeMat) => {
    const va = new T.Vector3(...a), vb = new T.Vector3(...b), d = vb.clone().sub(va);
    const s = silindir(g, r, r, +d.length().toFixed(3), m, 0, 0, 0, 10);
    s.position.copy(va).add(vb).multiplyScalar(.5); s.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
  };
  if (id === "scooter") {
    for (const z of [-.7, .6]) tekerler.push(teker(g, 0, .2, z, .2, .12));
    kutu(g, .42, .09, 1.05, govdeMat, 0, .26, -.05);
    boru([0, .25, -.62], [0, 1.45, -.56], .05, krom()); boru([-.38, 1.45, -.56], [.38, 1.45, -.56], .04, siyah());
  } else if (id === "bisiklet") {
    for (const z of [-.72, .72]) tekerler.push(teker(g, 0, .45, z, .42, .1, true));
    boru([0, .45, .72], [0, .42, .05]); boru([0, .42, .05], [0, 1.0, .28]); boru([0, 1.0, .28], [0, .45, .72]);
    boru([0, .42, .05], [0, 1.02, -.52]); boru([0, .96, .26], [0, 1.02, -.52]); boru([0, .45, -.72], [0, 1.25, -.5]);
    boru([-.34, 1.28, -.5], [.34, 1.28, -.5], .035, siyah()); kutu(g, .16, .07, .36, siyah(), 0, 1.06, .3);
  } else {
    for (const z of [-.8, .75]) tekerler.push(teker(g, 0, .34, z, .34, .24));
    kapsul(g, .24, .65, govdeMat, 0, .7, -.08).rotation.x = Math.PI / 2;
    kapsul(g, .2, .45, siyah(), 0, .9, .3).rotation.x = Math.PI / 2;
    kutu(g, .34, .42, .3, govdeMat, 0, .95, -.62).rotation.x = -.4;
    boru([0, .34, -.8], [0, 1.18, -.55], .06, krom()); boru([-.4, 1.2, -.52], [.4, 1.2, -.52], .04, siyah());
    boru([.2, .4, .2], [.24, .42, 1.0], .08, krom());
    kapsul(g, .17, .12, govdeMat, 0, 1.06, -.62).scale.set(1.25, 1, 1);
    kure(g, .11, new T.MeshBasicMaterial({ color: 0xfff8d8 }), 0, 1.04, -.8);
    for (const z of [-.8, .75]) parca(g, geo("camurluk", () => new T.TorusGeometry(.4, .05, 8, 24, Math.PI * .7)), govdeMat, 0, .34, z).rotation.set(0, Math.PI / 2, 0);
    kutu(g, .2, .1, .08, new T.MeshBasicMaterial({ color: 0xff2a2a }), 0, .85, .72);
  }
  return { g, tekerler, otur: id === "scooter" ? "ayakta" : "sele" };
}

// sürücü + araç birleşik model
// fosforlu yelek, sırt yazısı ve beyaz kasket
let atRengi = "doru";
function polisKiyafeti(govde) {
  const yelek = boya(0xd7f205, .55), gri = boya(0xdfe6ee, .2, .7);
  parca(govde, geo("yelek", () => new T.CylinderGeometry(.35, .27, .62, 24, 1, true)), yelek, 0, 1.47, 0).scale.z = .7;
  for (const y of [1.28, 1.4]) parca(govde, geo(`serit${y}`, () => new T.CylinderGeometry(y < 1.3 ? .292 : .305, y < 1.3 ? .286 : .3, .05, 24, 1, true)), gri, 0, y, 0).scale.z = .72;
  const yazi = tabela("POLİS", .44, .15, "#14213d"); yazi.position.set(0, 1.62, .262); govde.add(yazi);
  silindir(govde, .255, .23, .14, boya(0xf6f6f6, .5), 0, 2.46, 0, 24); silindir(govde, .234, .234, .06, 0x14213d, 0, 2.38, 0, 24);
  kutu(govde, .26, .025, .12, 0x0b0f1a, 0, 2.36, -.25);
}
function surucuYap(karakterId, aracId, renk, kiyafet) {
  const secili = KARAKTERLER.find(k => k.id === karakterId) || KARAKTERLER[0];
  const k = kiyafet != null ? { ...secili, ust: kiyafet } : secili;
  const kok = new T.Group(), insan = insanYap(k), arac = aracId === "yaya" ? null : aracYap(aracId, renk);
  if (k.polis) polisKiyafeti(insan.govde);
  kok.add(insan.govde);
  if (arac) kok.add(arac.g);
  const durus = arac?.otur;
  if (durus === "ic") insan.govde.visible = false;
  if (durus === "ayakta") insan.govde.position.set(0, .3, .1);
  if (durus === "sele") insan.govde.position.set(0, .12, .22);
  if (durus === "binek") insan.govde.position.set(0, aracId === "esek" ? .34 : .5, .12);
  return {
    kok, insan, arac,
    canlandir(adim, havada) {
      const s = Math.sin(adim), ruzgar = kok.userData.ruzgar ?? .3, an = performance.now() / 90;
      insan.ucusan.forEach((u, i) => { u.rotation.x = -ruzgar * (i ? 1.15 : .5) + Math.sin(an + i * 2) * .18 * (.3 + ruzgar); u.rotation.z = Math.sin(an * .7 + i) * .1 * ruzgar; });
      if (arac) arac.tekerler.forEach(t => t.rotation.x = -adim * .9);
      arac?.pervaneler?.forEach(p => p.rotation.z = performance.now() / 25);
      arac?.rotor?.forEach((p, i) => p.rotation[i ? "x" : "y"] = performance.now() / 30);
      arac?.ayaklar?.forEach((a, i) => a.rotation.x = havada ? (i < 2 ? .9 : -.9) : Math.sin(adim * .9 + (i < 2 ? 0 : 2.2) + (i % 2) * .5) * .65);
      arac?.ik?.(adim, havada);
      arac?.duman?.forEach((d, i) => d.position.x = Math.sin(performance.now() / 300 + i) * .12);
      insan.bacaklar.forEach((b, i) => {
        const f = i ? -s : s;
        if (durus === "binek") { b.kok.rotation.set(1.05, 0, i ? .55 : -.55); b.eklem.rotation.x = -1.2; }
        else if (durus === "sele") { b.kok.rotation.x = 1.25 + (aracId === "bisiklet" ? f * .35 : 0); b.eklem.rotation.x = -1.35 - (aracId === "bisiklet" ? f * .3 : 0); }
        else if (durus === "ayakta") { b.kok.rotation.x = i ? -.12 : .18; b.eklem.rotation.x = -.15; }
        else { b.kok.rotation.x = havada ? (i ? -.3 : .9) : f * .85; b.eklem.rotation.x = havada ? -1.3 : -Math.max(0, -Math.cos(adim) * (i ? -1 : 1)) * 1.4 - .12; }
      });
      insan.kollar.forEach((a, i) => {
        if (durus === "sele" || durus === "ayakta" || durus === "binek") { a.kok.rotation.x = 1.05; a.eklem.rotation.x = .35; }
        else { a.kok.rotation.x = (i ? s : -s) * .8; a.eklem.rotation.x = 1.15; }
        a.kok.rotation.z = (i ? 1 : -1) * .07;
      });
      insan.govde.rotation.x = durus === "binek" ? -.12 : durus === "sele" ? (aracId === "motor" ? -.45 : -.3) : durus ? -.05 : -.1;
      // canlılık: göz kırpma, yaylanan adım, sevinme ve üzülme
      const simdi = performance.now(), d = kok.userData;
      const sevinc = simdi - (d.sevinc ?? -1e9) < 1400, uzgun = simdi - (d.uzgun ?? -1e9) < 1200;
      insan.gozler.scale.y = (simdi + (kok.id % 13) * 290) % 3100 < 130 ? .12 : 1;
      insan.kaslar.position.y = sevinc ? .028 : uzgun ? -.018 : 0;
      insan.bas.rotation.y = uzgun ? Math.sin(simdi / 70) * .45 : Math.sin(simdi / 900 + kok.id) * .16;
      insan.bas.rotation.z = Math.sin(adim) * .045;
      if (!durus) {
        insan.govde.position.y = havada ? 0 : Math.abs(Math.sin(adim)) * .09;
        insan.govde.rotation.y = havada ? 0 : s * .13;
        insan.govde.rotation.z = havada ? 0 : Math.cos(adim) * .035;
      }
      if (sevinc) insan.kollar.forEach((a, i) => {                           // yumruk havaya
        if (durus && i === 0) return;
        a.kok.rotation.set(0, 0, (i ? 1 : -1) * (2.6 + Math.sin(simdi / 70) * .25)); a.eklem.rotation.x = .35;
      });
      else if (!durus) insan.kollar.forEach(a => a.kok.rotation.y = 0);
    },
  };
}
