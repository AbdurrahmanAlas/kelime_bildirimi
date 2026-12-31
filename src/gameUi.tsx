import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { C } from './theme';
import { Chip, Pulse, Row } from './ui';
import { GRADES, PLevel, levelLabel } from './grades';
import { isFreeLevel } from './entitlement';
import { QUIZ_LEVELS } from './quiz';
import { LANGS, LEVEL_SHORT, Lang } from './words';
import { PUZZLE_LANGS } from './puzzle';
import { L } from './i18n';

// Oyun menüleri için ortak, sade ve canlı bileşenler.
export const GAME_COLORS = {
  wheel: ['#f97316', '#ec4899'] as [string, string],
  puzzle: ['#10b981', '#3b82f6'] as [string, string],
  quiz: ['#8b5cf6', '#ec4899'] as [string, string],
  match: ['#06b6d4', '#6366f1'] as [string, string],
  daily: ['#f59e0b', '#ef4444'] as [string, string],
};

/** Renkli kahraman kart: büyük emoji, başlık ve tek bir ana düğme. */
export function GameHero({ colors, emoji, title, subtitle, cta, onCta, ctaDisabled, note }: {
  colors: [string, string]; emoji: string; title: string; subtitle: string; cta: string; onCta: () => void; ctaDisabled?: boolean; note?: string;
}) {
  return (
    <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={g.hero}>
      <Text style={g.bgEmoji}>{emoji}</Text>
      <Text style={g.heroEmoji}>{emoji}</Text>
      <Text style={g.heroTitle}>{title}</Text>
      <Text style={g.heroSub}>{subtitle}</Text>
      <Pulse amount={ctaDisabled ? 0 : 0.04}>
        <Pressable disabled={ctaDisabled} onPress={onCta} style={[g.cta, ctaDisabled && { opacity: 0.5 }]}>
          <Text style={[g.ctaText, { color: colors[0] }]}>{cta}</Text>
        </Pressable>
      </Pulse>
      {note ? <Text style={g.note}>{note}</Text> : null}
    </LinearGradient>
  );
}

/** "Günün oyunu" şeridi: tek satır, sağda küçük düğme. */
export function DailyRow({ title, sub, done, onPress }: { title: string; sub: string; done: boolean; onPress: () => void }) {
  return (
    <Pressable disabled={done} onPress={onPress} style={[g.daily, done && { opacity: 0.6 }]}>
      <LinearGradient colors={GAME_COLORS.daily} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={g.dailyIcon}><Text style={{ fontSize: 22 }}>☀️</Text></LinearGradient>
      <View style={{ flex: 1 }}>
        <Text style={g.dailyTitle}>{title}</Text>
        {!done && <Text style={g.dailySub}>{sub}</Text>}
      </View>
      <Text style={[g.dailyGo, { color: done ? C.muted : '#fed7aa' }]}>{done ? L('Tamam ✓') : L('Başla ›')}</Text>
    </Pressable>
  );
}

/** Kapalı satır: başlık + seçili değer. Dokununca seçenekler açılır. Sayfayı kısa ve sakin tutar. */
export function Collapsible({ title, value, children }: { title: string; value: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={g.col}>
      <Pressable onPress={() => setOpen(!open)} style={g.colHead}>
        <Text style={g.colTitle}>{title}</Text>
        <View style={g.colValue}><Text style={g.colValueText} numberOfLines={1}>{value}</Text><Text style={g.chev}>{open ? '▴' : '▾'}</Text></View>
      </Pressable>
      {open ? <View style={g.colBody}>{children}</View> : null}
    </View>
  );
}

/** Büyük renkli seçim kutusu (oyun seçimi için). */
export function GameTile({ emoji, label, colors, on, onPress }: { emoji: string; label: string; colors: [string, string]; on: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={{ flex: 1 }}>
      {on ? (
        <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[g.tile, { borderColor: 'rgba(255,255,255,0.6)' }]}>
          <Text style={g.tileEmoji}>{emoji}</Text><Text style={g.tileLabel}>{label}</Text>
        </LinearGradient>
      ) : (
        <View style={[g.tile, { backgroundColor: 'rgba(255,255,255,0.06)', borderColor: 'rgba(255,255,255,0.16)' }]}>
          <Text style={[g.tileEmoji, { opacity: 0.6 }]}>{emoji}</Text><Text style={[g.tileLabel, { opacity: 0.6 }]}>{label}</Text>
        </View>
      )}
    </Pressable>
  );
}

