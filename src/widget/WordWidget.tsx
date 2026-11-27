import React from 'react';
import { FlexWidget, TextWidget } from 'react-native-android-widget';
import { Settings } from '../storage';
import { Word } from '../words';
import { LANG_COLORS, themeOf } from '../theme';

type Hex = `#${string}`;
const SHADOW = { textShadowColor: '#000000AA' as Hex, textShadowRadius: 8, textShadowOffset: { width: 0, height: 2 } };

// Boş (şeffaf) arka plan: kelime doğrudan ekranda, büyük ve dil rengiyle görünür.
export function WordWidget({ word, settings }: { word: Word | null; settings: Settings }) {
  const t = themeOf(settings.theme);
  const [main, ...rest] = settings.langs;
  const bg =
    settings.widgetBg === 'color'
      ? { backgroundGradient: { from: t.g1 as Hex, to: t.g2 as Hex, orientation: 'TL_BR' as const }, borderRadius: 28 }
      : {};

  return (
    <FlexWidget
      clickAction="OPEN_APP"
      style={{
        height: 'match_parent',
        width: 'match_parent',
        padding: 12,
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        ...bg,
      }}
    >
      {word ? (
        <>
          <TextWidget
            text={word[main]}
            maxLines={2}
            style={{
              fontSize: 40,
              fontWeight: 'bold',
              textAlign: 'center',
              color: LANG_COLORS[main] as Hex,
              ...SHADOW,
            }}
          />
          {rest.map((l) => (
            <TextWidget
              key={l}
              text={word[l]}
              maxLines={1}
              style={{
                fontSize: 26,
                fontWeight: 'bold',
                textAlign: 'center',
                color: LANG_COLORS[l] as Hex,
                ...SHADOW,
              }}
            />
          ))}
        </>
      ) : (
        <TextWidget text="Uygulamayı açıp ayarları yapın" style={{ fontSize: 14, color: '#FFFFFF', ...SHADOW }} />
      )}
    </FlexWidget>
  );
}
