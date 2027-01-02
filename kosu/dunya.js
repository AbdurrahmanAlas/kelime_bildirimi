// Dünya: sahne, ışık, virajlı yol ve haritalar.
"use strict";
const T = THREE, $ = id => document.getElementById(id);
const SERIT = 2.4, UZAK = 140;

// Viraj ve yokuş: uzaktaki köşeler yana/aşağı bükülür. Oynanış (şeritler) etkilenmez.
const VIRAJ = { value: new T.Vector2(0, 0) };
T.ShaderChunk.common += "\nuniform vec2 uViraj;\n";
T.ShaderChunk.project_vertex = T.ShaderChunk.project_vertex.replace("gl_Position = projectionMatrix * mvPosition;",
  "if (projectionMatrix[2][3] == -1.0) { float uz = clamp(-mvPosition.z - 8.0, 0.0, 125.0); mvPosition.x += uViraj.x * uz * uz; mvPosition.y += uViraj.y * uz * uz; }\ngl_Position = projectionMatrix * mvPosition;");
T.ShaderChunk.colorspace_fragment += "\n#ifdef TONE_MAPPING\n gl_FragColor.rgb = clamp(mix(vec3(dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114))), gl_FragColor.rgb, 1.22), 0.0, 1.0);\n#endif\n";
T.Material.prototype.onBeforeCompile = s => { s.uniforms.uViraj = VIRAJ; };

const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
document.body.prepend(renderer.domElement);
const scene = new T.Scene();
const camera = new T.PerspectiveCamera(62, 1, .1, 420);
function boyutla() {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.fov = camera.aspect < .7 ? 70 : 60;
  camera.updateProjectionMatrix();
}
addEventListener("resize", boyutla); boyutla();

function doku(w, h, ciz, rx = 1, ry = 1) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  ciz(c.getContext("2d"), w, h);
  const d = new T.CanvasTexture(c); d.colorSpace = T.SRGBColorSpace;
  d.wrapS = d.wrapT = T.RepeatWrapping; d.repeat.set(rx, ry);
  d.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return d;
}
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.22;
// boya, cam ve krom yansısın diye küçük bir "stüdyo gökyüzü" ortam haritası
{
  const ortam = new T.Scene(), pmrem = new T.PMREMGenerator(renderer);
  ortam.background = doku(4, 128, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#7fb0e6"); g.addColorStop(.45, "#f4f8ff"); g.addColorStop(.55, "#9a8a76"); g.addColorStop(1, "#3a332c");
    x.fillStyle = g; x.fillRect(0, 0, w, h);
  });
  for (const [x, y, z] of [[6, 5, 3], [-7, 4, -2], [0, 8, -6]]) {
    const panel = new T.Mesh(new T.PlaneGeometry(4, 2), new T.MeshBasicMaterial({ color: new T.Color(4, 4, 4), side: T.DoubleSide }));
    panel.position.set(x, y, z); panel.lookAt(0, 0, 0); ortam.add(panel);
  }
  scene.environment = pmrem.fromScene(ortam, .02).texture;
}
const gokyuzu = (ust, orta, alt) => doku(4, 256, (x, w, h) => {
  const g = x.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, ust); g.addColorStop(.38, orta); g.addColorStop(.52, alt); g.addColorStop(1, alt);
  x.fillStyle = g; x.fillRect(0, 0, w, h);
});
const yari = new T.HemisphereLight(0xdcebff, 0x8a7560, 1.9);
const gunes = new T.DirectionalLight(0xffe0b0, 2.4);
gunes.position.set(10, 18, 8); gunes.target.position.set(0, 0, -18);
gunes.castShadow = true; gunes.shadow.mapSize.set(1024, 1024); gunes.shadow.bias = -.0005;
Object.assign(gunes.shadow.camera, { left: -26, right: 26, top: 36, bottom: -36, near: 1, far: 80 });
// arkadan gelen serin kenar ışığı karakteri zeminden ayırır
const kenar = new T.DirectionalLight(0x9fd0ff, 1.1); kenar.position.set(-8, 6, -10);
scene.add(yari, gunes, gunes.target, kenar);

const malzemeler = {}, geolar = {};
const mat = r => r.isMaterial ? r : malzemeler[r] || (malzemeler[r] = new T.MeshStandardMaterial({ color: r, roughness: .78, envMapIntensity: .35 }));
const geo = (ad, yap) => geolar[ad] || (geolar[ad] = yap());
function parca(grup, g, renk, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(g, mat(renk)); m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true; grup.add(m); return m;
}
const kutu = (g, w, h, d, r, x, y, z) => parca(g, geo(`k${w},${h},${d}`, () => new T.BoxGeometry(w, h, d)), r, x, y, z);
const silindir = (g, r1, r2, h, r, x, y, z, n = 14) => parca(g, geo(`s${r1},${r2},${h},${n}`, () => new T.CylinderGeometry(r1, r2, h, n)), r, x, y, z);
const kure = (g, yc, r, x, y, z) => parca(g, geo(`y${yc}`, () => new T.SphereGeometry(yc, 16, 12)), r, x, y, z);
const kapsul = (g, yc, boy, r, x, y, z) => parca(g, geo(`p${yc},${boy}`, () => new T.CapsuleGeometry(yc, boy, 6, 12)), r, x, y, z);
const koni = (g, yc, h, r, x, y, z, n = 16) => parca(g, geo(`c${yc},${h},${n}`, () => new T.ConeGeometry(yc, h, n)), r, x, y, z);
const kubbe = (g, yc, r, x, y, z) => parca(g, geo(`d${yc}`, () => new T.SphereGeometry(yc, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2)), r, x, y, z);
const kaplama = d => new T.MeshStandardMaterial({ map: d, roughness: .85, envMapIntensity: .3 });

