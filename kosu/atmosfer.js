// 1453 sahnesindeki teknikler bütün mekanlara: kabartmalı zemin, engebeli arazi, su birikintisi,
// yürüyen insanlar, dalgalanan bayraklar, ateş, sis, ışık huzmeleri, kar ve bitiş havai fişekleri.
"use strict";

const ATMOS = {
  meydan:    { insan: 4, bayrak: 1, huzme: 1, su: 1 },
  talas:     { insan: 3, bayrak: 1, huzme: 1, sis: 1, arazi: 1 },
  erciyes:   { insan: 2, bayrak: 1, arazi: 1, ates: 1, kar: 1 },
  kapuzbasi: { insan: 2, arazi: 1, ates: 1, sis: 2, huzme: 1, su: 1 },
  soganli:   { insan: 2, arazi: 1, ates: 1, huzme: 1, sis: 1 },
  kapadokya: { insan: 2, arazi: 1, ates: 1, huzme: 1, sis: 1 },
  sazlik:    { insan: 1, arazi: 1, su: 1, sis: 2, huzme: 1 },
  istanbul:  { insan: 4, bayrak: 1, su: 1, huzme: 1 },
  gece:      { insan: 3, bayrak: 1, su: 1, sis: 1, hale: 1 },
};

// zemin dokularından kabartma üretir: taşlar, derzler ışığı gerçekten tutar
function zeminKabart() {
  for (const [m, guc] of [[zeminMat.yol, 2.2], [zeminMat.kaldirim, 2], [zeminMat.cim, 3]]) {
    m.normalMap?.dispose(); m.normalMap = null;
    if (m === zeminMat.cim) {
      m.map?.dispose(); m.map = doku(128, 128, (x, w, h) => { x.fillStyle = "#e4e4e4"; x.fillRect(0, 0, w, h); gurultu(x, w, h, ["rgba(255,255,255,.5)", "rgba(110,110,110,.28)"], 240, 1, 6); }, 14, 40);
    }
    const n = kabartma(m.map.image, guc, m.map.repeat.x, m.map.repeat.y); m.normalMap = n; m.needsUpdate = true;
  }
}

// engebeli arazi: kar yığını, toprak tümseği, taşlar (renk haritadan gelir)
const araziMat = {};
function arazi(renk, i) {
  const g = new T.Group(), P = pbr();
  const m = araziMat[renk] ||= new T.MeshStandardMaterial({ color: renk, roughness: .95, normalMap: P.camur.normalMap });
  const yer = new T.PlaneGeometry(2.6, 14, 10, 30).rotateX(-Math.PI / 2), p = yer.attributes.position;
  for (let k = 0; k < p.count; k++) {
    const x = p.getX(k), z = p.getZ(k), kenar = Math.max(0, Math.min(1, (1.3 - Math.abs(x)) * 1.5, (7 - Math.abs(z)) * 1.5));
    p.setY(k, kenar * (.22 + Math.sin(x * 3 + i) * Math.cos(z * 1.3 + i) * .2 + Math.sin(z * 4.1 + x * 6) * .05));
  }
  yer.computeVertexNormals();
  const a = new T.Mesh(yer, m); a.receiveShadow = true; g.add(a);
  for (let k = 0; k < 4; k++) parca(g, geo("cakil", () => new T.DodecahedronGeometry(.22, 0)), 0x8a8177, Math.sin(i + k * 4.1), .25, Math.cos(i + k * 2.7) * 6);
  return g;
}
function atesYeri() {
  const g = new T.Group(), P = pbr();
  for (let i = 0; i < 4; i++) silindir(g, .08, .08, .9, P.koyu, 0, .15, 0, 7).rotation.set(Math.PI / 2, i * .8, 0, "YXZ");
  for (let i = 0; i < 7; i++) parca(g, geo("cakil", () => new T.DodecahedronGeometry(.22, 0)), 0x6f675d, Math.cos(i * .9) * .55, .1, Math.sin(i * .9) * .55);
  const a = new T.Mesh(geo("atesk", () => new T.ConeGeometry(.28, .9, 8)), P.alev); a.position.y = .65; g.add(a);
  const h = new T.Sprite(P.hale); h.position.y = .7; h.scale.setScalar(2.6); g.add(h);
  alevler1453.push(a); return g;
}

