// Canlılık: kaldırımda tezahürat eden insanlar, sokak bayrakları, balonlar, çiçekler, bulutlar.
// Hepsi örneklenmiş (InstancedMesh) çizilir; telefona yükü birkaç çizim çağrısıdır.
"use strict";

const CANLI_RENK = [0xef233c, 0x118ab2, 0xffb703, 0x06d6a0, 0x8338ec, 0xff6b35, 0xff4d8d, 0x3a86ff, 0x80b918, 0xf4f1de];
const TEN = [0xf0c4a4, 0xe0aa84, 0xcf9470, 0xb97a52, 0x8d5a3b];
const SACR = [0x141010, 0x33221a, 0x5a3018, 0xc9862f, 0xb9b9b9, 0x7f1d1d];
const SEYIRCI = 36, BAYRAK_SIRA = 8, BALON = 30, CICEK = 64, KALABALIK_BOY = 224;

// köşe renkli parçaları tek geometride toplar
function renkliGeo(parcalar) {
  const L = parcalar.map(([g, renk]) => {
    const y = g.index ? g.toNonIndexed() : g, c = new T.Color(renk), n = y.attributes.position.count, d = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) d.set([c.r, c.g, c.b], i * 3);
    y.setAttribute("color", new T.BufferAttribute(d, 3)); return y;
  });
  const g = new T.BufferGeometry();
  for (const ad of ["position", "normal", "color"]) {
    const d = new Float32Array(L.reduce((t, p) => t + p.attributes[ad].count * 3, 0));
    let i = 0; for (const p of L) { d.set(p.attributes[ad].array, i); i += p.attributes[ad].array.length; }
    g.setAttribute(ad, new T.BufferAttribute(d, 3));
  }
  return g;
}

