import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { C } from '../theme';
import { LANGS, LEVEL_SHORT, Lang, Level, exampleFor, emojiPrefix } from '../words';
import { isFreeLevel } from '../entitlement';
import { Card, Chip, Row, ScreenHeader, SpeakButton } from '../ui';
import { speak } from '../speech';
import { ScreenProps } from './types';
import { useDayUnlock } from '../dayUnlock';
import { LevelPicker } from '../gameUi';
import { PLevel } from '../grades';
import { AdBanner, ExtraPlayButton, ProNudge, afterGame, noteGameDone } from '../ads';
import { recordQuiz } from '../progress';
import { quizScore } from '../challenge';
import { seeded } from '../puzzle';
import { Question, QuizStats, buildRound, endMessage, levelPool, loadQuiz, roundsLeft, saveRound, starsFor, tasteUsed, QUIZ_LEVELS, ROUND_SIZE, TASTE_SIZE, grantQuizExtra } from '../quiz';
import { L, nativeLang } from '../i18n';

type Dir = 'ab' | 'ba' | 'mix';
type Phase = 'menu' | 'play' | 'end';
const langName = (l: Lang) => LANGS.find((x) => x.code === l)?.name ?? l;
const flag = (l: Lang) => LANGS.find((x) => x.code === l)?.flag ?? '';

