// 1453 Fetih haritası: çamurlu yol, kızaktaki kadırgalar, halat çeken askerler, meşaleler,
// sabah sisi, ışık huzmeleri, karşı kıyıda Haliç, surlar, Galata ve (minaresiz) Ayasofya;
// bitişte beyaz atıyla Fatih ve toplar.
"use strict";

// ---- PBR malzemeler (ilk kullanımda üretilir)
let PBR = null;
function gurultu(x, w, h, renkler, n, r1, r2) {
  for (let i = 0; i < n; i++) {
    x.fillStyle = renkler[Math.random() * renkler.length | 0];
    x.beginPath(); x.ellipse(Math.random() * w, Math.random() * h, r1 + Math.random() * r2, r1 + Math.random() * r2 * .5, Math.random() * 3, 0, 7); x.fill();
  }
}
// yükseklik resminden kabartma (normal) dokusu
function kabartma(c, guc, rx, ry) {
  const w = c.width, h = c.height, src = c.getContext("2d").getImageData(0, 0, w, h).data;
  const y = (i, j) => src[(((j + h) % h) * w + ((i + w) % w)) * 4] / 255;
  const t = doku(w, h, x => {
    const d = x.createImageData(w, h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const dx = (y(i - 1, j) - y(i + 1, j)) * guc, dy = (y(i, j + 1) - y(i, j - 1)) * guc, u = Math.hypot(dx, dy, 1), p = (j * w + i) * 4;
      d.data[p] = (dx / u * .5 + .5) * 255; d.data[p + 1] = (dy / u * .5 + .5) * 255; d.data[p + 2] = (1 / u * .5 + .5) * 255; d.data[p + 3] = 255;
    }
    x.putImageData(d, 0, 0);
  }, rx, ry);
  t.colorSpace = T.NoColorSpace; return t;
}
function camurDokulari(rx, ry) {
  const renk = doku(256, 256, (x, w, h) => {
    x.fillStyle = "#4a3523"; x.fillRect(0, 0, w, h);
    gurultu(x, w, h, ["rgba(45,30,18,.45)", "rgba(100,76,52,.4)", "rgba(36,24,14,.4)"], 260, 6, 20);
    gurultu(x, w, h, ["#786c5e", "#5f564b"], 14, 2, 4);
  }, rx, ry);
  return { renk, normal: kabartma(renk.image, 2.5, rx, ry) };
}
function tahtaDokusu(taban, cizgi) {
  return doku(256, 128, (x, w, h) => {
    x.fillStyle = taban; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(${Math.random() < .6 ? "25,12,4" : "220,180,130"},${Math.random() * .25})`; x.fillRect(Math.random() * w, Math.random() * h, 20 + Math.random() * 90, 1 + Math.random() * 2); }
    x.fillStyle = cizgi; for (let s = 0; s < h; s += 32) x.fillRect(0, s, w, 3);
  });
}
function pbr() {
  if (PBR) return PBR;
  const std = o => new T.MeshStandardMaterial(o);
  const camur = camurDokulari(3, 4), tahta = tahtaDokusu("#7a522f", "#3a2312");
  return PBR = {
    camur: std({ map: camur.renk, normalMap: camur.normal, roughness: .82 }),
    su: std({ color: 0x33383a, metalness: .9, roughness: .08 }),
    tahta: std({ map: tahta, roughness: .85 }),
    koyu: std({ map: tahtaDokusu("#4a301c", "#1f120a"), roughness: .7 }),
    yagli: std({ map: tahtaDokusu("#5a3a20", "#241407"), roughness: .18, metalness: .35 }),   // yağlı, ıslak kızak
    demir: std({ map: doku(128, 128, (x, w, h) => { x.fillStyle = "#3b3a39"; x.fillRect(0, 0, w, h); gurultu(x, w, h, ["#7a3b17", "#9a5423", "#55504a"], 200, 1, 6); }), roughness: .55, metalness: .8 }),
    halat: std({ color: 0xb89a68, roughness: 1 }),
    alev: new T.MeshBasicMaterial({ color: 0xffb23a, transparent: true, opacity: .92, blending: T.AdditiveBlending, depthWrite: false }),
    hale: new T.SpriteMaterial({ map: doku(64, 64, x => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "rgba(255,190,90,.9)"); g.addColorStop(1, "rgba(255,120,20,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }), blending: T.AdditiveBlending, depthWrite: false, transparent: true }),
    huzme: new T.MeshBasicMaterial({ map: doku(64, 128, x => { for (let i = 0; i < 64; i++) { const g = x.createLinearGradient(0, 0, 0, 128), a = Math.sin(i / 63 * Math.PI) * .5; g.addColorStop(0, `rgba(255,226,170,${a})`); g.addColorStop(1, "rgba(255,226,170,0)"); x.fillStyle = g; x.fillRect(i, 0, 1, 128); } }), blending: T.AdditiveBlending, depthWrite: false, transparent: true, side: T.DoubleSide }),
    sis: new T.SpriteMaterial({ map: doku(64, 64, x => { const g = x.createRadialGradient(32, 32, 4, 32, 32, 32); g.addColorStop(0, "rgba(235,225,215,.45)"); g.addColorStop(1, "rgba(235,225,215,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }), depthWrite: false, transparent: true }),
  };
}

// ---- kumaş: tek geometri her karede dalgalanır, bütün sancak ve yelkenler onu paylaşır
const kumaslar = [];
function kumas(w, h, gen) {
  const g = new T.PlaneGeometry(w, h, 14, 8), taban = g.attributes.position.array.slice();
  kumaslar.push({ g, taban, w, gen }); return g;
}
const bayrakGeo = kumas(2.2, 1.3, .22), yelkenGeo = kumas(5.4, 4, .35);
const bayrakMat = new T.MeshLambertMaterial({ side: T.DoubleSide, map: doku(256, 152, (x, w, h) => {
  x.fillStyle = "#b5121b"; x.fillRect(0, 0, w, h);
  x.fillStyle = "#fff"; x.beginPath(); x.arc(112, 76, 46, 0, 7); x.fill();
  x.fillStyle = "#b5121b"; x.beginPath(); x.arc(130, 76, 38, 0, 7); x.fill();
}) });
const yelkenMat = new T.MeshLambertMaterial({ side: T.DoubleSide, map: doku(256, 192, (x, w, h) => {
  x.fillStyle = "#e4d7b8"; x.fillRect(0, 0, w, h);
  x.fillStyle = "rgba(150,40,30,.75)"; for (let i = 20; i < w; i += 70) x.fillRect(i, 0, 26, h);
  gurultu(x, w, h, ["rgba(90,70,40,.12)"], 120, 3, 14);
}) });

// ---- sahne parçaları
const alevler1453 = [], askerler = [];
const birikintiGeo = () => geo("birikinti", () => {
  const s = new T.Shape(); for (let i = 0; i <= 20; i++) { const a = i / 20 * Math.PI * 2, r = 1 + Math.sin(a * 3) * .22 + Math.sin(a * 5 + 2) * .14; s[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r); }
  return new T.ShapeGeometry(s).rotateX(-Math.PI / 2);
});
const uzanti = (g, a, b, r, m) => {                    // iki nokta arasına çubuk / halat
  const v = new T.Vector3().subVectors(b, a), c = parca(g, geo(`cubuk${r}`, () => new T.CylinderGeometry(r, r, 1, 6)), m, 0, 0, 0);
  c.position.copy(a).addScaledVector(v, .5); c.scale.y = v.length(); c.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize()); return c;
};
const vek = (x, y, z) => new T.Vector3(x, y, z);
const boru = (g, noktalar, r, m, ad) => parca(g, geo(ad, () => new T.TubeGeometry(new T.CatmullRomCurve3(noktalar.map(p => vek(...p))), 24, r, 6)), m);

// kadırga: kaburgalar, tek tek gövde tahtaları, küpeşte, kürekler, kızak, kütükler, direk
function kadirga() {
  const g = new T.Group(), P = pbr();
  for (const yan of [-1, 1]) {
    for (let j = 0; j < 7; j++) {
      const y = .75 + j * .27, z = yan * (.5 + Math.sin((j + 1) / 8 * Math.PI / 2) * 1.05);
      boru(g, [[-5.2, y + 1.1, 0], [-3.9, y + .25, z * .7], [-1.5, y, z], [1.5, y, z], [3.9, y + .3, z * .7], [5.2, y + 1.3, 0]], .15, j % 2 ? P.tahta : P.koyu, `tahta${j}${yan}`);
    }
    boru(g, [[-5.2, 3.75, 0], [-3.9, 2.95, yan * 1.15], [-1.5, 2.7, yan * 1.62], [1.5, 2.7, yan * 1.62], [3.9, 3, yan * 1.15], [5.2, 3.95, 0]], .09, P.koyu, `kupeste${yan}`);
    for (let x = -3.2; x <= 3.2; x += .8) {
      uzanti(g, vek(x, 2.72, yan * 1.55), vek(x, 3.1, yan * 1.6), .05, P.koyu);
      uzanti(g, vek(x, 2, yan * 1.5), vek(x - 1, .9, yan * 2.9), .05, P.tahta);
      kutu(g, .5, .06, .22, P.tahta, x - 1.1, .82, yan * 3).rotation.z = .7;
    }
    kutu(g, 11, .22, .34, P.yagli, 0, .24, yan * 1.1);
  }
  for (let x = -3.5; x <= 3.5; x += 1) boru(g, [[x, 2.6, -1.55], [x, 1.2, -1.2], [x, .65, 0], [x, 1.2, 1.2], [x, 2.6, 1.55]], .07, P.koyu, `kaburga${x}`);
  kutu(g, 7.6, .12, 2.7, P.tahta, 0, 2.35, 0);
  for (let x = -5; x <= 5; x += 1.25) silindir(g, .17, .17, 3.2, P.yagli, x, .02, 0, 10).rotation.x = Math.PI / 2;
  silindir(g, .1, .16, 6.4, P.koyu, 0, 5.4, 0, 10);
  uzanti(g, vek(-2.9, 7.6, .16), vek(2.9, 7.6, .16), .07, P.koyu);
  for (const x of [-5, 5]) uzanti(g, vek(0, 8.5, 0), vek(x, 3.7, 0), .025, P.halat);
  for (const x of [-4.6, 4.6]) for (const z of [-.9, .9]) silindir(g, .14, .14, .3, P.demir, x, 1.2, z, 10);
  return g;
}
kadirga.canli = g => {
  const yelken = new T.Mesh(yelkenGeo, yelkenMat); yelken.position.set(0, 5.5, .25); g.add(yelken);
  const b = new T.Mesh(bayrakGeo, bayrakMat); b.position.set(1.15, 8, 0); g.add(b);
};
function cadir() {
  const g = new T.Group(), n = evNo++, renk = [0x9b1c1c, 0x2f5f3a, 0xb9893a][n % 3], P = pbr();
  silindir(g, 2.2, 2.4, 2, 0xe2d4b0, 0, 1, 0, 14); koni(g, 2.7, 2.1, renk, 0, 3.05, 0, 14);
  for (let i = 0; i < 7; i++) kutu(g, .18, 2, .06, renk, Math.sin(i * .9) * 2.28, 1, Math.cos(i * .9) * 2.28).rotation.y = i * .9;
  kure(g, .16, 0xd9a441, 0, 4.2, 0);
  for (const x of [-2.8, 2.8]) { silindir(g, .35, .35, .8, P.tahta, x, .4, 1.6, 10); silindir(g, .36, .36, .08, P.demir, x, .65, 1.6, 10); }
  return g;
}
function servi() {
  const g = new T.Group();
  silindir(g, .1, .16, 1, 0x4a3220, 0, .5, 0, 7);
  koni(g, .8, 3.4, 0x1f3b27, 0, 2.5, 0, 9); koni(g, .6, 2.2, 0x254630, 0, 4, 0, 9);
  return g;
}
function mesale() {
  const g = new T.Group(), P = pbr();
  silindir(g, .06, .09, 2.2, P.koyu, 0, 1.1, 0, 7); silindir(g, .17, .1, .3, P.demir, 0, 2.3, 0, 8);
  return g;
}
mesale.canli = g => {
  const P = pbr(), a = new T.Mesh(geo("alevk", () => new T.ConeGeometry(.17, .7, 8)), P.alev); a.position.y = 2.75; g.add(a);
  const h = new T.Sprite(P.hale); h.position.y = 2.7; h.scale.setScalar(2.4); g.add(h);
  alevler1453.push(a);
};
function camurYigini() {                               // yer değiştirmeli (displacement) çamur, su birikintisi, taşlar
  const g = new T.Group(), n = evNo++, P = pbr();
  const yer = new T.PlaneGeometry(6.6, 14, 24, 40).rotateX(-Math.PI / 2), p = yer.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), kenar = Math.min(1, (3.3 - Math.abs(x)) * 2, (7 - Math.abs(z)) * 2);
    p.setY(i, Math.max(0, kenar) * (.16 + Math.sin(x * 2.3 + n) * Math.cos(z * 1.4) * .16 + Math.sin(z * 3.7 + x * 5) * .05));
  }
  yer.computeVertexNormals();
  const m = parca(g, yer, P.camur, 0, -.03, 0); m.castShadow = false;
  for (let i = 0; i < 3; i++) parca(g, birikintiGeo(), P.su, Math.sin(n * 3 + i * 2) * 1.8, .16, i * 4 - 4).scale.set(.8, 1, .5 + (i % 2) * .5);
  for (let i = 0; i < 6; i++) parca(g, geo("cakil", () => new T.DodecahedronGeometry(.22, 0)), 0x6f675d, Math.sin(n + i * 4.1) * 2.9, .18, Math.cos(n + i * 2.7) * 6.4);
  return g;
}
camurYigini.canli = g => { const s = new T.Sprite(pbr().sis); s.position.set(0, 1.1, 0); s.scale.set(9, 2.6, 1); g.add(s); };
function huzme() { return new T.Group(); }
huzme.canli = g => {
  for (let i = 0; i < 2; i++) { const m = new T.Mesh(geo("huzmeg", () => new T.PlaneGeometry(2.2, 14)), pbr().huzme); m.position.set(i * 1.6, 5.5, -i * 2.5); m.rotation.z = -.55; g.add(m); }
};
// her eklem grubunun düz parçalarını köşe rengiyle tek ağa indirir (hareket korunur)
const tekRenkMat = new T.MeshLambertMaterial({ vertexColors: true });
function sikistir(kok) {
  const gruplar = []; kok.traverse(o => { if (!o.isMesh) gruplar.push(o); });
  for (const grup of gruplar) {
    const L = grup.children.filter(o => o.isMesh && !o.children.length);
    if (L.length < 2) continue;
    const konum = [], normal = [], renk = [];
    for (const m of L) {
      m.updateMatrix();
      const g = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(m.matrix), c = m.material.color;
      konum.push(...g.attributes.position.array); normal.push(...g.attributes.normal.array);
      for (let i = 0; i < g.attributes.position.count; i++) renk.push(c.r, c.g, c.b);
      g.dispose(); grup.remove(m);
    }
    const g = new T.BufferGeometry();
    for (const [ad, d] of [["position", konum], ["normal", normal], ["color", renk]]) g.setAttribute(ad, new T.Float32BufferAttribute(d, 3));
    const yeni = new T.Mesh(g, tekRenkMat); yeni.userData.sikisik = true; grup.add(yeni);
  }
}
// halat çeken asker
function askerYap(i) {
  const ids = ["kerem", "mert", "kerem"], s = surucuYap(ids[i % 3], "yaya", 0, [0x8e1c1c, 0x1f4d3a, 0x274b7a][i % 3]);
  const P = pbr();
  kubbe(s.kok, .34, P.demir, 0, 2.43, .02); koni(s.kok, .09, .32, P.demir, 0, 2.9, .02, 8); silindir(s.kok, .36, .36, .07, 0xd9a441, 0, 2.43, .02, 18);
  sikistir(s.kok); s.kok.traverse(o => o.frustumCulled = false);
  return s;
}

// ---- yol üstü su birikintileri
function yolBirikintisi() {
  const g = new T.Group(), n = evNo++, P = pbr();
  for (let i = 0; i < 2; i++) parca(g, birikintiGeo(), P.su, Math.sin(n * 5 + i * 3) * 2.4, .02, i * 6).scale.set(.55, 1, .9);
  return g;
}

// ---- karşı kıyı: Haliç, surlar, Galata, Ayasofya (1453: minare yok)
const ufuk = new T.Group(); ufuk.visible = false; scene.add(ufuk);
const pencereMat = new T.MeshBasicMaterial({ color: 0xffc766, fog: false });
function ufukKur() {
  const m = c => new T.MeshBasicMaterial({ color: c, fog: false });
  const sur = m(0x8f7b78), sur2 = m(0x7c6a6c), ev = m(0x9a8583), catı = m(0x8a5b56), ayas = m(0xa9756a), kursun = m(0x747f92);
  kutu(ufuk, 520, .5, 44, new T.MeshStandardMaterial({ color: 0x3d6478, metalness: .9, roughness: .15, fog: false }), 0, .3, -232);
  kutu(ufuk, 520, 7, 2, sur, 0, 3.5, -258);
  for (let x = -250; x <= 250; x += 17) { kutu(ufuk, 5, 11, 3, sur2, x, 5.5, -257); for (const d of [-1.6, 0, 1.6]) kutu(ufuk, 1, 1.2, 3, sur2, x + d, 11.6, -257); }
  for (let i = 0; i < 110; i++) {
    const x = (i * 47 % 500) - 250, h = 6 + i * 13 % 9, y = 5 + i * 7 % 8;
    kutu(ufuk, 5, h, 3, ev, x, y + h / 2, -266 - i % 4 * 3); koni(ufuk, 4, 2.5, catı, x, y + h + 1.2, -266 - i % 4 * 3, 4);
    if (i % 2) kutu(ufuk, .8, 1.1, .2, pencereMat, x, y + h / 2, -264 - i % 4 * 3);
  }
  // Ayasofya: ana kubbe, yarım kubbeler, payandalar
  const ax = 38;
  kutu(ufuk, 46, 20, 16, ayas, ax, 13, -262); kutu(ufuk, 30, 8, 14, ayas, ax, 27, -262);
  kubbe(ufuk, 13, kursun, ax, 31, -258); silindir(ufuk, .3, .3, 4, m(0xd9a441), ax, 46, -258, 6);
  for (const d of [-16, 16]) kubbe(ufuk, 8, kursun, ax + d, 25, -256);
  for (const d of [-24, -9, 9, 24]) kutu(ufuk, 4, 24, 5, sur2, ax + d, 14, -253);
  for (let i = -5; i <= 5; i++) kutu(ufuk, 1, 2, .3, pencereMat, ax + i * 2.2, 28, -254.8);
  // Galata Kulesi
  silindir(ufuk, 6, 7, 30, sur, -52, 17, -250, 18); silindir(ufuk, 7.2, 6.4, 2, sur2, -52, 33, -250, 18); koni(ufuk, 6.6, 12, m(0x56606e), -52, 40, -250, 18);
  for (let i = -2; i <= 2; i++) kutu(ufuk, .9, 1.8, .3, pencereMat, -52 + i * 2.2, 29, -243.6);
  const ay = new T.Mesh(new T.CircleGeometry(6, 32), m(0xfff6da)); ay.position.set(-55, 58, -280); ufuk.add(ay);
}

// ---- meşale ışığı: iki ışık bütün meşaleler adına titrer
const atesIsik = [-1, 1].map(k => { const l = new T.PointLight(0xff8a2a, 0, 26, 1.6); l.position.set(k * 4.8, 3, k < 0 ? -4 : -14); scene.add(l); return l; });

// ---- bitiş: beyaz atıyla Fatih elini kaldırır, toplar ateşlenir
let toren = null;
function fatihYap() {
  const s = surucuYap("haci", "at", 0, 0x8e1c1c), beyaz = boya(0xf1ede4, .75), gri = boya(0xd8d2c6, .9);
  s.kok.traverse(o => { if (!o.isMesh) return; const c = o.material.color?.getHex(); if (c === 0x8a4b24) o.material = beyaz; else if (c === 0x2a1608) o.material = gri; });
  const sarik = boya(0xf7f4ec, .8);
  kure(s.kok, .36, sarik, 0, 3.08, .14).scale.y = .72; kure(s.kok, .17, boya(0x8e1c1c), 0, 3.3, .14);
  s.canlandir(0, false); sikistir(s.kok);
  s.kok.traverse(o => o.frustumCulled = false);
  return s;
}
function topYap(P) {
  const g = new T.Group();
  silindir(g, .34, .46, 2.6, P.demir, 0, .95, 0, 16).rotation.x = -Math.PI / 2 + .12;
  for (const z of [-1, -.3, .5]) parca(g, geo("topbilezik", () => new T.TorusGeometry(.43, .06, 8, 20)), 0xb07a2c, 0, .95 - z * .12, z);
  for (const x of [-.6, .6]) silindir(g, .55, .55, .18, P.koyu, x, .55, .4, 16).rotation.z = Math.PI / 2;
  kutu(g, 1, .25, 2, P.koyu, 0, .5, .4);
  return g;
}
// bitiş kapısı grubuna törenin parçalarını ekler
function torenKur(kapi) {
  const P = pbr(), fatih = fatihYap(); fatih.kok.position.set(-4.7, 0, 2); fatih.kok.scale.setScalar(1.45); fatih.kok.rotation.y = Math.PI * 1.15; kapi.add(fatih.kok);
  const toplar = [4.9, 6.6, -7.4].map((x, i) => {
    const g = topYap(P); g.scale.setScalar(1.3); g.position.set(x, 0, -i * .8); kapi.add(g);
    const alev = new T.Sprite(P.hale); alev.position.set(x, 1.15, -i * .8 - 1.8); alev.visible = false; kapi.add(alev);
    const duman = new T.Sprite(P.sis.clone()); duman.position.copy(alev.position); duman.visible = false; kapi.add(duman);
    return { alev, duman, zaman: .9 + i * .45 };
  });
  toren = { kapi, fatih, toplar, t: -1 };
}
function gumburtu() {
  if (!ses) return;
  const o = ses.createOscillator(), g = ses.createGain(), t = ses.currentTime;
  o.type = "sawtooth"; o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(25, t + .6);
  g.gain.setValueAtTime(.5, t); g.gain.exponentialRampToValueAtTime(.001, t + .7);
  o.connect(g).connect(ses.destination); o.start(t); o.stop(t + .7);
}

const fetihte = () => haritaAd === "fetih";
// her karede: kumaş, alev, asker ve tören
function fetihCanlandir(ms, dt) {
  if (!fetihte()) return;
  const s = ms / 1000;
  for (const k of kumaslar) {
    const p = k.g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = k.taban[i * 3], y = k.taban[i * 3 + 1], uc = (x + k.w / 2) / k.w;
      p.setZ(i, Math.sin(uc * 7 - s * 6 + y) * k.gen * (k.gen > .3 ? Math.sin(uc * Math.PI) + .3 : uc));
    }
    p.needsUpdate = true; k.g.computeVertexNormals();
  }
  alevler1453.forEach((a, i) => { a.scale.set(1 + Math.sin(s * 17 + i) * .18, 1 + Math.sin(s * 23 + i * 2) * .3, 1); a.rotation.z = Math.sin(s * 9 + i) * .12; });
  atesIsik.forEach((l, i) => l.intensity = 26 + Math.sin(s * 19 + i * 3) * 6 + Math.random() * 4);
  askerler.forEach((a, i) => a.s.canlandir(s * 5 + i * 1.3, false));
  if (toren?.kapi.parent) {
    if (toren.t < 0 && toren.kapi.position.z > -42) toren.t = 0;
    if (toren.t >= 0) {
      toren.t += dt;
      // emir: sağ kol yukarı
      const kol = toren.fatih.insan.kollar[1]; const a = Math.min(1, toren.t / .7);
      kol.kok.rotation.set(1.05 + a * 1.75, 0, .07 + a * .25); kol.eklem.rotation.x = .35 * (1 - a);
      for (const t of toren.toplar) {
        const u = toren.t - t.zaman;
        if (u >= 0 && !t.patladi) { t.patladi = true; gumburtu(); }
        t.alev.visible = u >= 0 && u < .25; t.alev.scale.setScalar(2 + u * 14);
        t.duman.visible = u >= .1 && u < 2.5; t.duman.scale.setScalar(1.5 + u * 2.5); t.duman.material.opacity = Math.max(0, 1 - u / 2.5);
      }
    }
  }
}

// harita değişince çağrılır
function fetihKur(acik) {
  const P = acik ? pbr() : null;
  ufuk.visible = acik; if (acik && !ufuk.children.length) ufukKur();
  askerler.forEach(a => { scene.remove(a.s.kok); a.s.kok.traverse(o => o.userData.sikisik && o.geometry.dispose()); }); askerler.length = 0; alevler1453.length = 0; toren = null;
  atesIsik.forEach(l => l.intensity = 0);
  for (const [zemin, rx, ry] of [[zeminMat.yol, 1, 34], [zeminMat.kaldirim, 1, 34]]) {
    zemin.normalMap?.dispose(); zemin.normalMap = null;
    if (acik) { const d = camurDokulari(rx, ry); zemin.map?.dispose(); zemin.map = d.renk; zemin.normalMap = d.normal; }
    zemin.needsUpdate = true;
  }
  cizgiler.forEach(c => c.visible = !acik); seritBoyasi.forEach(c => c.visible = !acik);
  camera.far = 420;
}
// yol kenarı: kadırga alayı, çadırlar, çamur, meşaleler, askerler
function fetihDiz() {
  for (let i = 0; i < 16; i++) {
    const z = -i * 14 + 4;
    for (const [k, x] of [[-1, -7.4], [1, 7.4]]) kenaraKoy(yapi(camurYigini), x, z - (k > 0 ? 3 : 0));
    const sol = i % 4 === 1 ? cadir : i % 2 ? servi : kadirga, sag = i % 4 === 3 ? cadir : i % 2 ? servi : kadirga;
    if (i % 2 === 0) { kenaraKoy(yapi(kadirga), -9.2, z); } else kenaraKoy(yapi(sol === kadirga ? servi : sol), -14.5, z);
    if (i % 2 === 1) { kenaraKoy(yapi(kadirga), 9.2, z - 3); } else kenaraKoy(yapi(sag === kadirga ? servi : sag), 14.5, z - 3);
    for (const x of [-4.6, 4.6]) kenaraKoy(yapi(mesale), x, z - 7);
    kenaraKoy(yapi(yolBirikintisi), 0, z - 5);
    if (i % 5 === 0) { const h = yapi(huzme); h.position.set(-7, 0, z - 9); scene.add(h); manzara.push(h); }
  }
  // kadırgaları çeken askerler (yalnız yakın olanlar, manzarayla birlikte akar)
  for (let i = 0; i < 6; i++) {
    const yan = i % 2 ? 1 : -1, s = askerYap(i), z = -(i >> 1) * 28 - 8 - (i % 2) * 5;
    s.kok.position.set(yan * 5.3, 0, z); scene.add(s.kok); manzara.push(s.kok); askerler.push({ s });
    const halat = new T.Group(); uzanti(halat, vek(0, 1.5, 0), vek(yan * 2.6, 1.7, 6), .045, pbr().halat);
    halat.position.set(yan * 5.3, 0, z); halat.traverse(o => o.frustumCulled = false); scene.add(halat); manzara.push(halat);
  }
  // telefon için: sahne parçaları gölge atmaz, ekran dışındakiler çizilmez
  for (const m of manzara) m.traverse(o => { o.castShadow = false; if (o.isMesh && !askerler.some(a => a.s.kok === m)) o.frustumCulled = true; });
}
