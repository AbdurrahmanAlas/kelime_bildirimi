// Londra: atlı polis, tuğla binalar, saat kulesi, telefon kulübeleri, gün batımı gölgeleri,
// yağmur, ıslak yolda düzlem yansıması, kalabalık, çift katlı otobüsler ve güvercinler.
"use strict";

// ---- bina cephesi: tuğla, pencere sıraları; yanan camlar ışır
const cepheler = {};
function cephe(no) {
  if (cepheler[no]) return cepheler[no];
  const renk = ["#8e4032", "#a8633f", "#cdbb9a", "#6e3f46"][no];
  const yanik = [];
  const ciz = isik => (x, w, h) => {
    x.fillStyle = isik ? "#000" : renk; x.fillRect(0, 0, w, h);
    if (!isik) for (let s = 0; s < h; s += 8) for (let i = (s / 8 % 2) * 10 - 20; i < w; i += 20) { x.fillStyle = `rgba(${Math.random() < .5 ? "0,0,0" : "255,230,200"},${Math.random() * .16})`; x.fillRect(i, s, 19, 7); }
    for (let k = 0; k < 4; k++) for (let i = 0; i < 4; i++) {
      const px = 16 + i * 62, py = 22 + k * 74, n = k * 4 + i;
      yanik[n] ??= Math.random() < .42;
      if (!isik) { x.fillStyle = "#efe7d6"; x.fillRect(px - 5, py - 7, 44, 58); x.fillStyle = "#24344a"; x.fillRect(px, py, 34, 46); }
      if (yanik[n]) { x.fillStyle = "#ffc46b"; x.fillRect(px, py, 34, 46); }
      if (!isik) { x.fillStyle = "#efe7d6"; x.fillRect(px + 15, py, 4, 46); x.fillRect(px, py + 20, 34, 4); }
    }
    if (!isik) { x.fillStyle = "#efe7d6"; for (const y of [0, h - 8]) x.fillRect(0, y, w, 8); }
  };
  return cepheler[no] = new T.MeshStandardMaterial({ map: doku(256, 320, ciz(false)), emissive: 0xffffff, emissiveMap: doku(256, 320, ciz(true)), emissiveIntensity: .55, roughness: .9 });
}
function londraBina(n) {
  const g = new T.Group(), boy = 7 + n % 3 * 1.8, beyaz = 0xe8dfcc;
  const m = new T.Mesh(geo(`lbina${boy}`, () => new T.BoxGeometry(6, boy, 13.6, 1, 1, 8)), cephe(n % 4)); m.position.y = boy / 2 + 1.8; g.add(m); m.castShadow = true;
  kutu(g, 6, 1.8, 13.6, 0x2c2f36, 0, .9, 0);                                   // zemin kat dükkân
  for (let z = -5; z <= 5; z += 3.4) { kutu(g, .08, 1.2, 2.2, boya(0xffd9a0, .3), 3.02, .85, z); kutu(g, .6, .12, 2.6, [0x1f5c46, 0x7a1f2b, 0x1d3a6b][(n + (z > 0)) % 3], 3.3, 1.65, z); }
  kutu(g, 6.5, .3, 13.8, beyaz, 0, boy + 1.9, 0);
  kutu(g, 5.4, .9, 13.4, 0x454b57, 0, boy + 2.4, 0);
  for (const z of [-4.5, 0, 4.5]) { kutu(g, .6, 1.3, .9, 0x8e4032, -.8, boy + 3.4, z); for (const dz of [-.22, .22]) silindir(g, .1, .12, .45, 0xb5673f, -.8, boy + 4.2, z + dz, 8); }
  return g;
}
function saatKulesiLondra() {
  const g = new T.Group(), tas = new T.MeshStandardMaterial({ color: 0xcdb483, roughness: .85, fog: false }), koyu = new T.MeshStandardMaterial({ color: 0x3f5a52, roughness: .6, fog: false });
  kutu(g, 9, 34, 9, tas, 0, 17, 0);
  for (const x of [-4.4, -1.5, 1.5, 4.4]) kutu(g, .5, 34, .4, tas, x, 17, 4.6);
  kutu(g, 10.4, 9, 10.4, tas, 0, 38.5, 0);
  const kadran = doku(256, 256, x => {
    x.fillStyle = "#b98d2f"; x.fillRect(0, 0, 256, 256); x.fillStyle = "#fff6dc"; x.beginPath(); x.arc(128, 128, 108, 0, 7); x.fill();
    x.strokeStyle = "#1c1c1c"; x.lineWidth = 7; x.stroke();
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; x.beginPath(); x.moveTo(128 + Math.sin(a) * 84, 128 - Math.cos(a) * 84); x.lineTo(128 + Math.sin(a) * 100, 128 - Math.cos(a) * 100); x.stroke(); }
    x.beginPath(); x.moveTo(128, 128); x.lineTo(128, 44); x.moveTo(128, 128); x.lineTo(76, 156); x.stroke();
  });
  const yuz = new T.Mesh(new T.PlaneGeometry(8, 8), new T.MeshBasicMaterial({ map: kadran, fog: false })); yuz.position.set(0, 38.5, 5.25); g.add(yuz);
  kutu(g, 8.6, 5, 8.6, tas, 0, 45.5, 0); for (const x of [-2.6, 0, 2.6]) kutu(g, 1.3, 3.6, .2, koyu, x, 45.5, 4.35);
  koni(g, 6.4, 11, koyu, 0, 53.5, 0, 4).rotation.y = Math.PI / 4; silindir(g, .2, .2, 5, tas, 0, 61, 0, 6);
  return g;
}
function telefonKulubesi() {
  const g = new T.Group(), kirmizi = boya(0xc1121f, .35);
  kutu(g, 1, 2.3, 1, kirmizi, 0, 1.15, 0);
  for (const [x, z, don] of [[0, .51, 0], [.51, 0, Math.PI / 2], [-.51, 0, Math.PI / 2]]) { const cam = kutu(g, .68, 1.5, .02, boya(0xffe2ad, .15), x, 1.2, z); cam.rotation.y = don; for (const y of [.75, 1.15, 1.55]) kutu(g, .7, .05, .04, kirmizi, x, y, z).rotation.y = don; }
  kubbe(g, .6, kirmizi, 0, 2.3, 0).scale.y = .45;
  return g;
}
function otobusLondra() {
  const g = new T.Group(), k = arabaBoyasi(0xc1121f), cam = boya(0x22384f, .08, .8);
  for (const [y, h] of [[1.05, 1.5], [2.62, 1.45]]) {
    kutu(g, 2.1, h, 6.2, k, 0, y, 0);
    for (const x of [-1.06, 1.06]) for (let z = -2.4; z <= 2.4; z += 1.2) kutu(g, .03, .62, 1, cam, x, y + .2, z);
    kutu(g, 1.8, .66, .03, cam, 0, y + .2, 3.12);
  }
  kutu(g, 2.14, .12, 6.24, 0xf2e8d5, 0, 1.86, 0); kutu(g, 1.9, .18, 5.9, k, 0, 3.42, 0);
  for (const x of [-.9, .9]) for (const z of [-2, 2]) teker(g, x, .42, z, .42, .3);
  for (const x of [-.65, .65]) kure(g, .11, new T.MeshBasicMaterial({ color: 0xfff2c4 }), x, .75, 3.12);
  return g;
}

