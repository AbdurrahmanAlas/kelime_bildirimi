// Yol kenarı reklam panoları (kelime + varsa gerçek mekan fotoğrafı) ve çizim yükünü azaltan birleştirme.
"use strict";

// derle.js, kosu/foto/liste.json varsa fotoğrafları FOTOLAR olarak gömer
const FOTO = (typeof FOTOLAR !== "undefined" ? FOTOLAR : []).map(f => { const r = new Image(); r.onload = () => panolar.filter(p => p.fotolu).forEach(panoCiz); r.src = f.src; return { ...f, resim: r }; });
const PANO_RENK = [["#b3261e", "#ffffff"], ["#0f3d63", "#ffffff"], ["#f2b01e", "#14233a"], ["#15803d", "#ffffff"], ["#6d28d9", "#ffffff"]];
const panolar = [];
let panoNo = 0;

function panoCiz(p) {
  const { x, w, h } = p, no = panoNo++;
  const foto = p.fotolu && FOTO.length ? FOTO[no % FOTO.length] : null;
  if (foto && foto.resim.complete && foto.resim.width) {
    const o = Math.max(w / foto.resim.width, h / foto.resim.height), gw = w / o, gh = h / o;
    x.drawImage(foto.resim, (foto.resim.width - gw) / 2, (foto.resim.height - gh) / 2, gw, gh, 0, 0, w, h);
    x.fillStyle = "rgba(0,0,0,.6)"; x.fillRect(0, h - 74, w, 74);
    x.fillStyle = "#fff"; x.textAlign = "left"; x.textBaseline = "alphabetic";
    x.font = "bold 36px system-ui,sans-serif"; x.fillText(foto.ad, 14, h - 34, w - 28);
    x.font = "18px system-ui,sans-serif"; x.fillText(`📷 ${foto.yazar} · ${foto.lisans} · Wikimedia`, 14, h - 10, w - 28);
  } else {
    const A = asamalar(), s = A[Math.min(asamaNo(), A.length - 1)], L = s?.words?.length ? s.words : [["hello", "merhaba", "👋"]], k = L[(no * 7) % L.length], [zemin, yazi] = PANO_RENK[no % PANO_RENK.length];
    x.fillStyle = zemin; x.fillRect(0, 0, w, h);
    x.strokeStyle = yazi; x.lineWidth = 8; x.strokeRect(12, 12, w - 24, h - 24);
    x.fillStyle = yazi; x.textAlign = "center"; x.textBaseline = "middle";
    x.font = "72px system-ui,sans-serif"; if (k[2]) x.fillText(k[2], w / 2, 76);
    x.font = "bold 74px system-ui,sans-serif"; x.fillText(k[0], w / 2, k[2] ? 172 : 130, w - 50);
    x.font = "44px system-ui,sans-serif"; x.fillText(k[1], w / 2, k[2] ? 250 : 230, w - 50);
  }
  p.doku.needsUpdate = true;
}
let cerceve = null;
function panoCercevesi() {                          // bütün panolar aynı birleştirilmiş çerçeveyi paylaşır
  if (cerceve) return cerceve;
  const g = new T.Group(), isik = new T.MeshBasicMaterial({ color: 0xfff1c4 });
  kutu(g, 3.16, 2.04, .1, 0x2b2f36, 0, 3.1, 0);
  for (const x of [-1.1, 1.1]) silindir(g, .07, .09, 2.1, 0x8a9099, x, 1.05, -.05, 8);
  for (const x of [-.8, .8]) { kutu(g, .06, .06, .5, 0x2b2f36, x, 4.2, .2); kure(g, .08, isik, x, 4.18, .45); }
  return cerceve = birlestir(g);
}
function panoYap(fotolu) {
  const g = new T.Group(), c = document.createElement("canvas"); c.width = 512; c.height = 320;
  const doku = new T.CanvasTexture(c); doku.colorSpace = T.SRGBColorSpace; doku.anisotropy = 4;
  const levha = new T.Mesh(geo("panolevha", () => new T.PlaneGeometry(3, 1.88)), new T.MeshBasicMaterial({ map: doku }));
  levha.position.set(0, 3.1, .07); g.add(levha, panoCercevesi().clone());
  const p = { g, x: c.getContext("2d"), w: 512, h: 320, doku, fotolu, z: 0 };
  panoCiz(p); g.userData.canli = true;
  return p;
}
// haritaKur her harita için çağırır
function panoDiz(ad) {
  for (const p of panolar) { p.doku.dispose(); p.g.children[0].material.dispose(); }
  panolar.length = 0;
  const h = HARITALAR[ad];
  if (h.rota || h.fetih) return;                    // uçuş rotası ve 1453'te pano olmaz
  const uzak = h.londra ? 7.9 : 6.2;
  for (let i = 0; i < 8; i++) {
    const yan = i % 2 ? 1 : -1, p = panoYap(i % 4 === 1);
    p.g.scale.setScalar(1.25); p.g.position.set(yan * uzak, 0, -i * 28 - 12); p.g.rotation.y = -yan * .42; p.z = p.g.position.z;
    scene.add(p.g); manzara.push(p.g); panolar.push(p);
  }
}
function panoCanlandir() {
  for (const p of panolar) {
    if (p.g.position.z < p.z - 100) panoCiz(p);     // arkadan öne geçen pano yeni kelime gösterir
    p.z = p.g.position.z;
  }
}