/** Quiz: 10 soruluk kısa turlar. Doğruysa hemen geçer, yanlışsa doğru cevabı gösterir. Süre baskısı yok. */
export function Quiz({ st, t, pro, onBuy, challenge }: ScreenProps) {
  const ch = challenge?.ch;
  const t0 = useRef(0);
  const [stats, setStats] = useState<QuizStats | null>(null);
  const [phase, setPhase] = useState<Phase>('menu');
  const [dir, setDir] = useState<Dir>('ab');
  const [lv, setLv] = useState<PLevel | 'ALL'>('ALL');
  const [taste, setTaste] = useState(false);
  const [reward, setReward] = useState<{ xp: number; levelUp: boolean; goal: boolean } | null>(null);
  const [qs, setQs] = useState<Question[]>([]);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [correct, setCorrect] = useState(0);
  const [combo, setCombo] = useState(0);
  const [wrongList, setWrongList] = useState<Question[]>([]);
  const rightRef = useRef<string[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const card = useRef(new Animated.Value(1)).current;
  const shake = useRef(new Animated.Value(0)).current;
  const prog = useRef(new Animated.Value(0)).current;

  const a = st.langs[0], b = st.langs[1] ?? st.langs[0];
  const pairFrom = ch ? ch.c : dir === 'ba' ? b : a;
  const pairTo = ch ? ch.f : dir === 'ba' ? a : b;
  const un = useDayUnlock();
  const { pool, taste: isTasteLevel } = levelPool(ch ? ch.l : lv, ch ? true : pro || un.has(lv), pairFrom === pairTo ? a : pairFrom, pairFrom === pairTo ? b : pairTo);

  useEffect(() => { if (ch && stats && phase === 'menu' && qs.length === 0) start(); }, [stats]);
  useEffect(() => { loadQuiz().then(setStats); return () => { if (timer.current) clearTimeout(timer.current); }; }, []);

  const left = stats ? roundsLeft(stats, pro) : 0;
  const tasteDone = !!stats && isTasteLevel && lv !== 'ALL' && tasteUsed(stats, lv);
  const canPlay = pool.length >= 12 && (isTasteLevel ? !tasteDone : left > 0);

  const start = useCallback((wordsOnly?: Question[]) => {
    if (!stats) return;
    const weak = new Set(stats.weak);
    t0.current = Date.now();
    const round = ch ? buildRound(pool, new Set(), pairFrom, pairTo, false, seeded(ch.s), ROUND_SIZE) : wordsOnly
      ? wordsOnly.map((q) => ({ ...q, options: q.options.slice() })) // yanlışları tekrar: aynı sorular
      : buildRound(pool, weak, pairFrom, pairTo, dir === 'mix', Math.random, isTasteLevel ? TASTE_SIZE : ROUND_SIZE);
    setTaste(!ch && isTasteLevel && !wordsOnly);
    setQs(round); setI(0); setPicked(null); setCorrect(0); setCombo(0); setWrongList([]); rightRef.current = [];
    prog.setValue(0);
    setReward(null);
    setPhase('play');
  }, [stats, pool.length, pairFrom, pairTo, dir, lv, isTasteLevel]);

  const next = (idx: number, nCorrect: number, wl: Question[]) => {
    if (idx + 1 >= qs.length) {
      void noteGameDone(pro);
      setPhase('end');
      const wrongWords = wl.map((q) => q.word.en);
      if (ch && challenge) {
        const ms = Date.now() - t0.current;
        challenge.onDone({ score: quizScore(nCorrect, ms), right: nCorrect, total: qs.length, ms });
        if (challenge.firstPlay) void recordQuiz(nCorrect, qs.length, rightRef.current);
        return;
      }
      saveRound(wrongWords, rightRef.current, nCorrect, new Date(), taste && lv !== 'ALL' ? lv : undefined).then(setStats);
      recordQuiz(nCorrect, qs.length, rightRef.current).then((r) => setReward({ xp: nCorrect * 5 + 15 + (nCorrect === qs.length ? 15 : 0), levelUp: r.levelUp, goal: r.goalReached }));
      return;
    }
    setPicked(null);
    setI(idx + 1);
    Animated.timing(prog, { toValue: (idx + 1) / qs.length, duration: 300, useNativeDriver: false }).start();
    card.setValue(0);
    Animated.timing(card, { toValue: 1, duration: 280, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  };

  const answer = (k: number) => {
    if (picked !== null) return;
    const q = qs[i];
    const ok = k === q.answer;
    setPicked(k);
    let nc = correct, wl = wrongList;
    if (ok) {
      nc = correct + 1; setCorrect(nc); setCombo(combo + 1); rightRef.current.push(q.word.en);
    } else {
      setCombo(0); wl = [...wrongList, q]; setWrongList(wl);
      shake.setValue(0);
      Animated.sequence([-8, 8, -6, 6, 0].map((v) => Animated.timing(shake, { toValue: v, duration: 55, useNativeDriver: true }))).start();
    }
    // Doğruysa kısa bekleyip kendiliğinden geçer; yanlışsa kullanıcı okuyup "Devam" der.
    if (ok) timer.current = setTimeout(() => next(i, nc, wl), 750);
  };

  if (!stats) return null;
  const gated = (fn: () => void) => () => { void afterGame(pro).then(fn); };

  // ---------- Menü
  if (phase === 'menu') {
    const sameLang = a === b;
    return (
      <>
        <ScreenHeader emoji="🎯" title={L('Quiz')} subtitle={L('10 soruluk kısa turlar. Süre yok, baskı yok.')} />
        <LinearGradient colors={[t.g1, t.g2]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.hero}>
          <Text style={s.heroBig}>{stats.rounds === 0 ? L('İlk turuna hazır mısın?') : L('{0} tur tamamladın', stats.rounds)}</Text>
          <Text style={s.heroSub}>
            {stats.best ? L('En iyi: {0}/{1}', stats.best, ROUND_SIZE) : L('Bildiklerini pekiştir, bilmediklerini öğren.')}
            {stats.weak.length ? L('  ·  🌱 {0} kelime tekrar bekliyor', stats.weak.length) : ''}
          </Text>
          <Pressable disabled={!canPlay} onPress={() => start()} style={[s.go, !canPlay && { opacity: 0.5 }]}>
            <Text style={s.goText}>{isTasteLevel ? (tasteDone ? L('Tadımlık bugün bitti') : L('Tadımlık dene  ▶')) : left > 0 ? L('Başla  ▶') : L('Bugünlük bitti')}</Text>
          </Pressable>
        </LinearGradient>
        <Card title={L('Seviye')} hint={isTasteLevel ? L('🔒 Bu seviyenin tamamı Pro ile açılır. Her gün 5 soruluk ücretsiz tadımlık oynayabilirsin.') : L('Hangi seviyeden soru gelsin?')}>
          <LevelPicker value={lv} onChange={setLv} pro={pro} accent={t.accent} />
        </Card>
        {!sameLang && (
          <Card title={L('Soru yönü')} hint={`${flag(a)} ${langName(a)}  ⇄  ${flag(b)} ${langName(b)}`}>
            <Row cols={3}>
              <Chip accent={t.accent} on={dir === 'ab'} onPress={() => setDir('ab')} label={`${a.toUpperCase()} → ${b.toUpperCase()}`} />
              <Chip accent={t.accent} on={dir === 'ba'} onPress={() => setDir('ba')} label={`${b.toUpperCase()} → ${a.toUpperCase()}`} />
              <Chip accent={t.accent} on={dir === 'mix'} onPress={() => setDir('mix')} label={L('Karışık')} />
            </Row>
          </Card>
        )}
        <Card title={L('Nasıl çalışır?')} icon="sparkles">
          <Text style={s.tip}>{L('• Yukarıdan istediğin seviyeyi seç, hepsinde quiz var.')}</Text>
          <Text style={s.tip}>{L('• Yanlış bildiklerin 🌱 listeye girer ve sonraki turlarda daha sık karşına çıkar.')}</Text>
          <Text style={s.tip}>{L('• Doğru bilince listeden çıkar. Yani zamanla sadece zorlandıklarını çalışırsın.')}</Text>
        </Card>
        {!pro && !isTasteLevel && (
          <>
          {left === 0 && <View style={{ marginBottom: 10 }}><ExtraPlayButton accent={t.accent} onGrant={async () => setStats(await (async () => { await grantQuizExtra(); return loadQuiz(); })())} /></View>}
          <Pressable onPress={left > 0 ? undefined : onBuy} style={s.quota}>
            <Text style={s.quotaText}>
              {left > 0 ? L('Bugün {0} tur hakkın var', left) : L('Bugünkü ücretsiz turların bitti. Yarın yenilenir.')}
            </Text>
            {left === 0 && <Text style={s.quotaPro}>{L('💎 Pro ile sınırsız oyna →')}</Text>}
          </Pressable>
          </>
        )}
        {pool.length < 12 && <Text style={s.warn}>{L('Bu dil çifti için yeterli kelime yok. İçerik sekmesinden başka seviye ya da dil seç.')}</Text>}
        <AdBanner pro={pro} />
      </>
    );
  }

  // ---------- Tur sonu
  if (phase === 'end') {
    const stars = starsFor(correct, qs.length);
    const left2 = roundsLeft(stats, pro);
    return (
      <>
        <ScreenHeader emoji="🏁" title={L('Tur bitti')} />
        <LinearGradient colors={[t.g1, t.g2]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.hero}>
          <Text style={s.stars}>{[0, 1, 2].map((k) => (k < stars ? '⭐' : '☆')).join(' ')}</Text>
          <Text style={s.heroBig}>{correct} / {qs.length}</Text>
          <Text style={s.heroSub}>{endMessage(stars)}</Text>
          {reward && <Text style={s.xpPill}>{L('+{0} XP{1}{2}', reward.xp, reward.levelUp ? L('  ·  🎉 Seviye atladın!') : '', reward.goal ? L('  ·  ✅ Günlük hedef tamam') : '')}</Text>}
        </LinearGradient>
        {wrongList.length > 0 && (
          <Card title={L('Tekrar bak')} hint={L('Bunlar 🌱 listene eklendi, sonraki turlarda yine gelecek.')}>
            {wrongList.map((q, k) => (
              <View key={k} style={s.wrongRow}>
                <Text style={[s.wrongQ]}>{emojiPrefix(q.word, st.showEmoji)}{q.prompt}</Text>
                <Text style={[s.wrongA, { color: t.accent }]}>{q.options[q.answer]}</Text>
              </View>
            ))}
          </Card>
        )}
        {wrongList.length === 0 && <Text style={s.perfect}>{L('Hepsini bildin! 🎉')}</Text>}
        <View style={{ gap: 10, marginTop: 4 }}>
          {ch ? <Pressable onPress={challenge!.onExit} style={[s.btn, { backgroundColor: t.accent }]}><Text style={s.btnText}>{L('⚔️ Meydana dön')}</Text></Pressable> : null}
          {!ch && wrongList.length > 0 && (
            <Pressable onPress={() => start(wrongList)} style={[s.btn, { backgroundColor: t.accent }]}><Text style={s.btnText}>{L('🌱 Yanlışları tekrar çöz')}</Text></Pressable>
          )}
          {ch ? null : taste ? (
            <Pressable onPress={onBuy} style={[s.btn, { backgroundColor: t.accent }]}><Text style={s.btnText}>{L('💎 Bu seviyenin tamamını Pro ile aç')}</Text></Pressable>
          ) : (
            <Pressable disabled={left2 === 0} onPress={gated(() => start())} style={[s.btn, s.btnGhost, left2 === 0 && { opacity: 0.5 }]}>
              <Text style={s.btnText}>{left2 > 0 ? L('Yeni tur') : L('Bugünlük bitti')}</Text>
            </Pressable>
          )}
          {!ch && <Pressable onPress={gated(() => setPhase('menu'))} style={s.link}><Text style={s.linkText}>{L('Menüye dön')}</Text></Pressable>}
          <ProNudge pro={pro} onBuy={onBuy} />
          {!ch && !pro && left2 === 0 && <Pressable onPress={onBuy} style={s.link}><Text style={[s.linkText, { color: '#fff' }]}>{L('💎 Pro ile sınırsız oyna')}</Text></Pressable>}
        </View>
      </>
    );
  }

  // ---------- Oyun
  const q = qs[i];
  const ex = picked !== null ? exampleFor(q.word) : null;
  // İngilizce cümlenin altına kullanıcının anlayacağı dildeki karşılığı
  const exNative = ex ? ex[nativeLang() !== 'en' ? nativeLang() : q.from !== 'en' ? q.from : q.to] : undefined;
  const lastWrong = picked !== null && picked !== q.answer;
  return (
    <>
      <View style={s.top}>
        <Pressable onPress={() => { if (timer.current) clearTimeout(timer.current); if (ch) challenge!.onExit(); else setPhase('menu'); }} hitSlop={12}><Text style={s.close}>✕</Text></Pressable>
        <View style={s.barBg}>
          <Animated.View style={[s.barFill, { backgroundColor: t.accent, width: prog.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }]} />
        </View>
        <Text style={s.count}>{i + 1}/{qs.length}</Text>
      </View>
      <Text style={s.combo}>{combo >= 2 ? L('🔥 {0} üst üste', combo) : ' '}</Text>
      <Animated.View style={{ opacity: card, transform: [{ translateX: shake }, { translateY: card.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }}>
        <View style={s.qCard}>
          <Text style={s.qLang}>{flag(q.from)} {langName(q.from)}</Text>
          <Text style={s.qText}>{emojiPrefix(q.word, st.showEmoji)}{q.prompt}</Text>
          <SpeakButton onPress={() => speak(q.prompt, q.from)} accent={t.accent} size={40} />
          <Text style={s.qHint}>{L('{0} {1} karşılığı hangisi?', flag(q.to), langName(q.to))}</Text>
        </View>
        <View style={{ gap: 10 }}>
          {q.options.map((o, k) => {
            const isAns = k === q.answer, isPick = k === picked;
            const done = picked !== null;
            const bg = done ? (isAns ? 'rgba(52,211,153,0.28)' : isPick ? 'rgba(248,113,113,0.28)' : 'rgba(255,255,255,0.06)') : 'rgba(255,255,255,0.12)';
            const bd = done ? (isAns ? C.success : isPick ? C.danger : 'rgba(255,255,255,0.1)') : 'rgba(255,255,255,0.2)';
            return (
              <Pressable key={k} onPress={() => answer(k)} style={[s.opt, { backgroundColor: bg, borderColor: bd }]}>
                <Text style={[s.optLetter, done && isAns && { color: C.success }]}>{done && isAns ? '✓' : done && isPick ? '✗' : 'ABCD'[k]}</Text>
                <Text style={[s.optText, done && !isAns && !isPick && { opacity: 0.5 }]}>{o}</Text>
              </Pressable>
            );
          })}
        </View>
      </Animated.View>
      {picked !== null && (
        <View style={{ marginTop: 14 }}>
          {!lastWrong && <Text style={s.nice}>{[L('Doğru! 👍'), L('Süper! ✨'), L('Aynen öyle 🎯'), L('Harika! 🙌')][i % 4]}</Text>}
          {lastWrong && (
            <>
              {ex ? <Text style={s.example}>“{ex.en}”{exNative ? `\n${exNative}` : ''}</Text> : null}
              <Pressable onPress={() => next(i, correct, wrongList)} style={[s.btn, { backgroundColor: t.accent, marginTop: 12 }]}><Text style={s.btnText}>{L('Devam  →')}</Text></Pressable>
            </>
          )}
        </View>
      )}
    </>
  );
}

const s = StyleSheet.create({
  hero: { borderRadius: 26, padding: 22, marginBottom: 14, alignItems: 'center' },
  heroBig: { color: '#fff', fontSize: 26, fontWeight: '800', textAlign: 'center' },
  heroSub: { color: 'rgba(255,255,255,0.92)', fontSize: 14, marginTop: 6, textAlign: 'center', lineHeight: 20 },
  xpPill: { color: '#fff', fontWeight: '800', marginTop: 12, backgroundColor: 'rgba(0,0,0,0.28)', paddingHorizontal: 14, paddingVertical: 6, borderRadius: 14, overflow: 'hidden', textAlign: 'center' },
  stars: { fontSize: 36, marginBottom: 6 },
  go: { backgroundColor: 'rgba(0,0,0,0.28)', borderRadius: 18, paddingHorizontal: 34, paddingVertical: 14, marginTop: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,0.4)' },
  goText: { color: '#fff', fontSize: 18, fontWeight: '800' },
  tip: { color: C.muted, fontSize: 13.5, lineHeight: 21 },
  quota: { alignItems: 'center', paddingVertical: 8, marginBottom: 10 },
  quotaText: { color: C.muted, fontSize: 13 },
  quotaPro: { color: '#fff', fontSize: 14, fontWeight: '800', marginTop: 6 },
  warn: { color: C.warn, textAlign: 'center', marginVertical: 10, fontSize: 13 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 8 },
  close: { color: C.muted, fontSize: 22, fontWeight: '700' },
  barBg: { flex: 1, height: 10, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.14)', overflow: 'hidden' },
  barFill: { height: 10, borderRadius: 5 },
  count: { color: C.muted, fontSize: 13, fontWeight: '700', width: 38, textAlign: 'right' },
  combo: { color: C.warn, fontWeight: '800', textAlign: 'center', marginVertical: 8, fontSize: 14 },
  qCard: { backgroundColor: C.card, borderRadius: 26, borderWidth: 1, borderColor: C.cardBorder, padding: 24, alignItems: 'center', marginBottom: 16 },
  qLang: { color: C.muted, fontSize: 12, fontWeight: '700', letterSpacing: 1 },
  qText: { color: '#fff', fontSize: 32, fontWeight: '800', textAlign: 'center', marginVertical: 14 },
  qHint: { color: C.muted, fontSize: 13 },
  opt: { flexDirection: 'row', alignItems: 'center', borderRadius: 18, borderWidth: 1.5, paddingVertical: 15, paddingHorizontal: 16, gap: 14 },
  optLetter: { color: C.muted, fontWeight: '800', fontSize: 15, width: 22, textAlign: 'center' },
  optText: { color: '#fff', fontSize: 18, fontWeight: '700', flex: 1 },
  nice: { color: C.success, textAlign: 'center', fontSize: 18, fontWeight: '800' },
  example: { color: C.muted, fontStyle: 'italic', textAlign: 'center', fontSize: 14, lineHeight: 21 },
  btn: { borderRadius: 18, paddingVertical: 15, alignItems: 'center' },
  btnGhost: { backgroundColor: 'rgba(255,255,255,0.14)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)' },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '800' },
  link: { alignItems: 'center', paddingVertical: 8 },
  linkText: { color: C.muted, fontSize: 14, fontWeight: '700' },
  wrongRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.08)' },
  wrongQ: { color: '#fff', fontSize: 15, fontWeight: '700', flex: 1 },
  wrongA: { fontSize: 15, fontWeight: '700', flex: 1, textAlign: 'right' },
  perfect: { color: C.success, textAlign: 'center', fontSize: 18, fontWeight: '800', marginVertical: 14 },
});