let kalabalik = null;
function kalabalikKur() {
  const kok = new T.Group(); scene.add(kok);
  const boyali = () => new T.MeshStandardMaterial({ roughness: .75 });
  const kopya = (geom, adet, mat_ = boyali()) => {
    const m = new T.InstancedMesh(geom, mat_, adet); m.frustumCulled = false; kok.add(m); return m;
  };
  const kose = () => new T.MeshStandardMaterial({ vertexColors: true, roughness: .8 });
  const bacak = renkliGeo([[new T.CapsuleGeometry(.09, .55, 3, 8).translate(-.12, .4, 0), 0x2f3b52], [new T.CapsuleGeometry(.09, .55, 3, 8).translate(.12, .4, 0), 0x2f3b52],
    [new T.BoxGeometry(.16, .1, .28).translate(-.12, .06, .05), 0xffffff], [new T.BoxGeometry(.16, .1, .28).translate(.12, .06, .05), 0xffffff]]);
  const govde = new T.CapsuleGeometry(.24, .38, 4, 12).scale(1, 1, .72).translate(0, 1.08, 0);
  const bas = new T.SphereGeometry(.21, 16, 12).translate(0, 1.66, 0);
  const yuz = renkliGeo([...[-.075, .075].flatMap(x => [[new T.SphereGeometry(.04, 8, 6).translate(x, 1.69, .18), 0xffffff], [new T.SphereGeometry(.022, 8, 6).translate(x, 1.69, .215), 0x1b1410]]),
    [new T.TorusGeometry(.065, .016, 6, 12, Math.PI).rotateZ(Math.PI).translate(0, 1.61, .197), 0x9b2c2c]]);
  const sac = new T.SphereGeometry(.23, 14, 8, 0, Math.PI * 2, 0, Math.PI * .52).rotateX(-.3).translate(0, 1.7, -.01);
  const kol = new T.CapsuleGeometry(.065, .42, 3, 8).translate(0, -.27, 0);
  const k = {
    kok, bacak: kopya(bacak, SEYIRCI, kose()), govde: kopya(govde, SEYIRCI), bas: kopya(bas, SEYIRCI), yuz: kopya(yuz, SEYIRCI, kose()),
    sac: kopya(sac, SEYIRCI), kollar: kopya(kol, SEYIRCI * 2), kisiler: [], cosku: 0,
  };
  for (let i = 0; i < SEYIRCI; i++) {
    const yan = i % 2 ? 1 : -1;
    k.kisiler.push({ yan, z: -(i >> 1) * (KALABALIK_BOY / (SEYIRCI / 2)) - Math.random() * 6, kay: Math.random() * .6, faz: Math.random() * 7, boy: .82 + Math.random() * .3, hal: i % 3 });
  }
  const renk = new T.Color();
  k.boyaVer = (palet) => {
    for (let i = 0; i < SEYIRCI; i++) {
      const ust = palet[(i * 7 + 3) % palet.length];
      k.govde.setColorAt(i, renk.set(ust)); k.bas.setColorAt(i, renk.set(TEN[(i * 3) % TEN.length]));
      k.sac.setColorAt(i, renk.set(SACR[(i * 5) % SACR.length]));
      k.kollar.setColorAt(i * 2, renk.set(ust)); k.kollar.setColorAt(i * 2 + 1, renk.set(ust));
    }
    for (const m of [k.govde, k.bas, k.sac, k.kollar]) m.instanceColor.needsUpdate = true;
  };

  // sokağın üstüne gerilmiş üçgen bayraklar
  const uc = [];
  for (let i = 0; i < 17; i++) {
    const x = -4.6 + i * .575, sark = -Math.sin(i / 16 * Math.PI) * .55, g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute([x - .22, sark, 0, x + .22, sark, 0, x, sark - .55, 0], 3));
    g.setAttribute("normal", new T.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
    uc.push([g, CANLI_RENK[i % 9]]);
    uc.push([new T.BoxGeometry(.6, .025, .025).translate(x + .28, sark, 0), 0x333333]);
  }
  k.bayrak = kopya(renkliGeo(uc), BAYRAK_SIRA, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }));

  const balonGeo = renkliGeo([[new T.SphereGeometry(.34, 14, 10).scale(1, 1.2, 1), 0xffffff], [new T.ConeGeometry(.07, .14, 8).translate(0, -.47, 0), 0xffffff], [new T.BoxGeometry(.012, 1.3, .012).translate(0, -1.18, 0), 0xdddddd]]);
  k.balon = kopya(balonGeo, BALON, new T.MeshStandardMaterial({ vertexColors: true, roughness: .25, metalness: .1 }));
  for (let i = 0; i < BALON; i++) k.balon.setColorAt(i, renk.set(CANLI_RENK[i % 9]));

  const yesil = [[new T.SphereGeometry(.2, 8, 6).scale(1, .6, 1).translate(0, .14, 0), 0x2f9e44]];
  for (let i = 0; i < 6; i++) yesil.push([new T.SphereGeometry(.07, 6, 5).translate(Math.cos(i * 1.05) * .17, .27 + (i % 2) * .05, Math.sin(i * 1.05) * .17), CANLI_RENK[(i * 2) % 9]]);
  k.cicek = kopya(renkliGeo(yesil), CICEK, kose());

  // gökte süzülen bulutlar
  const bulutDoku = doku(256, 128, x => {
    for (let i = 0; i < 26; i++) {
      const cx = 40 + Math.random() * 176, cy = 56 + Math.random() * 34, r = 18 + Math.random() * 30, g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0, "rgba(255,255,255,.75)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 256, 128);
    }
  });
  k.bulutlar = [...Array(7)].map((_, i) => {
    const s = new T.Sprite(new T.SpriteMaterial({ map: bulutDoku, transparent: true, depthWrite: false, fog: false }));
    s.position.set(-150 + i * 50, 34 + (i * 13) % 30, -210 - (i % 3) * 25); s.scale.set(46 + (i % 3) * 14, 20 + (i % 2) * 6, 1); kok.add(s); return s;
  });

  // doğru cevapta seyircinin konuşma balonları
  k.sozler = [["Great!", "Harika!"], ["Well done!", "Aferin!"], ["Go go!", "Hadi!"], ["Super!", "Süper!"]].map(([en, tr]) => {
    const s = new T.Sprite(new T.SpriteMaterial({ map: doku(256, 128, x => {
      x.fillStyle = "#fff"; x.beginPath(); x.roundRect(6, 6, 244, 104, 30); x.fill(); x.beginPath(); x.moveTo(110, 108); x.lineTo(128, 127); x.lineTo(146, 108); x.fill();
      x.textAlign = "center"; x.fillStyle = "#c1121f"; x.font = "bold 44px system-ui,sans-serif"; x.fillText(en, 128, 58, 220);
      x.fillStyle = "#14233a"; x.font = "bold 30px system-ui,sans-serif"; x.fillText(tr, 128, 96, 220);
    }), transparent: true, depthWrite: false }));
    s.scale.set(1.7, .85, 1); s.visible = false; kok.add(s); return s;
  });
  return k;
}

// hangi mekanda ne görünsün
let canliMekan = null;
function canliDiz(ad) {
  kalabalik ||= kalabalikKur();
  const k = kalabalik, h = HARITALAR[ad], senlik = ["meydan", "talas", "istanbul", "gece", "londra"].includes(ad);
  canliMekan = ad; k.cosku = 0;
  k.kok.visible = !h.rota;
  k.bayrak.visible = senlik && !h.londra;
  k.balon.visible = senlik || ad === "kapadokya";
  k.cicek.visible = !h.fetih && ad !== "erciyes" && !h.londra;
  k.bulutlar.forEach(b => b.visible = !h.karanlik && !h.fetih);
  k.kenar = h.londra ? 6.3 : 4.35;
  k.sayi = kayit.grafik === "guzel" ? SEYIRCI : senlik ? 24 : 16;
  for (const m of [k.bacak, k.govde, k.bas, k.yuz, k.sac]) m.count = k.sayi;
  k.kollar.count = k.sayi * 2;
  k.boyaVer(h.fetih ? [0xa4161a, 0x6b4226, 0x1b4332, 0xe9d8a6] : ad === "erciyes" ? [0xef233c, 0x3a86ff, 0xffb703, 0x8338ec] : CANLI_RENK);
}

