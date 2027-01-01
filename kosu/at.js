// Gerçekçi at: gövde, boyun ve baş işaretli uzaklık alanından (SDF) tek parça örülür,
// bacaklar ters kinematikle (IK) dörtnala koşar.
"use strict";

// ---- SDF yardımcıları
const sdKapsul = (p, a, b, r1, r2) => {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2];
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * bx + (p[1] - a[1]) * by + (p[2] - a[2]) * bz) / (bx * bx + by * by + bz * bz)));
  return Math.hypot(p[0] - a[0] - bx * t, p[1] - a[1] - by * t, p[2] - a[2] - bz * t) - (r1 + (r2 - r1) * t);
};
const yumusak = (a, b, k) => { const h = Math.max(0, Math.min(1, .5 + .5 * (b - a) / k)); return b + (a - b) * h - k * h * (1 - h); };

// yüzey ağı (surface nets): alanın sıfır yüzeyinden yumuşak bir ağ çıkarır
function sdfAgi(f, alt, ust, adim) {
  const n = [0, 1, 2].map(i => Math.ceil((ust[i] - alt[i]) / adim) + 1), [nx, ny, nz] = n;
  const d = new Float32Array(nx * ny * nz), no = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) d[no(i, j, k)] = f([alt[0] + i * adim, alt[1] + j * adim, alt[2] + k * adim]);
  const nokta = new Int32Array(nx * ny * nz).fill(-1), konum = [], yuz = [];
  const koseler = [0, 1, 2, 3, 4, 5, 6, 7].map(c => [c & 1, c >> 1 & 1, c >> 2 & 1]);
  const kenarlar = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const v = koseler.map(([a, b, c]) => d[no(i + a, j + b, k + c)]);
    let sx = 0, sy = 0, sz = 0, say = 0;
    for (const [a, b] of kenarlar) {
      if ((v[a] < 0) === (v[b] < 0)) continue;
      const t = v[a] / (v[a] - v[b]), A = koseler[a], B = koseler[b];
      sx += A[0] + (B[0] - A[0]) * t; sy += A[1] + (B[1] - A[1]) * t; sz += A[2] + (B[2] - A[2]) * t; say++;
    }
    if (!say) continue;
    nokta[no(i, j, k)] = konum.length / 3;
    konum.push(alt[0] + (i + sx / say) * adim, alt[1] + (j + sy / say) * adim, alt[2] + (k + sz / say) * adim);
  }
  const dortgen = (a, b, c, e, ters) => { if (a < 0 || b < 0 || c < 0 || e < 0) return; if (ters) yuz.push(a, c, b, a, e, c); else yuz.push(a, b, c, a, c, e); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const ic = d[no(i, j, k)] < 0, h = (a, b, c) => nokta[no(a, b, c)];
    if (ic !== d[no(i + 1, j, k)] < 0) dortgen(h(i, j - 1, k - 1), h(i, j, k - 1), h(i, j, k), h(i, j - 1, k), !ic);
    if (ic !== d[no(i, j + 1, k)] < 0) dortgen(h(i - 1, j, k - 1), h(i - 1, j, k), h(i, j, k), h(i, j, k - 1), !ic);
    if (ic !== d[no(i, j, k + 1)] < 0) dortgen(h(i - 1, j - 1, k), h(i, j - 1, k), h(i, j, k), h(i - 1, j, k), !ic);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(konum, 3)); g.setIndex(yuz); g.computeVertexNormals();
  return g;
}

const AT_RENK = { doru: { post: 0x8a4b24, yele: 0x1c0f07, corap: 0xece6da }, kir: { post: 0xf1ede4, yele: 0xd8d2c6, corap: 0xd8d2c6 },
  esek: { post: 0x8d8a86, yele: 0x3f3c39, corap: 0xcfccc6, kulak: 1, olcek: .9 }, aslan: { post: 0xd29a45, yele: 0x7a3f12, corap: 0xd29a45, aslan: 1, olcek: .95 } };
const atGeo = {}, tuyMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .62, envMapIntensity: .35 });
function atGovdeGeo(tur) {
  if (atGeo[tur]) return atGeo[tur];
  const g = sdfAgi(p => {
    const q = [p[0] * 1.12, p[1], p[2]];                          // yanlardan hafif basık
    let d = sdKapsul(q, [0, 1.13, -.34], [0, 1.16, .42], .31, .3);
    d = yumusak(d, sdKapsul(q, [0, 1.12, -.42], [0, 1.18, -.38], .34, .33), .12);   // göğüs
    d = yumusak(d, sdKapsul(q, [0, 1.2, .42], [0, 1.18, .52], .36, .33), .14);      // sağrı
    d = yumusak(d, sdKapsul(q, [0, 1.24, -.5], [0, 1.8, -.92], .23, .12), .16);     // boyun
    d = yumusak(d, sdKapsul(q, [0, 1.86, -.95], [0, 1.72, -1.12], .15, .13), .07);  // baş
    d = yumusak(d, sdKapsul(q, [0, 1.74, -1.1], [0, 1.58, -1.34], .1, .075), .06);  // burun
    for (const x of [-.09, .09]) d = yumusak(d, sdKapsul(q, [x, 1.96, -.93], [x * 1.4, 2.13, -.91], .05, .008), .03);
    return d;
  }, [-.5, .65, -1.5], [.5, 2.22, .98], .052);
  const c = new T.Color(), r = AT_RENK[tur], p = g.attributes.position, renk = [];
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), z = p.getZ(i);
    c.set(r.post);
    if (y < .98) c.multiplyScalar(.8);
    if (z < -1.24) c.multiplyScalar(r.aslan ? 1.15 : .35);         // burun ucu
    renk.push(c.r, c.g, c.b);
  }
  g.setAttribute("color", new T.Float32BufferAttribute(renk, 3));
  return atGeo[tur] = g;
}

