import React, { useEffect, useRef, useState } from 'react';
import { Animated, BackHandler, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { C } from '../theme';
import { Lang } from '../words';
import { clueFor } from '../storage';
import { Question, buildRound, levelPool, updateWeak } from '../quiz';
import { speak } from '../speech';
import { playSfx } from '../sfx';
import { AdBanner, afterGame, noteGameDone } from '../ads';
import { ScreenProps } from './types';

// "Macera" denemesi: karakter yolda kendi ilerler, dokununca zıplar, kutuya çarpınca kelime sorusu açılır.
const GOAL = 8;           // bölümü bitirmek için doğru sayısı
const BIKE_AT = 3;        // bu kadar doğrudan sonra bisiklet
const CAR_AT = 6;         // bu kadar doğrudan sonra araba
const H = 360;            // oyun alanı yüksekliği
const GROUND = 70;        // yol yüksekliği
const CHAR_X = 56;        // karakterin ekrandaki yeri
const BOX_Y = 112;        // kutunun altının yerden yüksekliği (ancak zıplayınca değilir)
const JUMP_V = 640, GRAVITY = 1650;

type Hero = { id: string; name: string; skin: string; shirt: string; pants: string; hair: string; extra: 'cap' | 'long' | 'robot' };
const HEROES: Hero[] = [
  { id: 'efe', name: 'Efe', skin: '#f2c29b', shirt: '#2563eb', pants: '#1e293b', hair: '#ef4444', extra: 'cap' },
  { id: 'defne', name: 'Defne', skin: '#e8b08a', shirt: '#db2777', pants: '#4c1d95', hair: '#5b3418', extra: 'long' },
  { id: 'bip', name: 'Bip', skin: '#cbd5e1', shirt: '#14b8a6', pants: '#475569', hair: '#f59e0b', extra: 'robot' },
];
type Vehicle = 'walk' | 'bike' | 'car';
const vehicleFor = (n: number): Vehicle => (n >= CAR_AT ? 'car' : n >= BIKE_AT ? 'bike' : 'walk');
const SPEED: Record<Vehicle, number> = { walk: 105, bike: 140, car: 170 };
const LANG_CHOICES: [Lang, string][] = [['en', '🇬🇧 İngilizce'], ['de', '🇩🇪 Almanca'], ['es', '🇪🇸 İspanyolca'], ['fr', '🇫🇷 Fransızca']];
/** Kayseri durakları: her doğruda bir sonraki durağa gidilir. */
const STOPS = ['Cumhuriyet Meydanı', 'Saat Kulesi', 'Kayseri Kalesi', 'Hunat Hatun', 'Kapalı Çarşı', 'Talas', 'Hacılar', 'Erciyes'];

export function Adventure({ st, t, pro, onBack, onRace }: ScreenProps & { onBack: () => void }) {
  const { width } = useWindowDimensions();
  const W = Math.min(width - 32, 560);
  const [hero, setHero] = useState(HEROES[0]);
  const [find, setFind] = useState<Lang>(LANG_CHOICES.some(([l]) => l === st.langs[0]) ? st.langs[0] : 'en');
  const clue = clueFor(st, find);
  const [phase, setPhase] = useState<'menu' | 'run' | 'ask' | 'end'>('menu');
  const [right, setRight] = useState(0);
  const [hearts, setHearts] = useState(3);
  const [q, setQ] = useState<Question | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [step, setStep] = useState(0); // yürüme animasyonu

  const world = useRef(0);
  const y = useRef(0);
  const vy = useRef(0);
  const boxAt = useRef(0);          // sıradaki kutunun yol üzerindeki yeri
  const questions = useRef<Question[]>([]);
  const next = useRef(0);
  const jumpA = useRef(new Animated.Value(0)).current;
  const boxA = useRef(new Animated.Value(W)).current;
  const farA = useRef(new Animated.Value(0)).current;
  const nearA = useRef(new Animated.Value(0)).current;
  const vehicle = vehicleFor(right);

  useEffect(() => { onRace?.(phase !== 'menu'); return () => onRace?.(false); }, [phase !== 'menu']);
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { if (phase === 'menu') onBack(); else setPhase('menu'); return true; });
    return () => sub.remove();
  }, [phase, onBack]);

  // Oyun döngüsü
  useEffect(() => {
    if (phase !== 'run') return;
    let raf = 0, last = 0, walked = 0;
    const tick = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      world.current += SPEED[vehicle] * dt;
      walked += dt;
      if (walked > 0.16) { walked = 0; setStep((s) => 1 - s); }
      if (y.current > 0 || vy.current > 0) {
        y.current = Math.max(0, y.current + vy.current * dt);
        vy.current = y.current === 0 ? 0 : vy.current - GRAVITY * dt;
      }
      const x = boxAt.current - world.current; // kutunun ekrandaki yeri
      jumpA.setValue(-y.current);
      boxA.setValue(x);
      farA.setValue(-((world.current * 0.15) % W));
      nearA.setValue(-((world.current * 0.6) % W));
      if (Math.abs(x - CHAR_X) < 36 && y.current + 70 >= BOX_Y) {
        void playSfx('tick', st.sfx);
        const nq = questions.current[next.current % questions.current.length];
        next.current += 1;
        y.current = 0; vy.current = 0; jumpA.setValue(0);
        boxAt.current = world.current + W + 80;
        boxA.setValue(W + 80);
        setQ(nq); setPicked(null); setPhase('ask');
        speak(nq.prompt, nq.from);
        return;
      }
      if (x < -60) boxAt.current = world.current + W + 40; // kaçırdıysa yenisi gelir
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase, vehicle, W]);

  const start = () => {
    const pool = levelPool('A1', pro, find, clue).pool;
    questions.current = buildRound(pool, new Set(), find, clue, false, Math.random, 24);
    if (!questions.current.length) return;
    next.current = 0; world.current = 0; y.current = 0; vy.current = 0; boxAt.current = W;
    boxA.setValue(W); jumpA.setValue(0);
    setRight(0); setHearts(3); setQ(null); setPhase('run');
  };
  const jump = () => { if (phase === 'run' && y.current === 0) vy.current = JUMP_V; };
  const answer = (k: number) => {
    if (!q || picked !== null) return;
    const ok = k === q.answer;
    setPicked(k);
    void playSfx(ok ? 'ding' : 'buzz', st.sfx);
    void updateWeak(ok ? [] : [q.word.en], ok ? [q.word.en] : []);
    const n = right + (ok ? 1 : 0), h = hearts - (ok ? 0 : 1);
    setTimeout(() => {
      setRight(n); setHearts(h);
      if (n >= GOAL || h <= 0) { void noteGameDone(pro); setPhase('end'); }
      else setPhase('run');
    }, ok ? 700 : 1600);
  };

  if (phase === 'menu') {
    return (
      <>
        <Pressable onPress={onBack} style={s.back} hitSlop={10}><Text style={s.backText}>‹  Geri</Text></Pressable>
        <LinearGradient colors={[t.g1, t.g2]} style={s.head}>
          <Text style={s.title}>🗺 Macera · Kayseri</Text>
          <Text style={s.sub}>Yürü, zıpla, kutudan çıkan kelimeyi bil. Erciyes'e ulaş!</Text>
        </LinearGradient>
        <Text style={s.label}>Karakterini seç</Text>
        <View style={s.row}>
          {HEROES.map((h) => (
            <Pressable key={h.id} onPress={() => setHero(h)} style={[s.heroCard, hero.id === h.id && { borderColor: t.accent, borderWidth: 3 }]}>
              <View style={{ height: 82, justifyContent: 'flex-end' }}><Person hero={h} step={0} /></View>
              <Text style={s.heroName}>{h.name}</Text>
            </Pressable>
          ))}
        </View>
        <Text style={s.label}>Hangi dil?</Text>
        <View style={[s.row, { flexWrap: 'wrap' }]}>
          {LANG_CHOICES.map(([l, label]) => (
            <Pressable key={l} onPress={() => setFind(l)} style={[s.chip, find === l && { backgroundColor: t.accent }]}><Text style={s.chipText}>{label}</Text></Pressable>
          ))}
        </View>
        <Pressable onPress={start} style={[s.btn, { backgroundColor: t.accent }]}><Text style={s.btnText}>Yola çık  ▶</Text></Pressable>
        <AdBanner pro={pro} />
      </>
    );
  }

  return (
    <>
      <View style={s.hud}>
        <Pressable onPress={() => setPhase('menu')} hitSlop={10}><Text style={s.hudText}>✕</Text></Pressable>
        <Text style={s.hudText}>📍 {STOPS[Math.min(right, STOPS.length - 1)]}</Text>
        <Text style={s.hudText}>⭐ {right}/{GOAL}  {'❤️'.repeat(hearts)}</Text>
      </View>
      <Pressable onPressIn={jump} style={[s.stage, { width: W }]}>
        <LinearGradient colors={['#60a5fa', '#bfdbfe', '#fde68a']} style={StyleSheet.absoluteFill} />
        <Text style={s.sun}>☀️</Text>
        <Animated.View style={[s.layer, { width: W * 2, bottom: GROUND, transform: [{ translateX: farA }] }]}>
          {[0, 1].map((i) => <Erciyes key={i} width={W} />)}
        </Animated.View>
        <Animated.View style={[s.layer, { width: W * 2, bottom: GROUND, transform: [{ translateX: nearA }] }]}>
          {[0, 1].map((i) => <Town key={i} width={W} />)}
        </Animated.View>
        <View style={s.road}>
          <Animated.View style={{ flexDirection: 'row', width: W * 2, transform: [{ translateX: nearA }] }}>
            {Array.from({ length: 12 }, (_, i) => <View key={i} style={{ width: W / 6, alignItems: 'center' }}><View style={s.stripe} /></View>)}
          </Animated.View>
        </View>
        <Animated.View style={[s.box, { bottom: GROUND + BOX_Y, transform: [{ translateX: boxA }] }]}><Text style={s.boxText}>?</Text></Animated.View>
        <Animated.View style={{ position: 'absolute', left: CHAR_X - 12, bottom: GROUND - 8, transform: [{ translateY: jumpA }] }}>
          {vehicle === 'car' ? <Car hero={hero} /> : vehicle === 'bike' ? (
            <View style={{ alignItems: 'center' }}>
              <View style={{ marginBottom: -20 }}><Person hero={hero} step={step} /></View>
              <View style={{ flexDirection: 'row', gap: 12 }}><View style={s.wheel} /><View style={s.wheel} /></View>
            </View>
          ) : <Person hero={hero} step={step} />}
        </Animated.View>
        {phase === 'run' && right === 0 && <Text style={s.tip}>Zıplamak için ekrana dokun 👆</Text>}
      </Pressable>

      {phase === 'ask' && q && (
        <View style={s.ask}>
          <Pressable onPress={() => speak(q.prompt, q.from)}><Text style={s.word}>{q.prompt}  🔊</Text></Pressable>
          {q.options.map((o, k) => (
            <Pressable key={k} onPress={() => answer(k)} style={[s.option, picked !== null && k === q.answer && s.ok, picked === k && k !== q.answer && s.bad]}>
              <Text style={s.optionText}>{o}</Text>
            </Pressable>
          ))}
        </View>
      )}
      {phase === 'end' && (
        <View style={s.ask}>
          <Text style={s.word}>{right >= GOAL ? "🏔 Erciyes'e ulaştın!" : '💔 Canların bitti'}</Text>
          <Text style={s.endText}>{right >= GOAL ? 'Kayseri bölümü tamam. Sıradaki il yakında!' : `${right} doğru yaptın. Bir daha dene!`}</Text>
          <Pressable onPress={() => { void afterGame(pro).then(start); }} style={[s.btn, { backgroundColor: t.accent }]}><Text style={s.btnText}>Tekrar oyna</Text></Pressable>
          <Pressable onPress={() => { void afterGame(pro).then(() => setPhase('menu')); }}><Text style={s.link}>Menüye dön</Text></Pressable>
        </View>
      )}
    </>
  );
}

