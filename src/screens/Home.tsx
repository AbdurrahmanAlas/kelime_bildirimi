import { allowedLevels, freeTotal } from '../entitlement';
import { openBatterySaverSettings, openBatterySettings } from '../battery';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Animated, AppState, Linking, Platform, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { addWidgetToHome, showWidgetHelp } from '../widget/pin';
import { pinnedWidgetCount } from '../../modules/keepalive';
import { AdBanner, RewardCard } from '../ads';
import { useTrialLeft } from '../trial';
import { LANGS, LEVEL_SHORT, WORDS, exampleFor, exampleLangs, tx, emojiPrefix } from '../words';
import { C } from '../theme';
import { wordAt } from '../wordPicker';
import { Card, Chip, Row, ScreenHeader } from '../ui';
import { langColor } from '../appearance';
import { ScreenProps } from './types';
import { openGame } from './Learn';
import { levelFor, useProgress } from '../progress';
import { speakAll } from '../speech';
import { SpeakButton } from '../ui';
import { L } from '../i18n';

export type Tab = 'home' | 'content' | 'look' | 'words' | 'quiz' | 'learn' | 'journey' | 'more';

/** "Bugün" ekranı: şu anki kelime + bildirim/widget anahtarları. Ayarlar İçerik ve Görünüm sekmelerinde. */
export function Home({ st, t, update, pro, onBuy, count, goTo, lowPower }: ScreenProps & { count: number; goTo: (tab: Tab) => void; lowPower: boolean }) {
  const trialLeft = useTrialLeft();
  const prog = useProgress();
  const lvl = levelFor(prog.xp);
  const goalPct = Math.min(1, prog.todayXp / Math.max(1, prog.goal));
  const realPro = pro && trialLeft === 0;
  const w = wordAt(new Date(), st);
  const names = Object.fromEntries(LANGS.map((l) => [l.code, l.name]));
  const hour = new Date().getHours();
  const greeting = hour < 5 ? L('İyi geceler') : hour < 12 ? L('Günaydın') : hour < 18 ? L('İyi günler') : L('İyi akşamlar');

  // Kelime değişince kart yumuşakça belirir
  const anim = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    anim.setValue(0);
    Animated.spring(anim, { toValue: 1, friction: 7, tension: 60, useNativeDriver: true }).start();
  }, [w?.en, anim]);

  const [hideSaver, setHideSaver] = useState(false);
  const [widgets, setWidgets] = useState(() => pinnedWidgetCount('WordWidget'));
  const loadWidgets = useCallback(() => setWidgets(pinnedWidgetCount('WordWidget')), []);
  useEffect(() => {
    loadWidgets();
    const timer = setInterval(loadWidgets, 2000); // onay, pencere kapandıktan sonra gelir
    const sub = AppState.addEventListener('change', (a) => a === 'active' && loadWidgets());
    return () => { clearInterval(timer); sub.remove(); };
  }, [loadWidgets]);
  const addWidget = () => {
    if (!widgets) return void addWidgetToHome();
    Alert.alert(L('Widget zaten eklendi ✅'), L('Ana ekranda bir tane daha olsun mu?'), [{ text: L('Vazgeç'), style: 'cancel' }, { text: L('Bir tane daha'), onPress: () => { void addWidgetToHome(); } }]);
  };

  const interval = st.intervalMin >= 60 ? L('{0} saat', st.intervalMin / 60) : L('{0} dk', st.intervalMin);
  const summary = [
    st.langs.map((l) => names[l]).join(' · '),
    allowedLevels(st.levels, pro).map((x) => LEVEL_SHORT[x]).join(', '),
    L('{0}\'de bir', interval),
    st.showExamples ? L('Kelime + cümle') : L('Sadece kelime'),
  ];

  return (
    <>
      <ScreenHeader emoji="🌞" title={greeting} subtitle={L('Bugünün kelimeleri hazır')} />


      <Animated.View style={{ opacity: anim, transform: [{ scale: anim.interpolate({ inputRange: [0, 1], outputRange: [0.95, 1] }) }] }}>
      <LinearGradient colors={['#4B5B8C', '#2B2F55', '#7A4A66']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={h.hero}>
        <View style={h.heroOrb} />
        <View style={h.heroOrb2} />
        <Animated.Text style={[h.heroEmoji, { transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }, { rotate: '-8deg' }] }]}>{st.levels.includes('DAILY') ? '💬' : '📖'}</Animated.Text>
        <View style={h.heroChip}>
          <View style={h.heroDot} />
          <Text style={h.heroLabel}>{st.enabled ? L('ŞU ANKİ KELİME') : L('ÖNİZLEME')}</Text>
        </View>
        <Text style={[h.heroMain, { color: langColor(st, st.langs[0]) }]}>{w ? emojiPrefix(w, st.showEmoji) + tx(w, st.langs[0]) : '—'}</Text>
        {st.langs.slice(1).map((l) => (
          <Text key={l} style={[h.heroLine, { color: langColor(st, l) }]}>{w ? tx(w, l) : ''}</Text>
        ))}
        {w ? <View style={h.heroSpeak}><SpeakButton size={38} onPress={() => speakAll(st.langs.map((l) => ({ text: tx(w, l), lang: l })))} /></View> : null}
        {st.showExamples && w && exampleFor(w) ? (
          <View style={h.heroExamples}>
            {exampleLangs(st.langs, exampleFor(w)!).map((l) => (
              <Text key={l} style={[h.heroExample, { color: langColor(st, l) }]}>{exampleFor(w)![l]}</Text>
            ))}
          </View>
        ) : null}
      </LinearGradient>
      </Animated.View>

      <Card icon="eye" title={L('Nasıl görünsün?')}>
        <View style={h.rowBetween}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Text style={h.rowTitle}>{L('Bildirim')}</Text>
            <Text style={h.rowHint}>{st.enabled ? count > 0 ? L('Açık · {0}\'de bir · {1}:00-{2}:00', interval, String(st.startHour).padStart(2, '0'), String(st.endHour % 24).padStart(2, '0')) : L('Açık · henüz planlanmadı') : L('Kapalı')}</Text>
          </View>
          <Switch value={st.enabled} onValueChange={(enabled) => update({ enabled })}
            trackColor={{ true: t.accent, false: 'rgba(255,255,255,0.2)' }} thumbColor="#fff" />
        </View>

        {Platform.OS === 'android' && (
          <>
            <View style={h.divider} />
            <View style={h.rowBetween}>
              <View style={{ flex: 1, paddingRight: 12 }}>
                <Text style={h.rowTitle}>{L('Widget')}</Text>
                <Text style={[h.rowHint, widgets > 0 && { color: '#4ade80', fontWeight: '800' }]}>{widgets > 0 ? L('✅ {0} widget eklendi', widgets) : L('Ana ekranda büyük kelime kartı')}</Text>
                <Text style={[h.rowHint, { color: t.accent, fontWeight: '800' }]} onPress={() => showWidgetHelp()}>{L('Ekranda görünmüyor mu? ›')}</Text>
              </View>
              <Pressable style={[h.smallBtn, { backgroundColor: widgets > 0 ? 'rgba(255,255,255,0.14)' : t.accent }]} onPress={addWidget}>
                <Text style={h.smallBtnText}>{widgets > 0 ? L('Bir tane daha') : L('Ekle')}</Text>
              </Pressable>
            </View>
            <View style={h.divider} />
            <Pressable style={h.rowBetween} onPress={() => Linking.openSettings()}>
              <View style={{ flex: 1, paddingRight: 12 }}>
                <Text style={h.rowTitle}>{L('Kilit ekranı')}</Text>
                <Text style={h.rowHint}>
                  {Number(Platform.Version) >= 36
                    ? L('Destekleniyor: kilit ekranına uzun basıp widget ekleyebilirsin. Bildirimler de görünür.')
                    : L('Kilit ekranında bildirim olarak görünür (widget için Android 16 gerekir).')}
                </Text>
              </View>
              <Text style={[h.link, { color: t.accent }]}>{L('Ayarlar ›')}</Text>
            </Pressable>
          </>
        )}
      </Card>

      <Card icon="options" title={L('Şu anki ayarların')}>
        <Row>
          {summary.map((x) => (
            <View key={x} style={h.tag}><Text style={h.tagText}>{x}</Text></View>
          ))}
        </Row>
        <View style={[h.rowBetween, { marginTop: 14, gap: 10 }]}>
          <Pressable style={[h.pill, { backgroundColor: t.accent }]} onPress={() => goTo('content')}>
            <Text style={h.pillText}>{L('İçeriği düzenle')}</Text>
          </Pressable>
          <Pressable style={[h.pill, { backgroundColor: 'rgba(255,255,255,0.14)' }]} onPress={() => goTo('look')}>
            <Text style={h.pillText}>{L('Görünümü düzenle')}</Text>
          </Pressable>
        </View>
      </Card>

      {lowPower && !hideSaver && Platform.OS === 'android' && (
        <View style={h.warn}>
          <View style={h.rowBetween}><Text style={h.warnTitle}>{L('🔋 Pil tasarrufu açık')}</Text><Pressable onPress={() => setHideSaver(true)} hitSlop={12}><Text style={h.warnText}>{L('Gizle ✕')}</Text></Pressable></View>
          <Text style={h.warnText}>{L('Telefon arka plandaki işleri kısıtlıyor; widget ve bildirimler gecikebilir. Pil tasarrufunu kapat ya da Kelime Pop\'a izin ver.')}</Text>
          <View style={[h.rowBetween, { marginTop: 10, gap: 10 }]}>
            <Pressable style={[h.pill, { backgroundColor: t.accent }]} onPress={() => openBatterySaverSettings()}>
              <Text style={h.pillText}>{L('Pil tasarrufunu kapat')}</Text>
            </Pressable>
            <Pressable style={[h.pill, { backgroundColor: 'rgba(255,255,255,0.14)' }]} onPress={() => openBatterySettings()}>
              <Text style={h.pillText}>{L('Uygulamaya izin ver')}</Text>
            </Pressable>
          </View>
        </View>
      )}

      <Pressable onPress={() => goTo('journey')}>
        <LinearGradient colors={[t.g1, t.g2]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={h.journey}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <Text style={h.jLvl}>{L('Seviye {0} · {1}', lvl.level, lvl.name)}</Text>
              <Text style={h.jGoal}>{goalPct >= 1 ? L('Bugünkü hedef tamam 🎉') : L('Bugünkü hedef: {0}/{1} XP', prog.todayXp, prog.goal)}</Text>
            </View>
            <View style={h.jStreak}><Text style={h.jStreakNum}>🔥 {prog.streak}</Text></View>
          </View>
          <View style={h.jBar}><View style={[h.jFill, { width: `${goalPct * 100}%` }]} /></View>
        </LinearGradient>
      </Pressable>
      <View style={h.games}>
        {([['wheel', '🎡', L('Harf çarkı'), L('A\'dan Z\'ye')], ['puzzle', '🧩', L('Bulmaca'), L('Kelimeyi bul')], ['match', '🔗', L('Eşleştir'), L('Hızlı oyun')], ['quiz', '🎯', L('Quiz'), L('Kendini dene')], ['listen', '🎧', L('Dinle ve bul'), L('Kulağını alıştır')], ['taboo', '🤫', L('Yasak Kelime'), L('Takımla oyna')]] as const).map(([id, emoji, title, text]) => (
          <Pressable key={id} onPress={() => { openGame(id); goTo('learn'); }} style={h.gameCard}>
            <Text style={h.quizEmoji}>{emoji}</Text>
            <View style={{ flex: 1 }}><Text style={h.quizTitle} numberOfLines={1}>{title}</Text><Text style={h.quizText} numberOfLines={1}>{text}</Text></View>
          </Pressable>
        ))}
      </View>

      {!realPro && (
        <Pressable onPress={onBuy}>
          <LinearGradient colors={[t.g1, t.g2]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={h.proCard}>
            <Text style={h.proTitle}>{L('💎 Kelime Pro')}</Text>
            <Text style={h.proText}>{L('{0} kelime ve cümle daha: A1 ve A2\'nin devamı, B1\'den C2\'ye, YDS, IELTS, YÖKDİL, TOEFL, TOEIC, Almanca sınavları ve günlük konuşma. Reklamsız. Tek seferlik ödeme.', WORDS.length - freeTotal())}</Text>
          </LinearGradient>
        </Pressable>
      )}

      <RewardCard pro={pro} />
      <AdBanner pro={pro} />
    </>
  );
}

