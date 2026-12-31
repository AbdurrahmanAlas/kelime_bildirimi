import React, { useEffect, useState } from 'react';
import { BackHandler, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { C } from '../theme';
import { WORDS, Word, Lang, hasAll, txs } from '../words';
import { PUZZLE_LANGS } from '../puzzle';
import { clueFor } from '../storage';
import { Question, levelPool, loadQuiz, makeQuestion, updateWeak, ROUND_SIZE } from '../quiz';
import { speak } from '../speech';
import { AdBanner, afterGame, noteGameDone } from '../ads';
import { ScreenProps } from './types';
import { L } from '../i18n';

/** Zayıf listesindeki (bilinemeyen) kelimeler, en son yanlış yapılan başta. */
export async function loadMistakes(find: Lang, clue: Lang): Promise<Word[]> {
  const weak = (await loadQuiz()).weak;
  const byEn = new Map<string, Word>();
  for (const w of WORDS) if (w.level !== 'DAILY' && !byEn.has(w.en) && hasAll(w, [find, clue])) byEn.set(w.en, w);
  return weak.slice().reverse().map((k) => byEn.get(k)).filter((w): w is Word => !!w);
}

/** "Yanlışlarım": bilemediğin kelimeler tek yerde; doğru bilince listeden çıkar. Sınırsızdır. */
export function Mistakes({ st, t, pro, onBack }: ScreenProps & { onBack: () => void }) {
  const find: Lang = PUZZLE_LANGS.includes(st.langs[0]) ? st.langs[0] : 'en';
  const clue = clueFor(st, find);
  const [list, setList] = useState<Word[] | null>(null);
  const [qs, setQs] = useState<Question[]>([]);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [right, setRight] = useState(0);

  const reload = () => { void loadMistakes(find, clue).then(setList); };
  useEffect(reload, []);
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (qs.length) { setQs([]); reload(); } else onBack();
      return true;
    });
    return () => sub.remove();
  }, [qs.length, onBack]);

  const start = () => {
    if (!list?.length) return;
    const pool = levelPool('ALL', true, find, clue).pool;
    const round = list.slice(0, ROUND_SIZE).map((w) => makeQuestion(w, pool, find, clue));
    setQs(round); setI(0); setPicked(null); setRight(0);
  };
  const answer = (k: number) => {
    if (picked !== null) return;
    const q = qs[i];
    setPicked(k);
    if (k === q.answer) { setRight((n) => n + 1); void updateWeak([], [q.word.en]); }
  };
  const next = () => {
    if (i + 1 >= qs.length) void noteGameDone(pro);
    setI(i + 1); setPicked(null);
  };
  const done = () => { void afterGame(pro).then(() => { setQs([]); reload(); }); };

  const back = (label: string, onPress: () => void) => (
    <Pressable onPress={onPress} style={s.back} hitSlop={10}><Text style={s.backText}>‹  {label}</Text></Pressable>
  );

  if (!list) return null;

  if (qs.length && i >= qs.length) {
    return (
      <>
        <LinearGradient colors={[t.g1, t.g2]} style={s.hero}>
          <Text style={s.title}>{L('{0}/{1} doğru', right, qs.length)}</Text>
          <Text style={s.sub}>{right ? L('{0} kelime listeden çıktı 🎉', right) : L('Sorun değil, tekrar etmek öğretir 🌱')}</Text>
        </LinearGradient>
        <Pressable onPress={done} style={[s.btn, { backgroundColor: t.accent }]}><Text style={s.btnText}>{L('Listeye dön')}</Text></Pressable>
        <AdBanner pro={pro} />
      </>
    );
  }

  if (qs.length) {
    const q = qs[i];
    return (
      <>
        {back(L('Bırak'), () => { setQs([]); reload(); })}
        <Text style={s.count}>{i + 1} / {qs.length}</Text>
        <Pressable onPress={() => speak(q.prompt, q.from)} style={s.card}>
          <Text style={s.word}>{q.prompt}</Text>
          <Text style={s.hint}>{L('🔊 dinlemek için dokun')}</Text>
        </Pressable>
        {q.options.map((o, k) => (
          <Pressable key={k} onPress={() => answer(k)} style={[s.option, picked !== null && k === q.answer && s.ok, picked === k && k !== q.answer && s.bad]}>
            <Text style={s.optionText}>{o}</Text>
          </Pressable>
        ))}
        {picked !== null && <Pressable onPress={next} style={[s.btn, { backgroundColor: t.accent }]}><Text style={s.btnText}>{L('Devam  ▶')}</Text></Pressable>}
      </>
    );
  }

  return (
    <>
      {back(L('Geri'), onBack)}
      <LinearGradient colors={[t.g1, t.g2]} style={s.hero}>
        <Text style={s.title}>{L('🌱 Yanlışlarım')}</Text>
        <Text style={s.sub}>{list.length ? L('{0} kelime tekrar bekliyor', list.length) : L('Listen boş. Oyunlarda bilemediklerin burada toplanır.')}</Text>
      </LinearGradient>
      {!!list.length && (
        <Pressable onPress={start} style={[s.btn, { backgroundColor: t.accent }]}><Text style={s.btnText}>{L('Tekrar et  ▶')}</Text></Pressable>
      )}
      {list.slice(0, 100).map((w) => (
        <View key={w.en} style={s.row}>
          <View style={{ flex: 1 }}>
            <Text style={s.rowWord}>{txs(w, find, 30)}</Text>
            <Text style={s.rowMean}>{txs(w, clue, 40)}</Text>
          </View>
          <Pressable onPress={() => { void updateWeak([], [w.en]).then(reload); }} hitSlop={10} accessibilityLabel={L('Listeden çıkar')}><Text style={s.remove}>{L('✓ Öğrendim')}</Text></Pressable>
        </View>
      ))}
      <AdBanner pro={pro} />
    </>
  );
}

