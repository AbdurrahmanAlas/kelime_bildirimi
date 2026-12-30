// TypeScript kaynaklarını Node'da çalıştırmak için küçük yükleyici (derleme gerektirmez).
const ts = require('typescript');
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const cache = new Map();
const mem = {}; // sahte AsyncStorage
const anyProxy = () => new Proxy(function () {}, { get: (_, k) => (k === '__esModule' ? true : anyProxy()), apply: () => anyProxy() });
const stubs = {
  'react-native': anyProxy(),
  'expo-notifications': anyProxy(),
  'expo-store-review': anyProxy(),
  '@react-native-async-storage/async-storage': {
    __esModule: true,
    default: {
      getItem: async (k) => (k in mem ? mem[k] : null),
      setItem: async (k, v) => { mem[k] = String(v); },
      removeItem: async (k) => { delete mem[k]; },
    },
  },
};
function resolveFile(spec, from) {
  const base = path.resolve(path.dirname(from), spec);
  for (const c of [base, base + '.ts', base + '.tsx', base + '.json', base + '/index.ts', base + '/index.tsx']) {
    if (fs.existsSync(c) && fs.statSync(c).isFile()) return c;
  }
  throw new Error('çözümlenemedi: ' + spec + ' <- ' + from);
}
function load(file) {
  if (cache.has(file)) return cache.get(file).exports;
  const mod = { exports: {} }; cache.set(file, mod);
  if (file.endsWith('.json')) { mod.exports = JSON.parse(fs.readFileSync(file, 'utf8')); return mod.exports; }
  const out = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: 'commonjs', target: 'es2020', jsx: 'react-jsx', esModuleInterop: true },
  }).outputText;
  const req = (spec) => {
    if (stubs[spec]) return stubs[spec];
    if (spec === 'react-native-android-widget') {
      const W = ROOT + '/node_modules/react-native-android-widget/src/widgets/';
      return { ...load(W + 'FlexWidget.tsx'), ...load(W + 'TextWidget.tsx'), ...load(W + 'OverlapWidget.tsx'), ...load(W + 'ImageWidget.tsx'), ...load(W + 'IconWidget.tsx') };
    }
    if (spec.startsWith('.')) return load(resolveFile(spec, file));
    return require(ROOT + '/node_modules/' + spec);
  };
  new Function('module', 'exports', 'require', out)(mod, mod.exports, req);
  return mod.exports;
}
module.exports = { ROOT, load, mem, React: require(ROOT + '/node_modules/react') };