// kesme taş, parke ve dükkân dokuları
function tasDoku(renk, derz, rx, ry) {
  return kaplama(doku(256, 256, (x, w, h) => {
    x.fillStyle = derz; x.fillRect(0, 0, w, h);
    for (let s = 0; s < 8; s++) for (let i = -1; i < 4; i++) {
      x.fillStyle = renk; x.fillRect(i * 64 + (s % 2) * 32 + 2, s * 32 + 2, 61, 29);
      x.fillStyle = `rgba(${Math.random() < .5 ? "0,0,0" : "255,255,255"},${Math.random() * .14})`;
      x.fillRect(i * 64 + (s % 2) * 32 + 2, s * 32 + 2, 61, 29);
    }
  }, rx, ry));
}
const kesmeTas = tasDoku("#d8c49c", "#9d8a68", 2, 1.5);
const beyazTas = tasDoku("#ece3cc", "#b5a88a", 1, 2);
const bazalt = tasDoku("#5f5853", "#2f2b29", 3, 1.5);
const sucukMat = kaplama(doku(128, 64, (x, w, h) => {
  x.fillStyle = "#8c2a1c"; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) {
    x.fillStyle = ["#5e150e", "#a8402a", "#e3b59a", "#6f1d12"][Math.random() * 4 | 0];
    x.beginPath(); x.arc(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 0, 7); x.fill();
  }
}, 3, 1));
const pastirmaMat = kaplama(doku(64, 128, (x, w, h) => {
  x.fillStyle = "#c2601f"; x.fillRect(0, 0, w, h);
  x.fillStyle = "#8e1f18"; x.fillRect(10, 10, w - 20, h - 20);
  x.strokeStyle = "#e8b59b"; x.lineWidth = 3;
  for (let y = 24; y < h - 16; y += 22) { x.beginPath(); x.moveTo(14, y); x.bezierCurveTo(26, y + 10, 40, y - 8, 50, y + 4); x.stroke(); }
}));

// kangal (at nalı) sucuk
function kangal(grup, x, y, z, olcek = 1) {
  const g = new T.Group();
  const egri = geo("kangal", () => new T.TubeGeometry(new T.CatmullRomCurve3(
    [[-.2, .35], [-.24, -.05], [-.17, -.33], [0, -.43], [.17, -.33], [.24, -.05], [.2, .35]].map(([a, b]) => new T.Vector3(a, b, 0))), 32, .09, 10));
  parca(g, egri, sucukMat);
  for (const a of [-.2, .2]) kure(g, .09, sucukMat, a, .35, 0);
  silindir(g, .012, .012, .44, 0xe8ddc0, 0, .4, 0, 6).rotation.z = Math.PI / 2;
  g.position.set(x, y, z); g.scale.setScalar(olcek); grup.add(g); return g;
}

function tabela(yazi, w, h, zemin = "#b3261e") {
  const c = document.createElement("canvas"); c.width = 512; c.height = Math.round(512 * h / w);
  const x = c.getContext("2d");
  x.fillStyle = zemin; x.fillRect(0, 0, c.width, c.height);
  x.strokeStyle = "#fff"; x.lineWidth = 12; x.strokeRect(10, 10, c.width - 20, c.height - 20);
  x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = "bold 64px system-ui,sans-serif";
  x.fillText(yazi, c.width / 2, c.height / 2, c.width - 50);
  const doku = new T.CanvasTexture(c); doku.colorSpace = T.SRGBColorSpace;
  return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: doku }));
}

