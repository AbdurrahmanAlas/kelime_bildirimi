import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LEVEL_GROUPS, LEVEL_LABEL, Level, WORDS } from './words';
import { Chip, Row } from './ui';
import { C } from './theme';

/** Seviye seçici: genel seviyeler, sınav hazırlığı (YDS/IELTS) ve sık kullanılanlar ayrı gruplarda. */
export function LevelPicker({ levels, accent, onToggle }: { levels: Level[]; accent: string; onToggle: (lv: Level) => void }) {
  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const w of WORDS) c[w.level] = (c[w.level] ?? 0) + 1;
    return c;
  }, []);
  return (
    <View>
      {LEVEL_GROUPS.map((g, i) => (
        <View key={g.title} style={i > 0 ? s.group : undefined}>
          <Text style={s.title}>{g.title}</Text>
          <Row>
            {g.levels.map((lv) => (
              <Chip key={lv} accent={accent} label={`${LEVEL_LABEL[lv]} · ${counts[lv] ?? 0}`} on={levels.includes(lv)} onPress={() => onToggle(lv)} />
            ))}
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
