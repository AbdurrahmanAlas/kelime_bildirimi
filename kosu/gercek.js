// Gerçekçilik katmanı: trafik, sürüş fiziği (vites, fren, tutuş, ağırlık aktarımı), kaporta ezilmesi,
// mekanik hasar, dalgalı su ve araç boyasında canlı yansıma. Telefonda kasmaması için hepsi hafif tutulur.
"use strict";

const MOTORLU = ["motor", "sehir", "otobus", "vapur", "spor", "super"];
const binekte = () => !!surucu?.arac && !(O.ucus > 0) && !ucarMi(O.arac);
const vitesli = () => binekte() && MOTORLU.includes(O.arac);
const hasar = () => (YARIS || !binekte() ? 0 : CAN - Math.max(0, O.can));

// ---- trafik: aynı yöne giden taksi, otomobil, otobüs (1453'te at arabası). Sinyal verip şerit değiştirir.
const trafikKalip = {};
function trafikModeli(tur) {
  if (trafikKalip[tur]) return trafikKalip[tur];
  let g;
  if (tur === "otobus") g = otobusYap(0xc62828).g;
  else if (tur === "kagni") {
    g = new T.Group();
    kutu(g, 1.7, .18, 2, 0x7a5232, 0, .9, .5);
    for (const x of [-.82, .82]) kutu(g, .08, .4, 2, 0x5a3b26, x, 1.15, .5);
    for (const x of [-.45, .45]) for (const z of [.1, .8]) silindir(g, .32, .34, .7, 0x8a5a33, x, 1.34, z, 12);
    for (const x of [-.95, .95]) silindir(g, .55, .55, .12, 0x4a3120, x, .55, .6, 16).rotation.z = Math.PI / 2;
  } else {
    g = arabaYap("sehir", tur === "taksi" ? 0xf5c400 : tur === "mavi" ? 0x1e5fbf : 0xd9dde2).g;
    if (tur === "taksi") { const t = tabela("TAKSİ", .62, .22, "#111111"); t.position.set(0, 1.74, .36); g.add(t); }
  }
  const toplu = birlestir(g);
  if (tur === "kagni") { const at = atYap("doru"); at.g.position.z = -1.4; at.g.scale.multiplyScalar(.85); toplu.add(at.g); }   // hayvan modeli ayrı eklenir
  return trafikKalip[tur] = toplu;
}
const sinyalMat = new T.MeshBasicMaterial({ color: 0xffa000 });
const golgeMat = new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .32, depthWrite: false });
function trafikAraci(tur, s, z) {
  const g = new T.Group(), ic = trafikModeli(tur).clone(); g.add(ic);
  const golge = new T.Mesh(geo("tgolge", () => new T.PlaneGeometry(2.1, 3.9).rotateX(-Math.PI / 2)), golgeMat); golge.position.y = .03; g.add(golge);
  const sinyal = [-1, 1].map(yon => {
    const k = new T.Group(); for (const zz of [-1.75, 1.75]) kutu(k, .2, .14, .12, sinyalMat, yon * .82, .85, zz);
    k.visible = false; g.add(k); return k;
  });
  return ekle(engeller, g, s, z, 0, { tip: "kac", serit: s, gelen: 0, trafik: { ic, sinyal, hedef: null, sure: 0, plan: null } });
}
// dalga() çağırır: yolda trafik varken başka engel konmaz, böylece her zaman en az bir şerit açık kalır
function trafikDalgasi() {
  if (engeller.some(e => e.userData.trafik && e.position.z < 2)) { O.sonraki = O.mesafe + 10; return true; }
  const uygun = haritaAd !== "rota" && O.arac !== "vapur" && platformlar.every(p => p.position.z - RAMPA - p.userData.boy > -UZAK + 6) && O.mesafe > 120 && (!bolumModu() || bolumBoyu(O.bolum) - O.mesafe > UZAK * 2);
  if (!uygun || rParkur() > .32) return false;
  const s = karistir([-1, 0, 1], rParkur);
  const turler = fetihte() ? ["kagni", "kagni"] : [sec(["taksi", "mavi", "gri"], rParkur), sec(["otobus", "taksi", "gri"], rParkur)];
  const a = trafikAraci(turler[0], s[0], -UZAK);
  trafikAraci(turler[1], s[1], -UZAK - 12);
  if (Math.abs(s[0] - s[2]) === 1 && rParkur() < .7) a.userData.trafik.plan = { z: -72 + rParkur() * 22, hedef: s[2] };
  O.sonraki = O.mesafe + 40;
  return true;
}
function trafikCanlandir(dt) {
  for (const e of engeller) {
    const u = e.userData, t = u.trafik;
    if (!t || u.savrul) continue;
    u.gelen = -hiz * .25;                                       // bizden yavaş, aynı yöne gider
    if (t.plan && e.position.z > t.plan.z && e.position.z < -32 && t.hedef === null) { t.hedef = t.plan.hedef; t.sure = 0; t.plan = null; }
    if (t.hedef !== null) {
      t.sure += dt;
      const yon = t.hedef > u.serit || (t.hedef === u.serit && t.yon > 0) ? 1 : -1;
      t.yon = yon; t.sinyal[yon > 0 ? 1 : 0].visible = Math.sin(t.sure * 16) > 0;
      if (t.sure > .9) {                                        // önce sinyal, sonra manevra
        e.position.x += (t.hedef * SERIT - e.position.x) * Math.min(1, dt * 3);
        t.ic.rotation.y = (e.position.x - t.hedef * SERIT) * .07;
        if (Math.abs(e.position.x - t.hedef * SERIT) < SERIT / 2) u.serit = t.hedef;
        if (Math.abs(e.position.x - t.hedef * SERIT) < .05) { t.hedef = null; t.sinyal.forEach(k => k.visible = false); t.ic.rotation.y = 0; }
      }
    }
  }
}

