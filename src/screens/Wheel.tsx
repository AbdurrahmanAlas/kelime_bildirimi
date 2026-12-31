import React, { useEffect, useRef, useState } from 'react';
import { AppState, Platform, Pressable, StyleSheet, Text, Vibration, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { C } from '../theme';
import { LANGS, LEVEL_SHORT, Lang, Level } from '../words';
import { isFreeLevel } from '../entitlement';
import { Card, Chip, Pulse, Row } from '../ui';
import { speak, speakAsync, stopSpeaking } from '../speech';
import { playSfx, startMusic, stopMusic } from '../sfx';
import { ScreenProps } from './types';
import { clueFor } from '../storage';
import { QUIZ_LEVELS, levelPool, updateWeak } from '../quiz';
import { dayKey, recordWheel } from '../progress';
import { wheelScore } from '../challenge';
import { Collapsible, DailyRow, GAME_COLORS, LangPair, LevelPicker, levelLabel, pairLabel } from '../gameUi';
import { PLevel } from '../grades';
import { useDayUnlock } from '../dayUnlock';
import { AdBanner, ExtraPlayButton, ProNudge, afterGame, noteGameDone } from '../ads';
import { PUZZLE_LANGS, seedOf, seeded } from '../puzzle';
import { AddWheelButton } from '../widget/AddWheelButton';
import {
  WHEEL_LEVELS_FREE_PER_DAY, WHEEL_SECS, WHEEL_SEC_DEFAULT, wheelSecOf, WQ, WheelStats, buildWheel, picturePool, PIC_LEVELS, PicLevel, loadWheel, saveWheel, grantWheelExtra, wheelDailyDone, wheelLeft, wheelStars, wheelTasteUsed, wheelXp,
} from '../wheel';
import { CHAPTERS, MapState, chapterLevel, chapterSec, chapterStars, currentChapter, chaptersLeft, loadMap, pickChapter, saveChapter, totalStars } from '../wheelMap';
import { WheelMapView } from './WheelMapView';
import { WheelResult } from './WheelResult';
import { L } from '../i18n';

type Phase = 'menu' | 'map' | 'play' | 'end';
type Res = 'ok' | 'bad' | null;
const flag = (l: Lang) => LANGS.find((x) => x.code === l)?.flag ?? '';
const OK = '#34d399', BAD = '#f87171', ORANGE = '#fb923c';

export function WheelGame({ st, t, update, pro, onBuy, challenge, onPlay }: ScreenProps) {
  const ch = challenge?.ch;
  const { width, height } = useWindowDimensions();
  const [phase, setPhase] = useState<Phase>(ch ? 'play' : 'menu');
  const [stats, setStats] = useState<WheelStats | null>(null);
  const [lv, setLv] = useState<PLevel | 'ALL'>('ALL');
  const [find, setFind] = useState<Lang>(ch ? ch.f : PUZZLE_LANGS.includes(st.langs[0]) ? st.langs[0] : 'en');
  const clueLang: Lang = ch ? ch.c : clueFor(st, find);
  const [qs, setQs] = useState<WQ[]>([]);
  const [pics, setPics] = useState(false); // bu oyun resimli mi
  const [picLv, setPicLv] = useState<PicLevel>('ALL');
  const [idx, setIdx] = useState(0);
  const [res, setRes] = useState<Res[]>([]);
  const [picked, setPicked] = useState<number | null>(null);
  const [remain, setRemain] = useState(1);
  const [daily, setDaily] = useState(false);
  const [taste, setTaste] = useState<PLevel | undefined>();
  const [msg, setMsg] = useState('');
  const [out, setOut] = useState<{ stars: number; xp: number } | null>(null);
  const deadline = useRef(0);
  const lastSec = useRef(99);
  const bonus = useRef(0);
  const alive = useRef(true);
  const nextRef = useRef<null | (() => void)>(null);
  useEffect(() => () => { alive.current = false; stopSpeaking(); }, []);
  const t0 = useRef(0);
  const [chap, setChap] = useState(0); // 0 = serbest oyun, >0 = bölüm numarası
  const [map, setMap] = useState<MapState | null>(null);
  const [left_, setLeftApp] = useState(false); // bu soruda uygulamadan çıkıldı
  const sec = ch ? wheelSecOf(ch.x) : chap ? chapterSec(chap) : st.wheelSec ?? WHEEL_SEC_DEFAULT;

  useEffect(() => { loadWheel().then(setStats); loadMap().then(setMap); }, [phase]);
  useEffect(() => { onPlay?.(phase === 'play'); return () => onPlay?.(false); }, [phase]);
  useEffect(() => { if (ch) begin(false); }, []);

  const un = useDayUnlock();
  const locked = !pro && lv !== 'ALL' && !isFreeLevel(lv) && !un.has(lv);
  const left = stats ? wheelLeft(stats, pro) : WHEEL_LEVELS_FREE_PER_DAY;
  const picOn = !!st.wheelPictures;
  const blocked = locked && !picOn ? (stats && wheelTasteUsed(stats, lv as Level) ? 'taste' : '') : !pro && left <= 0 ? 'limit' : '';

  const begin = (isDaily: boolean) => {
    const level: PLevel | 'ALL' = ch ? ch.l : isDaily ? 'ALL' : lv;
    const { pool, taste: isTaste } = levelPool(level, ch ? true : pro || un.has(level), find, clueLang);
    const rnd = ch ? seeded(ch.s) : isDaily ? seeded(seedOf('wheel' + dayKey() + find + (pro ? 'p' : 'f'))) : Math.random;
    const usePics = !ch && !isDaily && !!st.wheelPictures;
    const q = buildWheel(usePics ? picturePool(picLv) : pool, find, clueLang, rnd);
    setPics(usePics);
    if (q.length < 8) { setMsg(L('Bu seçimde yeterli kelime çıkmadı. Başka seviye ya da dil dene.')); return; }
    setChap(0); setLeftApp(false);
    setMsg(''); setQs(q); setIdx(0); setRes(q.map(() => null)); setPicked(null); setOut(null);
    setDaily(!ch && isDaily); setTaste(!ch && !isDaily && !usePics && isTaste && level !== 'ALL' ? level : undefined);
    bonus.current = 0; t0.current = Date.now();
    deadline.current = Date.now() + sec * 1000; setRemain(1); setPhase('play');
  };

  const beginChapter = (n: number) => {
    const want = chapterLevel(n);
    const level: PLevel | 'ALL' = pro || isFreeLevel(want) ? want : 'ALL'; // ücretsizde kilitli seviye → ücretsiz kelimeler
    const build = (l: PLevel | 'ALL') => buildWheel(st.wheelPictures ? picturePool() : levelPool(l, pro, find, clueLang).pool, find, clueLang);
    let full = build(level);
    if (full.length < 10) full = build('ALL');
    if (full.length < 8) { setMsg(L('Bu dilde yeterli kelime çıkmadı. Başka dil dene.')); return; }
    const q = pickChapter(full);
    setPics(!!st.wheelPictures); setChap(n); setLeftApp(false);
    setMsg(''); setQs(q); setIdx(0); setRes(q.map(() => null)); setPicked(null); setOut(null);
    setDaily(false); setTaste(undefined);
    bonus.current = 0; t0.current = Date.now();
    deadline.current = Date.now() + chapterSec(n) * 1000; setRemain(1); setPhase('play');
  };

  const gated = (fn: () => void) => () => { void afterGame(pro).then(fn); };
  const finish = async (r: Res[]) => {
    void noteGameDone(pro);
    const correct = r.filter((x) => x === 'ok').length;
    const xp = wheelXp(correct, qs.length, daily);
    if (ch && challenge) {
      if (challenge.firstPlay) await recordWheel(qs.filter((_, i) => r[i] === 'ok').map((q) => q.word.en), xp);
      challenge.onDone({ score: wheelScore(correct, bonus.current), right: correct, total: qs.length, ms: Date.now() - t0.current });
    } else {
      if (chap) setMap(await saveChapter(find, chap, chapterStars(correct, qs.length)));
      else await saveWheel({ correct, daily, taste });
      await recordWheel(qs.filter((_, i) => r[i] === 'ok').map((q) => q.word.en), xp);
    }
    await updateWeak(qs.filter((_, i) => r[i] !== 'ok').map((q) => q.word.en), qs.filter((_, i) => r[i] === 'ok').map((q) => q.word.en));
    setOut({ stars: chap ? chapterStars(correct, qs.length) : wheelStars(correct, qs.length), xp });
    if (correct > 0) void playSfx('win', st.sfx);
    setPhase('end');
  };

  const answer = (i: number) => {
    if (picked !== null || phase !== 'play') return;
    const q = qs[idx];
    const ok = i === q.answer;
    if (ok) bonus.current += Math.round(Math.max(0, remain) * 20);
    if (!ok) Vibration.vibrate(60);
    void playSfx(ok ? 'ding' : 'buzz', st.sfx);
    setPicked(i);
    const r = res.slice(); r[idx] = ok ? 'ok' : 'bad'; setRes(r);
    challenge?.onMarks?.(r.map((v) => (v === 'ok' ? 'o' : v === 'bad' ? 'x' : '')).join(''));
    // Hızlı akış: kısa bekle, cevap okunmasını en fazla ~2 sn bekle, sonra geç. Ayrıca "Sonraki" düğmesiyle elle geçilebilir.
    let fired = false;
    const go = () => {
      if (fired || !alive.current) return;
      fired = true; nextRef.current = null;
      if (idx + 1 >= qs.length) { void finish(r); return; }
      setIdx(idx + 1); setPicked(null); setRemain(1); setLeftApp(false);
      deadline.current = Date.now() + sec * 1000;
    };
    nextRef.current = go;
    const talk = st.wheelVoice ? new Promise<void>((res2) => setTimeout(() => { void Promise.race([speakAsync(q.options[q.answer], find), new Promise<void>((r3) => setTimeout(r3, 2000))]).then(res2); }, 150)) : Promise.resolve();
    if (!st.wheelManual) void Promise.all([new Promise<void>((res2) => setTimeout(res2, ok ? 500 : 1000)), talk]).then(go);
  };

  // Kopyaya karşı: cevaplamadan uygulamadan çıkan soruyu kaybeder.
  const leaveRef = useRef<() => void>(() => {});
  const secRef = useRef(sec);
  secRef.current = sec;
  leaveRef.current = () => { if (phase === 'play' && picked === null) { setLeftApp(true); answer(-1); } };
  useEffect(() => {
    const sub = AppState.addEventListener('change', (a) => {
      if (a === 'background') leaveRef.current();
      else if (a === 'active') { deadline.current = Date.now() + secRef.current * 1000; setRemain(1); } // dönünce soru tam süreyle
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (phase !== 'play' || picked !== null) return;
    const h = setInterval(() => {
      if (AppState.currentState === 'background') return; // arka planda süre işlemez, sorular yanmaz
      const r = (deadline.current - Date.now()) / (sec * 1000);
      if (r <= 0) { clearInterval(h); setRemain(0); answer(-1); } else {
        setRemain(r);
        const left = Math.ceil(r * sec);
        if (left !== lastSec.current) { lastSec.current = left; if (left <= 2) void playSfx('tick', st.sfx, 0.5); }
      }
    }, 100);
    return () => clearInterval(h);
  }, [phase, idx, picked]);

  useEffect(() => {
    if (phase === 'play' && picked === null && st.wheelVoice && qs[idx]) {
      const tm = setTimeout(() => speak(qs[idx].prompt, clueLang), 250);
      return () => clearTimeout(tm);
    }
  }, [phase, idx]);
  useEffect(() => {
    if (phase === 'play' && st.music) void startMusic(); else stopMusic();
    return () => { stopMusic(); };
  }, [phase, st.music]);
  useEffect(() => { lastSec.current = 99; }, [idx]);
  useEffect(() => { if (phase !== 'play') stopSpeaking(); }, [phase]);

  if (phase === 'map' && map) {
    return (
      <WheelMapView map={map} lang={find} pro={pro} accent={t.accent} msg={msg} onBuy={onBuy}
        onBack={() => setPhase('menu')} onPlay={beginChapter} onRefresh={() => { void loadMap().then(setMap); }} />
    );
  }

  if (phase === 'menu' || phase === 'map') {
    const dailyOk = stats ? !wheelDailyDone(stats) : true;
    return (
      <>
        <LinearGradient colors={GAME_COLORS.wheel} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.head}>
          <View style={s.headRow}>
            <Text style={s.headEmoji}>🎡</Text>
            <View style={{ flex: 1 }}>
              <Text style={s.headTitle}>{L('Harf Çarkı')}</Text>
              <Text style={s.headSub}>{!pro && (!locked || picOn) ? L('Bugün {0} hak kaldı', left) : locked && !picOn ? L('🔒 Bu seviyeden ücretsiz tadımlık') : L('Her harfe bir kelime, 3 şık. Hızlı ol!')}</Text>
            </View>
          </View>
          <Pulse amount={blocked ? 0 : 0.03}>
            <Pressable disabled={!!blocked} onPress={() => begin(false)} style={[s.cta, !!blocked && { opacity: 0.5 }]}>
              <Text style={s.ctaText}>{blocked ? L('Bugünlük bitti') : locked && !picOn ? L('Tadımlık çevir  ▶') : L('Çarkı çevir  ▶')}</Text>
            </Pressable>
          </Pulse>
        </LinearGradient>
        <View style={s.modes}>
          {([[false, L('🔤 Kelime çarkı'), GAME_COLORS.wheel], [true, L('🐧😊 Resimli çark'), GAME_COLORS.puzzle]] as const).map(([v, label, colors]) => (
            <Pressable key={label} onPress={() => update({ wheelPictures: v })} style={{ flex: 1 }}>
              {picOn === v
                ? <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.mode}><Text style={s.modeText} numberOfLines={1}>{label}</Text></LinearGradient>
                : <View style={s.mode}><Text style={[s.modeText, { opacity: 0.55 }]} numberOfLines={1}>{label}</Text></View>}
            </Pressable>
          ))}
        </View>
        {msg ? <Text style={s.warn}>{msg}</Text> : null}
        {!picOn && !pro && lv !== 'ALL' && !isFreeLevel(lv as Level) && !un.has(lv) && <View style={{ marginBottom: 10 }}><ExtraPlayButton accent={t.accent} label={L('▶️ Reklam izle, {0} seviyesini bugünlük aç', levelLabel(lv))} onGrant={() => un.grant(lv as Level)} /></View>}
        {blocked === 'limit' && <View style={{ marginBottom: 10 }}><ExtraPlayButton accent={t.accent} onGrant={async () => { await grantWheelExtra(); setStats(await loadWheel()); }} /></View>}
        {blocked ? (
          <Pressable onPress={onBuy} style={[s.btn, { backgroundColor: t.accent, marginBottom: 14 }]}>
            <Text style={s.btnText}>{blocked === 'taste' ? L('💎 Bu seviyenin tadımlığı bugün bitti · Pro ile aç') : L('💎 Bugünkü {0} çark bitti · Sınırsız için Pro', WHEEL_LEVELS_FREE_PER_DAY)}</Text>
          </Pressable>
        ) : null}
        <Collapsible title={L('⏱ Süre')} value={L('{0} saniye', sec)}>
          <Row cols={4}>{WHEEL_SECS.map((x) => <Chip key={x} accent={t.accent} on={sec === x} onPress={() => update({ wheelSec: x })} label={L('{0} sn', x)} />)}</Row>
        </Collapsible>
        <Collapsible title={L('🌍 Dil')} value={pairLabel(clueLang, find)}>
          <LangPair find={find} clue={clueLang} onFind={setFind} onClue={(l) => update({ clueLang: l })} accent={t.accent} />
        </Collapsible>
        {!picOn && <Collapsible title={L('📚 Seviye')} value={levelLabel(lv)}>
          <LevelPicker value={lv} onChange={setLv} pro={pro} accent={t.accent} />
        </Collapsible>}
        {picOn && <Collapsible title={L('📚 Seviye')} value={PIC_LEVELS.find((x) => x.id === picLv)!.label}>
          <Row cols={3}>{PIC_LEVELS.map((x) => <Chip key={x.id} accent={t.accent} on={picLv === x.id} onPress={() => setPicLv(x.id)} label={x.label} />)}</Row>
        </Collapsible>}
        <DailyRow title={L('Günün çarkı')} sub={L('Herkese aynı çark · +20 XP bonus')} done={!dailyOk} onPress={() => begin(true)} />
        {map && (
          <Pressable onPress={() => { setMsg(''); setPhase('map'); }} style={{ marginBottom: 14 }}>
            <LinearGradient colors={GAME_COLORS.quiz} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.mapCard}>
              <Text style={{ fontSize: 30 }}>🗺</Text>
              <View style={{ flex: 1 }}>
                <Text style={s.mapTitle}>{L('Bölümler · {0}. bölüm', currentChapter(map, find))}</Text>
                <Text style={s.mapSub}>{L('Geç, yıldız topla, hızlan · ⭐ {0}', totalStars(map, find))}</Text>
              </View>
              <Text style={s.mapTitle}>›</Text>
            </LinearGradient>
          </Pressable>
        )}
        {Platform.OS === 'android' && !ch && (
          <AddWheelButton />
        )}
        <AdBanner pro={pro} />
      </>
    );
  }

  if (phase === 'end' && out) {
    const correct = res.filter((x) => x === 'ok').length;
    const missed = qs.filter((_, i) => res[i] !== 'ok');
    const again = gated(() => {
      if (!chap) return begin(false);
      const n = out.stars ? Math.min(CHAPTERS, chap + 1) : chap;
      if (map && chaptersLeft(map, pro) > 0) beginChapter(n); else setPhase('map');
    });
    // Üstteki ana düğme: yeni tur. Hak bittiyse bölümde haritaya, serbest oyunda menüye götürür.
    const primary = ch || daily || taste ? null : {
      label: chap ? (out.stars ? L('Sonraki  ▶') : L('Tekrar  ↻')) : L('Yeni çark  ▶'),
      onPress: !chap && blocked ? gated(() => setPhase('menu')) : again,
    };
    return (
      <>
        <WheelResult
          key={`${t0.current}`}
          title={chap ? (out.stars ? L('Bölüm {0} geçildi!', chap) : L('Bölüm {0} olmadı', chap)) : L('Çark bitti!')}
          stars={out.stars} correct={correct} total={qs.length}
          xp={ch && !challenge!.firstPlay ? null : out.xp}
          note={chap && !out.stars ? L('Geçmek için 10 soruda 6 doğru lazım') : missed.length ? L('{0} kelime tekrar listene eklendi 🌱', missed.length) : ''}
          primary={primary}
        />
        {missed.length ? (
          <Card title={L('Kaçırdıkların')} hint={L('Dokun, sesli dinle')}>
            {missed.map((q, i) => (
              <Pressable key={i} onPress={() => speak(q.options[q.answer], find)} style={s.learnRow}>
                <Text style={[s.learnWord, { color: ORANGE }]}>{q.letter} · {q.options[q.answer]}</Text>
                <Text style={s.learnClue}>{q.prompt}  🔊</Text>
              </Pressable>
            ))}
          </Card>
        ) : null}
        <View style={{ gap: 10 }}>
          {ch ? <Pressable onPress={challenge!.onExit} style={[s.btn, { backgroundColor: t.accent }]}><Text style={s.btnText}>{L('⚔️ Meydana dön')}</Text></Pressable> : null}
          {chap > 0 && <Pressable onPress={gated(() => setPhase('map'))} style={s.link}><Text style={s.linkText}>{L('Haritaya dön')}</Text></Pressable>}
          {!ch && taste ? <Pressable onPress={onBuy} style={[s.btn, { backgroundColor: t.accent }]}><Text style={s.btnText}>{L('💎 Bu seviyenin tamamını Pro ile aç')}</Text></Pressable> : null}
          {!ch && !chap && <Pressable onPress={gated(() => setPhase('menu'))} style={s.link}><Text style={s.linkText}>{L('Menüye dön')}</Text></Pressable>}
          <ProNudge pro={pro} onBuy={onBuy} />
        </View>
        <AdBanner pro={pro} />
      </>
    );
  }

  const q = qs[idx];
  if (!q) return null;
  const S = Math.max(250, Math.min(width - 20, 410, height * 0.44));
  const n = qs.length;
  const d = Math.max(28, Math.min(44, Math.floor(((2 * Math.PI * (S / 2 - 24)) / n) * 0.9)));
  const R = S / 2 - d / 2 - 3;
  const inner = S * 0.66;
  const barColor = remain > 0.5 ? OK : remain > 0.25 ? '#fbbf24' : BAD;
  const score = res.filter((x) => x === 'ok').length;
  return (
    <>
      <View style={s.top}>
        <Pressable onPress={() => (ch ? challenge!.onExit() : setPhase(chap ? 'map' : 'menu'))} hitSlop={12}><Text style={s.close}>✕</Text></Pressable>
        <View style={s.toggles}>
          <Pressable onPress={() => update({ sfx: !st.sfx })} hitSlop={8} style={[s.tg, st.sfx && s.tgOn]}><Text style={s.tgText}>{st.sfx ? '🔊' : '🔇'}</Text></Pressable>
          <Pressable onPress={() => update({ music: !st.music })} hitSlop={8} style={[s.tg, st.music && s.tgOn]}><Text style={s.tgText}>🎵</Text></Pressable>
          <Pressable onPress={() => update({ wheelVoice: !st.wheelVoice })} hitSlop={8} style={[s.tg, st.wheelVoice && s.tgOn]}><Text style={s.tgText}>🗣</Text></Pressable>
        </View>
        <Text style={s.score}>✓ {score}</Text>
      </View>
      <View style={{ width: S, height: S, alignSelf: 'center', marginTop: 8 }}>
        <View style={[s.orbit, { width: R * 2, height: R * 2, borderRadius: R, left: S / 2 - R, top: S / 2 - R }]} />
        {qs.map((x, i) => {
          const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
          const cx = S / 2 + R * Math.cos(a) - d / 2, cy = S / 2 + R * Math.sin(a) - d / 2;
          const r = res[i];
          const cur = i === idx;
          return (
            <View key={i} style={[s.dot, { width: d, height: d, borderRadius: d / 2, left: cx, top: cy }, r === 'ok' && { backgroundColor: OK, borderColor: OK }, r === 'bad' && { backgroundColor: BAD, borderColor: BAD }, cur && !r && { backgroundColor: ORANGE, borderColor: '#fed7aa', borderWidth: 2.5, transform: [{ scale: 1.22 }], elevation: 8, shadowColor: ORANGE, shadowOpacity: 0.9, shadowRadius: 10 }]}>
              <Text style={[s.dotText, { fontSize: d * 0.54 }, (r || cur) && { color: '#0b1020' }]}>{x.letter}</Text>
              {challenge?.others?.length ? (
                <View style={s.pips}>
                  {challenge.others.map((p, j) => (p.marks[i] === 'o' ? <View key={j} style={[s.pip, { backgroundColor: p.color }]} /> : null))}
                </View>
              ) : null}
            </View>
          );
        })}
        <LinearGradient colors={['#23234d', '#10102a']} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={[s.center, { width: inner, height: inner, borderRadius: inner / 2, left: (S - inner) / 2, top: (S - inner) / 2, borderColor: barColor, shadowColor: barColor }]}>
          <Text style={s.pill}>{L('{0} HARFİ · {1}/{2}', q.letter, idx + 1, n)}</Text>
          {pics && q.word.emoji ? (
            <>
              <Text style={s.picture}>{q.word.emoji}</Text>
              <Text style={s.pictureHint} numberOfLines={1} adjustsFontSizeToFit>{q.prompt}</Text>
            </>
          ) : (
            <Text style={s.prompt} adjustsFontSizeToFit numberOfLines={3}>{q.prompt}</Text>
          )}
          <Text style={s.sub}>{L('{0} {1} olarak?', flag(find), LANGS.find((x) => x.code === find)?.name)}</Text>
          <View style={s.barBg}><View style={[s.barFill, { width: `${remain * 100}%`, backgroundColor: barColor }]} /></View>
          <Text style={[s.secs, { color: barColor }]}>{Math.max(0, Math.ceil(remain * sec))}</Text>
        </LinearGradient>
      </View>
      {left_ && <Text style={s.warn}>{L('Uygulamadan çıktın, bu soru yanlış sayıldı.')}</Text>}
      <View style={{ gap: 9, marginTop: 10 }}>
        {q.options.map((o, i) => {
          const showRight = picked !== null && i === q.answer;
          const showWrong = picked === i && i !== q.answer;
          return (
            <Pressable key={i} onPress={() => answer(i)} style={[s.opt, showRight && { backgroundColor: 'rgba(52,211,153,0.35)', borderColor: OK }, showWrong && { backgroundColor: 'rgba(248,113,113,0.35)', borderColor: BAD }]}>
              <View style={[s.badge, showRight && { backgroundColor: OK }, showWrong && { backgroundColor: BAD }]}><Text style={s.badgeText}>{showRight ? '✓' : showWrong ? '✕' : i + 1}</Text></View>
              <Text style={s.optText} numberOfLines={1} adjustsFontSizeToFit>{o}</Text>
              <View style={{ width: 34 }} />
            </Pressable>
          );
        })}
        <View style={{ height: 50 }}>
          {picked !== null && (
            <Pressable onPress={() => nextRef.current?.()} style={[s.nextBtn, { borderColor: t.accent }]}>
              <Text style={s.nextText}>{L('Sonraki soru  ▶')}</Text>
            </Pressable>
          )}
        </View>
      </View>
    </>
  );
}