const g = StyleSheet.create({
  pickLabel: { color: C.muted, fontSize: 12, fontWeight: '800', letterSpacing: 0.5, marginTop: 14, marginBottom: 8 },
  hero: { borderRadius: 30, paddingVertical: 26, paddingHorizontal: 20, alignItems: 'center', overflow: 'hidden', marginBottom: 14 },
  bgEmoji: { position: 'absolute', right: -18, top: -14, fontSize: 130, opacity: 0.14 },
  heroEmoji: { fontSize: 52 },
  heroTitle: { color: '#fff', fontSize: 28, fontWeight: '900', marginTop: 4, letterSpacing: -0.3 },
  heroSub: { color: 'rgba(255,255,255,0.92)', fontSize: 14, marginTop: 6, textAlign: 'center', lineHeight: 20 },
  cta: { backgroundColor: '#fff', borderRadius: 22, paddingHorizontal: 40, paddingVertical: 15, marginTop: 18, elevation: 6, shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 8, shadowOffset: { width: 0, height: 3 } },
  ctaText: { fontSize: 18, fontWeight: '900' },
  note: { color: 'rgba(255,255,255,0.9)', fontSize: 12, fontWeight: '700', marginTop: 12 },
  daily: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderRadius: 22, padding: 12, borderWidth: 1, borderColor: C.cardBorder, marginBottom: 14 },
  dailyIcon: { width: 46, height: 46, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  dailyTitle: { color: '#fff', fontSize: 16, fontWeight: '800' },
  dailySub: { color: C.muted, fontSize: 12, marginTop: 2 },
  dailyGo: { fontSize: 14, fontWeight: '800' },
  col: { backgroundColor: C.card, borderRadius: 20, borderWidth: 1, borderColor: C.cardBorder, marginBottom: 10, overflow: 'hidden' },
  colHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 15 },
  colTitle: { color: '#fff', fontSize: 15, fontWeight: '700' },
  colValue: { flexDirection: 'row', alignItems: 'center', gap: 8, maxWidth: '60%' },
  colValueText: { color: '#fed7aa', fontSize: 14, fontWeight: '800' },
  chev: { color: C.muted, fontSize: 14 },
  colBody: { paddingHorizontal: 14, paddingBottom: 14 },
  tile: { borderRadius: 20, paddingVertical: 16, alignItems: 'center', borderWidth: 1.5 },
  tileEmoji: { fontSize: 30 },
  tileLabel: { color: '#fff', fontSize: 13, fontWeight: '800', marginTop: 6 },
});

/** Seviye seçici: önce sınıflar (okul), altında CEFR ve sınav seviyeleri. */
export function LevelPicker({ value, onChange, pro, accent, showLocks = true }: { value: PLevel | 'ALL'; onChange: (v: PLevel | 'ALL') => void; pro: boolean; accent: string; showLocks?: boolean }) {
  const lock = (x: PLevel) => (showLocks && !pro && !isFreeLevel(x) ? '🔒 ' : '');
  return (
    <View>
      <Chip accent={accent} on={value === 'ALL'} onPress={() => onChange('ALL')} label={L('Hepsi')} />
      <Text style={g.pickLabel}>{L('🏫 Sınıf')}</Text>
      <Row cols={2}>
        {GRADES.map((x) => <Chip key={x.id} accent={accent} on={value === x.id} onPress={() => onChange(x.id)} label={`${lock(x.id)}${x.emoji} ${x.label}\n${x.sub}`} />)}
      </Row>
      <Text style={g.pickLabel}>{L('📚 Seviye ve sınav')}</Text>
      <Row cols={3}>
        {QUIZ_LEVELS.map((x) => <Chip key={x} accent={accent} on={value === x} onPress={() => onChange(x)} label={`${lock(x)}${LEVEL_SHORT[x]}`} />)}
      </Row>
    </View>
  );
}
export { levelLabel };

const langInfo = (l: Lang) => LANGS.find((x) => x.code === l);
/** Kapalı satırda görünen yön: 🇹🇷 → 🇩🇪 Deutsch */
export const pairLabel = (clue: Lang, find: Lang) => `${langInfo(clue)?.flag} → ${langInfo(find)?.flag} ${langInfo(find)?.name}`;

/** Öğrenilen dil + soru dili seçimi. */
export function LangPair({ find, clue, onFind, onClue, accent }: { find: Lang; clue: Lang; onFind: (l: Lang) => void; onClue: (l: Lang) => void; accent: string }) {
  return (
    <View>
      <Text style={[g.pickLabel, { marginTop: 0 }]}>{L('🎯 Öğrenmek istediğin dil (şıklar)')}</Text>
      <Row cols={3}>{PUZZLE_LANGS.map((l) => <Chip key={l} accent={accent} on={find === l} onPress={() => onFind(l)} label={`${langInfo(l)?.flag} ${langInfo(l)?.name}`} />)}</Row>
      <Text style={g.pickLabel}>{L('❓ Soru dili')}</Text>
      <Row cols={3}>{PUZZLE_LANGS.filter((l) => l !== find).map((l) => <Chip key={l} accent={accent} on={clue === l} onPress={() => onClue(l)} label={`${langInfo(l)?.flag} ${langInfo(l)?.name}`} />)}</Row>
    </View>
  );
}
