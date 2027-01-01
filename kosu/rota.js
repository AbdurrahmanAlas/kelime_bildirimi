// Gün Batımı Rotası: savaş jetiyle kanyon, orman, şehir, deniz ve bulutlar.
// Sırtlı fraktal kayalar, örneklenmiş orman, camlarının ardında oda görünen binalar, dalgalı deniz,
// ateş/duman parçacıkları, buhar konisi, güneş ışınları ve anamorfik mercek çizgisi.
"use strict";

const ZAMAN = { value: 0 };
const rastgele = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
function gurultu2(x, y) {
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const h = (a, b) => rastgele(a + b * 57);
  return h(i, j) * (1 - u) * (1 - v) + h(i + 1, j) * u * (1 - v) + h(i, j + 1) * (1 - u) * v + h(i + 1, j + 1) * u * v;
}
const sirtli = (x, y) => { let t = 0, g = 1, f = 1; for (let o = 0; o < 4; o++) { t += g * (1 - Math.abs(gurultu2(x * f, y * f) * 2 - 1)) ** 2; g *= .5; f *= 2.1; } return t / 1.875; };

// ---- kanyon duvarı
const kayaRenkli = new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .95 });
function kanyonDuvari(yan, sira) {
  const g = new T.PlaneGeometry(14.2, 15, 22, 24), p = g.attributes.position, renk = [], c = new T.Color();
  const katman = [0x7a3b22, 0xa6562c, 0xc8793d, 0x8f4426, 0xd89a58].map(h => new T.Color(h));
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i), y = p.getY(i) + 7.5, z = u * yan - sira * 14;
    const cikinti = sirtli(z * .085, y * .11) * 6 + (y / 15) * 4 + gurultu2(z * .9, y * .9) * .6;
    p.setXYZ(i, u, y, -cikinti);
    c.copy(katman[Math.floor((y + gurultu2(z * .2, 3) * 2) * .8) % 5]).multiplyScalar(.85 + gurultu2(z, y) * .3);
    renk.push(c.r, c.g, c.b);
  }
  g.setAttribute("color", new T.Float32BufferAttribute(renk, 3)); g.computeVertexNormals();
  const m = new T.Mesh(g, kayaRenkli); m.rotation.y = -yan * Math.PI / 2; m.position.x = yan * 15; return m;
}

// ---- orman: tek çağrıda onlarca ağaç
let agacGeo = null;
function agacGeometrisi() {
  if (agacGeo) return agacGeo;
  const parcalar = [[new T.CylinderGeometry(.14, .22, 1, 6), .5, 0x4a2f1c], [new T.ConeGeometry(1.15, 1.9, 8), 1.7, 0x1f4d2b], [new T.ConeGeometry(.9, 1.7, 8), 2.6, 0x2a6137], [new T.ConeGeometry(.6, 1.5, 8), 3.5, 0x357343]];
  const konum = [], normal = [], renk = [], c = new T.Color();
  for (const [geoP, y, r] of parcalar) {
    const g = geoP.toNonIndexed().translate(0, y, 0); c.set(r);
    konum.push(...g.attributes.position.array); normal.push(...g.attributes.normal.array);
    for (let i = 0; i < g.attributes.position.count; i++) renk.push(c.r, c.g, c.b);
  }
  agacGeo = new T.BufferGeometry();
  for (const [ad, d] of [["position", konum], ["normal", normal], ["color", renk]]) agacGeo.setAttribute(ad, new T.Float32BufferAttribute(d, 3));
  return agacGeo;
}
const agacMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .9 });
function orman(sira) {
  const m = new T.InstancedMesh(agacGeometrisi(), agacMat, 90), o = new T.Object3D(), c = new T.Color();
  for (let i = 0; i < 90; i++) {
    const yan = i % 2 ? 1 : -1, r = k => rastgele(sira * 97 + i * 13 + k);
    o.position.set(yan * (5.4 + r(1) ** 1.4 * 24), -.2, r(2) * 14 - 7);
    o.scale.setScalar(.7 + r(3) * .9); o.rotation.y = r(4) * 6; o.updateMatrix(); m.setMatrixAt(i, o.matrix);
    m.setColorAt(i, c.setHSL(.25 + r(5) * .1, .2, .75 + r(6) * .25));
  }
  return m;
}