function dag(x, z, yc, yuk) {
  const g = new T.ConeGeometry(yc, yuk, 48, 24), p = g.attributes.position, renkler = [], c = new T.Color();
  for (let i = 0; i < p.count; i++) {
    const px = p.getX(i), py = p.getY(i), pz = p.getZ(i), o = py / yuk + .5;
    const a = Math.atan2(pz, px), puruz = 1 + (Math.sin(a * 7) * .08 + Math.sin(a * 17 + o * 9) * .05) * (1 - o);
    p.setX(i, px * puruz); p.setZ(i, pz * puruz);
    c.set(o > .66 + Math.sin(a * 11) * .07 + Math.sin(a * 23) * .03 ? 0xfdfbff : o > .3 ? 0x6e7896 : 0x6f7f86);
    renkler.push(c.r, c.g, c.b);
  }
  g.setAttribute("color", new T.Float32BufferAttribute(renkler, 3)); g.computeVertexNormals();
  const m = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, fog: false }));
  m.position.set(x, yuk / 2 - 2, z); scene.add(m);
}
const daglarOnce = scene.children.length;
dag(-6, -310, 95, 68); dag(92, -330, 65, 36); dag(-118, -330, 75, 33);
const daglar = scene.children.slice(daglarOnce);
// ---- yol kenarı yapıları (ön yüz +z, yol +x yönünde olacak şekilde döndürülür) ----
function saatKulesi() {
  const g = new T.Group();
  kutu(g, 3, .5, 3, bazalt, 0, .25, 0);
  kutu(g, 2.4, 2.4, 2.4, beyazTas, 0, 1.7, 0);
  kutu(g, .8, 1.3, .1, 0x5a3b26, 0, 1.15, 1.21);
  kutu(g, 2.7, .25, 2.7, 0xf3ecd8, 0, 3, 0);
  silindir(g, .85, 1, 4.2, beyazTas, 0, 5.2, 0, 8);
  silindir(g, 1.2, 1, .35, 0xf3ecd8, 0, 7.4, 0, 8);
  silindir(g, .8, .8, 1.6, beyazTas, 0, 8.35, 0, 8);
  const kadran = doku(128, 128, x => {
    x.fillStyle = "#fff"; x.beginPath(); x.arc(64, 64, 60, 0, 7); x.fill();
    x.strokeStyle = "#222"; x.lineWidth = 7; x.stroke();
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; x.fillRect(62 + Math.cos(a) * 46, 62 + Math.sin(a) * 46, 5, 5); x.fillStyle = "#222"; }
    x.beginPath(); x.moveTo(64, 28); x.lineTo(64, 64); x.lineTo(90, 76); x.stroke();
  });
  const m = new T.MeshBasicMaterial({ map: kadran, transparent: true });
  parca(g, new T.CircleGeometry(.55, 24), m, 0, 8.4, .81);
  koni(g, 1, 1.4, 0x4d6273, 0, 9.85, 0, 8);
  silindir(g, .04, .04, .8, 0xd9a93a, 0, 10.9, 0);
  return g;
}
function cami() {
  const g = new T.Group(), kursun = new T.MeshPhongMaterial({ color: 0x8494a6, shininess: 40 });
  kutu(g, 6, 3.4, 5, kesmeTas, 0, 1.7, 0);
  for (let x = -2.2; x <= 2.3; x += 1.1) {          // kemerli son cemaat yeri
    kutu(g, .62, 1.3, .1, 0x4b3a2c, x, .65, 2.51);
    parca(g, geo("kemer", () => new T.CircleGeometry(.31, 16, 0, Math.PI)), 0x4b3a2c, x, 1.3, 2.56);
    kubbe(g, .5, kursun, x, 3.4, 2);
  }
  silindir(g, 2, 2, .9, kesmeTas, 0, 3.85, -.3, 8);
  kubbe(g, 1.95, kursun, 0, 4.3, -.3);
  koni(g, .08, .8, 0xd9a93a, 0, 6.6, -.3);
  for (const x of [-3.5, 3.5]) {
    silindir(g, .32, .42, 9, beyazTas, x, 4.5, 1);
    silindir(g, .62, .34, .4, kesmeTas, x, 7.3, 1);
    silindir(g, .25, .28, 2, beyazTas, x, 10, 1);
    koni(g, .38, 2, kursun, x, 12, 1);
  }
  return g;
}
function kumbet() {                                  // Selçuklu kümbeti
  const g = new T.Group();
  kutu(g, 3.6, 1.2, 3.6, kesmeTas, 0, .6, 0);
  silindir(g, 1.6, 1.6, 3.2, kesmeTas, 0, 2.8, 0, 12);
  silindir(g, 1.8, 1.65, .35, 0xf0e3c0, 0, 4.55, 0, 12);
  koni(g, 1.75, 2.4, kesmeTas, 0, 5.9, 0, 12);
  return g;
}
function sur() {
  const g = new T.Group();
  kutu(g, 10, 4, 1.6, bazalt, 0, 2, 0);
  for (let x = -4.6; x <= 4.7; x += 1.15) kutu(g, .65, .7, 1.6, bazalt, x, 4.35, 0);
  for (const x of [-5, 5]) {
    silindir(g, 1.5, 1.7, 5.4, bazalt, x, 2.7, 0, 16);
    for (let a = 0; a < 8; a++) kutu(g, .45, .6, .45, bazalt, x + Math.cos(a * .785) * 1.25, 5.7, Math.sin(a * .785) * 1.25);
  }
  const bayrak = doku(150, 100, x => {
    x.fillStyle = "#e30a17"; x.fillRect(0, 0, 150, 100);
    x.fillStyle = "#fff"; x.beginPath(); x.arc(50, 50, 25, 0, 7); x.fill();
    x.fillStyle = "#e30a17"; x.beginPath(); x.arc(56, 50, 20, 0, 7); x.fill();
    x.fillStyle = "#fff"; x.beginPath();
    for (let i = 0; i < 5; i++) { const a = Math.PI + i * Math.PI * 4 / 5; x.lineTo(88 + Math.cos(a) * 13, 50 + Math.sin(a) * 13); }
    x.fill();
  });
  parca(g, new T.PlaneGeometry(1.8, 1.2), new T.MeshBasicMaterial({ map: bayrak }), 0, 2.6, .82);
  return g;
}
function sucukcu() {                                 // sucuk-pastırma dükkânı
  const g = new T.Group();
  kutu(g, 6, 5.6, 4, 0xe9cfa8, 0, 2.8, 0);
  kutu(g, 6.3, .3, 4.3, 0xa4452f, 0, 5.75, 0);
  for (const x of [-2, 0, 2]) { kutu(g, 1.1, 1.3, .1, 0xf6efe0, x, 4.5, 2.01); kutu(g, .9, 1.1, .12, 0x3b5870, x, 4.5, 2.02); }
  kutu(g, 5.4, 2.3, .1, 0x3a241a, 0, 1.15, 2.01);
  const t = tabela("SUCUK • PASTIRMA", 5.6, .8); t.position.set(0, 3.25, 2.12); g.add(t);
  for (let i = 0; i < 10; i++) kutu(g, .57, .08, 1.1, i % 2 ? 0xffffff : 0xc0291f, -2.57 + i * .57, 2.7, 2.5).rotation.x = .35;
  silindir(g, .03, .03, 5.2, 0x777777, 0, 2.3, 2.35, 6).rotation.z = Math.PI / 2;
  for (let x = -2.3; x <= 2.4; x += .65) kangal(g, x, 1.9, 2.35, .85);
  kutu(g, 5.4, .8, .9, 0x8a5a33, 0, .4, 2.6);
  for (let x = -2.3; x <= 2.4; x += .5) kutu(g, .34, .16, .7, pastirmaMat, x, .9, 2.6);
  for (const yon of [-1, 1]) {                     // koşarken görünen yan yüzler
    const y = new T.Group(); y.position.x = yon * 3.02; y.rotation.y = yon * Math.PI / 2; g.add(y);
    const yt = tabela("KAYSERİ SUCUĞU", 3.6, .8); yt.position.set(0, 3.5, .04); y.add(yt);
    for (const x of [-.9, .9]) { kutu(y, 1.1, 1.3, .06, 0xf6efe0, x, 4.6, 0); kutu(y, .9, 1.1, .08, 0x3b5870, x, 4.6, 0); }
    silindir(y, .03, .03, 3.4, 0x6f4a28, 0, 2.7, .2, 6).rotation.z = Math.PI / 2;
    for (let x = -1.4; x <= 1.5; x += .7) kangal(y, x, 2.25, .2, .95);
  }
  return g;
}
function agac() {
  const g = new T.Group();
  silindir(g, .14, .24, 2, 0x6e4a2e, 0, 1, 0, 8);
  [[0, 2.7, 0, 1], [.6, 2.4, .2, .7], [-.6, 2.5, -.1, .72], [.1, 3.4, .1, .7]].forEach(([x, y, z, r], i) =>
    parca(g, geo(`yaprak${r}`, () => new T.IcosahedronGeometry(r, 1)), i % 2 ? 0x5c9a48 : 0x457f3b, x, y, z));
  return g;
}
function lamba() {
  const g = new T.Group(), demir = 0x1f4f4a;
  silindir(g, .07, .14, 3.6, demir, 0, 1.8, 0, 8);
  silindir(g, .22, .14, .45, new T.MeshBasicMaterial({ color: 0xffedb0 }), 0, 3.8, 0, 6);
  koni(g, .32, .28, demir, 0, 4.17, 0, 6);
  return g;
}
const DUKKANLAR = [["ECZANE", "#b3261e"], ["FIRIN", "#8a4b12"], ["KAYSERİ MANTISI", "#14532d"], ["KİTAPEVİ", "#1e3a8a"], ["ÇAY OCAĞI", "#7f1d1d"]];
const evDokulari = ["#e8d3b9", "#c9775a", "#efe8da", "#9fb6c9", "#d9b36c"].map((renk, n) => kaplama(doku(512, 512, x => {
  x.fillStyle = renk; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2600; i++) { x.fillStyle = Math.random() < .5 ? "#ffffff18" : "#00000014"; x.fillRect(Math.random() * 512, Math.random() * 512, 3, 3); }   // sıva
  for (let s = 0; s < 4; s++) {
    x.fillStyle = "#00000022"; x.fillRect(0, s * 96 + 92, 512, 5);                                   // kat silmesi
    for (let i = 0; i < 4; i++) {
      const px = 24 + i * 124, py = 14 + s * 96;
      x.fillStyle = "#f7f3ea"; x.fillRect(px, py, 82, 70);
      x.fillStyle = Math.random() < .2 ? "#f2c56b" : "#3d5a74"; x.fillRect(px + 6, py + 6, 70, 58);
      x.fillStyle = "#ffffff4d"; x.beginPath(); x.moveTo(px + 6, py + 6); x.lineTo(px + 52, py + 6); x.lineTo(px + 6, py + 52); x.fill();
      x.fillStyle = "#f7f3ea"; x.fillRect(px + 38, py + 6, 5, 58);
      if ((s + i + n) % 3 === 0) {                                                                   // balkon korkuluğu
        x.fillStyle = "#3a3f46"; x.fillRect(px - 12, py + 48, 106, 5); x.fillRect(px - 12, py + 74, 106, 7);
        for (let k = 0; k <= 8; k++) x.fillRect(px - 12 + k * 13, py + 50, 3, 26);
      } else { x.fillStyle = "#00000040"; x.fillRect(px - 5, py + 70, 92, 9); }
    }
  }
  const [ad, zemin] = DUKKANLAR[n];                                                                  // zemin kat dükkânı
  x.fillStyle = zemin; x.fillRect(0, 392, 512, 42);
  x.fillStyle = "#fff"; x.font = "bold 30px system-ui,sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(ad, 256, 414);
  for (let i = 0; i < 12; i++) { x.fillStyle = i % 2 ? "#f4efe4" : zemin; x.fillRect(i * 43, 434, 43, 16); }   // tente
  for (const px of [16, 190, 364]) {
    x.fillStyle = "#2a2f36"; x.fillRect(px, 450, 132, 62); x.fillStyle = "#8fd0e8"; x.fillRect(px + 6, 456, 120, 56);
    for (let k = 0; k < 6; k++) { x.fillStyle = `hsl(${k * 55 + n * 40} 60% 55%)`; x.fillRect(px + 12 + k * 19, 486, 13, 20); }
    x.fillStyle = "#ffffff55"; x.fillRect(px + 16, 456, 14, 56);
  }
})));
let evNo = 0;
function apartman() {
  const g = new T.Group(), n = evNo++, h = 7 + (n * 3) % 5;
  kutu(g, 6, h, 4, evDokulari[n % 5], 0, h / 2, 0);
  kutu(g, 6.3, .25, 4.3, 0x8d4a36, 0, h + .12, 0);
  kutu(g, 1, .8, 1, 0x9aa0a6, 1.6, h + .6, 0);
  for (const [bx, kat] of [[-1.5, .42], [1.5, .62], [-1.5, .82]]) {                       // çıkma balkonlar
    kutu(g, 1.7, .1, .7, 0xcfc8ba, bx, h * kat, 2.3); kutu(g, 1.7, .06, .05, 0x3a3f46, bx, h * kat + .55, 2.62);
    for (let k = -.8; k <= .81; k += .4) kutu(g, .04, .5, .04, 0x3a3f46, bx + k, h * kat + .3, 2.62);
  }
  kutu(g, 5.6, .08, .9, DUKKANLAR[n % 5][1], 0, h * .17, 2.4).rotation.x = .25;             // dükkân tentesi
  return g;
}
function reklam() {
  const g = new T.Group();
  for (const x of [-1.3, 1.3]) silindir(g, .08, .08, 2.6, 0x555555, x, 1.3, 0);
  const t = tabela("BURAYA REKLAM VER", 3.4, 1.4); t.position.y = 3; g.add(t);
  return g;
}

