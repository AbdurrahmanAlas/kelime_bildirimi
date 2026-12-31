import React from 'react';
import { FlexWidget, OverlapWidget, TextWidget } from 'react-native-android-widget';
import { Settings } from '../storage';
import { Example, Word, emojiPrefix, exampleLangs, tx, txs } from '../words';
import { ROW_MIN_FIT, ARROW_DP, MAIN_SIZE, REST_SIZE, ROW_MAIN_SIZE, ROW_REST_SIZE, bgSpec, fitScale, langColor, textRoom } from '../appearance';
import { exampleSize, isPhrase, phraseLines, planLayout } from '../layoutPlan';
import { L } from '../i18n';

type Hex = `#${string}`;
const LINE_COLOR = '#FFFFFF55' as Hex;

function Arrow({ label, action }: { label: string; action: 'PREV' | 'NEXT' }) {
  return (
    <FlexWidget
      clickAction={action}
      style={{
        width: ARROW_DP,
        height: ARROW_DP,
        borderRadius: ARROW_DP / 2,
        backgroundColor: '#FFFFFF2E',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <TextWidget text={label} style={{ fontSize: 22, fontWeight: 'bold', color: '#FFFFFF' }} />
    </FlexWidget>
  );
}

// Üstte: kelimeler yan yana (dikey çizgiyle ayrılmış). Altında: yatay çizgi ve örnek cümleler (alt alta).
// Eski kelimeler küçük ve soluk görünür; yer kalmazsa gizlenir. Okla ileri/geri gidilir.
export function WordWidget({ words, settings, widthDp = 300, heightDp = 150 }: {
  words: Word[]; settings: Settings; widthDp?: number; heightDp?: number;
}) {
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
  const room = textRoom(widthDp, settings.showArrows);
  const lines = settings.showLines;
  const items = planLayout(words, settings, room, heightDp);

  const renderWord = (word: Word, i: number) => {
    const newest = i === 0;
    const scale = newest ? 1 : 0.6;
    const fade = newest ? '' : i === 1 ? 'CC' : '99';
    const color = (l: string) => `${langColor(settings, l as any)}${fade}` as Hex;

    const sep = lines ? 1 : 0;
    const gap = (14 + sep) * Math.max(0, langs.length - 1);
    const fit = fitScale(
      langs.map((l, idx) => ({ text: (idx === 0 ? emojiPrefix(word, settings.showEmoji) : '') + txs(word, l), size: (idx === 0 ? ROW_MAIN_SIZE : ROW_REST_SIZE) * scale })),
      k, room, gap,
    );
    // Satırda yazılar çok küçülecekse (uzun kelime) bu kelimeyi alt alta yaz: daha büyük ve okunaklı kalır.
    if (row && fit >= ROW_MIN_FIT) {
      const h = Math.round(ROW_MAIN_SIZE * k * scale * fit * 1.1);
      return (
        <FlexWidget
          key={word.en}
          style={{ flexDirection: 'row', alignItems: 'center', justifyContent: justify, flexGap: 14, marginTop: newest ? 0 : 6 }}
        >
          {langs.flatMap((l, idx) => {
            const text = (
              <TextWidget
                key={l}
                text={(idx === 0 ? emojiPrefix(word, settings.showEmoji) : '') + txs(word, l)}
                maxLines={1}
                truncate="END"
                style={{
                  fontSize: Math.round((idx === 0 ? ROW_MAIN_SIZE : ROW_REST_SIZE) * k * scale * fit),
                  fontWeight: 'bold',
                  color: color(l),
                  ...shadow,
                }}
              />
            );
            return lines && idx > 0
              ? [<FlexWidget key={`${l}-line`} style={{ width: 1, height: h, backgroundColor: LINE_COLOR }} />, text]
              : [text];
          })}
        </FlexWidget>
      );
    }
    const colFit = (l: string, size: number) => fitScale([{ text: (l === main ? emojiPrefix(word, settings.showEmoji) : '') + txs(word, l as any), size: size * scale }], k, room);
    return (
      <FlexWidget
        key={word.en}
        style={{ flexDirection: 'column', alignItems: align === 'center' ? 'center' : 'flex-start', marginTop: newest ? 0 : 8 }}
      >
        <TextWidget
          text={emojiPrefix(word, settings.showEmoji) + txs(word, main)}
          maxLines={newest ? 2 : 1}
          style={{ fontSize: Math.round(MAIN_SIZE * k * scale * colFit(main, MAIN_SIZE)), fontWeight: 'bold', textAlign: align, color: color(main), ...shadow }}
        />
        {rest.map((l) => (
          <TextWidget
            key={l}
            text={txs(word, l)}
            maxLines={1}
            style={{ fontSize: Math.round(REST_SIZE * k * scale * colFit(l, REST_SIZE)), fontWeight: 'bold', textAlign: align, color: color(l), ...shadow }}
          />
        ))}
      </FlexWidget>
    );
  };


  // Not: Widget ağacı oluşturucu React Fragment (<>) desteklemez; düz dizi kullanılır.
  const renderExample = (ex: Example, i: number) => (
    <FlexWidget
      key={`example-${i}`}
      style={{
        width: 'match_parent',
        flexDirection: 'column',
        alignItems: align === 'center' ? 'center' : 'flex-start',
        marginTop: 6,
      }}
    >
      {lines ? <FlexWidget style={{ width: 'match_parent', height: 1, backgroundColor: LINE_COLOR, marginBottom: 6 }} /> : null}
      {exampleLangs(langs, ex).map((l) => (
        <TextWidget
          key={l}
          text={ex[l] ?? ''}
          maxLines={2}
          truncate="END"
          style={{
            fontSize: Math.round(exampleSize(ex[l] ?? '', k, room, i)),
            fontStyle: 'italic',
            textAlign: align,
            color: `${langColor(settings, l)}${i === 0 ? '' : i === 1 ? 'CC' : '99'}` as Hex,
            ...shadow,
          }}
        />
      ))}
    </FlexWidget>
  );
  // Günlük konuşma: tek cümle, seçili diller alt alta (cümle yukarıda, çevirisi aşağıda)
  const phrase = words.length > 0 && isPhrase(words[0]);
  const phraseChildren = phrase
    ? phraseLines(words[0], settings, room, heightDp).flatMap((pl, i) => [
        lines && i > 0 ? <FlexWidget key={`pl-${i}`} style={{ width: 'match_parent', height: 1, backgroundColor: LINE_COLOR, marginVertical: 5 }} /> : null,
        <TextWidget
          key={pl.lang}
          text={pl.text}
          maxLines={2}
          truncate="END"
          style={{ fontSize: pl.size, fontWeight: i === 0 ? 'bold' : 'normal', textAlign: align, color: langColor(settings, pl.lang) as Hex, marginTop: i === 0 ? 0 : 4, ...shadow }}
        />,
      ])
    : [];
  const children = phrase ? phraseChildren : items.flatMap((it, i) => [renderWord(it.word, i), it.example ? renderExample(it.example, i) : null]);

  // Dokunma bölgeleri: sol üçte bir = önceki kelime, orta ve sağ = sonraki kelime.
  return (
    <OverlapWidget style={{ height: 'match_parent', width: 'match_parent', ...bgStyle }}>
      <FlexWidget
        style={{
          height: 'match_parent',
          width: 'match_parent',
          padding: 10,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        {settings.showArrows && <Arrow label="‹" action="PREV" />}
        <FlexWidget
          style={{
            flex: 1,
            height: 'match_parent',
            paddingHorizontal: 6,
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: align === 'center' ? 'center' : 'flex-start',
          }}
        >
          {(phrase || items.length > 0) ? children : (
            <TextWidget text={L('Uygulamayı açıp ayarları yapın')} style={{ fontSize: 14, color: '#FFFFFF', ...shadow }} />
          )}
        </FlexWidget>
        {settings.showArrows && <Arrow label="›" action="NEXT" />}
      </FlexWidget>
      <FlexWidget style={{ height: 'match_parent', width: 'match_parent', flexDirection: 'row' }}>
        <FlexWidget clickAction="PREV" style={{ flex: 1, height: 'match_parent' }} />
        <FlexWidget clickAction="NEXT" style={{ flex: 2, height: 'match_parent' }} />
      </FlexWidget>
    </OverlapWidget>
  );
}