// ---- şehir: "iç mekân eşleme" ile her camın ardında derinliği olan bir oda
const binaMat = new T.ShaderMaterial({
  uniforms: { uViraj: VIRAJ, uDuvar: { value: new T.Color(0x2b3040) }, uSis: { value: new T.Color(0xb86a62) } },
  vertexShader: `
    #include <common>
    varying vec3 vP, vN, vKam; varying float vUzak;
    void main() {
      vP = position; vN = normal;
      vKam = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
      vec3 transformed = position;
      #include <project_vertex>
      vUzak = -mvPosition.z;
    }`,
  fragmentShader: `
    uniform vec3 uDuvar, uSis;
    varying vec3 vP, vN, vKam; varying float vUzak;
    float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() {
      vec3 d = normalize(vP - vKam), n = vN, t = vec3(n.z, 0.0, -n.x);
      if (abs(n.y) > 0.5) { gl_FragColor = vec4(uDuvar * 0.5, 1.0); return; }
      vec2 hucre = vec2(1.5, 1.4), p = vec2(dot(vP, t), vP.y) / hucre, id = floor(p), f = fract(p);
      vec3 renk = uDuvar * (0.8 + 0.4 * h(id * 0.1));
      if (f.x > 0.1 && f.x < 0.9 && f.y > 0.14 && f.y < 0.88) {
        vec3 r = vec3(dot(d, t) / hucre.x, d.y / hucre.y, -dot(d, n) / 1.6);   // oda uzayında ışın
        vec3 o = vec3(f, 0.0), hedef = step(vec3(0.0), r), adim = (hedef - o) / r;
        float s = min(min(adim.x, adim.y), adim.z);
        vec3 v = o + r * s;
        float yanik = step(0.35, h(id + 7.0));
        vec3 ton = mix(vec3(1.0, 0.72, 0.4), vec3(0.75, 0.85, 1.0), step(0.75, h(id + 3.0)));
        vec3 oda = s == adim.z ? ton * 0.75 : s == adim.x ? ton * 0.55 : r.y > 0.0 ? ton * 1.05 : ton * 0.3;
        if (s == adim.z && v.y < 0.4 && abs(v.x - h(id) * 0.6 - 0.2) < 0.18) oda *= 0.35;   // eşya
        renk = oda * mix(0.12, 1.0 - v.z * 0.35, yanik);
        renk += vec3(0.9, 0.5, 0.3) * 0.18 * smoothstep(0.2, 1.0, f.y);                     // camda gün batımı
      }
      gl_FragColor = vec4(mix(renk, uSis, smoothstep(70.0, 230.0, vUzak)), 1.0);
    }`,
});
function sehirSirasi(sira) {
  const g = new T.Group();
  for (const yan of [-1, 1]) for (let k = 0; k < 3; k++) {
    const r = j => rastgele(sira * 31 + k * 7 + yan * 3 + j), en = 3 + r(1) * 2, boy = 5 + r(2) * (k ? 15 : 8), x = yan * (7 + k * 5.2 + en / 2);
    const m = new T.Mesh(new T.BoxGeometry(en, boy, 4 + r(3) * 5, 1, 1, 6), binaMat);
    m.position.set(x, boy / 2 - .2, (r(4) - .5) * 5); g.add(m);
  }
  return g;
}

// ---- deniz: Gerstner benzeri dalga toplamı, ayna gibi yansıtan yüzey
let gunbatimiOrtam = null;
const denizMat = new T.MeshStandardMaterial({ color: 0x0e3a4a, metalness: .85, roughness: .12 });
denizMat.onBeforeCompile = s => {
  s.uniforms.uViraj = VIRAJ; s.uniforms.uZaman = ZAMAN;
  s.vertexShader = "uniform float uZaman;\n" + s.vertexShader
    .replace("#include <beginnormal_vertex>", `
      vec3 dw = (modelMatrix * vec4(position, 1.0)).xyz;
      float yuk = 0.0; vec2 egim = vec2(0.0);
      for (int i = 0; i < 5; i++) {
        float fi = float(i), a = fi * 2.4 + 0.6, k = 0.35 * pow(1.55, fi), g = 0.2 * pow(0.62, fi);
        vec2 yon = vec2(cos(a), sin(a));
        float faz = dot(yon, dw.xz) * k + uZaman * sqrt(9.8 * k);
        yuk += g * sin(faz); egim += yon * g * k * cos(faz);
      }
      vec3 objectNormal = normalize(vec3(-egim.x, 1.0, -egim.y));`)
    .replace("#include <begin_vertex>", "vec3 transformed = position + vec3(0.0, yuk, 0.0);");
};

