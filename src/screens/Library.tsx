import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { LANGS, LEVEL_SHORT, WORDS, exampleFor, exampleLangs, hasAll, tx, emojiPrefix, inLevels } from '../words';
import { C } from '../theme';
import { langColor } from '../appearance';
import { Card, ScreenHeader, Segmented, SpeakButton } from '../ui';
import { speakAll } from '../speech';
import { Pressable } from 'react-native';
import { ScreenProps } from './types';
import { AdBanner } from '../ads';
import { allowedLevels, freeTotal, isFreeWord } from '../entitlement';
import { L } from '../i18n';

export function Library({ st, t, pro, onBuy }: ScreenProps) {
  const [q, setQ] = useState('');
  const [all, setAll] = useState(false); // false: seçili seviyeler, true: tüm kelimeler
  const levels = allowedLevels(st.levels, pro);
  const pool = useMemo(
    () => WORDS.filter((w) => (all ? w.level !== 'DAILY' && (pro || isFreeWord(w)) : inLevels(w, levels) && (pro || isFreeWord(w))) && hasAll(w, st.langs)),
    [levels.join(), st.langs, all, pro],
  );
  const lockedCount = useMemo(
    () => (pro ? 0 : WORDS.filter((w) => !isFreeWord(w) && hasAll(w, st.langs)).length),
    [pro, st.langs],
  );
  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = needle
      ? pool.filter((w) => LANGS.some((lg) => tx(w, lg.code).toLowerCase().includes(needle)))
      : pool;
    return list.slice(0, 150);
  }, [pool, q]);

  return (
    <>
      <ScreenHeader emoji="📚" title={L('Kelimeler')} subtitle={L('{0} kelime · {1}', pool.length, all ? L('tüm seviyeler') : L('seçili seviyeler: ') + levels.map((x) => LEVEL_SHORT[x]).join(', '))} />
      <View style={{ marginBottom: 12 }}>
        <Segmented accent={t.accent} value={all ? 'all' : 'sel'} onChange={(v) => setAll(v === 'all')}
          options={[{ id: 'sel', label: L('Seçili seviyeler') }, { id: 'all', label: L('Tüm kelimeler') }]} />
      </View>
      <TextInput
        value={q}
        onChangeText={setQ}
        placeholder={L('Kelime ara (herhangi bir dilde)')}
        placeholderTextColor="rgba(255,255,255,0.4)"
        style={s.input}
      />
      {lockedCount > 0 && (
        <Pressable onPress={onBuy} style={s.upsell}>
          <Text style={s.upsellTitle}>{L('🔒 {0} kelime ve cümle daha seni bekliyor', lockedCount)}</Text>
          <Text style={s.upsellText}>{L('A1 ve A2\'nin devamı, B1, B2, C1, C2, sınav paketleri (YDS, IELTS, YÖKDİL, TOEFL, TOEIC, Almanca) ve günlük konuşma Pro ile açılır. Reklamlar da kalkar.')}</Text>
        </Pressable>
      )}
      <AdBanner pro={pro} />
      {shown.map((w, i) => (
        <React.Fragment key={w.en + i}>
          <Card>
            {st.langs.map((l, idx) => (
              <Text key={l} style={[idx === 0 ? s.main : s.rest, { color: langColor(st, l) }]}>{idx === 0 ? emojiPrefix(w, st.showEmoji) : ''}{tx(w, l)}</Text>
            ))}
            {st.showExamples && exampleFor(w) ? (
              <View style={s.examples}>
                {exampleLangs(st.langs, exampleFor(w)!).map((l) => (
                  <Text key={l} style={[s.example, { color: langColor(st, l) }]}>{exampleFor(w)![l]}</Text>
                ))}
              </View>
            ) : null}
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 }}>
              <Text style={[s.level, { marginTop: 0 }]}>{LEVEL_SHORT[w.level]}</Text>
              <SpeakButton size={32} onPress={() => speakAll(st.langs.map((l) => ({ text: tx(w, l), lang: l })))} />
            </View>
          </Card>
          {(i + 1) % 25 === 0 && <AdBanner pro={pro} />}
        </React.Fragment>
      ))}
      {shown.length === 0 && <Text style={s.empty}>{L('Sonuç bulunamadı.')}</Text>}
      {pool.length > shown.length && !q && (
        <Text style={s.empty}>{L('İlk 150 kelime gösteriliyor. Aramak için yukarıdaki kutuyu kullan.')}</Text>
      )}
    </>
  );
}

const s = StyleSheet.create({
  title: { color: C.text, fontSize: 30, fontWeight: '800', marginTop: 12 },
  sub: { color: C.muted, fontSize: 14, marginTop: 6, marginBottom: 14 },
  input: { backgroundColor: C.card, borderWidth: 1, borderColor: C.cardBorder, borderRadius: 16, color: '#fff', paddingHorizontal: 16, paddingVertical: 12, fontSize: 16, marginBottom: 14 },
  main: { fontSize: 22, fontWeight: '800' },
  rest: { fontSize: 17, fontWeight: '700', marginTop: 2 },
  examples: { borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.14)', marginTop: 10, paddingTop: 8, gap: 2 },
  example: { fontStyle: 'italic', fontSize: 14, lineHeight: 20 },
  level: { color: C.muted, fontSize: 11, marginTop: 8, letterSpacing: 1 },
  upsell: { backgroundColor: 'rgba(255,255,255,0.1)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)', borderRadius: 16, padding: 14, marginBottom: 14 },
  upsellTitle: { color: C.text, fontSize: 15, fontWeight: '800' },
  upsellText: { color: C.muted, fontSize: 13, marginTop: 4 },
  empty: { color: C.muted, textAlign: 'center', marginVertical: 16 },
});
