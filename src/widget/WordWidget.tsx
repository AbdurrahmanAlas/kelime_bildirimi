import React from 'react';
import { FlexWidget, TextWidget } from 'react-native-android-widget';
import { Settings } from '../storage';
import { Word, tx } from '../words';
import { MAIN_SIZE, REST_SIZE, bgSpec, langColor } from '../appearance';

type Hex = `#${string}`;

// Son N kelime: en yenisi büyük ve parlak, eskileri küçük ve soluk. Eskiler döngüyle kaybolur.
// Tüm görünüm (boyut, renk, arka plan, hizalama) uygulamadaki ayarlardan gelir.
export function WordWidget({ words, settings }: { words: Word[]; settings: Settings }) {
  const [main, ...rest] = settings.langs;
  const bg = bgSpec(settings);
  const bgStyle =
    bg.kind === 'flat'
      ? { backgroundColor: bg.color as Hex, borderRadius: 28 }
      : bg.kind === 'gradient'
      ? { backgroundGradient: { from: bg.from as Hex, to: bg.to as Hex, orientation: 'TL_BR' as const }, borderRadius: 28 }
      : {};
  const shadow = settings.shadow
    ? { textShadowColor: '#000000AA' as Hex, textShadowRadius: 8, textShadowOffset: { width: 0, height: 2 } }
    : {};
  const align = settings.align;
  const k = settings.fontScale;

  return (
    <FlexWidget
      clickAction="OPEN_APP"
      style={{
        height: 'match_parent',
        width: 'match_parent',
        padding: 14,
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: align === 'center' ? 'center' : 'flex-start',
        ...bgStyle,
      }}
    >
      {words.length > 0 ? (
        words.map((word, i) => {
          const newest = i === 0;
          const scale = newest ? 1 : 0.55;
          const fade = newest ? '' : i === 1 ? 'CC' : '99';
          return (
            <FlexWidget
              key={word.en}
              style={{
                flexDirection: 'column',
                alignItems: align === 'center' ? 'center' : 'flex-start',
                marginTop: newest ? 0 : 8,
              }}
            >
              <TextWidget
                text={tx(word, main)}
                maxLines={newest ? 2 : 1}
                style={{
                  fontSize: Math.round(MAIN_SIZE * k * scale),
                  fontWeight: 'bold',
                  textAlign: align,
                  color: `${langColor(settings, main)}${fade}` as Hex,
                  ...shadow,
                }}
              />
              {rest.map((l) => (
                <TextWidget
                  key={l}
                  text={tx(word, l)}
                  maxLines={1}
                  style={{
                    fontSize: Math.round(REST_SIZE * k * scale),
                    fontWeight: 'bold',
                    textAlign: align,
                    color: `${langColor(settings, l)}${fade}` as Hex,
                    ...shadow,
                  }}
                />
              ))}
            </FlexWidget>
          );
        })
      ) : (
        <TextWidget text="Uygulamayı açıp ayarları yapın" style={{ fontSize: 14, color: '#FFFFFF', ...shadow }} />
      )}
    </FlexWidget>
  );
}