// ---- zemin parçaları
const zeminler = {};
function zemin(renk, y = -.24) {
  const m = zeminler[renk] ||= new T.MeshStandardMaterial({ color: renk, roughness: 1, normalMap: pbr().camur.normalMap });
  const p = new T.Mesh(geo("rotazemin", () => new T.PlaneGeometry(76, 14.1, 4, 8).rotateX(-Math.PI / 2)), m); p.position.y = y; p.receiveShadow = false; return p;
}
const bulutDoku = doku(128, 128, x => {
  for (let i = 0; i < 70; i++) {
    const a = Math.random() * 6.28, r = Math.random() * 38, px = 64 + Math.cos(a) * r, py = 64 + Math.sin(a) * r * .55, b = 12 + Math.random() * 20;
    const g = x.createRadialGradient(px, py, 0, px, py, b); g.addColorStop(0, "rgba(255,225,205,.22)"); g.addColorStop(1, "rgba(120,90,120,0)");
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  }
});
const bulutMat = new T.SpriteMaterial({ map: bulutDoku, transparent: true, depthWrite: false, opacity: .8 });
function bulutlar(sira) {
  const g = new T.Group();
  for (let i = 0; i < 6; i++) {
    const r = k => rastgele(sira * 53 + i * 11 + k), s = new T.Sprite(bulutMat), b = 5 + r(1) * 9;
    s.position.set((r(2) - .5) * 30, 3 + r(3) * 9, r(4) * 14 - 7); s.scale.set(b, b * .6, 1); g.add(s);
  }
  return g;
}

// bir sıra: dört bölgenin parçaları üst üste, aynı anda yalnız biri görünür
const BOLGELER = [
  s => {
    const nehir = new T.Mesh(geo("nehir", () => new T.PlaneGeometry(7, 14.05, 10, 12).rotateX(-Math.PI / 2)), denizMat); nehir.position.y = -.12;
    denizMat.envMap = gunbatimiOrtam;
    return [zemin(0x7a3f26, -.6), nehir, kanyonDuvari(-1, s), kanyonDuvari(1, s)];
  },
  s => [zemin(0x2f4a24), orman(s)],
  s => [zemin(0x26242c), sehirSirasi(s)],
  s => { const d = new T.Mesh(geo("deniz", () => new T.PlaneGeometry(90, 14.05, 60, 12).rotateX(-Math.PI / 2)), denizMat); d.position.y = -.1; d.material.envMap = gunbatimiOrtam; return [d, bulutlar(s)]; },
];
const SIRA_UZUNLUK = 8;                       // bir bölge kaç sıra sürer (~110 m)
let satirlar = [];
function bolgeSec(s) {
  const no = s.tur * 16 + s.i, b = Math.floor(no / SIRA_UZUNLUK) % BOLGELER.length;
  s.parcalar.forEach((p, i) => p.visible = i === b);
}
function rotaDiz() {
  satirlar = [];
  for (let i = 0; i < 16; i++) {
    const kok = new T.Group(); kok.position.z = -i * 14 + 4;
    const parcalar = BOLGELER.map(f => { const g = new T.Group(); g.add(...f(i)); kok.add(g); return g; });
    kok.traverse(o => o.frustumCulled = !!o.isInstancedMesh === false);
    scene.add(kok); manzara.push(kok);
    const s = { kok, i, tur: 0, z: kok.position.z, parcalar }; bolgeSec(s); satirlar.push(s);
  }
}

// ---- gün batımı güneşi: disk, dönen ışınlar, anamorfik çizgi
const parilti = (w, h, ciz) => new T.SpriteMaterial({ map: doku(w, h, ciz), blending: T.AdditiveBlending, depthWrite: false, depthTest: true, transparent: true, fog: false });
const yuvarlak = (ic, dis) => x => { const g = x.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, ic); g.addColorStop(.18, ic); g.addColorStop(1, dis); x.fillStyle = g; x.fillRect(0, 0, 256, 256); };
let gunesDisk = null;
function gunesKur() {
  gunesDisk = new T.Group(); scene.add(gunesDisk);
  const disk = new T.Sprite(parilti(256, 256, yuvarlak("rgba(255,236,190,1)", "rgba(255,130,50,0)"))); disk.scale.setScalar(52);
  const isin = new T.Sprite(parilti(256, 256, x => {
    x.translate(128, 128);
    for (let i = 0; i < 26; i++) {
      x.rotate(6.283 / 26); const u = 70 + rastgele(i) * 58, g = x.createLinearGradient(0, 0, u, 0);
      g.addColorStop(0, "rgba(255,200,130,.42)"); g.addColorStop(1, "rgba(255,160,80,0)");
      x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.lineTo(u, -5 - rastgele(i + 40) * 6); x.lineTo(u, 5); x.fill();
    }
  })); isin.scale.setScalar(190);
  const cizgi = new T.Sprite(parilti(512, 32, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, "rgba(90,140,255,0)"); g.addColorStop(.5, "rgba(200,225,255,.95)"); g.addColorStop(1, "rgba(90,140,255,0)");
    x.fillStyle = g; x.fillRect(0, h / 2 - 3, w, 6);
  })); cizgi.scale.set(300, 9, 1);
  gunesDisk.add(isin, disk, cizgi); gunesDisk.userData.isin = isin.material;
  gunesDisk.position.set(16, 26, -300);
}

