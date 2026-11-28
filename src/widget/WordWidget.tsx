import React from 'react';
import { FlexWidget, TextWidget } from 'react-native-android-widget';
import { Settings } from '../storage';
import { Word, tx } from '../words';
import { MAIN_SIZE, REST_SIZE, ROW_MAIN_SIZE, ROW_REST_SIZE, bgSpec, langColor } from '../appearance';

type Hex = `#${string}`;

function Arrow({ label, action }: { label: string; action: 'PREV' | 'NEXT' }) {
  return (
    <FlexWidget
      clickAction={action}
      style={{
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: '#FFFFFF2E',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <TextWidget text={label} style={{ fontSize: 22, fontWeight: 'bold', color: '#FFFFFF' }} />
    </FlexWidget>
  );
}

// Son N kelime: en yenisi büyük ve parlak, eskileri küçük ve soluk. Okla ileri/geri gidilir.
// Tüm görünüm (boyut, renk, arka plan, yerleşim) uygulamadaki ayarlardan gelir.
export function WordWidget({ words, settings }: { words: Word[]; settings: Settings }) {
  const langs = settings.langs;
  const [main, ...rest] = langs;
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
  const row = settings.layout === 'row';
  const justify = align === 'center' ? 'center' : 'flex-start';

  const renderWord = (word: Word, i: number) => {
    const newest = i === 0;
    const scale = newest ? 1 : 0.6;
    const fade = newest ? '' : i === 1 ? 'CC' : '99';
    const color = (l: string) => `${langColor(settings, l as any)}${fade}` as Hex;

    if (row) {
      return (
        <FlexWidget
          key={word.en}
          style={{ flexDirection: 'row', alignItems: 'center', justifyContent: justify, flexGap: 14, marginTop: newest ? 0 : 6 }}
        >
          {langs.map((l, idx) => (
            <TextWidget
              key={l}
              text={tx(word, l)}
              maxLines={1}
              style={{
                fontSize: Math.round((idx === 0 ? ROW_MAIN_SIZE : ROW_REST_SIZE) * k * scale),
                fontWeight: 'bold',
                color: color(l),
                ...shadow,
              }}
            />
          ))}
        </FlexWidget>
      );
    }
    return (
      <FlexWidget
        key={word.en}
        style={{ flexDirection: 'column', alignItems: align === 'center' ? 'center' : 'flex-start', marginTop: newest ? 0 : 8 }}
      >
        <TextWidget
          text={tx(word, main)}
          maxLines={newest ? 2 : 1}
          style={{ fontSize: Math.round(MAIN_SIZE * k * scale), fontWeight: 'bold', textAlign: align, color: color(main), ...shadow }}
        />
        {rest.map((l) => (
          <TextWidget
            key={l}
            text={tx(word, l)}
            maxLines={1}
            style={{ fontSize: Math.round(REST_SIZE * k * scale), fontWeight: 'bold', textAlign: align, color: color(l), ...shadow }}
          />
        ))}
      </FlexWidget>
    );
  };

  return (
    <FlexWidget
      style={{
        height: 'match_parent',
        width: 'match_parent',
        padding: 10,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        ...bgStyle,
      }}
    >
      {settings.showArrows && <Arrow label="‹" action="PREV" />}
      <FlexWidget
        clickAction="OPEN_APP"
        style={{
          flex: 1,
          height: 'match_parent',
          paddingHorizontal: 6,
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: align === 'center' ? 'center' : 'flex-start',
        }}
      >
        {words.length > 0 ? (
          words.map(renderWord)
        ) : (
          <TextWidget text="Uygulamayı açıp ayarları yapın" style={{ fontSize: 14, color: '#FFFFFF', ...shadow }} />
        )}
      </FlexWidget>
      {settings.showArrows && <Arrow label="›" action="NEXT" />}
    </FlexWidget>
  );
}