// ---- güvercinler: yaklaşınca yerçekimi ve kanat çırpışıyla havalanır
const guvercinler = [];
function guvercin() {
  const g = new T.Group(), tuy = boya(0x7d8794, .7);
  kure(g, .13, tuy, 0, .16, 0).scale.set(.85, .85, 1.4); kure(g, .075, boya(0x4d5866, .6), 0, .31, .15); koni(g, .03, .09, 0xd9a441, 0, .3, .25, 6).rotation.x = Math.PI / 2;
  const kanatlar = [-1, 1].map(k => { const p = new T.Group(); p.position.set(k * .09, .2, 0); g.add(p); kutu(p, .28, .02, .16, tuy, k * .14, 0, 0); return p; });
  kutu(g, .12, .02, .16, 0x4d5866, 0, .18, -.22);
  return { g, kanatlar };
}
function guvercinKondur(p, z) {
  p.g.position.set((Math.random() - .5) * 6.4, 0, z + Math.random() * 3); p.g.rotation.set(0, Math.random() * 6, 0); p.uctu = false;
}

// ---- yağmur
let yagmur = null;
function yagmurKur() {
  const d = new Float32Array(700 * 6);
  for (let i = 0; i < 700; i++) { const x = (Math.random() - .5) * 26, y = Math.random() * 13, z = 9 - Math.random() * 46; d.set([x, y, z, x + .04, y + .45, z], i * 6); }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(d, 3));
  yagmur = new T.LineSegments(g, new T.LineBasicMaterial({ color: 0xbfd4ee, transparent: true, opacity: .45, depthWrite: false }));
  yagmur.frustumCulled = false; scene.add(yagmur);
}