// ---- sürüş fiziği: hızlanma, fren, vites, tutuş ve ağırlık aktarımı
const VITES = [.45, .65, .82, .95, 1.08];
const surus = { vites: 1, fren: false, v: 0, ivme: 0 };
const elle = () => kayit.vites === "elle" && !YARIS && vitesli();
function surusHizi(hedef, dt) {
  const once = surus.v;
  if (!binekte()) { surus.v = hedef; surus.ivme = 0; return hedef; }
  hedef *= 1 - .13 * hasar();                                   // hasar motor gücünü düşürür
  if (!once) surus.v = hedef * .35;
  if (surus.fren) surus.v = Math.max(hedef * .45, surus.v - 22 * dt);
  else {
    let tavan = hedef, guc = (1.4 - .3 * hasar()) * (O.turbo > 0 ? 3 : 1);
    if (elle() && !(O.turbo > 0)) {
      tavan = hedef * VITES[surus.vites - 1];
      if (surus.vites > 2 && surus.v < hedef * VITES[surus.vites - 3]) guc *= .25;   // yüksek viteste kalkış ağırdır
    }
    surus.v += (tavan - surus.v) * Math.min(1, dt * guc);
  }
  if (!elle()) surus.vites = 1 + Math.min(4, VITES.filter(k => surus.v > hedef * k * .96).length);
  surus.ivme += ((surus.v - once) / Math.max(dt, .001) - surus.ivme) * Math.min(1, dt * 6);
  return surus.v;
}
function vitesDegistir(y) {
  if (!elle()) return;
  const v = Math.max(1, Math.min(5, surus.vites + y));
  if (v !== surus.vites) { surus.vites = v; bip(220 + v * 60, .08); }
}
function yolTutusu() {                                           // şerit değiştirme çevikliği
  if (!binekte()) return 14;
  const hava = HAVA === "oto" ? (haritaAd === "erciyes" ? "kar" : OTO_HAVA[haritaAd]) : HAVA;
  return 11 * (hava === "kar" ? .55 : hava === "yagmur" || hava === "islak" ? .7 : 1) * (1 - .12 * hasar());
}
const cekis = () => .24 * hasar();                              // hasarlı direksiyon sağa çeker
function surusHud() {
  const acik = durum === "kosu" && binekte() && !O.soru;
  $("surus").hidden = !acik;
  if (!acik) return;
  const h = hasar();
  $("gosterge").innerHTML = `<b>${Math.round(hiz * 4.5)}</b> km/sa${vitesli() ? ` · ${surus.vites}. vites` : ""}${h ? `<br>🔧 ${M("motor", "engine")} %${100 - 13 * h}` : ""}`;
  $("vitesler").hidden = !elle();
}
const frenTut = v => e => { e.preventDefault(); surus.fren = v; };
document.getElementById("fren").addEventListener("pointerdown", frenTut(true));
for (const olay of ["pointerup", "pointercancel", "pointerleave"]) document.getElementById("fren").addEventListener(olay, frenTut(false));
document.getElementById("vitesArti").onpointerdown = e => { e.preventDefault(); vitesDegistir(1); };
document.getElementById("vitesEksi").onpointerdown = e => { e.preventDefault(); vitesDegistir(-1); };
addEventListener("keydown", e => {
  if (durum !== "kosu" || e.target.tagName === "INPUT") return;
  if (e.key === "e") vitesDegistir(1); if (e.key === "q") vitesDegistir(-1); if (e.key === "f") surus.fren = true;
});
addEventListener("keyup", e => { if (e.key === "f") surus.fren = false; });

