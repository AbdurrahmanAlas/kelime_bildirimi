import { AppState } from 'react-native';
import { createAudioPlayer, setAudioModeAsync, AudioPlayer } from 'expo-audio';

// Ses efektleri ve arka plan müziği. Hepsi cihazdaki küçük dosyalardır; internet gerekmez.
const FILES = {
  ding: require('../assets/sounds/ding.wav'),
  buzz: require('../assets/sounds/buzz.wav'),
  tick: require('../assets/sounds/tick.wav'),
  win: require('../assets/sounds/win.wav'),
} as const;
export type Sfx = keyof typeof FILES;

const players: Partial<Record<Sfx, AudioPlayer>> = {};
let music: AudioPlayer | null = null;
let ready = false;
let wantMusic = false;

// Uygulama arka plandayken hiçbir ses çıkmaz (Kesintisiz mod açıkken JS çalışmaya devam eder).
const hidden = () => AppState.currentState === 'background';
AppState.addEventListener('change', (a) => {
  try {
    if (a === 'background') { music?.pause(); Object.values(players).forEach((p) => p?.pause()); }
    else if (a === 'active' && wantMusic) music?.play();
  } catch {}
});

async function init() {
  if (ready) return;
  ready = true;
  try { await setAudioModeAsync({ playsInSilentMode: false, shouldPlayInBackground: false, interruptionMode: 'mixWithOthers' }); } catch {}
}

export async function playSfx(name: Sfx, on: boolean, volume = 0.8) {
  if (!on || hidden()) return;
  try {
    await init();
    let p = players[name];
    if (!p) { p = createAudioPlayer(FILES[name]); players[name] = p; }
    p.volume = volume;
    await p.seekTo(0);
    p.play();
  } catch {}
}

export async function startMusic() {
  wantMusic = true;
  try {
    await init();
    if (!music) { music = createAudioPlayer(require('../assets/sounds/music.wav')); music.loop = true; music.volume = 0.35; }
    if (wantMusic && !hidden()) music.play();
  } catch {}
}
export function stopMusic() { wantMusic = false; try { music?.pause(); } catch {} }
export function releaseAudio() {
  stopMusic();
  try { music?.remove(); } catch {}
  music = null;
  (Object.keys(players) as Sfx[]).forEach((k) => { try { players[k]?.remove(); } catch {} delete players[k]; });
}