// ---- çizim yükü: aynı 28 m dilimindeki durağan parçalar malzemeye göre tek ağda toplanır
const DILIM = 28;
function manzaraBirlestir() {
  const kumasGeo = new Set(kumaslar.map(k => k.g)), oynak = new Set([...alevler1453, ...askerler.map(a => a.s.kok), ...otobusler]);
  const dilimler = new Map(), m4 = new T.Matrix4();
  for (const oge of manzara) {
    if (oynak.has(oge) || oge.userData.canli) continue;
    const no = Math.round(oge.position.z / DILIM);
    oge.updateMatrixWorld(true);
    oge.traverse(o => {
      const g = o.geometry, m = o.material;
      if (!o.isMesh || o.isInstancedMesh || oynak.has(o) || kumasGeo.has(g) || Array.isArray(m) || m.transparent || m.vertexColors) return;
      if (!g.attributes.position || !g.attributes.normal || !g.attributes.uv) return;
      const anahtar = `${no}|${m.uuid}|${+o.castShadow}`;
      if (!dilimler.has(anahtar)) dilimler.set(anahtar, { no, m, golge: o.castShadow, L: [] });
      dilimler.get(anahtar).L.push(o);
    });
  }
  const kokler = new Map();
  for (const { no, m, golge, L } of dilimler.values()) {
    if (L.length < 2) continue;
    if (!kokler.has(no)) {
      const k = new T.Group(); k.position.z = no * DILIM; k.userData.pay = DILIM / 2 + 8; k.userData.birlesik = true;
      scene.add(k); manzara.push(k); kokler.set(no, k);
    }
    m4.makeTranslation(0, 0, -no * DILIM);
    const parcalar = L.map(o => {
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      g.applyMatrix4(o.matrixWorld).applyMatrix4(m4); o.removeFromParent(); return g;
    });
    const g = new T.BufferGeometry();
    for (const [ad, n] of [["position", 3], ["normal", 3], ["uv", 2]]) {
      const dizi = new Float32Array(parcalar.reduce((t, p) => t + p.attributes[ad].count * n, 0));
      let i = 0;
      for (const p of parcalar) { dizi.set(p.attributes[ad].array, i); i += p.attributes[ad].array.length; }
      g.setAttribute(ad, new T.BufferAttribute(dizi, n));
    }
    parcalar.forEach(p => p.dispose());
    const ag = new T.Mesh(g, m); ag.castShadow = golge; ag.receiveShadow = true; ag.frustumCulled = false;
    kokler.get(no).add(ag);
  }
}
