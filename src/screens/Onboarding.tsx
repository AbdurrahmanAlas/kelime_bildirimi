import React, { useEffect, useRef, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { LANGS, Lang } from '../words';
import { LevelPicker } from '../LevelPicker';
import { levelsPatch } from '../levelChange';
import { C } from '../theme';
import { Chip, Row, Segmented } from '../ui';
import { addWidgetToHome } from '../widget/pin';
import { openBatterySettings } from '../battery';
import { ScreenProps } from './types';
import { L, lz } from '../i18n';
import { LangSwitch } from '../LangSwitch';

const INTERVALS = lz([
  { label: '5 dk', min: 5 }, { label: '10 dk', min: 10 }, { label: '15 dk', min: 15 },
  { label: '30 dk', min: 30 }, { label: '1 saat', min: 60 }, { label: '2 saat', min: 120 },
]);

const FEATURES: { icon: keyof typeof Ionicons.glyphMap; title: string; text: string }[] = lz([
  { icon: 'notifications', title: 'Bildirimle öğren', text: 'Kelimeler gün içinde sessizce kilit ekranına gelir.' },
  { icon: 'apps', title: 'Widget ile hep gözünün önünde', text: 'Ana ekranda büyük, renkli ve ok tuşlu kelime kartı.' },
  { icon: 'language', title: '6 dil, 10.800+ kelime ve cümle', text: 'A1\'den C2\'ye, YDS, IELTS, YÖKDİL, TOEFL, TOEIC, Almanca sınavları ve günlük konuşma. Her birinde örnek, internet gerekmez.' },
]);

export function Onboarding({ st, t, update, pro, onBuy, onDone }: ScreenProps & { onDone: () => void }) {
  const [step, setStep] = useState(0);
  const last = 3;

  const toggleLang = (code: Lang) => {
    const has = st.langs.includes(code);
    if (has && st.langs.length <= 2) return Alert.alert(L('En az 2 dil seçmelisin'));
    if (!has && st.langs.length >= 5) return Alert.alert(L('En fazla 5 dil seçebilirsin'));
    update({ langs: has ? st.langs.filter((l) => l !== code) : [...st.langs, code] });
  };

  // Son adıma gelince bildirim varsayılan olarak açılır (izin penceresi çıkar); istersen kapatabilirsin.
  const autoEnabled = useRef(false);
  useEffect(() => {
    if (step === last && !autoEnabled.current) {
      autoEnabled.current = true;
      update({ enabled: true });
    }
  }, [step]);

  const finish = async () => {
    await update({ onboarded: true });
    onDone();
    // Kurulum bitince widget da ana ekrana eklenir (telefon "Ekle" onayı ister)
    if (Platform.OS === 'android') addWidgetToHome();
  };

  return (
    <LinearGradient colors={[t.bg1, t.bg2]} style={s.root}>
      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        {step === 0 && (
          <>
            <LangSwitch accent={t.accent} />
            <LinearGradient colors={[t.g1, t.g2]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.logo}>
              <Text style={s.logoText}>Aa</Text>
            </LinearGradient>
            <Text style={s.title}>{L('Kelimeleri farkında olmadan öğren')}</Text>
            <Text style={s.sub}>{L('Telefonuna her gün yeni kelimeler gelsin. Kurulum 1 dakika sürer.')}</Text>
            {FEATURES.map((f) => (
              <View key={f.title} style={s.feature}>
                <View style={[s.featureIcon, { backgroundColor: t.accent }]}>
                  <Ionicons name={f.icon} size={22} color="#fff" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.featureTitle}>{f.title}</Text>
                  <Text style={s.featureText}>{f.text}</Text>
                </View>
              </View>
            ))}
          </>
        )}

        {step === 1 && (
          <>
            <Text style={s.step}>{L('Adım 1 / 3')}</Text>
            <Text style={s.title}>{L('Hangi dilleri öğrenmek istiyorsun?')}</Text>
            <Text style={s.sub}>{L('2 ile 5 dil seç. Önce seçtiğin dil en büyük yazılır, istersen sonra değiştirebilirsin.')}</Text>
            <Row cols={2}>
              {LANGS.map((l) => (
                <Chip key={l.code} accent={t.accent} label={`${l.flag} ${l.name}`} on={st.langs.includes(l.code)} onPress={() => toggleLang(l.code)} />
              ))}
            </Row>
          </>
        )}

        {step === 2 && (
          <>
            <Text style={s.step}>{L('Adım 2 / 3')}</Text>
            <Text style={s.title}>{L('İçeriğini seç')}</Text>
            <Text style={s.sub}>{L('Hangi seviyedeki kelimeler gelsin?')}</Text>
            <LevelPicker levels={st.levels} pro={pro} accent={t.accent} onChange={(levels) => { const r = levelsPatch(levels, st.langs); update(r.patch); if (r.droppedLangs) Alert.alert(L('Günlük konuşma'), L('Bu cümleler Türkçe, İngilizce ve Almancadır. İspanyolca ve Fransızca seçimin kaldırıldı.')); }} onBuy={onBuy} />
            <Text style={[s.sub, { marginTop: 24 }]}>{L('Ne gösterilsin?')}</Text>
            <Segmented
              accent={t.accent}
              value={st.showExamples ? 'both' : 'word'}
              onChange={(v) => update({ showExamples: v === 'both' })}
              options={[{ id: 'word', label: L('Sadece kelime') }, { id: 'both', label: L('Kelime + cümle') }]}
            />
            <Text style={[s.sub, { marginTop: 24 }]}>{L('Ne sıklıkla yeni kelime gelsin?')}</Text>
            <Row cols={3}>
              {INTERVALS.map((i) => (
                <Chip key={i.min} accent={t.accent} label={i.label} on={st.intervalMin === i.min} onPress={() => update({ intervalMin: i.min, widgetIntervalMin: i.min })} />
              ))}
            </Row>
          </>
        )}

        {step === 3 && (
          <>
            <Text style={s.step}>{L('Adım 3 / 3')}</Text>
            <Text style={s.title}>{L('Kelimeler nasıl gelsin?')}</Text>
            <Text style={s.sub}>{L('İkisini birden de açabilirsin.')}</Text>
            <View style={s.optionCard}>
              <View style={{ flex: 1, paddingRight: 12 }}>
                <Text style={s.featureTitle}>{L('Bildirim')}</Text>
                <Text style={s.featureText}>{L('Kilit ekranında ve bildirim panelinde, sessiz.')}</Text>
              </View>
              <Switch value={st.enabled} onValueChange={(enabled) => update({ enabled })}
                trackColor={{ true: t.accent, false: 'rgba(255,255,255,0.2)' }} thumbColor="#fff" />
            </View>
            {Platform.OS === 'android' && (
              <View style={s.optionCard}>
                <View style={{ flex: 1, paddingRight: 12 }}>
                  <Text style={s.featureTitle}>{L('Widget')}</Text>
                  <Text style={s.featureText}>{L('Ana ekranda büyük kelime kartı, ok tuşlarıyla.')}</Text>
                </View>
                <Pressable style={[s.smallBtn, { backgroundColor: t.accent }]} onPress={() => addWidgetToHome()}>
                  <Text style={s.smallBtnText}>{L('Ekle')}</Text>
                </Pressable>
              </View>
            )}
            {Platform.OS === 'android' && (
              <View style={s.optionCard}>
                <View style={{ flex: 1, paddingRight: 12 }}>
                  <Text style={s.featureTitle}>{L('Kesintisiz çalışsın')}</Text>
                  <Text style={s.featureText}>{L('Pil kısıtlamasını kaldır; kelime ve widget zamanında değişsin. Listeden Kelime Pop\'u seçip "İzin ver" de.')}</Text>
                </View>
                <Pressable style={[s.smallBtn, { backgroundColor: t.accent }]} onPress={openBatterySettings}>
                  <Text style={s.smallBtnText}>{L('Aç')}</Text>
                </Pressable>
              </View>
            )}
            <Text style={s.hint}>{L('Bitirince widget\'ı ana ekrana eklemen için telefon onay isteyecek. Bunları istediğin zaman değiştirebilirsin.')}</Text>
          </>
        )}
      </ScrollView>

      <View style={s.footer}>
        <View style={s.dots}>
          {[0, 1, 2, 3].map((i) => (
            <View key={i} style={[s.dot, i === step && { backgroundColor: t.accent, width: 22 }]} />
          ))}
        </View>
        <View style={s.footerRow}>
          {step > 0 ? (
            <Pressable style={s.back} onPress={() => setStep(step - 1)}>
              <Text style={s.backText}>{L('Geri')}</Text>
            </Pressable>
          ) : <View style={{ flex: 1 }} />}
          <Pressable style={[s.next, { backgroundColor: t.accent }]} onPress={() => (step === last ? finish() : setStep(step + 1))}>
            <Text style={s.nextText}>{step === 0 ? L('Başla') : step === last ? L('Hadi başlayalım') : L('Devam')}</Text>
          </Pressable>
        </View>
      </View>
    </LinearGradient>
  );
}