// ---- Talas: taş konaklar, kavaklar, bağlar
function konak() {
  const g = new T.Group(), n = evNo++, h = 4.6 + (n % 3) * 1.1;
  kutu(g, 6, h, 4, n % 2 ? kesmeTas : beyazTas, 0, h / 2, 0);
  for (const x of [-1.8, 0, 1.8]) for (const y of [1.3, h - 1.3]) {
    kutu(g, .8, 1.1, .1, 0x6b4126, x, y, 2.01);
    parca(g, geo("kemer2", () => new T.CircleGeometry(.4, 16, 0, Math.PI)), 0x6b4126, x, y + .55, 2.04);
  }
  kutu(g, 2.6, .18, 1, 0x7a5232, 0, h - 2.05, 2.4);
  for (let x = -1.2; x <= 1.21; x += .4) kutu(g, .07, .6, .07, 0x5a3b26, x, h - 1.7, 2.85);
  koni(g, 4.6, 1.5, 0xa4452f, 0, h + .75, 0, 4).rotation.y = Math.PI / 4;
  return g;
}
function kavak() {
  const g = new T.Group();
  silindir(g, .12, .2, 1.6, 0x8a7a64, 0, .8, 0, 8);
  kure(g, .8, 0x5f8f3c, 0, 3.4, 0).scale.set(.85, 3, .85);
  return g;
}
function bag() {
  const g = new T.Group();
  kutu(g, 5, .7, .5, bazalt, 0, .35, 1);
  for (let x = -2; x <= 2; x += 1) {
    silindir(g, .05, .07, 1.1, 0x6e4a2e, x, .55, -.3, 6);
    parca(g, geo("yaprakB", () => new T.IcosahedronGeometry(.55, 1)), 0x4f8a34, x, 1.2, -.3);
    kure(g, .14, 0x6d3f8c, x + .2, .95, .1);
  }
  return g;
}
// ---- Erciyes: karlı çamlar, dağ evleri, telesiyej
function cam() {
  const g = new T.Group();
  silindir(g, .15, .22, 1, 0x5a3b26, 0, .5, 0, 8);
  [[1.3, 1.6, 1.6], [1.05, 1.4, 2.5], [.75, 1.2, 3.3]].forEach(([r, h, y]) => {
    koni(g, r, h, 0x2f5d45, 0, y, 0, 10); koni(g, r * .55, h * .5, 0xf5f8ff, 0, y + h * .28, 0, 10);
  });
  return g;
}
function dagEvi() {
  const g = new T.Group();
  kutu(g, 5, 2.8, 4, 0x8a5a33, 0, 1.4, 0);
  for (let y = .4; y < 2.8; y += .45) kutu(g, 5.08, .07, 4.08, 0x5c3a20, 0, y, 0);
  for (const x of [-1.4, 1.4]) kutu(g, 1, .9, .1, new T.MeshBasicMaterial({ color: 0xffd98a }), x, 1.5, 2.02);
  koni(g, 4.1, 2.2, 0xf2f6ff, 0, 3.9, 0, 4).rotation.y = Math.PI / 4;
  return g;
}
function teleferik() {
  const g = new T.Group();
  silindir(g, .16, .24, 7, 0x8b96a3, 0, 3.5, 0, 8);
  kutu(g, 2.6, .16, .3, 0x8b96a3, 0, 7, 0);
  for (const x of [-1.1, 1.1]) { silindir(g, .03, .03, 1.4, 0x333333, x, 6.2, 0, 5); kutu(g, .9, .7, .7, 0xd62828, x, 5.3, 0); }
  return g;
}
function birlestir(grup) {
  grup.updateMatrixWorld(true);
  const kova = new Map();
  grup.traverse(o => {
    if (!o.isMesh) return;
    const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld);
    if (!kova.has(o.material)) kova.set(o.material, []);
    kova.get(o.material).push(g);
  });
  const yeni = new T.Group();
  for (const [m, parcalar] of kova) {
    const g = new T.BufferGeometry();
    for (const [ad, n] of [["position", 3], ["normal", 3], ["uv", 2]]) {
      const dizi = new Float32Array(parcalar.reduce((t, p) => t + p.attributes[ad].count * n, 0));
      let i = 0;
      for (const p of parcalar) { dizi.set(p.attributes[ad].array, i); i += p.attributes[ad].array.length; }
      g.setAttribute(ad, new T.BufferAttribute(dizi, n));
    }
    parcalar.forEach(p => p.dispose());
    const mesh = new T.Mesh(g, m); mesh.castShadow = mesh.receiveShadow = true; yeni.add(mesh);
  }
  return yeni;
}

