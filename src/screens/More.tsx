import React, { useEffect, useState } from 'react';
import { Alert, Linking, Platform, Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { ADMIN_ENABLED, checkAdminCode } from '../admin';
import { C } from '../theme';
import { LANGS, Lang, WORDS } from '../words';
import { listVoices, speak } from '../speech';
import { freeTotal, getFree } from '../entitlement';
import { AdminFreeCount } from '../AdminFreeCount';
import { openAutoStartSettings, openBatterySaverSettings, openBatterySettings } from '../battery';
import { Card, Chip, Row, ScreenHeader, Stepper } from '../ui';
import { ScreenProps } from './types';
import { clearShown } from '../scheduler';
import { AdBanner } from '../ads';
import { useTrialLeft } from '../trial';
import appJson from '../../app.json';
import { L, nativeLang } from '../i18n';
import { LangSwitch } from '../LangSwitch';

const PRIVACY = `Gizlilik Politikası

Kelime Pop, kişisel verilerinizi kendisi toplamaz veya saklamaz.

• Tüm ayarlarınız (dil, sıklık, görünüm) yalnızca telefonunuzda saklanır.
• Uygulama içinde Google AdMob reklamları gösterilebilir. AdMob, reklam göstermek için cihazınızın reklam kimliğini ve sınırlı cihaz bilgisini kullanabilir. Tek seferlik satın alma ile reklamlar kapatılabilir. Satın alma işlemi Google Play üzerinden yapılır.
• Avrupa Ekonomik Alanı'ndaki kullanıcılara reklam izni penceresi gösterilir.
• İletişim: yazilimci.alas@gmail.com
• Uygulama hesap oluşturmanızı veya giriş yapmanızı istemez.
• Kelime listesi uygulamanın içindedir, internet bağlantısı gerekmez.
• Bildirim izni yalnızca size kelime bildirimleri göstermek için kullanılır.

Uygulamayı sildiğinizde tüm ayarlar telefonunuzdan silinir.`;

const SAMPLE: Record<Lang, string> = { tr: 'Merhaba, nasılsın? Bugün yeni kelimeler öğrenelim.', en: 'Hello, how are you? Let us learn new words today.', de: 'Hallo, wie geht es dir? Heute lernen wir neue Wörter.', es: 'Hola, ¿cómo estás? Hoy aprendemos palabras nuevas.', fr: 'Bonjour, comment ça va ? Aujourd\'hui, on apprend de nouveaux mots.', ar: 'مرحبا، كيف حالك؟' };

/** Bir dil için cihazdaki okuma seslerini listeler; dokununca örnek cümleyi okur ve seçer. */
function VoicePicker({ lang, st, update, accent }: { lang: Lang; st: ScreenProps['st']; update: ScreenProps['update']; accent: string }) {
  const [list, setList] = useState<{ id: string; name: string; hq: boolean; female: boolean }[]>([]);
  useEffect(() => { listVoices(lang).then((l) => setList(l.slice(0, 8))); }, [lang]);
  const cur = st.voices?.[lang];
  const name = LANGS.find((l) => l.code === lang);
  return (
    <View style={{ marginTop: 12 }}>
      <Text style={[s.statusText, { marginBottom: 8 }]}>{name?.flag} {name?.name}</Text>
      {list.length === 0 ? <Text style={{ color: C.muted, fontSize: 13 }}>{L('Bu dil için telefonda ses bulunamadı. Android ayarları → Metin okuma bölümünden ses verisi indir.')}</Text> : (
        <Row cols={4}>
          <Chip accent={accent} on={!cur} onPress={() => { const v = { ...(st.voices ?? {}) }; delete v[lang]; void update({ voices: v }); setTimeout(() => speak(SAMPLE[lang], lang), 300); }} label={L('Otomatik')} />
          {list.map((v, i) => (
            <Chip key={v.id} accent={accent} on={cur === v.id} onPress={() => { void update({ voices: { ...(st.voices ?? {}), [lang]: v.id } }); setTimeout(() => speak(SAMPLE[lang], lang), 300); }} label={`${i + 1}${v.female ? ' ♀' : ''}${v.hq ? ' ⭐' : ''}`} />
          ))}
        </Row>
      )}
    </View>
  );
}

export function More({ st, t, update, pro, granted, count, onTest, prices, onBuyLifetime, onBuySub, onRestore, widgetStamp, onRefreshWidget, admin, onAdmin, onAdminChange }: ScreenProps & { onAdmin: (on: boolean) => void; granted: boolean | null; count: number; onTest: () => void; prices: { lifetime: string | null; yearly: string | null }; onBuyLifetime: () => void; onBuySub: () => void; onRestore: () => void; widgetStamp: number; onRefreshWidget: () => void }) {
  const trialLeft = useTrialLeft();
  const realPro = pro && trialLeft === 0;
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [taps, setTaps] = useState(0);

  const [code, setCode] = useState('');
  const submitCode = () => {
    if (checkAdminCode(code)) { setCode(''); setTaps(0); onAdmin(true); Alert.alert(L('Yönetici modu açıldı'), L('Tüm seviyeler bu telefonda açık.')); }
    else Alert.alert(L('Kod yanlış'));
  };
  return (
    <>
      <ScreenHeader emoji="⚙️" title={L('Ayarlar')} subtitle={L('Bildirim durumu, satın alma ve uygulama bilgisi')} />

      <Card icon="language" title={L('Uygulama dili')}>
        <LangSwitch accent={t.accent} />
      </Card>

      <Card icon="diamond" title={realPro ? L('Kelime Pro · Aktif') : L('Kelime Pro')}
        hint={realPro ? L('Desteğin için teşekkürler! Tüm seviyeler açık, reklam yok.') : (prices.yearly ? L('Ömür boyu tek seferlik ödeme ya da yıllık abonelik. Seçimi sen yaparsın.') : L('Tek seferlik ödeme, abonelik yok. Kalıcı olarak açılır.'))}>
        {!realPro && (
          <View style={s.perks}>
            <Text style={s.perk}>{L('✓ Tüm {0} kelime ve cümle, örnek cümleleriyle', WORDS.length)}</Text>
            <Text style={s.perk}>{L('✓ A1 ve A2\'nin tamamı, B1, B2, C1, C2, YDS, IELTS, YÖKDİL, TOEFL, TOEIC, Almanca sınavları')}</Text>
            <Text style={s.perk}>{L('✓ 💬 Günlük konuşma cümleleri')}</Text>
            <Text style={s.perk}>{L('✓ Bildirim ve widget için ayrı seviye seçimi')}</Text>
            <Text style={s.perk}>{L('✓ Reklamsız deneyim')}</Text>
            <Text style={s.perkFree}>{L('Ücretsiz paket: A1\'den {0} ve A2\'den {1} kelime (toplam {2}), reklamlı.', getFree('A1'), getFree('A2'), freeTotal())}</Text>
          </View>
        )}
        {!realPro && (
          <View style={s.btnRow}>
            <Pressable style={[s.btnPrimary, { backgroundColor: t.accent }]} onPress={onBuyLifetime}>
              <Text style={s.btnPrimaryText}>{prices.lifetime ? L('Ömür boyu Pro · {0}', prices.lifetime) : L('Ömür boyu Pro')}</Text>
            </Pressable>
            {prices.yearly && (
              <Pressable style={[s.btnPrimary, { backgroundColor: 'rgba(255,255,255,0.18)' }]} onPress={onBuySub}>
                <Text style={s.btnPrimaryText}>{L('Yıllık abonelik · {0}', prices.yearly)}</Text>
              </Pressable>
            )}
            <Pressable style={s.btnGhost} onPress={onRestore}>
              <Text style={s.btnGhostText}>{L('Satın alımı geri yükle')}</Text>
            </Pressable>
          </View>
        )}
      </Card>

      <Card icon="flame" title={L('Seri hatırlatması')} hint={L('Günlük hedefini yapmadıysan akşam bir bildirim gelir. Hedefi tamamlayınca o günün bildirimi gelmez.')}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={s.statusText}>{st.streakReminder ? L('Açık · her gün {0}:00', String(st.reminderHour).padStart(2, '0')) : L('Kapalı')}</Text>
          <Switch value={st.streakReminder} onValueChange={(streakReminder) => update({ streakReminder })} trackColor={{ true: t.accent }} />
        </View>
        {st.streakReminder && (
          <View style={{ marginTop: 12 }}>
            <Stepper label={L('Hatırlatma saati')} valueText={`${String(st.reminderHour).padStart(2, '0')}:00`}
              onMinus={() => update({ reminderHour: Math.max(8, st.reminderHour - 1) })} onPlus={() => update({ reminderHour: Math.min(23, st.reminderHour + 1) })} />
          </View>
        )}
      </Card>
      <Card icon="volume-high" title={L('Sesli okuma')} hint={L('Kartlarda ve quizde 🔊 düğmesiyle kelimeyi dinle. Telefonun kendi ses motoru kullanılır, internet gerekmez. Dil paketi yüklü değilse Android ayarlarından \'Metin okuma\' bölümünden indirebilirsin.')}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={s.statusText}>{L('Kartlarda otomatik oku')}</Text>
          <Switch value={st.autoSpeak} onValueChange={(autoSpeak) => update({ autoSpeak })} trackColor={{ true: t.accent }} />
        </View>
      </Card>
      <Card icon="mic" title={L('Ses seçimi')} hint={L('Her dil için bir ses seç, dokununca örnek cümleyi dinlersin. ♀ kadın sesi, ⭐ yüksek kalite. Ses telefonun kendi ses motorundan gelir.')}>
        {Array.from(new Set<Lang>([nativeLang(), ...st.langs])).map((l) => <VoicePicker key={l} lang={l} st={st} update={update} accent={t.accent} />)}
        <Text style={{ color: C.muted, fontSize: 12, marginTop: 12, lineHeight: 17 }}>{L('Daha profesyonel sesler için: Telefon ayarları → Metin okuma → Google Konuşma Servisi → Ses verisini yükle, ilgili dilin yüksek kaliteli sesini indir. Sonra burada listede görünür.')}</Text>
      </Card>
      <Card icon="musical-notes" title={L('Oyun sesleri')} hint={L('Çark ve bulmacada doğru-yanlış sesleri, arka plan müziği ve çarkta soruları sesli okuma.')}>
        {([['sfx', L('Ses efektleri (ding, bzzt, tik-tak)')], ['music', L('Arka plan müziği')], ['wheelVoice', L('Çarkta soruyu ve cevabı sesli oku')], ['wheelManual', L('Çarkta soruları elle geç (otomatik geçişi kapat)')]] as const).map(([k, label]) => (
          <View key={k} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
            <Text style={[s.statusText, { flex: 1 }]}>{label}</Text>
            <Switch value={st[k]} onValueChange={(v) => update({ [k]: v })} trackColor={{ true: t.accent }} />
          </View>
        ))}
      </Card>

      <Card icon="speedometer" title={L('Widget durursa: 3 ayar')}
        hint={L('Telefon pil tasarrufunda uygulamayı kapatınca widget ve bildirim durabilir. Android bu ayarları uygulamanın yerine yapmaya izin vermez, ama her biri tek dokunuşla açılır. Üçünü bir kez yapman yeter.')}>
        <Text style={s.small}>{L('1. Otomatik başlat: Kelime Pop için aç.\n2. Pil: Kelime Pop için "Kısıtlama yok" seç.\n3. Pil tasarrufu: mümkünse kapalı tut.\nAyrıca son uygulamalar ekranında Kelime Pop kartını basılı tutup kilitle.')}</Text>
        <View style={s.btnRow}>
          <Pressable style={s.btnGhost} onPress={() => openAutoStartSettings()}>
            <Text style={s.btnGhostText}>{L('1 · Otomatik başlat')}</Text>
          </Pressable>
          <Pressable style={s.btnGhost} onPress={() => openBatterySettings()}>
            <Text style={s.btnGhostText}>{L('2 · Pil kısıtlaması')}</Text>
          </Pressable>
          <Pressable style={s.btnGhost} onPress={() => openBatterySaverSettings()}>
            <Text style={s.btnGhostText}>{L('3 · Pil tasarrufu')}</Text>
          </Pressable>
        </View>
      </Card>

      <Card icon="notifications" title={L('Bildirim durumu')}>
        <View style={s.statusRow}>
          <View style={[s.dot, { backgroundColor: granted ? C.success : C.danger }]} />
          <Text style={s.statusText}>{granted ? L('Bildirim izni verildi') : L('Bildirim izni yok')}</Text>
        </View>
        <Text style={s.small}>{st.enabled ? (count > 0 ? L('Bildirimler açık ve planlandı') : L('Bildirimler açık, henüz planlanmadı')) : L('Bildirimler kapalı (Bugün sekmesinden aç)')}</Text>
        <Text style={s.small}>{L('Widget son yenileme: {0}', widgetStamp ? new Date(widgetStamp).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : L('henüz yok'))}</Text>
        <View style={s.btnRow}>
          <Pressable style={[s.btnPrimary, { backgroundColor: t.accent }]} onPress={onTest}>
            <Text style={s.btnPrimaryText}>{L('Test bildirimi gönder')}</Text>
          </Pressable>
          <Pressable style={s.btnGhost} onPress={onRefreshWidget}>
            <Text style={s.btnGhostText}>{L('Widget\'ı yenile')}</Text>
          </Pressable>
          <Pressable style={s.btnGhost} onPress={() => clearShown()}>
            <Text style={s.btnGhostText}>{L('Bildirimleri temizle')}</Text>
          </Pressable>
          <Pressable style={s.btnGhost} onPress={() => Linking.openSettings()}>
            <Text style={s.btnGhostText}>{L('Telefon ayarları')}</Text>
          </Pressable>
        </View>
        {Platform.OS === 'android' && (
          <Text style={s.tip}>{L('Bildirim gelmiyorsa: Telefon ayarları → Pil → bu uygulama için "Kısıtlama yok" seç ve "Otomatik başlatma"ya izin ver (Xiaomi, Oppo, Huawei vb.).')}</Text>
        )}
      </Card>

      <Card icon="information-circle" title={L('Hakkında')}>
        <Pressable onPress={() => ADMIN_ENABLED && setTaps((n) => n + 1)}>
          <Text style={s.small}>{L('Kelime Pop · Sürüm {0}', appJson.expo.version)}</Text>
        </Pressable>
        {admin && (
          <View style={{ marginTop: 10 }}>
            <Text style={s.small}>{L('Yönetici modu açık (tüm seviyeler).')}</Text>
            <Text style={s.small}>{L('Play ürünleri → Ömür boyu: {0} · Yıllık abonelik: {1}', prices.lifetime ?? L('bulunamadı'), prices.yearly ?? L('bulunamadı'))}</Text>
            <Text style={s.small}>{L('Fiyatları Play Console → Para kazanma bölümünden değiştirirsin (yeni derleme gerekmez).')}</Text>
            <AdminFreeCount accent={t.accent} onChange={onAdminChange} />
            <Pressable style={[s.btnGhost, { marginTop: 8, alignSelf: 'flex-start' }]} onPress={() => onAdmin(false)}>
              <Text style={s.btnGhostText}>{L('Yönetici modunu kapat')}</Text>
            </Pressable>
          </View>
        )}
        {!admin && taps >= 7 && (
          <View style={{ marginTop: 10, gap: 8 }}>
            <TextInput value={code} onChangeText={setCode} placeholder={L('Yönetici kodu')} placeholderTextColor="rgba(255,255,255,0.4)"
              autoCapitalize="characters" autoCorrect={false} style={{ backgroundColor: 'rgba(255,255,255,0.1)', color: '#fff', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10 }} />
            <Pressable style={[s.btnPrimary, { backgroundColor: t.accent, alignSelf: 'flex-start' }]} onPress={submitCode}>
              <Text style={s.btnPrimaryText}>{L('Aç')}</Text>
            </Pressable>
          </View>
        )}
        <Text style={s.small}>{L('{0} kelime · 6 dil (Türkçe, İngilizce, Almanca, İspanyolca, Fransızca, Arapça)', WORDS.length)}</Text>
        <Text style={s.small}>{L('Kelimeler bildirim ve widget ile gün içinde sana gelir. İnternet gerekmez, hesap gerekmez.')}</Text>
        <Pressable onPress={() => Linking.openURL('mailto:yazilimci.alas@gmail.com')}>
          <Text style={[s.small, { color: t.accent, fontWeight: '700' }]}>{L('İletişim: yazilimci.alas@gmail.com')}</Text>
        </Pressable>
      </Card>

      <Card icon="shield-checkmark" title={L('Gizlilik politikası')}>
        <Pressable onPress={() => setShowPrivacy(!showPrivacy)}>
          <Text style={[s.link, { color: t.accent }]}>{showPrivacy ? L('Gizle') : L('Göster')}</Text>
        </Pressable>
        {showPrivacy && <Text style={[s.small, { marginTop: 10, lineHeight: 20 }]}>{PRIVACY}</Text>}
      </Card>

      <AdBanner pro={pro} />
    </>
  );
}

const s = StyleSheet.create({
  perks: { marginBottom: 12, gap: 4 },
  perk: { color: C.text, fontSize: 14, fontWeight: '600' },
  perkFree: { color: C.muted, fontSize: 12, marginTop: 4 },
  title: { color: C.text, fontSize: 30, fontWeight: '800', marginTop: 12, marginBottom: 18 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  statusText: { color: C.text, fontSize: 15 },
  small: { color: C.muted, fontSize: 14, marginTop: 6, lineHeight: 20 },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 14, flexWrap: 'wrap' },
  btnPrimary: { paddingHorizontal: 16, paddingVertical: 12, borderRadius: 16 },
  btnPrimaryText: { color: '#fff', fontWeight: '700' },
  btnGhost: { borderWidth: 1, borderColor: C.cardBorder, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 16 },
  btnGhostText: { color: C.text, fontWeight: '600' },
  tip: { color: C.warn, fontSize: 13, marginTop: 14, lineHeight: 19 },
  link: { fontWeight: '700', fontSize: 15 },
});
