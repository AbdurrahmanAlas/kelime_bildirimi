import React from 'react';
import { Dimensions, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Settings } from './storage';
import { Example, Word, emojiPrefix, exampleLangs, tx, txs } from './words';
import { ARROW_DP, MAIN_SIZE, REST_SIZE, ROW_MAIN_SIZE, ROW_REST_SIZE, bgSpec, fitScale, langColor, textRoom } from './appearance';
import { exampleSize, isPhrase, phraseLines, planLayout } from './layoutPlan';

const LINE = 'rgba(255,255,255,0.33)';

/** Widget'ın telefonda nasıl görüneceğini, sahte bir duvar kâğıdı üstünde gösterir (widget ile aynı hesap). */
export function WidgetPreview({ st, words }: { st: Settings; words: Word[] }) {
  const [main, ...rest] = st.langs;
  const bg = bgSpec(st);
  const k = st.fontScale;
  const row = st.layout === 'row';
  const shadow = st.shadow
    ? { textShadowColor: 'rgba(0,0,0,0.65)', textShadowRadius: 8, textShadowOffset: { width: 0, height: 2 } }
    : {};
  const alignItems = st.align === 'center' ? 'center' : 'flex-start';
  const justify = st.align === 'center' ? 'center' : 'flex-start';
  // Önizleme kutusunun yaklaşık genişliği ve tipik 3 hücrelik widget yüksekliği
  const room = textRoom(Dimensions.get('window').width - 40 - 32, st.showArrows);
  const items = planLayout(words, st, room, 230);

  const renderWord = (word: Word, i: number) => {
    const scale = i === 0 ? 1 : 0.6;
    const fade = i === 0 ? '' : i === 1 ? 'CC' : '99';
    if (row) {
      const gap = (14 + (st.showLines ? 1 : 0)) * Math.max(0, st.langs.length - 1);
      const fit = fitScale(
        st.langs.map((l, idx) => ({ text: (idx === 0 ? emojiPrefix(word, st.showEmoji) : '') + txs(word, l), size: (idx === 0 ? ROW_MAIN_SIZE : ROW_REST_SIZE) * scale })),
        k, room, gap,
      );
      const h = ROW_MAIN_SIZE * k * scale * fit * 1.1;
      return (
        <View key={word.en} style={{ flexDirection: 'row', justifyContent: justify, alignItems: 'center', gap: 14, marginTop: i === 0 ? 0 : 6 }}>
          {st.langs.map((l, idx) => (
            <React.Fragment key={l}>
              {st.showLines && idx > 0 ? <View style={{ width: 1, height: h, backgroundColor: LINE }} /> : null}
              <Text numberOfLines={1} style={[p.text, shadow, { fontSize: (idx === 0 ? ROW_MAIN_SIZE : ROW_REST_SIZE) * k * scale * fit, color: `${langColor(st, l)}${fade}` }]}>
                {(idx === 0 ? emojiPrefix(word, st.showEmoji) : '') + txs(word, l)}
              </Text>
            </React.Fragment>
          ))}
        </View>
      );
    }
    return (
      <View key={word.en} style={{ alignItems, marginTop: i === 0 ? 0 : 8 }}>
        <Text numberOfLines={2} style={[p.text, shadow, { fontSize: MAIN_SIZE * k * scale * fitScale([{ text: emojiPrefix(word, st.showEmoji) + txs(word, main), size: MAIN_SIZE * scale }], k, room), color: `${langColor(st, main)}${fade}`, textAlign: st.align }]}>
          {emojiPrefix(word, st.showEmoji) + txs(word, main)}
        </Text>
        {rest.map((l) => (
          <Text key={l} numberOfLines={1} style={[p.text, shadow, { fontSize: REST_SIZE * k * scale * fitScale([{ text: txs(word, l), size: REST_SIZE * scale }], k, room), color: `${langColor(st, l)}${fade}`, textAlign: st.align }]}>
            {txs(word, l)}
          </Text>
        ))}
      </View>
    );
  };

  const renderExample = (ex: Example, i: number) => (
    <View key={`ex-${i}`} style={{ alignSelf: 'stretch', alignItems, marginTop: 6 }}>
      {st.showLines ? <View style={{ height: 1, backgroundColor: LINE, marginBottom: 6, alignSelf: 'stretch' }} /> : null}
      {exampleLangs(st.langs, ex).map((l) => (
        <Text key={l} numberOfLines={2} style={[shadow, { fontStyle: 'italic', fontWeight: '600', fontSize: exampleSize(ex[l] ?? '', k, room, i), color: `${langColor(st, l)}${i === 0 ? '' : i === 1 ? 'CC' : '99'}`, textAlign: st.align }]}>
          {ex[l]}
        </Text>
      ))}
    </View>
  );
  const phrase = words.length > 0 && isPhrase(words[0]);
  const phraseContent = phrase
    ? phraseLines(words[0], st, room, 230).map((pl, i) => (
        <View key={pl.lang} style={{ alignSelf: 'stretch', marginTop: i === 0 ? 0 : 4 }}>
          {st.showLines && i > 0 ? <View style={{ height: 1, backgroundColor: LINE, marginBottom: 5 }} /> : null}
          <Text style={[shadow, { fontSize: pl.size, fontWeight: i === 0 ? '800' : '500', color: langColor(st, pl.lang), textAlign: st.align }]}>{pl.text}</Text>
        </View>
      ))
    : null;
  const content = phrase ? phraseContent : items.map((it, i) => (
    <React.Fragment key={it.word.en}>
      {renderWord(it.word, i)}
      {it.example ? renderExample(it.example, i) : null}
    </React.Fragment>
  ));

  const arrows = (label: string) => (
    <View style={p.arrow}><Text style={p.arrowText}>{label}</Text></View>
  );
  const inner = (
    <>
      {st.showArrows && arrows('‹')}
      <View style={[p.center, { alignItems }]}>{content}</View>
      {st.showArrows && arrows('›')}
    </>
  );

  return (
    <LinearGradient colors={['#4B5B8C', '#2B2F55', '#7A4A66']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={p.wall}>
      {bg.kind === 'gradient' ? (
        <LinearGradient colors={[bg.from, bg.to]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={p.box}>
          {inner}
        </LinearGradient>
      ) : (
        <View style={[p.box, bg.kind === 'flat' && { backgroundColor: bg.color }]}>{inner}</View>
      )}
    </LinearGradient>
  );
}

const p = StyleSheet.create({
  wall: { borderRadius: 24, padding: 16, minHeight: 230, justifyContent: 'center', marginBottom: 14 },
  box: { borderRadius: 28, padding: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  center: { flex: 1, paddingHorizontal: 6, justifyContent: 'center' },
  text: { fontWeight: '800' },
  arrow: { width: ARROW_DP, height: ARROW_DP, borderRadius: ARROW_DP / 2, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' },
  arrowText: { color: '#fff', fontSize: 22, fontWeight: '800', marginTop: -2 },
});