// ---- kar taneleri
let kar = null;
function karKur(acik) {
  if (acik && !kar) {
    const d = new Float32Array(900 * 3);
    for (let i = 0; i < 900; i++) d.set([(Math.random() - .5) * 30, Math.random() * 14, 8 - Math.random() * 50], i * 3);
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(d, 3));
    kar = new T.Points(g, new T.PointsMaterial({ color: 0xffffff, size: .09, transparent: true, opacity: .9, depthWrite: false }));
    kar.frustumCulled = false; scene.add(kar);
  }
  if (kar) kar.visible = acik;
}

// ---- İstanbul: 1453 ufkuna bugünün minareleri
const minareler = new T.Group(); minareler.visible = false; scene.add(minareler);
function minareKur() {
  const m = new T.MeshBasicMaterial({ color: 0xe8d6c2, fog: false }), u = new T.MeshBasicMaterial({ color: 0x747f92, fog: false });
  for (const x of [10, 20, 56, 66]) {
    silindir(minareler, .9, 1.2, 46, m, x, 24, -252, 10); silindir(minareler, 1.7, 1.7, 1, m, x, 36, -252, 10); koni(minareler, 1.2, 8, u, x, 51, -252, 10);
  }
}

// haritaya özgü canlı ayrıntılar (haritaKur, kenar yapılarından sonra çağırır)
function atmosferDiz(ad) {
  const a = ATMOS[ad], h = HARITALAR[ad], P = pbr();
  const ekle = (o, x, z) => { o.position.set(x, 0, z); scene.add(o); manzara.push(o); return o; };
  for (let i = 0; i < 16; i++) {
    const z = -i * 14 + 4;
    if (a.arazi) for (const k of [-1, 1]) ekle(birlestir(arazi(h.kaldirim[0], i + k)), k * 7.2, z - 2);
    if (a.su && i % 2) { const g = new T.Group(); parca(g, birikintiGeo(), P.su, Math.sin(i * 5) * 2.4, .02, 0).scale.set(.5, 1, .9); ekle(g, 0, z - 4); }
    if (a.bayrak && i % 4 === 1) {
      const g = new T.Group(); silindir(g, .05, .07, 5.4, 0xdfe3e8, 0, 2.7, 0, 8); kure(g, .1, 0xd9a441, 0, 5.45, 0);
      const b = new T.Mesh(bayrakGeo, bayrakMat); b.position.set(1.12, 4.7, 0); g.add(b);
      ekle(g, i % 8 === 1 ? -6.2 : 4.4, z - 9);
    }
    if (a.ates && i % 4 === 2) ekle(atesYeri(), i % 8 === 2 ? 5.9 : -5.9, z - 3);
    if (a.hale) for (const x of [-5.3, 5.3]) { const s = new T.Sprite(P.hale); s.position.y = 3.6; s.scale.setScalar(3.2); const g = new T.Group(); g.add(s); ekle(g, x, z - 7); }
    if (a.sis && i % (3 - a.sis) === 0) { const s = new T.Sprite(P.sis); s.scale.set(11, 3, 1); const g = new T.Group(); s.position.y = 1.2; g.add(s); ekle(g, i % 2 ? 7.5 : -7.5, z - 5); }
    if (a.huzme && i % 5 === 2) {                 // gündüz huzmeleri fetihtekinden hafif ve yoldan uzak
      const g = new T.Group(); huzme.canli(g);
      const hafif = P.hafifHuzme ||= Object.assign(P.huzme.clone(), { opacity: .28 });
      g.children.forEach(m => m.material = hafif); ekle(g, -12, z);
    }
  }
  // kaldırımda yürüyen insanlar
  for (let i = 0; i < a.insan; i++) {
    const k = KARAKTERLER[(i * 5 + 1) % KARAKTERLER.length];
    const s = surucuYap(k.id, "yaya", 0, i % 2 ? RENKLER[i % RENKLER.length] : null);
    s.kok.traverse(o => { o.castShadow = false; o.frustumCulled = false; }); sikistir(s.kok);
    s.kok.position.set((i % 2 ? 1 : -1) * (6.1 + i % 3 * .4), 0, -10 - i * 19); s.kok.rotation.y = i % 3 ? Math.PI : 0;
    scene.add(s.kok); manzara.push(s.kok); askerler.push({ s });
  }
  if (ad === "istanbul") { if (!ufuk.children.length) ufukKur(); if (!minareler.children.length) minareKur(); }
  ufuk.visible = minareler.visible = ad === "istanbul";
  karKur(!!a.kar);
  for (const m of manzara) m.traverse(o => { if (o.isMesh && !askerler.some(x => x.s.kok === m)) o.castShadow = false; });
}

