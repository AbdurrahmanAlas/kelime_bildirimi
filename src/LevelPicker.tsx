import React, { useMemo } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { LEVEL_GROUPS, LEVEL_LABEL, Level, WORDS } from './words';
import { Chip, Row } from './ui';
import { C } from './theme';
import { allowedLevels, freeCount, isFreeLevel } from './entitlement';

/**
 * Seviye seçici. Ücretsiz pakette yalnızca A1 ve A2 açıktır; diğerleri kilitli görünür,
 * dokununca Pro teklifi çıkar.
 */
export function LevelPicker({ levels, pro, accent, onChange, onBuy }: {
  levels: Level[]; pro: boolean; accent: string; onChange: (l: Level[]) => void; onBuy: () => void;
}) {
  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const w of WORDS) c[w.level] = (c[w.level] ?? 0) + 1;
    return c;
  }, []);
  const active = allowedLevels(levels, pro);
  const total = WORDS.length;

  const press = (lv: Level) => {
    if (!pro && !isFreeLevel(lv)) {
      Alert.alert(
        'Pro ile açılır',
        `${LEVEL_LABEL[lv]} (${counts[lv] ?? 0} ${lv === 'DAILY' ? 'cümle' : 'kelime'}) Kelime Pro ile açılır. Pro ile toplam ${total} kelime ve cümlenin tamamı açılır, reklamlar kalkar. Tek seferlik ödeme.`,
        [{ text: 'Vazgeç', style: 'cancel' }, { text: 'Pro\'yu gör', onPress: onBuy }],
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
          <Row>
            {g.levels.map((lv) => {
              const locked = !pro && !isFreeLevel(lv);
              return (
                <Chip key={lv} accent={accent} label={`${locked ? '🔒 ' : ''}${lv === 'DAILY' ? '💬 ' : ''}${LEVEL_LABEL[lv]} · ${!pro && !locked && freeCount(lv) < (counts[lv] ?? 0) ? `${freeCount(lv)}/${counts[lv]}` : (counts[lv] ?? 0)}`} on={!locked && active.includes(lv)} onPress={() => press(lv)} />
              );
            })}
          </Row>
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  group: { marginTop: 16 },
  title: { color: C.muted, fontSize: 12, fontWeight: '700', letterSpacing: 0.5, marginBottom: 8 },
});
