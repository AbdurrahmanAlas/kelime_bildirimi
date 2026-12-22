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

async function init() {
  if (ready) return;
  ready = true;
  try { await setAudioModeAsync({ playsInSilentMode: false, shouldPlayInBackground: false, interruptionMode: 'mixWithOthers' }); } catch {}
}

export async function playSfx(name: Sfx, on: boolean, volume = 0.8) {
  if (!on) return;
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
  try {
    await init();
    if (!music) { music = createAudioPlayer(require('../assets/sounds/music.wav')); music.loop = true; music.volume = 0.35; }
    music.play();
  } catch {}
}
export function stopMusic() { try { music?.pause(); } catch {} }
export function releaseAudio() {
  stopMusic();
  try { music?.remove(); } catch {}
  music = null;
  (Object.keys(players) as Sfx[]).forEach((k) => { try { players[k]?.remove(); } catch {} delete players[k]; });
}