const s = StyleSheet.create({
  back: { alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: 16, paddingHorizontal: 18, paddingVertical: 10, marginBottom: 10 },
  backText: { color: '#fff', fontSize: 15, fontWeight: '800' },
  hero: { borderRadius: 22, padding: 16, alignItems: 'center', marginBottom: 12 },
  title: { color: '#fff', fontSize: 24, fontWeight: '900' },
  sub: { color: 'rgba(255,255,255,0.92)', fontSize: 13, fontWeight: '700', marginTop: 4, textAlign: 'center' },
  btn: { borderRadius: 18, paddingVertical: 15, alignItems: 'center', marginBottom: 12 },
  btnText: { color: '#fff', fontSize: 17, fontWeight: '900' },
  count: { color: C.muted, fontSize: 13, fontWeight: '800', textAlign: 'center', marginBottom: 8 },
  card: { backgroundColor: C.card, borderRadius: 24, borderWidth: 1, borderColor: C.cardBorder, padding: 28, alignItems: 'center', marginBottom: 14 },
  word: { color: '#fff', fontSize: 32, fontWeight: '900', textAlign: 'center' },
  hint: { color: C.muted, fontSize: 12, marginTop: 8 },
  option: { backgroundColor: C.card, borderRadius: 18, borderWidth: 2, borderColor: C.cardBorder, padding: 16, marginBottom: 10 },
  ok: { borderColor: '#22c55e', backgroundColor: 'rgba(34,197,94,0.25)' },
  bad: { borderColor: '#ef4444', backgroundColor: 'rgba(239,68,68,0.25)' },
  optionText: { color: '#fff', fontSize: 17, fontWeight: '800', textAlign: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.card, borderRadius: 16, borderWidth: 1, borderColor: C.cardBorder, padding: 12, marginBottom: 8 },
  rowWord: { color: '#fff', fontSize: 17, fontWeight: '800' },
  rowMean: { color: C.muted, fontSize: 13, marginTop: 2 },
  remove: { color: '#4ade80', fontSize: 13, fontWeight: '800' },
});