function atYap(tur = "doru") {
  const g = new T.Group(), r = AT_RENK[tur];
  const post = boya(r.post, .65), yele = boya(r.yele, .9), corap = boya(r.corap, .8), toynak = boya(0x1a1410, .5);
  const govde = new T.Mesh(atGovdeGeo(tur), tuyMat); govde.castShadow = true; g.add(govde);
  if (r.aslan) {                                                   // aslan yelesi
    for (let i = 0; i < 18; i++) kure(g, .17, yele, Math.cos(i * .35) * .3, 1.82 + Math.sin(i * .35) * .3, -.92 + (i % 2) * .08);
    kure(g, .3, yele, 0, 1.68, -.8);
    kure(g, .05, boya(0x0b0b0b, .3), 0, 1.6, -1.41);
  } else {
    for (let i = 0; i < 9; i++) kapsul(g, .045, r.kulak ? .08 : .17, yele, 0, 1.98 - i * .075, -.86 + i * .055).rotation.x = -.9;
    kapsul(g, .055, .12, yele, 0, 2.03, -.98).rotation.x = .9;
  }
  if (r.kulak) for (const x of [-.13, .13]) koni(g, .075, .4, post, x * 1.3, 2.24, -.9, 10).rotation.z = -x * 2.2;
  for (const x of [-.115, .115]) kure(g, .028, boya(0x0b0b0b, .2), x, 1.84, -1.08);
  const kuyruk = new T.Group(); kuyruk.position.set(0, 1.32, .8); g.add(kuyruk);
  kapsul(kuyruk, .075, .3, yele, 0, -.13, .1).rotation.x = -.7;
  if (tur === "doru" || tur === "kir") koni(kuyruk, .14, .75, yele, 0, -.6, .24, 10).rotation.x = .12;
  else { silindir(kuyruk, .04, .03, .55, post, 0, -.5, .24, 8).rotation.x = -.15; kure(kuyruk, .1, yele, 0, -.8, .29); }
  kutu(g, .66, .07, .62, boya(0x16325c, .8), 0, 1.46, .06);
  kapsul(g, .13, .26, boya(0x2a1a10, .45), 0, 1.51, .06).rotation.x = Math.PI / 2;
  const U = .5, A = .52;
  const bacaklar = [[-.19, -.44, 1, .55], [.19, -.44, 1, .65], [-.19, .5, -1, 0], [.19, .5, -1, .1]].map(([x, z, on, faz]) => {
    const kok = new T.Group(); kok.position.set(x, 1.03, z); g.add(kok);
    silindir(kok, .14, .065, U, post, 0, -U / 2, 0, 12);
    const diz = new T.Group(); diz.position.y = -U; kok.add(diz);
    kure(diz, .068, post, 0, 0, 0);
    silindir(diz, .055, .048, A * .62, post, 0, -A * .31, 0, 10);
    silindir(diz, .05, .058, A * .3, corap, 0, -A * .73, 0, 10);
    silindir(diz, .062, .088, .11, toynak, 0, -A * .93, 0, 12);
    return { kok, diz, z, on, faz: faz * Math.PI * 2 };
  });
  // iki kemikli ters kinematik: toynağın hedefinden kalça ve diz açıları
  function ik(adim, havada) {
    for (const b of bacaklar) {
      const p = adim * .55 + b.faz;
      const tz = havada ? -b.on * .25 : Math.cos(p) * .34, ty = havada ? .45 : .06 + Math.max(0, Math.sin(p)) * .3;
      const dy = ty - 1.03, uz = Math.min(U + A - .002, Math.max(.3, Math.hypot(tz, dy)));
      const yon = Math.atan2(-tz, -dy), acik = Math.acos(Math.max(-1, Math.min(1, (U * U + uz * uz - A * A) / (2 * U * uz))));
      const ust = yon + b.on * acik;
      const dizZ = -Math.sin(ust) * U, dizY = -Math.cos(ust) * U;
      b.kok.rotation.x = ust;
      b.diz.rotation.x = Math.atan2(-(tz - dizZ), -(dy - dizY)) - ust;
    }
    kuyruk.rotation.x = .25 + Math.sin(adim * .55) * .25;
    govde.position.y = havada ? 0 : Math.abs(Math.sin(adim * .55)) * .05;
  }
  ik(0, false);
  g.scale.setScalar(r.olcek || 1);
  return { g, tekerler: [], ik };
}
