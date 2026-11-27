import React from 'react';
import { FlexWidget, TextWidget } from 'react-native-android-widget';
import { Settings } from '../storage';
import { Word } from '../words';
import { MAIN_SIZE, REST_SIZE, bgSpec, langColor } from '../appearance';

type Hex = `#${string}`;

// Tüm görünüm (boyut, renk, arka plan, hizalama) uygulamadaki ayarlardan gelir.
export function WordWidget({ word, settings }: { word: Word | null; settings: Settings }) {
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
      {word ? (
        <>
          <TextWidget
            text={word[main]}
            maxLines={2}
            style={{
              fontSize: Math.round(MAIN_SIZE * k),
              fontWeight: 'bold',
              textAlign: align,
              color: langColor(settings, main) as Hex,
              ...shadow,
            }}
          />
          {rest.map((l) => (
            <TextWidget
              key={l}
              text={word[l]}
              maxLines={1}
              style={{
                fontSize: Math.round(REST_SIZE * k),
                fontWeight: 'bold',
                textAlign: align,
                color: langColor(settings, l) as Hex,
                ...shadow,
              }}
            />
          ))}
        </>
      ) : (
        <TextWidget text="Uygulamayı açıp ayarları yapın" style={{ fontSize: 14, color: '#FFFFFF', ...shadow }} />
      )}
    </FlexWidget>
  );
}