const _o = new T.Object3D(), _kol = new T.Object3D(), _m = new T.Matrix4();
function canliSevinc(dogru) {
  if (surucu) surucu.kok.userData[dogru ? "sevinc" : "uzgun"] = performance.now();
  if (dogru && kalabalik) kalabalik.cosku = 3;
}
function canliCanlandir(ms, dt) {
  if (canliMekan !== haritaAd) canliDiz(haritaAd);
  const k = kalabalik, t = ms / 1000;
  k.kok.visible = !HARITALAR[haritaAd].rota && durum !== "gez";
  if (!k.kok.visible) return;
  const kosuyor = durum === "kosu" && !O.soru && !(O.bekle > 0), d = kosuyor ? (O.giris > 0 ? 5 : hiz) * dt : 0;
  k.cosku = Math.max(0, k.cosku - dt);
  let soz = 0;
  for (let i = 0; i < k.sayi; i++) {
    const p = k.kisiler[i];
    p.z += d; if (p.z > 12) p.z -= KALABALIK_BOY;
    const tez = p.hal === 0 || k.cosku > 0;                     // zıplayıp el sallayanlar
    const zipla = tez ? Math.abs(Math.sin(t * (k.cosku > 0 ? 9 : 5.5) + p.faz)) * (k.cosku > 0 ? .42 : .16) : 0;
    _o.position.set(p.yan * (k.kenar + p.kay), .02 + zipla, p.z);
    _o.rotation.set(0, -p.yan * (Math.PI / 2 - .75) + Math.sin(t * .8 + p.faz) * .15, Math.sin(t * 2.3 + p.faz) * .04);
    _o.scale.setScalar(p.boy); _o.updateMatrix();
    for (const m of [k.bacak, k.govde, k.bas, k.yuz, k.sac]) m.setMatrixAt(i, _o.matrix);
    for (const [j, x] of [[0, -.31], [1, .31]]) {
      const kalkik = tez || (p.hal === 1 && j === 1);
      _kol.position.set(x, 1.33, 0);
      _kol.rotation.set(0, 0, (j ? 1 : -1) * (kalkik ? 2.55 + Math.sin(t * 9 + p.faz + j * 2) * .4 : .14));
      _kol.updateMatrix();
      k.kollar.setMatrixAt(i * 2 + j, _m.multiplyMatrices(_o.matrix, _kol.matrix));
    }
    if (k.cosku > 0 && soz < k.sozler.length && p.z < -9 && p.z > -34) {
      const s = k.sozler[soz++]; s.visible = true;
      s.position.set(p.yan * (k.kenar - .2), 2.7 * p.boy + zipla, p.z);
    }
  }
  for (; soz < k.sozler.length; soz++) k.sozler[soz].visible = false;
  for (const m of [k.bacak, k.govde, k.bas, k.yuz, k.sac, k.kollar]) m.instanceMatrix.needsUpdate = true;

  k.z = ((k.z || 0) + d) % 28;
  _o.scale.setScalar(1);
  if (k.bayrak.visible) {
    for (let i = 0; i < BAYRAK_SIRA; i++) {
      _o.position.set(0, 7.4, k.z - i * 28 - 6); _o.rotation.set(Math.sin(t * 3 + i) * .18, 0, 0); _o.updateMatrix();
      k.bayrak.setMatrixAt(i, _o.matrix);
    }
    k.bayrak.instanceMatrix.needsUpdate = true;
  }
  if (k.balon.visible) {
    for (let i = 0; i < BALON; i++) {
      const yan = i % 2 ? 1 : -1;
      _o.position.set(yan * (k.kenar + 1 + (i % 5) * .45), 3.6 + (i % 4) * .8 + Math.sin(t * 1.4 + i) * .3, k.z - (i >> 1) * 13 + (i % 3));
      _o.rotation.set(0, 0, Math.sin(t + i) * .12); _o.updateMatrix(); k.balon.setMatrixAt(i, _o.matrix);
    }
    k.balon.instanceMatrix.needsUpdate = true;
  }
  if (k.cicek.visible) {
    k.cz = ((k.cz || 0) + d) % 7;
    for (let i = 0; i < CICEK; i++) {
      _o.position.set((i % 2 ? 1 : -1) * 3.98, 0, k.cz - (i >> 1) * 7 + 7); _o.rotation.set(0, i, 0); _o.updateMatrix(); k.cicek.setMatrixAt(i, _o.matrix);
    }
    k.cicek.instanceMatrix.needsUpdate = true;
  }
  for (const b of k.bulutlar) { b.position.x += dt * 1.1; if (b.position.x > 175) b.position.x = -175; }
}
