import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { C } from '../theme';
import { LEVELS, LEVEL_LABEL, WORDS, inLevel } from '../words';
import { Card, Chip, Row, ScreenHeader } from '../ui';
import { ScreenProps } from './types';
import { badgesFor, dayKey, levelFor, setGoal, useProgress } from '../progress';
import { L, lz } from '../i18n';

const DAY_NAMES = lz(['Pz', 'Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct']);

/** "Yolculuk": seri, XP seviyesi, günlük hedef, haftalık takvim, seviye ilerlemesi, rozetler. */
export function Journey({ t, pro, onBuy }: ScreenProps) {
  const p = useProgress();
  const lv = levelFor(p.xp);
  const goalPct = Math.min(1, p.todayXp / Math.max(1, p.goal));
  const week = Array.from({ length: 7 }, (_, k) => { const d = new Date(); d.setDate(d.getDate() - (6 - k)); return d; });
  const known = new Set(p.known);
  const badges = badgesFor(p);
  const got = badges.filter((b) => b.ok).length;
  return (
    <>
      <ScreenHeader emoji="🚀" title={L('Yolculuğum')} subtitle={L('Her gün biraz, büyük fark.')} />
      <LinearGradient colors={[t.g1, t.g2]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.hero}>
        <View style={s.heroTop}>
          <View style={{ flex: 1 }}>
            <Text style={s.lvlName}>{L('Seviye {0} · {1}', lv.level, lv.name)}</Text>
            <Text style={s.xpText}>{L('{0} XP', p.xp)}</Text>
          </View>
          <View style={s.streakBox}><Text style={s.streakNum}>🔥 {p.streak}</Text><Text style={s.streakLbl}>{L('gün seri')}</Text></View>
        </View>
        <View style={s.barBg}><View style={[s.barFill, { width: `${(lv.into / lv.need) * 100}%` }]} /></View>
        <Text style={s.barLbl}>{L('Sonraki seviyeye {0} XP', lv.need - lv.into)}</Text>
      </LinearGradient>

      <Card title={L('Günlük hedef')} icon="flag" hint={goalPct >= 1 ? L('Bugünkü hedefi tamamladın! 🎉') : L('{0} / {1} XP', p.todayXp, p.goal)}>
        <View style={s.goalBg}><View style={[s.goalFill, { backgroundColor: goalPct >= 1 ? C.success : t.accent, width: `${goalPct * 100}%` }]} /></View>
        <View style={{ marginTop: 12 }}>
          <Row cols={3}>
            {[20, 30, 50].map((g) => <Chip key={g} accent={t.accent} on={p.goal === g} onPress={() => setGoal(g)} label={g === 20 ? L('Rahat 20') : g === 30 ? L('Normal 30') : L('Hırslı 50')} />)}
          </Row>
        </View>
      </Card>

      <Card title={L('Bu hafta')} icon="calendar">
        <View style={s.week}>
          {week.map((d) => {
            const on = p.days.includes(dayKey(d));
            return (
              <View key={dayKey(d)} style={{ alignItems: 'center', gap: 6 }}>
                <View style={[s.dot, on && { backgroundColor: t.accent, borderColor: t.accent }]}>{on && <Text style={s.tick}>✓</Text>}</View>
                <Text style={s.dayName}>{DAY_NAMES[d.getDay()]}</Text>
              </View>
            );
          })}
        </View>
      </Card>

      <View style={s.stats}>
        <View style={s.stat}><Text style={s.statNum}>{p.known.length}</Text><Text style={s.statLbl}>{L('öğrenilen kelime')}</Text></View>
        <View style={s.stat}><Text style={s.statNum}>{p.quizzes}</Text><Text style={s.statLbl}>{L('quiz turu')}</Text></View>
        <View style={s.stat}><Text style={s.statNum}>{p.bestStreak}</Text><Text style={s.statLbl}>{L('en uzun seri')}</Text></View>
      </View>

      <Card title={L('Seviye ilerlemesi')} icon="stats-chart" hint={L('Öğrendiğin kelimelerin seviyelere dağılımı')}>
        <View style={{ gap: 10 }}>
          {LEVELS.filter((l) => l !== 'DAILY').map((l) => {
            const all = WORDS.filter((w) => inLevel(w, l));
            const n = all.filter((w) => known.has(w.en)).length;
            return (
              <View key={l}>
                <View style={s.lvRow}><Text style={s.lvName}>{LEVEL_LABEL[l]}</Text><Text style={s.lvCount}>{n} / {all.length}</Text></View>
                <View style={s.goalBg}><View style={[s.goalFill, { backgroundColor: t.accent, width: `${Math.max(n ? 2 : 0, (n / all.length) * 100)}%` }]} /></View>
              </View>
            );
          })}
        </View>
      </Card>

      <Card title={L('Rozetler  {0}/{1}', got, badges.length)} icon="ribbon">
        <View style={s.badges}>
          {badges.map((b) => (
            <View key={b.id} style={[s.badge, !b.ok && { opacity: 0.35 }]}>
              <Text style={s.badgeEmoji}>{b.ok ? b.emoji : '🔒'}</Text>
              <Text style={s.badgeTitle}>{b.title}</Text>
              <Text style={s.badgeText}>{b.text}</Text>
            </View>
          ))}
        </View>
      </Card>
      {!pro && (
        <Pressable onPress={onBuy} style={s.pro}><Text style={s.proText}>{L('💎 Pro ile tüm seviyeleri aç, daha hızlı ilerle')}</Text></Pressable>
      )}
    </>
  );
}