const s = StyleSheet.create({
  hero: { borderRadius: 26, padding: 22, marginBottom: 14, alignItems: 'center' },
  heroBig: { color: '#fff', fontSize: 24, fontWeight: '800', textAlign: 'center' },
  heroSub: { color: 'rgba(255,255,255,0.92)', fontSize: 14, marginTop: 6, textAlign: 'center' },
  stars: { fontSize: 38, marginBottom: 6 },
  go: { backgroundColor: 'rgba(0,0,0,0.28)', borderRadius: 18, paddingHorizontal: 34, paddingVertical: 14, marginTop: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,0.4)' },
  goText: { color: '#fff', fontSize: 18, fontWeight: '800' },
  head: { borderRadius: 24, padding: 14, marginBottom: 10, gap: 12 },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  headEmoji: { fontSize: 42 },
  headTitle: { color: '#fff', fontSize: 22, fontWeight: '900' },
  headSub: { color: 'rgba(255,255,255,0.92)', fontSize: 12, fontWeight: '600', marginTop: 2 },
  cta: { backgroundColor: '#fff', borderRadius: 18, paddingVertical: 12, alignItems: 'center', elevation: 4 },
  ctaText: { color: GAME_COLORS.wheel[0], fontSize: 17, fontWeight: '900' },
  modes: { flexDirection: 'row', gap: 6, padding: 4, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.07)', marginBottom: 10 },
  mode: { borderRadius: 14, paddingVertical: 10, alignItems: 'center' },
  modeText: { color: '#fff', fontSize: 14, fontWeight: '800' },
  mapCard: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 22, padding: 16 },
  mapTitle: { color: '#fff', fontSize: 18, fontWeight: '900' },
  mapSub: { color: 'rgba(255,255,255,0.9)', fontSize: 12, marginTop: 2 },
  xpPill: { color: '#fff', fontWeight: '800', marginTop: 12, backgroundColor: 'rgba(0,0,0,0.28)', paddingHorizontal: 14, paddingVertical: 6, borderRadius: 14, overflow: 'hidden' },
  cHint: { color: C.muted, fontSize: 12, marginBottom: 10 },
  warn: { color: C.danger, textAlign: 'center', marginBottom: 10, fontWeight: '700' },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  close: { color: C.muted, fontSize: 22, fontWeight: '700' },
  modeLine: { color: C.muted, fontSize: 13, fontWeight: '700' },
  nextBtn: { borderRadius: 18, paddingVertical: 14, alignItems: 'center', borderWidth: 2, backgroundColor: 'rgba(255,255,255,0.10)' },
  nextText: { color: '#fff', fontSize: 17, fontWeight: '800' },
  toggles: { flexDirection: 'row', gap: 8 },
  tg: { width: 38, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)', opacity: 0.6 },
  tgOn: { opacity: 1, backgroundColor: 'rgba(255,255,255,0.18)' },
  tgText: { fontSize: 17 },
  score: { color: OK, fontSize: 16, fontWeight: '800' },
  dot: { position: 'absolute', alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.35)', backgroundColor: 'rgba(255,255,255,0.06)' },
  dotText: { color: '#fff', fontWeight: '800' },
  pips: { position: 'absolute', bottom: -5, flexDirection: 'row', gap: 1 },
  pip: { width: 8, height: 8, borderRadius: 4, borderWidth: 1, borderColor: '#0b1020' },
  orbit: { position: 'absolute', borderWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(255,255,255,0.14)' },
  center: { position: 'absolute', borderWidth: 4, alignItems: 'center', justifyContent: 'center', padding: 16, elevation: 10, shadowOpacity: 0.55, shadowRadius: 16, shadowOffset: { width: 0, height: 0 } },
  pill: { color: '#fed7aa', fontSize: 13, fontWeight: '800', backgroundColor: 'rgba(0,0,0,0.3)', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 12, overflow: 'hidden' },
  picture: { fontSize: 70, marginTop: 4 },
  pictureHint: { color: '#fff', fontSize: 18, fontWeight: '800', textAlign: 'center' },
  prompt: { color: '#fff', fontSize: 34, fontWeight: '900', textAlign: 'center', marginTop: 12, letterSpacing: 0.3 },
  sub: { color: '#b9bddb', fontSize: 14, marginTop: 6, fontWeight: '600' },
  barBg: { width: '72%', height: 10, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.14)', overflow: 'hidden', marginTop: 12 },
  barFill: { height: 10, borderRadius: 5 },
  secs: { fontSize: 26, fontWeight: '900', marginTop: 4 },
  badge: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.18)' },
  badgeText: { color: '#fff', fontSize: 16, fontWeight: '900' },
  opt: { borderRadius: 20, paddingVertical: 11, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: 'rgba(255,255,255,0.10)', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.22)' },
  optText: { flex: 1, color: '#fff', fontSize: 21, fontWeight: '800', textAlign: 'center' },
  learnRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.08)' },
  learnWord: { fontSize: 16, fontWeight: '800' },
  learnClue: { color: C.muted, fontSize: 14 },
  btn: { borderRadius: 18, paddingVertical: 15, alignItems: 'center', paddingHorizontal: 12 },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '800', textAlign: 'center' },
  link: { alignItems: 'center', paddingVertical: 8 },
  linkText: { color: C.muted, fontSize: 14, fontWeight: '700' },
});