const h = StyleSheet.create({
  heroEmoji: { position: 'absolute', right: 18, bottom: 8, fontSize: 44, opacity: 0.9 },
  warn: { backgroundColor: 'rgba(255,170,0,0.16)', borderWidth: 1, borderColor: 'rgba(255,190,60,0.5)', borderRadius: 20, padding: 14, marginBottom: 14 },
  warnTitle: { color: '#fff', fontSize: 15, fontWeight: '800' },
  warnText: { color: 'rgba(255,255,255,0.88)', fontSize: 13, marginTop: 4, lineHeight: 19 },
  journey: { borderRadius: 24, padding: 18, marginBottom: 14 },
  jLvl: { color: 'rgba(255,255,255,0.9)', fontSize: 13, fontWeight: '700' },
  jGoal: { color: '#fff', fontSize: 17, fontWeight: '800', marginTop: 2 },
  jStreak: { backgroundColor: 'rgba(0,0,0,0.25)', borderRadius: 16, paddingHorizontal: 14, paddingVertical: 8 },
  jStreakNum: { color: '#fff', fontSize: 20, fontWeight: '800' },
  jBar: { height: 10, borderRadius: 5, backgroundColor: 'rgba(0,0,0,0.25)', overflow: 'hidden', marginTop: 14 },
  jFill: { height: 10, borderRadius: 5, backgroundColor: '#fff' },
  quizCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: 'rgba(255,255,255,0.1)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)', borderRadius: 22, padding: 16, marginBottom: 14 },
  games: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10, marginBottom: 14 },
  gameCard: { width: '48.5%', flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: 'rgba(255,255,255,0.1)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)', borderRadius: 22, paddingVertical: 14, paddingHorizontal: 12 },
  quizEmoji: { fontSize: 30 },
  quizTitle: { color: '#fff', fontSize: 16, fontWeight: '800' },
  quizText: { color: 'rgba(255,255,255,0.7)', fontSize: 13, marginTop: 2 },
  quizGo: { color: '#fff', fontSize: 18 },
  proCard: { borderRadius: 22, padding: 18, marginBottom: 14 },
  proTitle: { color: '#fff', fontSize: 17, fontWeight: '800' },
  proText: { color: 'rgba(255,255,255,0.92)', fontSize: 13, marginTop: 4, lineHeight: 19 },
  heroSpeak: { position: 'absolute', top: 10, right: 12 },
  hero: { borderRadius: 24, padding: 16, marginBottom: 12, overflow: 'hidden', elevation: 10, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 20, shadowOffset: { width: 0, height: 10 } },
  heroOrb: { position: 'absolute', width: 220, height: 220, borderRadius: 110, backgroundColor: 'rgba(255,255,255,0.14)', top: -70, right: -60 },
  heroOrb2: { position: 'absolute', width: 140, height: 140, borderRadius: 70, backgroundColor: 'rgba(255,255,255,0.08)', bottom: -50, left: -30 },
  heroChip: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', backgroundColor: 'rgba(0,0,0,0.22)', borderRadius: 14, paddingHorizontal: 10, paddingVertical: 5, gap: 6 },
  heroDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#fff' },
  heroLabel: { color: 'rgba(255,255,255,0.95)', fontSize: 11, letterSpacing: 1.5, fontWeight: '800' },
  heroMain: { textShadowColor: 'rgba(0,0,0,0.35)', textShadowRadius: 6, textShadowOffset: { width: 0, height: 2 }, fontSize: 30, fontWeight: '900', marginTop: 8, letterSpacing: -0.5 },
  heroLine: { textShadowColor: 'rgba(0,0,0,0.35)', textShadowRadius: 6, textShadowOffset: { width: 0, height: 2 }, fontSize: 18, fontWeight: '700', marginTop: 2 },
  heroExamples: { borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.3)', marginTop: 8, paddingTop: 6, gap: 2 },
  heroExample: { fontStyle: 'italic', fontWeight: '600', fontSize: 13, lineHeight: 18, textShadowColor: 'rgba(0,0,0,0.35)', textShadowRadius: 4 },
  rowBetween: { flexDirection: 'row', alignItems: 'center' },
  rowTitle: { color: C.text, fontSize: 16, fontWeight: '700' },
  rowHint: { color: C.muted, fontSize: 13, marginTop: 3, lineHeight: 18 },
  divider: { height: 1, backgroundColor: 'rgba(255,255,255,0.12)', marginVertical: 14 },
  smallBtn: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 14 },
  smallBtnText: { color: '#fff', fontWeight: '800' },
  link: { fontWeight: '700', fontSize: 14 },
  tag: { backgroundColor: C.chip, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 7, borderWidth: 1, borderColor: C.cardBorder },
  tagText: { color: C.text, fontSize: 13, fontWeight: '600' },
  pill: { flex: 1, paddingVertical: 13, borderRadius: 14, alignItems: 'center' },
  pillText: { color: '#fff', fontWeight: '800', fontSize: 14 },
});
