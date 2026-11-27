import React from 'react';
import { FlexWidget, TextWidget } from 'react-native-android-widget';
import { Settings } from '../storage';
import { LANGS, Word } from '../words';

export function WordWidget({ word, settings }: { word: Word | null; settings: Settings }) {
  const names = Object.fromEntries(LANGS.map((l) => [l.code, l.name]));
  const [main, ...rest] = settings.langs;

  return (
    <FlexWidget
      clickAction="OPEN_APP"
      style={{
        height: 'match_parent',
        width: 'match_parent',
        backgroundGradient: { from: '#1A2540', to: '#0B1220', orientation: 'TL_BR' },
        borderRadius: 24,
        padding: 16,
        flexDirection: 'column',
        justifyContent: 'center',
      }}
    >
      {word ? (
        <>
          <TextWidget
            text={names[main].toUpperCase()}
            style={{ fontSize: 10, color: '#8A97B0', letterSpacing: 1 } as any}
          />
          <TextWidget
            text={word[main]}
            style={{ fontSize: 26, fontWeight: 'bold', color: '#F2F5FB' }}
            maxLines={2}
          />
          <FlexWidget style={{ height: 8, width: 'match_parent' }} />
          {rest.map((l) => (
            <TextWidget
              key={l}
              text={`${names[l]}: ${word[l]}`}
              style={{ fontSize: 14, color: '#9DB4FF' }}
              maxLines={1}
            />
          ))}
        </>
      ) : (
        <TextWidget
          text="Uygulamayı açıp ayarları yapın"
          style={{ fontSize: 14, color: '#F2F5FB' }}
        />
      )}
    </FlexWidget>
  );
}