// ---- Kapadokya: peri bacaları, sıcak hava balonları
function periBacasi() {
  const g = new T.Group(), n = evNo++;
  for (const [x, z, h] of [[0, 0, 5 + n % 3], [2.2, 1, 3.4], [-2.1, -.6, 4]]) {
    silindir(g, .55, 1.15, h, 0xd9b08c, x, h / 2, z, 12); koni(g, .95, 1.3, 0x8a6650, x, h + .55, z, 12);
    kutu(g, .45, .65, .1, 0x5b3b28, x, 1.6, z + .95);
  }
  return g;
}
function balonSus() {
  const g = new T.Group(), n = evNo++, renk = [0xe63946, 0xf59e0b, 0x7c3aed, 0x10a37f, 0x1d6fd8][n % 5], y = 10 + n % 4;
  kure(g, 2.2, renk, 0, y, 0).scale.y = 1.15; kure(g, 2.22, 0xfff3d6, 0, y, 0).scale.set(.55, 1.14, 1.01);
  koni(g, 1.25, 1.6, renk, 0, y - 2.7, 0, 16).rotation.x = Math.PI; kutu(g, .8, .6, .8, 0x8a5a33, 0, y - 4.2, 0);
  kure(g, 1.2, 0xc9976a, 0, 0, 0).scale.y = .6;
  return g;
}
// ---- Sultan Sazlığı: sazlar, kayıklar, flamingolar
function saz() {
  const g = new T.Group();
  for (let i = 0; i < 16; i++) {
    const x = Math.sin(i * 7.3) * 1.8, z = Math.cos(i * 3.7) * 1.2, h = 1.4 + (i % 4) * .35;
    silindir(g, .03, .05, h, 0x8a9a3f, x, h / 2, z, 5); kapsul(g, .08, .25, 0x7a4a22, x, h + .15, z);
  }
  return g;
}
function flamingo() {
  const g = new T.Group();
  for (const [x, z] of [[-1, 0], [.7, .6], [1.5, -.8]]) {
    for (const k of [-.1, .1]) silindir(g, .025, .025, 1, 0xe0637f, x + k, .5, z, 5);
    kure(g, .32, 0xff8fab, x, 1.15, z).scale.set(1, .8, 1.4);
    kapsul(g, .06, .55, 0xff8fab, x, 1.55, z + .42).rotation.x = .25;
    kure(g, .12, 0xff8fab, x, 1.92, z + .52); koni(g, .05, .2, 0x222222, x, 1.86, z + .68, 8).rotation.x = 2.2;
  }
  return g;
}
function kayik() {
  const g = new T.Group();
  kapsul(g, .5, 2.4, 0x8a5a33, 0, .35, 0).rotation.z = Math.PI / 2;
  kutu(g, 2.6, .12, .6, 0x5c3a20, 0, .82, 0);
  return g;
}
// ---- İstanbul: yalılar, Galata kulesi, vapur iskelesi
function galata() {
  const g = new T.Group();
  silindir(g, 1.5, 1.75, 7, kesmeTas, 0, 3.5, 0, 20); silindir(g, 1.85, 1.6, .4, beyazTas, 0, 7.1, 0, 20);
  silindir(g, 1.4, 1.4, 1.4, beyazTas, 0, 8, 0, 20); koni(g, 1.7, 2.8, 0x4d6273, 0, 10.1, 0, 20);
  for (let a = 0; a < 10; a++) kutu(g, .3, .7, .1, 0x3b2a1c, Math.sin(a * .628) * 1.42, 8, Math.cos(a * .628) * 1.42).rotation.y = a * .628;
  return g;
}
function yali() {
  const g = new T.Group(), n = evNo++, renk = [0xc0563f, 0xf2e8d5, 0x7f9db9, 0xd9a441][n % 4];
  kutu(g, 5.5, 4.2, 4, renk, 0, 2.1, 0); kutu(g, 2.4, 2, .7, renk, 0, 3, 2.2);
  for (let x = -2.1; x <= 2.2; x += 1.05) for (const y of [1.2, 3.1]) { kutu(g, .62, 1.1, .06, 0xffffff, x, y, Math.abs(x) < 1.3 && y > 2 ? 2.57 : 2.01); kutu(g, .46, .94, .08, 0x2f4b66, x, y, Math.abs(x) < 1.3 && y > 2 ? 2.57 : 2.02); }
  koni(g, 4.4, 1.4, 0x8d3b2b, 0, 4.9, 0, 4).rotation.y = Math.PI / 4;
  return g;
}
// ---- Kapuzbaşı: kayalıklar, akan şelaleler, köpük, kızılçamlar
const selaleDoku = doku(128, 256, (x, w, h) => {
  x.fillStyle = "#8fd0ea"; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) {
    x.fillStyle = `rgba(255,255,255,${.25 + Math.random() * .7})`;
    x.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 12 + Math.random() * 46);
  }
}, 1, 2);
const selaleMat = new T.MeshBasicMaterial({ map: selaleDoku, transparent: true, opacity: .92 });
const kayaMat = [0x8b8178, 0x766c63, 0x9a8f83].map(c => new T.MeshStandardMaterial({ color: c, roughness: 1, flatShading: true }));
function kaya(g, r, x, y, z, i) {
  const m = parca(g, geo(`kaya${r}`, () => new T.DodecahedronGeometry(r, 1)), kayaMat[i % 3], x, y, z);
  m.rotation.set(i * 1.7, i * 2.3, i); m.scale.set(1, 1.15 + (i % 3) * .2, .8); return m;
}
function selale() {
  const g = new T.Group();
  for (let i = 0; i < 22; i++) kaya(g, 1.6, (i % 6) * 1.5 - 3.8 + Math.sin(i) * .4, .8 + Math.floor(i / 6) * 2.1, -1.4 - (i % 2) * .5, i);
  for (const [x, en] of [[-1.6, 1.5], [1.2, 2.1]]) {
    parca(g, geo(`su${en}`, () => new T.PlaneGeometry(en, 8.4, 1, 8)), selaleMat, x, 4.3, .35).rotation.x = -.06;
    for (let i = 0; i < 9; i++) kure(g, .38, new T.MeshBasicMaterial({ color: 0xf2fbff }), x + Math.sin(i * 2.4) * en * .6, .25 + (i % 3) * .15, .6 + (i % 2) * .4).scale.y = .6;
  }
  for (const x of [-3.5, 3.6]) { silindir(g, .14, .2, 1.6, 0x5a3b26, x, 8, -1.6, 7); koni(g, 1.1, 2.4, 0x2f6b3f, x, 9.8, -1.6, 9); }
  return g;
}
function kayalik() {
  const g = new T.Group(), n = evNo++;
  for (let i = 0; i < 9; i++) kaya(g, 1.5, (i % 4) * 1.6 - 2.4, .9 + Math.floor(i / 4) * 1.9, -(i % 2), i + n);
  return g;
}
function kizilcam() {
  const g = new T.Group();
  silindir(g, .16, .26, 2.6, 0x8a5a3a, 0, 1.3, 0, 8);
  for (const [x, y, z, r] of [[0, 3.4, 0, 1.15], [.7, 3, .3, .8], [-.7, 3.1, -.2, .8], [0, 4.3, 0, .75]])
    parca(g, geo(`ky${r}`, () => new T.IcosahedronGeometry(r, 1)), 0x35703c, x, y, z).scale.y = .75;
  return g;
}
// ---- Soğanlı Vadisi: kaya kiliseleri
function kayaKilise() {
  const g = new T.Group(), n = evNo++, h = 6 + n % 3;
  silindir(g, 1.6, 3, h, 0xc9a27c, 0, h / 2, 0, 9);
  koni(g, 1.9, 2.2, 0x9c7658, 0, h + 1, 0, 9);
  kutu(g, 1, 1.5, .2, 0x3f2a1d, 0, .75, 2.75); parca(g, geo("kkemer", () => new T.CircleGeometry(.5, 16, 0, Math.PI)), 0x3f2a1d, 0, 1.5, 2.87);
  for (const x of [-.8, .8]) { kutu(g, .45, .6, .2, 0x3f2a1d, x, 3.4, 2.25); kutu(g, .45, .6, .2, 0x3f2a1d, x * .6, 5, 1.9); }
  return g;
}
// ---- harita kurulumu
const HARITALAR = {
  meydan: { kisa: "Meydan", ad: "Meydan Koşusu", gok: ["#3f7fc4", "#9cc8ea", "#f6dcb8"], sis: 0xe6d8c6, cim: 0x7d9a55, yol: "#77756f", kaldirim: ["#c9b79a", "#b2664a"], isik: 0xffe0b0,
    sira: () => [sucukcu, saatKulesi, apartman, cami, apartman, sur, kumbet, sucukcu, apartman, reklam], yakin: () => [agac, lamba] },
  talas: { gunBatimi: true, kisa: "Talas", ad: "Talas Koşusu", gok: ["#5b6fc0", "#e7a98f", "#ffd9a0"], sis: 0xf0cfa8, cim: 0x8a8f4a, yol: "#8a735c", kaldirim: ["#cdbb98", "#b7a382"], isik: 0xffc27a,
    sira: () => [konak, bag, konak, kumbet, konak, bag, sucukcu, konak, kavak, reklam], yakin: () => [kavak, lamba] },
  erciyes: { kisa: "Erciyes", ad: "Erciyes Koşusu", gok: ["#2f6fc0", "#a9d4f5", "#eef6ff"], sis: 0xe4eefb, cim: 0xf1f5fc, yol: "#aab6c6", kaldirim: ["#eef3fb", "#e2eaf6"], isik: 0xfff4e0,
    sira: () => [dagEvi, cam, cam, teleferik, cam, dagEvi, cam, teleferik, cam, reklam], yakin: () => [cam, lamba] },
  kapuzbasi: { kisa: "Kapuzbaşı Şelalesi", ad: "Kapuzbaşı Koşusu", gok: ["#2f78c4", "#a9dcf0", "#e8f6ee"], sis: 0xcfe6dc, cim: 0x4f8a45, yol: "#8f8068", kaldirim: ["#a99a7c", "#958768"], isik: 0xfff2d4, dagYok: true,
    sira: () => [selale, kizilcam, kayalik, selale, kizilcam, kayalik, selale, dagEvi, kizilcam, reklam], yakin: () => [kizilcam, lamba] },
  soganli: { kisa: "Soğanlı Vadisi", ad: "Soğanlı Koşusu", gok: ["#4476b8", "#e9c7a0", "#fbe6bd"], sis: 0xf1dab4, cim: 0xa89a5a, yol: "#9c7f60", kaldirim: ["#c7a47e", "#b8946f"], isik: 0xffd9a0,
    sira: () => [kayaKilise, periBacasi, kavak, kayaKilise, bag, periBacasi, kayaKilise, kavak, balonSus, reklam], yakin: () => [kavak, lamba] },
  kapadokya: { gunBatimi: true, kisa: "Kapadokya", ad: "Kapadokya Koşusu", gok: ["#3b5fa8", "#f3a683", "#ffe2b0"], sis: 0xf6d2ae, cim: 0xcf9f72, yol: "#a8815f", kaldirim: ["#dcb48c", "#cfa47c"], isik: 0xffc890,
    sira: () => [periBacasi, balonSus, periBacasi, periBacasi, balonSus, periBacasi, konak, periBacasi, balonSus, reklam], yakin: () => [kavak, lamba] },
  sazlik: { kisa: "Sultan Sazlığı", ad: "Sultan Sazlığı Koşusu", gok: ["#4a8fd0", "#bfe3ea", "#f3f0d2"], sis: 0xd8e8dc, cim: 0x3f8fa8, yol: "#9a7a52", kaldirim: ["#a98a5e", "#947650"], isik: 0xfff0cc, dagYok: false,
    sira: () => [saz, flamingo, saz, kayik, saz, flamingo, saz, saz, kayik, reklam], yakin: () => [saz, lamba] },
  istanbul: { sahil: true, kisa: "İstanbul", ad: "İstanbul Koşusu", gok: ["#3564b0", "#b9cdf0", "#ffd1b3"], sis: 0xd9d3e6, cim: 0x1f6f9e, yol: "#6f6a72", kaldirim: ["#d8cfc4", "#b9aea3"], isik: 0xffd9b0, dagYok: true,
    sira: () => [yali, cami, yali, galata, yali, cami, yali, kayik, yali, reklam], yakin: () => [agac, lamba] },
  rota: { kisa: "Gün Batımı Rotası (Jet)", ad: "Gün Batımı Rotası", gok: ["#1b2a5c", "#d96a62", "#ffc476"], sis: 0xc47866, cim: 0x2f3a28, yol: "#6a5a56", kaldirim: ["#7a6a60", "#6a5a52"], isik: 0xffa860, dagYok: true, rota: true, gunBatimi: true,
    sira: () => [], yakin: () => [] },
  londra: { kisa: "Londra (Atlı Polis)", ad: "Londra: Atlı Devriye", gok: ["#2a3a6b", "#c9707a", "#ffbe7a"], sis: 0xb88080, cim: 0x2c2a30, yol: "#55525a", kaldirim: ["#8f8790", "#7f7781"], isik: 0xff9a55, dagYok: true, londra: true, gunBatimi: false,
    sira: () => [], yakin: () => [] },
  fetih: { kisa: "1453 Fetih", ad: "1453: Gemiler Karadan", gok: ["#27365f", "#b97f6a", "#f3c58a"], sis: 0xbd9a86, cim: 0x3f3020, yol: "#4a3523", kaldirim: ["#4a3523", "#4a3523"], isik: 0xffc27a, dagYok: true, fetih: true,
    sira: () => [], yakin: () => [] },
  gece: { kisa: "Gece", ad: "Gece Koşusu", gok: ["#050a1f", "#121d45", "#37305f"], sis: 0x241f45, cim: 0x1d2b30, yol: "#4a4a5c", kaldirim: ["#55506a", "#474260"], isik: 0x9fb4ff, karanlik: true,
    sira: () => [apartman, cami, sucukcu, saatKulesi, apartman, sur, kumbet, apartman, sucukcu, reklam], yakin: () => [lamba, agac] },
};
const parkeDoku = renk => doku(256, 256, (x, w, h) => {
  x.fillStyle = renk; x.fillRect(0, 0, w, h);
  for (let s = 0; s < 8; s++) for (let i = -1; i < 8; i++) {
    x.fillStyle = `rgba(${Math.random() < .5 ? "0,0,0" : "255,255,255"},${.04 + Math.random() * .14})`; x.fillRect(i * 32 + (s % 2) * 16 + 1, s * 32 + 1, 30, 30);
  }
}, 3, 100);
const karoDoku = (a, b) => doku(128, 128, x => {
  x.fillStyle = a; x.fillRect(0, 0, 128, 128); x.fillStyle = b; x.fillRect(0, 0, 64, 64); x.fillRect(64, 64, 64, 64);
}, 4, 130);
// yol parçaları viraja uyabilsin diye boyunca bölünür
function serit3(g, w, h, d, renk, x, y, z) {
  return parca(g, geo(`u${w},${h},${d}`, () => new T.BoxGeometry(w, h, d, 1, 1, 90)), renk, x, y, z);
}
const yol = new T.Group(); scene.add(yol);
const zeminMat = Object.fromEntries(["cim", "yol", "kaldirim"].map(k => [k, new T.MeshStandardMaterial({ roughness: k === "yol" ? .72 : .92, envMapIntensity: .3 })]));
serit3(yol, 7.6, .2, 260, zeminMat.yol, 0, -.1, -110);
for (const x of [-7.8, 7.8]) serit3(yol, 8, .2, 260, zeminMat.kaldirim, x, -.08, -110);
for (const x of [-60, 60]) serit3(yol, 100, .2, 300, zeminMat.cim, x, -.3, -120);
const seritBoyasi = [
  ...[-3.9, 3.9].map(x => serit3(yol, .3, .24, 260, 0xe9e1cf, x, .02, -110)),
  ...[-SERIT / 2, SERIT / 2].map(k => serit3(yol, .07, .02, 260, 0xf4efe2, k, .012, -110))];