// ---- kaza: kaporta çarpma noktasından içe göçer, camlar çatlar, parçalar kopar
const kiriklar = [], kaputDumani = [];
let catlakMat = null;
function catlak() {
  return catlakMat ||= new T.MeshBasicMaterial({ transparent: true, map: doku(128, 128, x => {
    x.fillStyle = "rgba(20,35,55,.72)"; x.fillRect(0, 0, 128, 128);
    x.strokeStyle = "rgba(235,245,255,.9)"; x.lineWidth = 1.3;
    for (let i = 0; i < 14; i++) {
      let px = 64, py = 64; x.beginPath(); x.moveTo(px, py);
      for (let k = 0; k < 4; k++) { px += Math.cos(i * .45) * 18 + Math.random() * 10 - 5; py += Math.sin(i * .45) * 18 + Math.random() * 10 - 5; x.lineTo(px, py); }
      x.stroke();
    }
  }) });
}
function ez(kok, nokta, guc) {
  kok.updateMatrixWorld(true);
  const ters = kok.matrixWorld.clone().invert(), m = new T.Matrix4(), geri = new T.Matrix4(), v = new T.Vector3(), merkez = new T.Vector3(0, .7, 0);
  kok.traverse(o => {
    if (!o.isMesh) return;
    m.multiplyMatrices(ters, o.matrixWorld); geri.copy(m).invert();
    const p0 = o.geometry.attributes.position;
    let g = null;
    for (let i = 0; i < p0.count; i++) {
      v.fromBufferAttribute(p0, i).applyMatrix4(m);
      const uzak = v.distanceTo(nokta);
      if (uzak > 1.5) continue;
      if (!g) { g = o.userData.ezik ? o.geometry : o.geometry.clone(); o.geometry = g; o.userData.ezik = true; }
      const k = (1 - uzak / 1.5) ** 2 * guc * (.75 + .5 * Math.sin(v.x * 23 + v.y * 31 + v.z * 17) ** 2);
      v.lerp(merkez, Math.min(.6, k)).applyMatrix4(geri);
      g.attributes.position.setXYZ(i, v.x, v.y, v.z);
    }
    if (g) { g.attributes.position.needsUpdate = true; g.computeVertexNormals(); }
    if (typeof camMat !== "undefined" && o.material === camMat) o.material = catlak();
  });
}
function savrulanParca(x, y, z, renk) {
  const p = new T.Mesh(geo("kirik", () => new T.BoxGeometry(.22, .05, .16)), boya(renk, .35, .5));
  p.position.set(x, y, z); p.scale.setScalar(.6 + Math.random() * 1.4);
  p.userData.hiz = [(Math.random() - .5) * 7, 2 + Math.random() * 5, -2 - Math.random() * 6];
  scene.add(p); kiriklar.push(p);
}
function carpisma(engel) {
  const yan = Math.sign(Math.round((engel.position.x - oyuncu.position.x) * 2));
  const renk = RENKLER[kayit.renk], x = oyuncu.position.x, y0 = oyuncu.position.y + .8;
  if (binekte() && surucu.arac.g) {
    const hayvan = ["esek", "at", "aslan"].includes(O.arac);
    if (!hayvan) ez(surucu.arac.g, new T.Vector3(yan * .8, .7, -1.35), .55);
    for (let i = 0; i < 14; i++) savrulanParca(x + yan * .6, y0, -1.2, hayvan ? 0x8a5a33 : i % 3 ? renk : 0xbfe3ff);
  } else for (let i = 0; i < 6; i++) savrulanParca(x, y0, -.5, 0xffd23f);
  const t = engel.userData.trafik;
  if (t) ez(t.ic, new T.Vector3(-yan * .8, .7, 1.6), .5);
  surus.v *= .5;
}
function hasarTemizle() {
  kiriklar.splice(0).forEach(p => scene.remove(p));
  kaputDumani.forEach(d => d.visible = false);
  Object.assign(surus, { vites: 1, fren: false, v: 0, ivme: 0 });
  $("surus").hidden = true;
}
function hasarCanlandir(dt, d) {
  for (let i = kiriklar.length - 1; i >= 0; i--) {
    const p = kiriklar[i], h = p.userData.hiz;
    h[1] -= 18 * dt; p.position.x += h[0] * dt; p.position.y += h[1] * dt; p.position.z += h[2] * dt + d;
    p.rotation.x += dt * 9; p.rotation.z += dt * 7;
    if (p.position.y < .04) { p.position.y = .04; h[0] *= .6; h[1] *= -.3; h[2] *= .6; }
    if (p.position.z > 9) { scene.remove(p); kiriklar.splice(i, 1); }
  }
  const h = hasar();
  if (h && MOTORLU.includes(O.arac)) {                          // kaputtan duman
    if (!kaputDumani.length) for (let i = 0; i < 8; i++) {
      const s = new T.Mesh(geo("duman", () => new T.SphereGeometry(.18, 8, 6)), new T.MeshBasicMaterial({ color: 0x555a60, transparent: true, depthWrite: false }));
      s.userData.yas = i / 8; scene.add(s); kaputDumani.push(s);
    }
    kaputDumani.forEach((s, i) => {
      s.userData.yas = (s.userData.yas + dt * 1.1) % 1;
      const yas = s.userData.yas;
      s.visible = h > 1 || i % 2 === 0;
      s.position.set(oyuncu.position.x + Math.sin(i * 2.4) * .25 * yas, oyuncu.position.y + 1 + yas * 1.6, -1 + yas * 2.2);
      s.scale.setScalar(.6 + yas * 2); s.material.opacity = (1 - yas) * .55;
    });
  } else kaputDumani.forEach(s => s.visible = false);
}
// ağırlık aktarımı, hasarlı tekerleğin yalpası ve rüzgârda uçuşan saç/atkı
function govdeCanlandir(dt) {
  const k = surucu.kok, binek = durum === "kosu" && binekte();
  const yunus = binek ? Math.max(-.07, Math.min(.07, surus.ivme * .006)) : 0;
  const yatis = binek ? (serit * SERIT + cekis() - oyuncu.position.x) * (["motor", "bisiklet", "scooter"].includes(O.arac) ? -.22 : .06) : 0;
  k.rotation.x += (yunus - k.rotation.x) * Math.min(1, dt * 8);
  k.rotation.z += (yatis - k.rotation.z) * Math.min(1, dt * 10);
  k.rotation.y = binek ? -.035 * hasar() : 0;
  k.userData.ruzgar = durum === "kosu" ? Math.min(1, hiz / 26) : .15;
  const teker = surucu.arac?.tekerler?.[0];
  if (teker) teker.rotation.z = binek && hasar() ? Math.sin(performance.now() / 60) * .09 * hasar() : 0;
}