// ---- bitişte havai fişek
const fisekler = [];
function fisekPatlat(merkez) {
  const n = 90, d = new Float32Array(n * 3), hiz = [];
  for (let i = 0; i < n; i++) {
    d.set([merkez.x, merkez.y, merkez.z], i * 3);
    const a = Math.random() * 6.28, b = Math.acos(Math.random() * 2 - 1), v = 3 + Math.random() * 3;
    hiz.push([Math.sin(b) * Math.cos(a) * v, Math.cos(b) * v, Math.sin(b) * Math.sin(a) * v]);
  }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(d, 3));
  const p = new T.Points(g, new T.PointsMaterial({ color: RENKLER[Math.random() * RENKLER.length | 0], size: .22, transparent: true, depthWrite: false, fog: false }));
  p.frustumCulled = false; scene.add(p); fisekler.push({ p, hiz, omur: 1.4 });
}
let sonFisek = 0;
function atmosferCanlandir(ms, dt, bitisKonumu) {
  if (kar?.visible) {
    const p = kar.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) { let y = p.getY(i) - dt * 1.6; if (y < 0) y += 14; p.setY(i, y); p.setX(i, p.getX(i) + Math.sin(ms / 700 + i) * dt * .3); }
    p.needsUpdate = true;
  }
  if (bitisKonumu && !fetihte() && haritaAd !== "londra" && bitisKonumu.z > -50 && ms - sonFisek > 330) {
    sonFisek = ms; fisekPatlat(new T.Vector3((Math.random() - .5) * 10, 5 + Math.random() * 3, bitisKonumu.z - 4));
  }
  for (let i = fisekler.length - 1; i >= 0; i--) {
    const f = fisekler[i], p = f.p.geometry.attributes.position; f.omur -= dt;
    f.hiz.forEach((v, j) => { v[1] -= dt * 4; p.setXYZ(j, p.getX(j) + v[0] * dt, p.getY(j) + v[1] * dt, p.getZ(j) + v[2] * dt); });
    p.needsUpdate = true; f.p.material.opacity = Math.max(0, f.omur);
    if (f.omur <= 0) { scene.remove(f.p); f.p.geometry.dispose(); f.p.material.dispose(); fisekler.splice(i, 1); }
  }
}

// yavaş telefonda otomatik hafifletme: önce çözünürlük, sonra gölge
let kareSay = 0, kareSure = 0, kalite = 2;
function kaliteAyarla(dt) {
  if (!kalite || document.hidden) return;
  kareSure += dt; if (++kareSay < 90) return;
  if (kareSure / kareSay > .036) {
    kalite--;
    if (kalite === 1) { renderer.setPixelRatio(1); boyutla(); aynaAcik = islak.visible = false; }
    else { renderer.shadowMap.enabled = false; scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => m.needsUpdate = true); }); }
  }
  kareSay = kareSure = 0;
}
