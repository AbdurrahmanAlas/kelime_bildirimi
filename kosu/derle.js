// Koşu oyununu tek dosyaya paketler: node kosu/derle.js
// Çıktı: src/kosu/html.ts (uygulama, internetsiz çalışır). "--demo <dosya>" verilirse tarayıcı demosu da üretir.
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const oku = (f) => fs.readFileSync(path.join(__dirname, f), 'utf8');
const sablon = oku('sablon.html');
const kodlar = ['dunya.js', 'karakter.js', 'fetih.js', 'atmosfer.js', 'rota.js', 'at.js', 'londra.js', 'pano.js', 'gercek.js', 'canli.js', 'oyun.js'].map((f) => `<script>\n${oku(f)}\n</script>`).join('\n');
const three = fs.readFileSync(path.join(root, 'node_modules/three/build/three.min.js'), 'utf8').replace(/<\/script/gi, '<\\/script');
// serbest lisanslı fotoğraflar (kosu/foto) panolara gömülür
const fotoListe = path.join(__dirname, 'foto/liste.json');
const fotolar = fs.existsSync(fotoListe) ? JSON.parse(fs.readFileSync(fotoListe, 'utf8')).map((f) => ({ ...f, src: 'data:image/jpeg;base64,' + fs.readFileSync(path.join(__dirname, 'foto', f.dosya)).toString('base64') })) : [];
const fotoKod = `<script>const FOTOLAR = ${JSON.stringify(fotolar).replace(/</g, '\\u003c')};</script>`;
const html = sablon.replace('<!--SCRIPTS-->', () => `<script>/*KOSU_AYAR*/</script>\n<script>${three}</script>\n${fotoKod}\n${kodlar}`);
fs.mkdirSync(path.join(root, 'src/kosu'), { recursive: true });
fs.writeFileSync(path.join(root, 'src/kosu/html.ts'), `// OTOMATİK ÜRETİLDİ: node kosu/derle.js (elle değiştirme)\nexport const KOSU_HTML: string = ${JSON.stringify(html)};\n`);
const i = process.argv.indexOf('--demo');
if (i > 0) {
  // tarayıcı demosu uygulamayla aynı veri modülünü kullanır: tüm seviyeler
  const { load } = require('../scripts/_loader');
  load(path.join(root, 'src/entitlement.ts')).setProFlag(true);
  const { soloConfig } = load(path.join(root, 'src/kosu/data.ts'));
  const demo = Object.fromEntries(['en', 'de'].map((to) => [to, soloConfig({ ui: 'tr', to, from: 'tr', langs: ['tr', 'en', 'de'], pro: true, save: null })]));
  const cdn = `<script src="https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js"></script>\n<script>const KOSU_DEMO = ${JSON.stringify(demo).replace(/</g, '\\u003c')};</script>`;
  fs.writeFileSync(process.argv[i + 1], sablon.replace('<!--SCRIPTS-->', () => `${cdn}\n${fotoKod}\n${kodlar}`));
}