function Person({ hero, step }: { hero: Hero; step: number }) {
  const robot = hero.extra === 'robot';
  return (
    <View style={{ width: 46, alignItems: 'center' }}>
      {robot && <View style={{ width: 3, height: 7, backgroundColor: hero.hair }} />}
      {hero.extra === 'cap' && <View style={{ width: 34, height: 10, borderTopLeftRadius: 12, borderTopRightRadius: 12, backgroundColor: hero.hair, marginBottom: -3, marginLeft: 8, zIndex: 1 }} />}
      <View style={{ width: 30, height: 28, borderRadius: robot ? 7 : 15, backgroundColor: hero.skin, ...(hero.extra === 'long' ? { borderTopWidth: 8, borderLeftWidth: 7, borderColor: hero.hair } : null) }}>
        <View style={{ position: 'absolute', right: 6, top: hero.extra === 'long' ? 4 : 11, width: 5, height: 5, borderRadius: 3, backgroundColor: '#111827' }} />
        <View style={{ position: 'absolute', right: 5, bottom: 4, width: 10, height: 3, borderRadius: 2, backgroundColor: '#9f1239' }} />
      </View>
      <View style={{ width: 28, height: 26, borderRadius: 8, backgroundColor: hero.shirt, marginTop: 1 }} />
      <View style={{ flexDirection: 'row', gap: step ? 12 : 3 }}>
        {[0, 1].map((i) => <View key={i} style={{ width: 9, height: 20, borderRadius: 4, backgroundColor: hero.pants, transform: [{ rotate: step ? (i ? '-22deg' : '22deg') : '0deg' }] }} />)}
      </View>
    </View>
  );
}
function Car({ hero }: { hero: Hero }) {
  return (
    <View style={{ width: 92, alignItems: 'center' }}>
      <View style={{ width: 52, height: 30, borderTopLeftRadius: 18, borderTopRightRadius: 18, backgroundColor: '#e0f2fe', alignItems: 'center', justifyContent: 'flex-end', borderWidth: 3, borderColor: hero.shirt }}>
        <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: hero.skin }} />
      </View>
      <View style={{ width: 92, height: 28, borderRadius: 12, backgroundColor: hero.shirt }} />
      <View style={{ flexDirection: 'row', gap: 30, marginTop: -10 }}><View style={s.wheel} /><View style={s.wheel} /></View>
    </View>
  );
}
/** Uzakta Erciyes: karlı zirve. */
function Erciyes({ width }: { width: number }) {
  return (
    <View style={{ width, height: 190, justifyContent: 'flex-end', alignItems: 'center' }}>
      <View style={{ width: 0, height: 0, borderLeftWidth: 130, borderRightWidth: 130, borderBottomWidth: 170, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderBottomColor: '#64748b' }} />
      <View style={{ position: 'absolute', bottom: 117, width: 0, height: 0, borderLeftWidth: 40, borderRightWidth: 40, borderBottomWidth: 53, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderBottomColor: '#f8fafc' }} />
    </View>
  );
}
/** Yol kenarı: saat kulesi, kale surları, ağaçlar, mantıcı. */
function Town({ width }: { width: number }) {
  return (
    <View style={{ width, height: 130, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around' }}>
      <View style={{ alignItems: 'center' }}>
        <View style={{ width: 0, height: 0, borderLeftWidth: 18, borderRightWidth: 18, borderBottomWidth: 22, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderBottomColor: '#7c2d12' }} />
        <View style={{ width: 30, height: 88, backgroundColor: '#d6a15f', alignItems: 'center', paddingTop: 7 }}><Text style={{ fontSize: 17 }}>🕒</Text></View>
      </View>
      <Text style={{ fontSize: 34 }}>🌳</Text>
      <View>
        <View style={{ flexDirection: 'row', gap: 6 }}>{[0, 1, 2, 3].map((i) => <View key={i} style={{ width: 12, height: 10, backgroundColor: '#57534e' }} />)}</View>
        <View style={{ width: 66, height: 44, backgroundColor: '#57534e' }} />
      </View>
      <View style={{ alignItems: 'center' }}>
        <Text style={{ fontSize: 11, fontWeight: '900', color: '#fff', backgroundColor: '#b91c1c', paddingHorizontal: 5 }}>MANTI</Text>
        <Text style={{ fontSize: 32 }}>🏠</Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  back: { alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: 16, paddingHorizontal: 18, paddingVertical: 10, marginBottom: 10 },
  backText: { color: '#fff', fontSize: 15, fontWeight: '800' },
  head: { borderRadius: 22, padding: 16, alignItems: 'center', marginBottom: 12 },
  title: { color: '#fff', fontSize: 23, fontWeight: '900' },
  sub: { color: 'rgba(255,255,255,0.92)', fontSize: 13, fontWeight: '700', marginTop: 4, textAlign: 'center' },
  label: { color: '#fff', fontSize: 15, fontWeight: '900', marginBottom: 8 },
  row: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  heroCard: { flex: 1, alignItems: 'center', backgroundColor: C.card, borderRadius: 18, borderWidth: 1, borderColor: C.cardBorder, paddingVertical: 10 },
  heroName: { color: '#fff', fontWeight: '900', marginTop: 6 },
  chip: { backgroundColor: C.chip, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10 },
  chipText: { color: '#fff', fontWeight: '800' },
  btn: { borderRadius: 18, paddingVertical: 15, alignItems: 'center', marginBottom: 12, alignSelf: 'stretch' },
  btnText: { color: '#fff', fontSize: 17, fontWeight: '900' },
  hud: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  hudText: { color: '#fff', fontSize: 14, fontWeight: '900' },
  stage: { height: H, borderRadius: 22, overflow: 'hidden', alignSelf: 'center' },
  sun: { position: 'absolute', right: 18, top: 14, fontSize: 34 },
  layer: { position: 'absolute', left: 0, flexDirection: 'row' },
  road: { position: 'absolute', left: 0, right: 0, bottom: 0, height: GROUND, backgroundColor: '#374151', justifyContent: 'center', borderTopWidth: 8, borderColor: '#9ca3af' },
  stripe: { width: 28, height: 5, borderRadius: 3, backgroundColor: '#fde047' },
  box: { position: 'absolute', left: 0, width: 46, height: 46, borderRadius: 10, backgroundColor: '#f59e0b', borderWidth: 4, borderColor: '#92400e', alignItems: 'center', justifyContent: 'center' },
  boxText: { color: '#fff', fontSize: 24, fontWeight: '900' },
  wheel: { width: 24, height: 24, borderRadius: 12, borderWidth: 5, borderColor: '#111827', backgroundColor: '#cbd5e1' },
  tip: { position: 'absolute', alignSelf: 'center', top: 60, color: '#1e3a8a', fontWeight: '900', fontSize: 15 },
  ask: { marginTop: 12, alignItems: 'stretch' },
  word: { color: '#fff', fontSize: 27, fontWeight: '900', textAlign: 'center', marginBottom: 10 },
  option: { backgroundColor: C.card, borderRadius: 16, borderWidth: 2, borderColor: C.cardBorder, padding: 13, marginBottom: 8 },
  optionText: { color: '#fff', fontSize: 16, fontWeight: '800', textAlign: 'center' },
  ok: { borderColor: '#22c55e', backgroundColor: 'rgba(34,197,94,0.3)' },
  bad: { borderColor: '#ef4444', backgroundColor: 'rgba(239,68,68,0.3)' },
  endText: { color: C.muted, textAlign: 'center', fontSize: 14, fontWeight: '700', marginBottom: 14 },
  link: { color: C.muted, textAlign: 'center', fontWeight: '800', paddingVertical: 8 },
});
