import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Settings } from './storage';
import { Word, tx } from './words';
import { MAIN_SIZE, REST_SIZE, bgSpec, langColor } from './appearance';

/** Widget'ın telefonda nasıl görüneceğini, sahte bir duvar kâğıdı üstünde gösterir. */
export function WidgetPreview({ st, words }: { st: Settings; words: Word[] }) {
  const [main, ...rest] = st.langs;
  const bg = bgSpec(st);
  const k = st.fontScale;
  const shadow = st.shadow
    ? { textShadowColor: 'rgba(0,0,0,0.65)', textShadowRadius: 8, textShadowOffset: { width: 0, height: 2 } }
    : {};
  const alignItems = st.align === 'center' ? 'center' : 'flex-start';

  const content = words.map((word, i) => {
    const scale = i === 0 ? 1 : 0.55;
    const fade = i === 0 ? '' : i === 1 ? 'CC' : '99';
    return (
      <View key={word.en} style={{ alignItems, marginTop: i === 0 ? 0 : 8 }}>
        <Text numberOfLines={2} style={[p.text, shadow, { fontSize: MAIN_SIZE * k * scale, color: `${langColor(st, main)}${fade}`, textAlign: st.align }]}>
          {tx(word, main)}
        </Text>
        {rest.map((l) => (
          <Text key={l} numberOfLines={1} style={[p.text, shadow, { fontSize: REST_SIZE * k * scale, color: `${langColor(st, l)}${fade}`, textAlign: st.align }]}>
            {tx(word, l)}
          </Text>
        ))}
      </View>
    );
  });

  const boxStyle = [p.box, { alignItems } as const];

  return (
    <LinearGradient colors={['#4B5B8C', '#2B2F55', '#7A4A66']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={p.wall}>
      {bg.kind === 'gradient' ? (
        <LinearGradient colors={[bg.from, bg.to]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={boxStyle}>
          {content}
        </LinearGradient>
      ) : (
        <View style={[boxStyle, bg.kind === 'flat' && { backgroundColor: bg.color }]}>{content}</View>
      )}
    </LinearGradient>
  );
}

const p = StyleSheet.create({
  wall: { borderRadius: 24, padding: 16, minHeight: 190, justifyContent: 'center', marginBottom: 14 },
  box: { borderRadius: 28, padding: 14, justifyContent: 'center' },
  text: { fontWeight: '800' },
});
