import React from 'react';
import { FlexWidget, TextWidget } from 'react-native-android-widget';
import { MiniState } from './miniWheel';

type Hex = `#${string}`;
const OK = '#34D399' as Hex, BAD = '#F87171' as Hex;

/** Mini çark: harf, soru, 3 şık. Şıka dokununca yeşil/kırmızı, "Sonraki" ile yeni soru. */
export function WheelWidget({ state, widthDp = 300, heightDp = 180 }: { state: MiniState; widthDp?: number; heightDp?: number }) {
  const q = state.q;
  const compact = heightDp < 150;
  const optH = compact ? 28 : 34;
  const promptSize = !q ? 16 : q.prompt.length > 22 ? 17 : q.prompt.length > 14 ? 20 : 24;
  return (
    <FlexWidget
      style={{ width: 'match_parent', height: 'match_parent', borderRadius: 28, padding: 12, flexDirection: 'column', backgroundGradient: { from: '#F97316' as Hex, to: '#EC4899' as Hex, orientation: 'TL_BR' } }}
    >
      <FlexWidget style={{ width: 'match_parent', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <FlexWidget style={{ backgroundColor: '#00000040' as Hex, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 3 }}>
          <TextWidget text={q ? `${q.letter} HARFİ` : '🎡 Mini Çark'} style={{ fontSize: 12, fontWeight: 'bold', color: '#FFFFFF' }} />
        </FlexWidget>
        {state.picked !== null ? (
          <FlexWidget clickAction="NEXT" style={{ backgroundColor: '#FFFFFF' as Hex, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 4 }}>
            <TextWidget text="Sonraki ▶" style={{ fontSize: 13, fontWeight: 'bold', color: '#C2410C' }} />
          </FlexWidget>
        ) : (
          <TextWidget text={`🔥 ${state.streak}`} style={{ fontSize: 14, fontWeight: 'bold', color: '#FFFFFF' }} />
        )}
      </FlexWidget>
      {q ? (
        <>
          <FlexWidget style={{ width: 'match_parent', alignItems: 'center', justifyContent: 'center', flex: 1 }}>
            <TextWidget text={q.prompt} maxLines={2} style={{ fontSize: promptSize, fontWeight: 'bold', color: '#FFFFFF', textAlign: 'center' }} />
          </FlexWidget>
          {q.options.map((o, i) => {
            const picked = state.picked;
            const right = picked !== null && i === q.answer;
            const wrong = picked === i && i !== q.answer;
            return (
              <FlexWidget
                key={i}
                clickAction={picked === null ? `OPT${i}` : 'NEXT'}
                style={{ width: 'match_parent', height: optH, marginTop: 5, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: (right ? OK : wrong ? BAD : '#FFFFFF33') as Hex }}
              >
                <TextWidget text={`${right ? '✓ ' : wrong ? '✕ ' : ''}${o}`} maxLines={1} style={{ fontSize: 15, fontWeight: 'bold', color: right || wrong ? '#0B1020' : '#FFFFFF' }} />
              </FlexWidget>
            );
          })}
        </>
      ) : (
        <FlexWidget clickAction="NEXT" style={{ width: 'match_parent', flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <TextWidget text="Başlamak için dokun ▶" style={{ fontSize: 16, fontWeight: 'bold', color: '#FFFFFF' }} />
        </FlexWidget>
      )}
    </FlexWidget>
  );
}