const s = StyleSheet.create({
  hero: { borderRadius: 28, padding: 20, marginBottom: 14 },
  heroTop: { flexDirection: 'row', alignItems: 'center' },
  lvlName: { color: 'rgba(255,255,255,0.9)', fontSize: 14, fontWeight: '700' },
  xpText: { color: '#fff', fontSize: 34, fontWeight: '800', marginTop: 2 },
  streakBox: { alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.25)', borderRadius: 18, paddingHorizontal: 16, paddingVertical: 10 },
  streakNum: { color: '#fff', fontSize: 24, fontWeight: '800' },
  streakLbl: { color: 'rgba(255,255,255,0.85)', fontSize: 11 },
  barBg: { height: 12, borderRadius: 6, backgroundColor: 'rgba(0,0,0,0.25)', overflow: 'hidden', marginTop: 16 },
  barFill: { height: 12, borderRadius: 6, backgroundColor: '#fff' },
  barLbl: { color: 'rgba(255,255,255,0.9)', fontSize: 12, marginTop: 6 },
  goalBg: { height: 10, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.14)', overflow: 'hidden' },
  goalFill: { height: 10, borderRadius: 5 },
  week: { flexDirection: 'row', justifyContent: 'space-between' },
  dot: { width: 36, height: 36, borderRadius: 18, borderWidth: 2, borderColor: 'rgba(255,255,255,0.25)', alignItems: 'center', justifyContent: 'center' },
  tick: { color: '#fff', fontWeight: '800' },
  dayName: { color: C.muted, fontSize: 12, fontWeight: '700' },
  stats: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  stat: { flex: 1, backgroundColor: C.card, borderRadius: 20, borderWidth: 1, borderColor: C.cardBorder, padding: 14, alignItems: 'center' },
  statNum: { color: '#fff', fontSize: 24, fontWeight: '800' },
  statLbl: { color: C.muted, fontSize: 11, marginTop: 2, textAlign: 'center' },
  lvRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  lvName: { color: '#fff', fontSize: 13, fontWeight: '700' },
  lvCount: { color: C.muted, fontSize: 12 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  badge: { width: '31%', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 16, padding: 10 },
  badgeEmoji: { fontSize: 28 },
  badgeTitle: { color: '#fff', fontSize: 12, fontWeight: '800', marginTop: 4, textAlign: 'center' },
  badgeText: { color: C.muted, fontSize: 10, textAlign: 'center', marginTop: 2 },
  pro: { backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 18, padding: 14, alignItems: 'center', marginBottom: 14 },
  proText: { color: '#fff', fontWeight: '800' },
});