const cizgiler = [(() => {
  const parcalar = [];
  for (let i = 0; i < 40; i++) for (const s of [-1, 0, 1]) parcalar.push(new T.BoxGeometry(.5, .02, .18).toNonIndexed().translate(s * SERIT, .008, -i * 4.5));
  const g = new T.BufferGeometry();
  for (const [ad, n] of [["position", 3], ["normal", 3], ["uv", 2]]) {
    const d = new Float32Array(parcalar.reduce((t, p) => t + p.attributes[ad].count * n, 0));
    let i = 0; for (const p of parcalar) { d.set(p.attributes[ad].array, i); i += p.attributes[ad].array.length; }
    g.setAttribute(ad, new T.BufferAttribute(d, n));
  }
  const m = new T.Mesh(g, mat(0xd8d0bf)); m.receiveShadow = true; yol.add(m); return m;
})()];

const DONGU = 224, hazir = new Map(), cesitler = new Map();
let manzara = [], haritaAd = "";
function yapi(yap) {
  if ([apartman, konak, yali, periBacasi, balonSus, kayalik, kayaKilise, cadir].includes(yap)) {
    const L = cesitler.get(yap) || cesitler.set(yap, []).get(yap);
    if (L.length < 3) L.push(birlestir(yap()));
    const kopya = L[Math.random() * L.length | 0].clone(); yap.canli?.(kopya); return kopya;
  }
  // "canli" parçalar (alev, kumaş, sis) birleştirilmez, sonradan eklenir
  if (!hazir.has(yap)) hazir.set(yap, birlestir(yap()));
  const g = hazir.get(yap).clone();
  yap.canli?.(g); return g;
}
function kenaraKoy(g, x, z) {
  g.position.set(x, 0, z); if (Math.abs(x) > 4.9) g.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2;
  g.traverse(o => o.frustumCulled = false);
  scene.add(g); manzara.push(g);
}
function haritaKur(ad) {
  if (ad === haritaAd) return;
  haritaInsa(ad); panoDiz(ad); havaUygula(ad); manzaraBirlestir();
}
function haritaInsa(ad) {
  suYap(false);
  haritaAd = ad; const h = HARITALAR[ad];
  manzara.forEach(m => { scene.remove(m); if (m.userData.birlesik) m.traverse(o => o.geometry?.dispose()); }); manzara = [];
  rotaKur(h); londraKur(!!h.londra);
  scene.background = gokyuzu(...h.gok); scene.fog = new T.Fog(h.sis, 70, 200);
  gunes.color.set(h.isik);
  gunes.intensity = h.karanlik ? 1.1 : 2.4; yari.intensity = h.karanlik ? 1.2 : 1.9;
  daglar.forEach(m => m.visible = !h.dagYok);
  zeminMat.cim.color.set(h.cim);
  zeminMat.yol.map?.dispose(); zeminMat.yol.map = parkeDoku(h.yol); zeminMat.yol.needsUpdate = true;
  zeminMat.kaldirim.map?.dispose(); zeminMat.kaldirim.map = karoDoku(...h.kaldirim); zeminMat.kaldirim.needsUpdate = true;
  fetihKur(!!h.fetih); karKur(false); ufuk.visible = !!h.fetih; minareler.visible = false;
  if (h.fetih) { scene.fog = new T.Fog(h.sis, 45, 230); gunes.intensity = 2; fetihDiz(); return; }
  if (h.londra) { scene.fog = new T.Fog(h.sis, 60, 260); gunes.intensity = 2.9; yari.intensity = 1.25; londraDiz(); return; }
  if (h.rota) { scene.fog = new T.Fog(h.sis, 70, 230); gunes.intensity = 2.8; rotaDiz(); return; }
  const sira = h.sira(), yakin = h.yakin();
  for (let i = 0; i < 16; i++) {
    const z = -i * 14 + 4;
    kenaraKoy(yapi(sira[i % 10]), -10.5, z);
    if (h.sahil) kenaraKoy(yapi(korkuluk), 7.4, z - 3);       // sağ taraf deniz
    else kenaraKoy(yapi(sira[(i + 3) % 10]), 10.5, z - 3);
    for (const x of [-5.3, 5.3]) kenaraKoy(yapi(yakin[i % 2]), x, z - 7);
  }
  zeminKabart(); atmosferDiz(ad);
  yol.visible = true;
}
yol.traverse(o => o.frustumCulled = false);
// vapurdayken yol suya döner
let yolDokusu = null;
function suYap(acik) {
  if (acik === !!yolDokusu) return;
  if (acik) { yolDokusu = zeminMat.yol.map; zeminMat.yol.map = null; zeminMat.yol.color.set(0x2a86c4); }
  else { zeminMat.yol.map = yolDokusu; zeminMat.yol.color.set(0xffffff); yolDokusu = null; }
  zeminMat.yol.needsUpdate = true; cizgiler.forEach(c => c.visible = !acik);
}