// ---- ıslak yol: kamera yer düzlemine göre aynalanıp ayrı dokuya çizilir
const aynaHedef = new T.WebGLRenderTarget(384, 768), aynaKamera = new T.PerspectiveCamera(), aynaGor = new T.Matrix4(), aynaIz = new T.Matrix4();
const islakMat = new T.ShaderMaterial({
  transparent: true, depthWrite: false,
  uniforms: { uAyna: { value: aynaHedef.texture }, uGor: { value: aynaGor }, uIz: { value: aynaIz }, uViraj: VIRAJ, uZaman: ZAMAN, uKayma: { value: 0 } },
  vertexShader: `
    uniform mat4 uGor, uIz; uniform vec2 uViraj; varying vec4 vAyna; varying vec3 vDunya;
    void main() {
      vec4 w = modelMatrix * vec4(position, 1.0); vDunya = w.xyz;
      vec4 a = uGor * w; float ua = clamp(-a.z - 8.0, 0.0, 125.0); a.x -= uViraj.x * ua * ua; vAyna = uIz * a;   // aynada x ters döner
      vec4 g = viewMatrix * w; float ug = clamp(-g.z - 8.0, 0.0, 125.0); g.x += uViraj.x * ug * ug;
      gl_Position = projectionMatrix * g;
    }`,
  fragmentShader: `
    uniform sampler2D uAyna; uniform float uZaman, uKayma; varying vec4 vAyna; varying vec3 vDunya;
    float h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
    float g(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
    void main() {
      vec2 yer = vec2(vDunya.x, vDunya.z - uKayma);
      float birikinti = smoothstep(0.45, 0.72, g(yer * 0.45) * 0.7 + g(yer * 1.7) * 0.3);
      vec2 dalga = vec2(g(yer * 4.0 + uZaman * 2.0), g(yer * 4.0 - uZaman * 2.3)) - 0.5;
      vec2 uv = vAyna.xy / vAyna.w + dalga * mix(0.03, 0.008, birikinti);
      vec3 renk = texture2D(uAyna, uv).rgb;
      float uzak = smoothstep(4.0, 30.0, length(cameraPosition - vDunya));
      gl_FragColor = vec4(renk, mix(0.2, 0.75, birikinti) * mix(0.75, 1.0, uzak));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
});
const islak = new T.Mesh(new T.PlaneGeometry(13, 130, 1, 60).rotateX(-Math.PI / 2), islakMat);
islak.position.set(0, .03, -52); islak.visible = false; islak.frustumCulled = false; scene.add(islak);
let aynaAcik = true;
let aynaKare = 0;
function aynaCiz() {
  if (!islak.visible || (kayit.grafik !== "guzel" && aynaKare++ % 2)) return;   // akıcı modda iki karede bir
  aynaKamera.position.set(camera.position.x, -camera.position.y, camera.position.z);
  const yon = camera.getWorldDirection(new T.Vector3()); yon.y = -yon.y;
  aynaKamera.up.set(0, -1, 0); aynaKamera.lookAt(yon.add(aynaKamera.position));
  aynaKamera.updateMatrixWorld(); aynaKamera.projectionMatrix.copy(camera.projectionMatrix);
  aynaGor.copy(aynaKamera.matrixWorldInverse);
  aynaIz.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(aynaKamera.projectionMatrix);
  const gizle = [islak, yol, golge, yagmur].filter(o => o?.visible);
  gizle.forEach(o => o.visible = false);
  VIRAJ.value.x *= -1;
  renderer.setRenderTarget(aynaHedef); renderer.render(scene, aynaKamera); renderer.setRenderTarget(null);
  VIRAJ.value.x *= -1;
  gizle.forEach(o => o.visible = true);
}

// ---- küçük harita
function miniHarita(acik) {
  const c = $("harita"); c.hidden = !acik; if (!acik) return;
  const x = c.getContext("2d"), s = c.width;
  x.clearRect(0, 0, s, s); x.save(); x.beginPath(); x.arc(s / 2, s / 2, s / 2 - 3, 0, 7); x.clip();
  x.fillStyle = "#e9dfc6"; x.fillRect(0, 0, s, s);
  x.fillStyle = "#b9ad8c";
  const k = O.mesafe * 2 % 44;
  for (let y = -44 + k; y < s; y += 44) for (const px of [4, 40, s - 72, s - 36]) x.fillRect(px, y, 32, 36);
  x.fillStyle = "#fffaf0"; x.fillRect(s / 2 - 22, 0, 44, s);
  x.fillStyle = "#c1121f";
  for (const e of engeller) { const y = s * .68 + e.position.z * 1.6; if (y > 0) x.fillRect(s / 2 + e.position.x * 5.5 - 4, y - 3, 8, 6); }
  x.fillStyle = "#14233a"; const px = s / 2 + oyuncu.position.x * 5.5, py = s * .68;
  x.beginPath(); x.moveTo(px, py - 11); x.lineTo(px + 8, py + 8); x.lineTo(px, py + 3); x.lineTo(px - 8, py + 8); x.fill();
  x.restore(); x.lineWidth = 5; x.strokeStyle = "#14233a"; x.beginPath(); x.arc(s / 2, s / 2, s / 2 - 3, 0, 7); x.stroke();
}

let londraKok = null, otobusler = [];
function londraKur(acik) {
  if (londraKok) { scene.remove(londraKok); londraKok = null; }
  otobusler = []; guvercinler.length = 0; islak.visible = false;
  if (yagmur) yagmur.visible = false;
  gunes.position.set(10, 18, 8); Object.assign(gunes.shadow.camera, { left: -26, right: 26, top: 36, bottom: -36, far: 80 }); gunes.shadow.camera.updateProjectionMatrix();
  if (!acik) return;
  gunes.position.set(22, 10, 7); Object.assign(gunes.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, far: 110 }); gunes.shadow.camera.updateProjectionMatrix();   // alçak güneş, uzun gölge
}
function guvercinDiz(n) {
  londraKok ||= scene.add(new T.Group()).children.at(-1);
  for (let i = 0; i < n; i++) {
    const p = guvercin(); sikistir(p.g); p.hiz = new T.Vector3();
    guvercinKondur(p, -18 - (i / 7 | 0) * 38); londraKok.add(p.g); guvercinler.push(p);
  }
}

// ---- hava: her mekanda seçilebilir; "oto" mekanın kendi havasıdır
const OTO_HAVA = { meydan: "islak", istanbul: "islak", gece: "yagmur" };
const KUSLU = ["meydan", "talas", "istanbul", "gece"];
let HAVA = "oto";
function havaUygula(ad) {
  const h = HARITALAR[ad];
  zeminMat.kaldirim.color.set(0xffffff);
  if (h.londra || h.rota || h.fetih) return;
  if (KUSLU.includes(ad)) guvercinDiz(8);
  const hava = HAVA === "oto" ? OTO_HAVA[ad] : HAVA;
  if (!hava) return;
  if (gunesDisk && (hava === "yagmur" || hava === "kar")) gunesDisk.visible = false;
  if (hava === "islak" || hava === "yagmur") islak.visible = aynaAcik;
  if (hava === "yagmur") {
    if (!yagmur) yagmurKur();
    yagmur.visible = true;
    if (!h.karanlik) { scene.background = gokyuzu("#3c4a63", "#8b97ab", "#c3c9d2"); scene.fog = new T.Fog(0xa9b1bf, 55, 190); gunes.intensity = 1.2; yari.intensity = 1.7; }
  }
  if (hava === "kar") {
    karKur(true); zeminMat.cim.color.set(0xeef3fb); zeminMat.kaldirim.color.set(0xdbe6fa);
    if (!h.karanlik) { scene.background = gokyuzu("#7d93b5", "#c7d6ea", "#eef3fa"); scene.fog = new T.Fog(0xdde6f2, 50, 185); gunes.color.set(0xeaf2ff); gunes.intensity = 1.9; }
  }
  if (hava === "gunbatimi") {
    scene.background = gokyuzu("#26336b", "#dd7261", "#ffc27a"); scene.fog = new T.Fog(0xc98470, 65, 220);
    gunes.color.set(0xff9a55); gunes.intensity = 3; yari.intensity = 1.3;
    gunes.position.set(22, 10, 7); Object.assign(gunes.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, far: 110 }); gunes.shadow.camera.updateProjectionMatrix();
    if (!gunesDisk) gunesKur();
    gunesDisk.visible = true;
    for (const m of manzara) m.traverse(o => { if (o.isMesh && !o.material.transparent && !askerler.some(a => a.s.kok === m)) o.castShadow = true; });   // uzun gölgeler
  }
}

function londraDiz() {
  const P = pbr();
  const ekle = (o, x, z, don = 0) => { o.position.set(x, 0, z); o.rotation.y = don; scene.add(o); manzara.push(o); return o; };
  const hazirla = f => { const y = birlestir(f()); y.traverse(o => o.castShadow = o.receiveShadow = true); return y; };
  const kulube = hazirla(telefonKulubesi), lambaG = hazirla(lamba);
  const agacLar = new T.InstancedMesh(agacGeometrisi(), agacMat, 32), o = new T.Object3D();
  for (let i = 0; i < 16; i++) {
    const z = -i * 14 + 4;
    for (const k of [-1, 1]) {
      ekle(hazirla(() => londraBina(i * 2 + (k > 0))), k * 13.2, z, k < 0 ? 0 : Math.PI);
      ekle(lambaG.clone(), k * 7.4, z - 3);
      const s = new T.Sprite(P.hale); s.position.y = 3.6; s.scale.setScalar(2.4); const h = new T.Group(); h.add(s); ekle(h, k * 7.4, z - 3);
    }
    if (i % 2 === 0) ekle(kulube.clone(), i % 4 ? 8.4 : -8.4, z - 8);
  }
  londraKok = new T.Group(); scene.add(londraKok);
  const kule = birlestir(saatKulesiLondra()); kule.position.set(0, 0, -232); londraKok.add(kule);
  // bisiklet/otobüs şeridi asfaltı ve kırmızı otobüsler
  for (const k of [-1, 1]) serit3(londraKok, 2.9, .02, 260, 0x3b3d45, k * 5.6, .022, -110);
  for (let i = 0; i < 3; i++) { const b = ekle(hazirla(otobusLondra), i % 2 ? 5.6 : -5.6, -30 - i * 62); otobusler.push(b); }
  // yaya kalabalığı
  for (let i = 0; i < (kayit.grafik === "guzel" ? 10 : 5); i++) {
    const s = surucuYap(KARAKTERLER[i % 6].id, "yaya", 0, i % 3 ? RENKLER[(i + 2) % RENKLER.length] : 0x2b2f3a);
    s.kok.traverse(m => { m.castShadow = false; m.frustumCulled = false; }); sikistir(s.kok);
    s.kok.position.set((i % 2 ? 1 : -1) * (8.1 + i % 3 * .55), 0, -6 - i * 17); s.kok.rotation.y = i % 4 < 2 ? Math.PI : 0;
    scene.add(s.kok); manzara.push(s.kok); askerler.push({ s });
  }
  guvercinDiz(21);
  if (!yagmur) yagmurKur();
  yagmur.visible = true; islak.visible = aynaAcik;
}
function londraCanlandir(ms, dt, hizim, kosuyor) {
  if (kosuyor && islak.visible) islakMat.uniforms.uKayma.value = (islakMat.uniforms.uKayma.value + hizim * dt) % 1000;
  if (yagmur?.visible) {
    const d = yagmur.geometry.attributes.position.array;
    for (let i = 0; i < d.length; i += 6) { let y = d[i + 1] - dt * 13; if (y < 0) y += 13; d[i + 1] = y; d[i + 4] = y + .45; }
    yagmur.geometry.attributes.position.needsUpdate = true;
  }
  otobusler.forEach(b => { if (kosuyor) b.position.z += dt * 5; });
  for (const p of guvercinler) {
    if (kosuyor) p.g.position.z += hizim * dt;
    if (!p.uctu && p.g.position.z > -9 && Math.abs(p.g.position.x - oyuncu.position.x) < 4) {
      p.uctu = true; const yan = p.g.position.x < oyuncu.position.x ? -1 : 1;
      p.hiz.set(yan * (2 + Math.random() * 3), 5 + Math.random() * 3, -2 - Math.random() * 3); p.g.rotation.y = Math.atan2(p.hiz.x, p.hiz.z);
    }
    if (p.uctu) {
      p.hiz.y += (-3 + Math.max(0, Math.sin(ms / 45 + p.g.id)) * 7) * dt;
      p.g.position.addScaledVector(p.hiz, dt);
      p.kanatlar.forEach((k, i) => k.rotation.z = (i ? 1 : -1) * Math.sin(ms / 45 + p.g.id) * .9);
    }
    if (p.g.position.z > 10 || p.g.position.y > 16) guvercinKondur(p, -110 - Math.random() * 20);
  }
}