// ---- egzoz: ateşten dumana dönen parçacıklar
const parcaciklar = [];
let parcacikNo = 0, parcacikSure = 0;
function parcacikKur() {
  const harita = doku(64, 64, x => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
  for (let i = 0; i < 60; i++) {
    const s = new T.Sprite(new T.SpriteMaterial({ map: harita, transparent: true, depthWrite: false })); s.visible = false; s.frustumCulled = false; scene.add(s);
    parcaciklar.push({ s, yas: 9 });
  }
}
const ATES = new T.Color(0xffd27a), KOR = new T.Color(0xf25c1a), DUMAN = new T.Color(0x6b6570);
function egzoz(dt, konum, acik) {
  if (!parcaciklar.length) parcacikKur();
  parcacikSure += dt;
  while (acik && parcacikSure > .018) {
    parcacikSure -= .018;
    const p = parcaciklar[parcacikNo++ % parcaciklar.length]; p.yas = 0;
    p.s.position.set(konum.x + (parcacikNo % 2 ? .3 : -.3), konum.y + .8, konum.z + 1.9);
  }
  if (!acik) parcacikSure = 0;
  for (const p of parcaciklar) {
    p.yas += dt; p.s.visible = p.yas < .75; if (!p.s.visible) continue;
    const a = p.yas / .75, m = p.s.material;
    p.s.position.z += dt * 9; p.s.position.y += dt * a * 1.2; p.s.scale.setScalar(.25 + a * 1.5);
    if (a < .35) m.color.copy(ATES).lerp(KOR, a / .35); else m.color.copy(KOR).lerp(DUMAN, Math.min(1, (a - .35) * 3));
    m.blending = a < .35 ? T.AdditiveBlending : T.NormalBlending; m.opacity = (1 - a) * (a < .35 ? .9 : .45);
  }
}

// ---- ses hızındaki buhar konisi
const buharMat = new T.ShaderMaterial({
  transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { uViraj: VIRAJ, uZaman: ZAMAN },
  vertexShader: `
    #include <common>
    varying vec2 vUv; varying vec3 vN, vBak;
    void main() { vUv = uv; vN = normalize(normalMatrix * normal); vec3 transformed = position;
      #include <project_vertex>
      vBak = -mvPosition.xyz; }`,
  fragmentShader: `
    uniform float uZaman; varying vec2 vUv; varying vec3 vN, vBak;
    void main() {
      float kenar = 1.0 - abs(dot(normalize(vN), normalize(vBak)));
      float doku = 0.6 + 0.4 * sin(vUv.x * 60.0 + sin(vUv.y * 23.0 - uZaman * 31.0) * 3.0);
      float a = (0.15 + kenar * 0.75) * doku * smoothstep(0.0, 0.35, vUv.y) * (1.0 - smoothstep(0.7, 1.0, vUv.y));
      gl_FragColor = vec4(0.95, 0.97, 1.0, a * 0.7);
    }`,
});
const buhar = new T.Mesh(new T.CylinderGeometry(.5, 1.9, 1.5, 28, 6, true).rotateX(-Math.PI / 2), buharMat);
buhar.visible = false; buhar.frustumCulled = false; scene.add(buhar);

// haritaKur her harita için çağırır
const varsayilanOrtam = scene.environment;
function rotaKur(h) {
  satirlar = [];
  if (h.gunBatimi && !gunesDisk) gunesKur();
  if (gunesDisk) gunesDisk.visible = !!h.gunBatimi;
  if (h.rota && !gunbatimiOrtam) {
    const s = new T.Scene(), pmrem = new T.PMREMGenerator(renderer);
    s.background = doku(4, 128, (x, w, hh) => { const g = x.createLinearGradient(0, 0, 0, hh); g.addColorStop(0, "#1b2a5c"); g.addColorStop(.46, "#ff9a55"); g.addColorStop(.54, "#7a4038"); g.addColorStop(1, "#140f18"); x.fillStyle = g; x.fillRect(0, 0, w, hh); });
    gunbatimiOrtam = pmrem.fromScene(s, .02).texture;
  }
  scene.environment = h.rota ? gunbatimiOrtam : varsayilanOrtam;
}
function rotaCanlandir(ms, dt, jet, turbo, konum) {
  ZAMAN.value = ms / 1000;
  for (const s of satirlar) {
    if (s.kok.position.z < s.z - 100) { s.tur++; bolgeSec(s); }     // sıra arkadan öne geçti
    s.z = s.kok.position.z;
  }
  if (gunesDisk?.visible) gunesDisk.userData.isin.rotation = ms / 14000;
  egzoz(dt, konum, jet || turbo);
  buhar.visible = jet && turbo;
  if (buhar.visible) { buhar.position.set(konum.x, konum.y + .9, konum.z - .2); buhar.scale.setScalar(1 + Math.sin(ms / 40) * .06); }
}
