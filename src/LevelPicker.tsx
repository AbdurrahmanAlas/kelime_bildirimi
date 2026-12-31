import React, { useMemo, useRef } from 'react';
import { Alert, Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LEVEL_GROUPS, LEVEL_LABEL, LEVEL_SHORT, Level, WORDS, inLevel } from './words';
import { C } from './theme';
import { allowedLevels, freeCount, isFreeLevel } from './entitlement';
import { L, lz } from './i18n';

const SUB: Record<string, string> = lz({
  A1: 'Başlangıç', A2: 'Temel', B1: 'Orta', B2: 'İleri', C1: 'Üst düzey', C2: 'Uzman',
  YDS: 'Sınav hazırlığı', CIKMIS: 'YDS çıkmış', IELTS: 'Sınav hazırlığı', YOKDIL: 'Akademik', TOEFL: 'Üniversite', TOEIC: 'İş hayatı', GOETHE: 'Goethe · TestDaF · telc', DAILY: 'Günlük konuşma',
});

/** Tek bir seviye kartı: kod, ad, kelime sayısı (kısmen ücretsizse ilerleme çubuğu) ve durum simgesi. */
function LevelCard({ lv, total, free, selected, locked, accent, onPress }: {
  lv: Level; total: number; free: number; selected: boolean; locked: boolean; accent: string; onPress: () => void;
}) {
  const sc = useRef(new Animated.Value(1)).current;
  const to = (v: number) => Animated.spring(sc, { toValue: v, friction: 6, tension: 220, useNativeDriver: true }).start();
  const partial = !locked && free < total;
  return (
    <Pressable onPress={onPress} onPressIn={() => to(0.96)} onPressOut={() => to(1)} style={{ flex: 1 }}>
      <Animated.View
        style={[
          s.card,
          selected && { borderColor: accent, backgroundColor: `${accent}26`, shadowColor: accent, shadowOpacity: 0.45, shadowRadius: 12, elevation: 5 },
          locked && s.locked,
          { transform: [{ scale: sc }] },
        ]}
      >
        <View style={s.top}>
          <Text style={[s.code, selected && { color: '#fff' }]}>{lv === 'DAILY' ? '💬' : LEVEL_SHORT[lv]}</Text>
          {locked ? (
            <Ionicons name="lock-closed" size={16} color="rgba(255,255,255,0.55)" />
          ) : selected ? (
            <Ionicons name="checkmark-circle" size={20} color={accent} />
          ) : (
            <Ionicons name="ellipse-outline" size={18} color="rgba(255,255,255,0.35)" />
          )}
        </View>
        <Text style={s.name} numberOfLines={1}>{SUB[lv]}</Text>
        <Text style={s.count}>
          {partial ? L('{0} / {1} kelime', free, total) : `${total} ${lv === 'DAILY' ? L('cümle') : 'kelime'}`}
        </Text>
        {partial ? (
          <View style={s.bar}><View style={[s.fill, { width: `${Math.max(4, (free / total) * 100)}%`, backgroundColor: accent }]} /></View>
        ) : locked ? (
          <Text style={s.pro}>PRO</Text>
        ) : (
          <View style={s.bar}><View style={[s.fill, { width: '100%', backgroundColor: accent }]} /></View>
        )}
      </Animated.View>
    </Pressable>
  );
}

/**
 * Seviye seçici: her seviye bir kart; iki sütunlu düzgün ızgara. Ücretsiz pakette bazı seviyeler kısmen,
 * diğerleri tamamen kilitlidir (dokununca Pro teklifi çıkar). Günlük konuşma kendi başına bir moddur.
 */
export function LevelPicker({ levels, pro, accent, onChange, onBuy }: {
  levels: Level[]; pro: boolean; accent: string; onChange: (l: Level[]) => void; onBuy: () => void;
}) {
  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const w of WORDS) c[w.level] = (c[w.level] ?? 0) + 1;
    c.CIKMIS = WORDS.filter((w) => inLevel(w, 'CIKMIS')).length;
    return c;
  }, []);
  const active = allowedLevels(levels, pro);
  const total = WORDS.length;

  const press = (lv: Level) => {
    if (!pro && !isFreeLevel(lv)) {
      Alert.alert(
        L('Pro ile açılır'),
        L('{0} ({1} {2}) Kelime Pro ile açılır. Pro ile toplam {3} kelime ve cümlenin tamamı açılır, reklamlar kalkar. Tek seferlik ödeme.', LEVEL_LABEL[lv], counts[lv] ?? 0, lv === 'DAILY' ? L('cümle') : 'kelime', total),
        [{ text: L('Vazgeç'), style: 'cancel' }, { text: L('Pro\'yu gör'), onPress: onBuy }],
      );
      return;
    }
    // Günlük konuşma kendi başına bir moddur: seçilince sadece o gelir, bir seviyeye dokununca kelimelere dönülür.
    if (lv === 'DAILY') return onChange(['DAILY']);
    const base = active.includes('DAILY') ? [] : active;
    const has = base.includes(lv);
    if (has && base.length === 1) return;
    onChange(has ? base.filter((x) => x !== lv) : [...base, lv]);
  };

  return (
    <View>
      {LEVEL_GROUPS.map((g, i) => (
        <View key={g.title} style={i > 0 ? s.group : undefined}>
          <Text style={s.title}>{g.title}</Text>
          <View style={s.grid}>
            {g.levels.map((lv) => {
              const locked = !pro && !isFreeLevel(lv);
              return (
                <View key={lv} style={s.cell}>
                  <LevelCard
                    lv={lv}
                    total={counts[lv] ?? 0}
                    free={pro ? counts[lv] ?? 0 : freeCount(lv)}
                    selected={!locked && active.includes(lv)}
                    locked={locked}
                    accent={accent}
                    onPress={() => press(lv)}
                  />
                </View>
              );
            })}
          </View>
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  group: { marginTop: 18 },
  title: { color: C.muted, fontSize: 12, fontWeight: '700', letterSpacing: 0.6, marginBottom: 10, textTransform: 'uppercase' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cell: { width: '48%' },
  card: { borderRadius: 18, padding: 14, backgroundColor: 'rgba(255,255,255,0.07)', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.14)', minHeight: 104 },
  locked: { opacity: 0.62 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  code: { color: 'rgba(255,255,255,0.92)', fontSize: 22, fontWeight: '900', letterSpacing: -0.3 },
  name: { color: C.text, fontSize: 13, fontWeight: '700', marginTop: 2 },
  count: { color: C.muted, fontSize: 12, marginTop: 2 },
  bar: { height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.14)', marginTop: 10, overflow: 'hidden' },
  fill: { height: 5, borderRadius: 3 },
  pro: { color: '#FFD60A', fontSize: 11, fontWeight: '900', letterSpacing: 1.2, marginTop: 10 },
});