const s = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 24, paddingTop: 72, paddingBottom: 24 },
  logo: { width: 96, height: 96, borderRadius: 28, alignItems: 'center', justifyContent: 'center', marginBottom: 24 },
  logoText: { color: '#fff', fontSize: 44, fontWeight: '900' },
  step: { color: C.muted, fontSize: 13, fontWeight: '700', letterSpacing: 1, marginBottom: 8 },
  title: { color: C.text, fontSize: 30, fontWeight: '800', lineHeight: 36 },
  sub: { color: C.muted, fontSize: 15, lineHeight: 22, marginTop: 10, marginBottom: 20 },
  feature: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: C.card, borderRadius: 20, padding: 16, borderWidth: 1, borderColor: C.cardBorder, marginBottom: 12 },
  featureIcon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  featureTitle: { color: C.text, fontSize: 16, fontWeight: '700' },
  featureText: { color: C.muted, fontSize: 13, lineHeight: 18, marginTop: 2 },
  optionCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.card, borderRadius: 20, padding: 18, borderWidth: 1, borderColor: C.cardBorder, marginBottom: 12 },
  smallBtn: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: 14 },
  smallBtnText: { color: '#fff', fontWeight: '800' },
  hint: { color: C.muted, fontSize: 13, marginTop: 8, textAlign: 'center' },
  footer: { paddingHorizontal: 24, paddingBottom: 28, paddingTop: 8 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginBottom: 16 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.25)' },
  footerRow: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  back: { flex: 1, paddingVertical: 16, alignItems: 'center', borderRadius: 18, borderWidth: 1, borderColor: C.cardBorder },
  backText: { color: C.text, fontWeight: '700', fontSize: 16 },
  next: { flex: 2, paddingVertical: 16, alignItems: 'center', borderRadius: 18 },
  nextText: { color: '#fff', fontWeight: '800', fontSize: 16 },
});
