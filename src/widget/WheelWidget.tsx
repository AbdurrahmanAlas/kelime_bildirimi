import React from 'react';
import { FlexWidget, SvgWidget, TextWidget } from 'react-native-android-widget';
import { alphabetFor } from '../wheel';
import { MiniState } from './miniWheel';
import { L } from '../i18n';

type Hex = `#${string}`;
const OK = '#34D399' as Hex, BAD = '#F87171' as Hex;
const DARK = '#14142E' as Hex; // soru ve şık zemini: her arka planda okunur

/** Harf çemberi (SVG): cevaplanan harfler yeşil/kırmızı, sıradaki turuncu; ortada harf ve seri. */
export function wheelSvg(state: MiniState): string {
  const q = state.q;
  const letters = Array.from(alphabetFor(q?.find ?? 'en'));
  const n = letters.length;
  const R = 88;
  const r = Math.min(12, (Math.PI * R) / n - 0.2);
  const dots = letters.map((L, i) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
    const x = +(100 + R * Math.cos(a)).toFixed(1), y = +(100 + R * Math.sin(a)).toFixed(1);
    const cur = q?.letter === L;
    const mark = state.marks[L];
    const fill = mark === 'ok' ? '#34D399' : mark === 'bad' ? '#F87171' : cur ? '#FBBF24' : '#2A2A55';
    const rr = cur ? r * 1.3 : r;
    const ink = mark || cur ? '#0B1020' : '#FFFFFF';
    return `<circle cx="${x}" cy="${y}" r="${rr.toFixed(1)}" fill="${fill}" stroke="${cur ? '#FFFFFF' : '#FFFFFF55'}" stroke-width="${cur ? 2 : 1}"/>`
      + `<text x="${x}" y="${(y + rr * 0.45).toFixed(1)}" font-size="${(rr * 1.3).toFixed(1)}" font-weight="bold" text-anchor="middle" fill="${ink}">${L}</text>`;
  }).join('');
  const center = `<circle cx="100" cy="100" r="66" fill="#1C1C40" stroke="#FFFFFF" stroke-opacity="0.35" stroke-width="3"/>`
    + (q?.emoji
      ? `<text x="100" y="118" font-size="64" text-anchor="middle">${q.emoji}</text>`
      : `<text x="100" y="112" font-size="58" font-weight="bold" text-anchor="middle" fill="#FFFFFF">${q?.letter ?? '?'}</text>`)
    + L('<text x="100" y="146" font-size="20" font-weight="bold" text-anchor="middle" fill="#FDBA74">seri {0}</text>', state.streak);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 208 208">${center}${dots}</svg>`;
}

/** Mini çark: solda harf çarkı, sağda soru ve 3 şık. Şıka dokununca yeşil/kırmızı, "Sonraki" ile devam. */
export function WheelWidget({ state, widthDp = 320, heightDp = 150 }: { state: MiniState; widthDp?: number; heightDp?: number }) {
  const q = state.q;
  const size = Math.floor(Math.max(100, Math.min(heightDp - 6, widthDp * 0.52)));
  const promptSize = !q ? 15 : q.prompt.length > 24 ? 12 : q.prompt.length > 16 ? 13 : q.prompt.length > 11 ? 15 : 18;
  const optSize = (o: string) => (o.length > 22 ? 11 : o.length > 16 ? 12 : o.length > 12 ? 14 : 15);
  return (
    <FlexWidget
      style={{ width: 'match_parent', height: 'match_parent', borderRadius: 24, padding: 3, paddingRight: 6, flexDirection: 'row', alignItems: 'center', backgroundGradient: { from: '#F97316' as Hex, to: '#EC4899' as Hex, orientation: 'TL_BR' } }}
    >
      <SvgWidget svg={wheelSvg(state)} style={{ width: size, height: size }} />
      {q ? (
        <FlexWidget style={{ flex: 1, height: 'match_parent', marginLeft: 4, paddingVertical: 3, flexDirection: 'column' }}>
          <FlexWidget style={{ width: 'match_parent', flex: 2, flexDirection: 'row', alignItems: 'center', backgroundColor: DARK, borderRadius: 12, paddingHorizontal: 4 }}>
            <FlexWidget style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
              <TextWidget text={q.prompt} maxLines={2} truncate="END" allowFontScaling={false} style={{ fontSize: promptSize, fontWeight: 'bold', color: '#FFFFFF', textAlign: 'center' }} />
            </FlexWidget>
            {state.picked !== null ? (
              <FlexWidget clickAction="NEXT" style={{ width: 34, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF' as Hex }}>
                <TextWidget allowFontScaling={false} text="▶" style={{ fontSize: 14, fontWeight: 'bold', color: '#C2410C' }} />
              </FlexWidget>
            ) : null}
          </FlexWidget>
          {q.options.map((o, i) => {
            const picked = state.picked;
            const right = picked !== null && i === q.answer;
            const wrong = picked === i && i !== q.answer;
            return (
              <FlexWidget
                key={i}
                clickAction={picked === null ? `OPT${i}` : 'NEXT'}
                style={{ width: 'match_parent', flex: 1.1, marginTop: 3, borderRadius: 11, paddingHorizontal: 3, alignItems: 'center', justifyContent: 'center', backgroundColor: right ? OK : wrong ? BAD : DARK }}
              >
                <TextWidget text={`${right ? '✓ ' : wrong ? '✕ ' : ''}${o}`} maxLines={1} truncate="END" allowFontScaling={false} style={{ fontSize: optSize(o), fontWeight: 'bold', color: right || wrong ? '#0B1020' : '#FFFFFF' }} />
              </FlexWidget>
            );
          })}
        </FlexWidget>
      ) : (
        <FlexWidget clickAction="NEXT" style={{ flex: 1, height: 'match_parent', alignItems: 'center', justifyContent: 'center' }}>
          <TextWidget text={L('Başlamak için dokun ▶')} style={{ fontSize: 15, fontWeight: 'bold', color: '#FFFFFF', textAlign: 'center' }} />
        </FlexWidget>
      )}
    </FlexWidget>
  );
}