// ---- dalgalı su: İstanbul sahili, Sultan Sazlığı ve vapur yolculuğu
const SU_KAYMA = { value: 0 };
const suMat = new T.MeshStandardMaterial({ color: 0x1b6f96, metalness: .55, roughness: .13, envMapIntensity: 1.3 });
suMat.onBeforeCompile = s => {
  s.uniforms.uViraj = VIRAJ; s.uniforms.uZaman = ZAMAN; s.uniforms.uKayma = SU_KAYMA;
  s.vertexShader = "varying vec2 vSu;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vSu = (modelMatrix * vec4(position, 1.0)).xz;");
  s.fragmentShader = "uniform float uZaman; uniform float uKayma; varying vec2 vSu;\n" + s.fragmentShader.replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
    {
      vec2 p = vSu - vec2(0.0, uKayma), egim = vec2(0.0);
      for (int i = 0; i < 4; i++) {
        float fi = float(i), a = fi * 2.4 + 0.6, k = 0.9 * pow(1.7, fi);
        vec2 yon = vec2(cos(a), sin(a));
        egim += yon * cos(dot(yon, p) * k + uZaman * sqrt(9.8 * k)) * 0.09;
      }
      normal = normalize(normal + mat3(viewMatrix) * vec3(-egim.x, 0.0, -egim.y));
    }`);
};
const suAgi = (en, x, y) => {
  const m = new T.Mesh(new T.PlaneGeometry(en, 260, 2, 80).rotateX(-Math.PI / 2), suMat);
  m.position.set(x, y, -110); m.frustumCulled = false; m.visible = false; scene.add(m); return m;
};
const deniz = suAgi(100, 57.2, .06), sazSol = suAgi(90, -57, -.12), sazSag = suAgi(90, 57, -.12), vapurSuyu = suAgi(7.6, 0, .015);
function korkuluk() {
  const g = new T.Group();
  for (let x = -7; x <= 7; x += 1.75) silindir(g, .05, .05, .9, 0x2f3b45, x, .45, 0, 8);   // kenaraKoy 90° döndürür
  kutu(g, 14, .08, .1, 0x2f3b45, 0, .92, 0); kutu(g, 14, .05, .06, 0x2f3b45, 0, .5, 0); kutu(g, 14, .16, .5, 0xb9b2a6, 0, .08, 0);
  return g;
}

// ---- canlı yansıma ("En güzel" grafik): araç boyası ve camı çevreyi yansıtır, her karede tek yüz çizilir
let kup = null, kupKam = null, kupYuz = 0, yansiyor = false;
function yansimaCiz() {
  const istenen = kayit.grafik === "guzel" && durum === "kosu" && binekte() && MOTORLU.includes(O.arac);
  const mats = [...Object.values(boyaliMat), ...(camMat ? [camMat] : [])];
  if (istenen !== yansiyor) {
    yansiyor = istenen;
    if (!istenen) mats.forEach(m => { m.envMap = null; m.needsUpdate = true; });
  }
  if (!istenen) return;
  if (!kup) {
    kup = new T.WebGLCubeRenderTarget(96); kupKam = new T.CubeCamera(.5, 120, kup);
    kupKam.position.set(0, 1.2, 0); kupKam.update(renderer, scene);
  }
  kupKam.position.x = oyuncu.position.x; kupKam.updateMatrixWorld(true);
  oyuncu.visible = false;
  renderer.setRenderTarget(kup, kupYuz); renderer.render(scene, kupKam.children[kupYuz]); renderer.setRenderTarget(null);
  oyuncu.visible = true;
  kupYuz = (kupYuz + 1) % 6;
  if (!kupYuz) kup.texture.needsPMREMUpdate = true;
  mats.forEach(m => { if (m.envMap !== kup.texture) { m.envMap = kup.texture; m.needsUpdate = true; } });
}

// her karede (menüde de) çağrılır
function gercekCanlandir(ms, dt) {
  const kosuyor = durum === "kosu" && !O.soru && !(O.giris > 0) && !(O.bekle > 0), d = kosuyor ? hiz * dt : 0;
  ZAMAN.value = ms / 1000; SU_KAYMA.value = (SU_KAYMA.value + d) % 1000;
  deniz.visible = !!HARITALAR[haritaAd]?.sahil && durum !== "gez";
  sazSol.visible = sazSag.visible = haritaAd === "sazlik";
  vapurSuyu.visible = durum === "kosu" && O.arac === "vapur" && !(O.ucus > 0);
  if (kosuyor) trafikCanlandir(dt);
  hasarCanlandir(durum === "kosu" ? dt : 0, d);
  govdeCanlandir(dt);
  surusHud();
}
