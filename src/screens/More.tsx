import React, { useEffect, useState } from 'react';
import { Alert, Linking, Platform, Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { ADMIN_ENABLED, checkAdminCode } from '../admin';
import { C } from '../theme';
import { LANGS, Lang, WORDS } from '../words';
import { listVoices, speak } from '../speech';
import { freeTotal, getFree } from '../entitlement';
import { AdminFreeCount } from '../AdminFreeCount';
import { keepAliveIsOn, keepAliveOpenNotificationSettings, keepAliveSet, keepAliveSupported } from '../../modules/keepalive';
import { openAutoStartSettings, openBatterySaverSettings, openBatterySettings } from '../battery';
import { Card, Chip, Row, ScreenHeader, Stepper } from '../ui';
import { ScreenProps } from './types';
import { clearShown } from '../scheduler';
import { AdBanner } from '../ads';
import { useTrialLeft } from '../trial';
import appJson from '../../app.json';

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
      {list.length === 0 ? <Text style={{ color: C.muted, fontSize: 13 }}>Bu dil için telefonda ses bulunamadı. Android ayarları → Metin okuma bölümünden ses verisi indir.</Text> : (
        <Row cols={4}>
          <Chip accent={accent} on={!cur} onPress={() => { const v = { ...(st.voices ?? {}) }; delete v[lang]; void update({ voices: v }); setTimeout(() => speak(SAMPLE[lang], lang), 300); }} label="Otomatik" />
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
  const [keepOn, setKeepOn] = useState(keepAliveIsOn());
  const toggleKeep = (v: boolean) => { const ok = keepAliveSet(v); setKeepOn(ok ? v : keepAliveIsOn()); };

  const [code, setCode] = useState('');
  const submitCode = () => {
    if (checkAdminCode(code)) { setCode(''); setTaps(0); onAdmin(true); Alert.alert('Yönetici modu açıldı', 'Tüm seviyeler bu telefonda açık.'); }
    else Alert.alert('Kod yanlış');
  };
  return (
    <>
      <ScreenHeader emoji="⚙️" title="Ayarlar" subtitle="Bildirim durumu, satın alma ve uygulama bilgisi" />

      <Card icon="diamond" title={realPro ? 'Kelime Pro · Aktif' : 'Kelime Pro'}
        hint={realPro ? 'Desteğin için teşekkürler! Tüm seviyeler açık, reklam yok.' : (prices.yearly ? 'Ömür boyu tek seferlik ödeme ya da yıllık abonelik. Seçimi sen yaparsın.' : 'Tek seferlik ödeme, abonelik yok. Kalıcı olarak açılır.')}>
        {!realPro && (
          <View style={s.perks}>
            <Text style={s.perk}>✓ Tüm {WORDS.length} kelime ve cümle, örnek cümleleriyle</Text>
            <Text style={s.perk}>✓ A1 ve A2'nin tamamı, B1, B2, C1, C2, YDS, IELTS, YÖKDİL, TOEFL, TOEIC, Almanca sınavları</Text>
            <Text style={s.perk}>✓ 💬 Günlük konuşma cümleleri</Text>
            <Text style={s.perk}>✓ Bildirim ve widget için ayrı seviye seçimi</Text>
            <Text style={s.perk}>✓ Reklamsız deneyim</Text>
            <Text style={s.perkFree}>Ücretsiz paket: A1'den {getFree('A1')} ve A2'den {getFree('A2')} kelime (toplam {freeTotal()}), reklamlı.</Text>
          </View>
        )}
        {!realPro && (
          <View style={s.btnRow}>
            <Pressable style={[s.btnPrimary, { backgroundColor: t.accent }]} onPress={onBuyLifetime}>
              <Text style={s.btnPrimaryText}>{prices.lifetime ? `Ömür boyu Pro · ${prices.lifetime}` : "Ömür boyu Pro"}</Text>
            </Pressable>
            {prices.yearly && (
              <Pressable style={[s.btnPrimary, { backgroundColor: 'rgba(255,255,255,0.18)' }]} onPress={onBuySub}>
                <Text style={s.btnPrimaryText}>{`Yıllık abonelik · ${prices.yearly}`}</Text>
              </Pressable>
            )}
            <Pressable style={s.btnGhost} onPress={onRestore}>
              <Text style={s.btnGhostText}>Satın alımı geri yükle</Text>
            </Pressable>
          </View>
        )}
      </Card>

      <Card icon="flame" title="Seri hatırlatması" hint="Günlük hedefini yapmadıysan akşam bir bildirim gelir. Hedefi tamamlayınca o günün bildirimi gelmez.">
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={s.statusText}>{st.streakReminder ? `Açık · her gün ${String(st.reminderHour).padStart(2, '0')}:00` : 'Kapalı'}</Text>
          <Switch value={st.streakReminder} onValueChange={(streakReminder) => update({ streakReminder })} trackColor={{ true: t.accent }} />
        </View>
        {st.streakReminder && (
          <View style={{ marginTop: 12 }}>
            <Stepper label="Hatırlatma saati" valueText={`${String(st.reminderHour).padStart(2, '0')}:00`}
              onMinus={() => update({ reminderHour: Math.max(8, st.reminderHour - 1) })} onPlus={() => update({ reminderHour: Math.min(23, st.reminderHour + 1) })} />
          </View>
        )}
      </Card>
      <Card icon="volume-high" title="Sesli okuma" hint="Kartlarda ve quizde 🔊 düğmesiyle kelimeyi dinle. Telefonun kendi ses motoru kullanılır, internet gerekmez. Dil paketi yüklü değilse Android ayarlarından 'Metin okuma' bölümünden indirebilirsin.">
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={s.statusText}>Kartlarda otomatik oku</Text>
          <Switch value={st.autoSpeak} onValueChange={(autoSpeak) => update({ autoSpeak })} trackColor={{ true: t.accent }} />
        </View>
      </Card>
      <Card icon="mic" title="Ses seçimi" hint="Her dil için bir ses seç, dokununca örnek cümleyi dinlersin. ♀ kadın sesi, ⭐ yüksek kalite. Ses telefonun kendi ses motorundan gelir.">
        {Array.from(new Set<Lang>(['tr', ...st.langs])).map((l) => <VoicePicker key={l} lang={l} st={st} update={update} accent={t.accent} />)}
        <Text style={{ color: C.muted, fontSize: 12, marginTop: 12, lineHeight: 17 }}>Daha profesyonel sesler için: Telefon ayarları → Metin okuma → Google Konuşma Servisi → Ses verisini yükle, ilgili dilin yüksek kaliteli sesini indir. Sonra burada listede görünür.</Text>
      </Card>
      <Card icon="musical-notes" title="Oyun sesleri" hint="Çark ve bulmacada doğru-yanlış sesleri, arka plan müziği ve çarkta soruları sesli okuma.">
        {([['sfx', 'Ses efektleri (ding, bzzt, tik-tak)'], ['music', 'Arka plan müziği'], ['wheelVoice', 'Çarkta soruyu ve cevabı sesli oku'], ['wheelManual', 'Çarkta soruları elle geç (otomatik geçişi kapat)']] as const).map(([k, label]) => (
          <View key={k} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
            <Text style={[s.statusText, { flex: 1 }]}>{label}</Text>
            <Switch value={st[k]} onValueChange={(v) => update({ [k]: v })} trackColor={{ true: t.accent }} />
          </View>
        ))}
      </Card>

      {keepAliveSupported && (
        <Card icon="shield-checkmark" title="Kesintisiz mod"
          hint="Widget ya da bildirim sık sık duruyorsa aç. Telefonda küçük, sessiz bir 'Kelime Pop çalışıyor' bildirimi görünür; uygulama arka planda kapanmaz. Pili biraz daha fazla kullanır.">
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={s.statusText}>{keepOn ? 'Açık' : 'Kapalı'}</Text>
            <Switch value={keepOn} onValueChange={toggleKeep} trackColor={{ true: t.accent }} />
          </View>
          {keepOn && (
            <>
              <Text style={[s.small, { marginTop: 10 }]}>Bildirimi görmek istemiyorsan: aşağıdaki düğmeye dokun, açılan ekranda bildirimi kapat. Bildirim gizlenir, kesintisiz mod çalışmaya devam eder.</Text>
              <View style={s.btnRow}>
                <Pressable style={s.btnGhost} onPress={() => keepAliveOpenNotificationSettings()}>
                  <Text style={s.btnGhostText}>Bildirimi gizle</Text>
                </Pressable>
              </View>
            </>
          )}
        </Card>
      )}
      <Card icon="speedometer" title="Widget durursa: 3 ayar"
        hint="Telefon pil tasarrufunda uygulamayı kapatınca widget ve bildirim durabilir. Android bu ayarları uygulamanın yerine yapmaya izin vermez, ama her biri tek dokunuşla açılır. Üçünü bir kez yapman yeter.">
        <Text style={s.small}>1. Otomatik başlat: Kelime Pop için aç.{'\n'}2. Pil: Kelime Pop için "Kısıtlama yok" seç.{'\n'}3. Pil tasarrufu: mümkünse kapalı tut.{'\n'}Ayrıca son uygulamalar ekranında Kelime Pop kartını basılı tutup kilitle.</Text>
        <View style={s.btnRow}>
          <Pressable style={s.btnGhost} onPress={() => openAutoStartSettings()}>
            <Text style={s.btnGhostText}>1 · Otomatik başlat</Text>
          </Pressable>
          <Pressable style={s.btnGhost} onPress={() => openBatterySettings()}>
            <Text style={s.btnGhostText}>2 · Pil kısıtlaması</Text>
          </Pressable>
          <Pressable style={s.btnGhost} onPress={() => openBatterySaverSettings()}>
            <Text style={s.btnGhostText}>3 · Pil tasarrufu</Text>
          </Pressable>
        </View>
      </Card>

      <Card icon="notifications" title="Bildirim durumu">
        <View style={s.statusRow}>
          <View style={[s.dot, { backgroundColor: granted ? C.success : C.danger }]} />
          <Text style={s.statusText}>{granted ? 'Bildirim izni verildi' : 'Bildirim izni yok'}</Text>
        </View>
        <Text style={s.small}>{st.enabled ? (count > 0 ? 'Bildirimler açık ve planlandı' : 'Bildirimler açık, henüz planlanmadı') : 'Bildirimler kapalı (Bugün sekmesinden aç)'}</Text>
        <Text style={s.small}>
          Widget son yenileme: {widgetStamp ? new Date(widgetStamp).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : 'henüz yok'}
        </Text>
        <View style={s.btnRow}>
          <Pressable style={[s.btnPrimary, { backgroundColor: t.accent }]} onPress={onTest}>
            <Text style={s.btnPrimaryText}>Test bildirimi gönder</Text>
          </Pressable>
          <Pressable style={s.btnGhost} onPress={onRefreshWidget}>
            <Text style={s.btnGhostText}>Widget'ı yenile</Text>
          </Pressable>
          <Pressable style={s.btnGhost} onPress={() => clearShown()}>
            <Text style={s.btnGhostText}>Bildirimleri temizle</Text>
          </Pressable>
          <Pressable style={s.btnGhost} onPress={() => Linking.openSettings()}>
            <Text style={s.btnGhostText}>Telefon ayarları</Text>
          </Pressable>
        </View>
        {Platform.OS === 'android' && (
          <Text style={s.tip}>
            Bildirim gelmiyorsa: Telefon ayarları → Pil → bu uygulama için "Kısıtlama yok" seç ve "Otomatik başlatma"ya izin ver (Xiaomi, Oppo, Huawei vb.).
          </Text>
        )}
      </Card>

      <Card icon="information-circle" title="Hakkında">
        <Pressable onPress={() => ADMIN_ENABLED && setTaps((n) => n + 1)}>
          <Text style={s.small}>Kelime Pop · Sürüm {appJson.expo.version}</Text>
        </Pressable>
        {admin && (
          <View style={{ marginTop: 10 }}>
            <Text style={s.small}>Yönetici modu açık (tüm seviyeler).</Text>
            <Text style={s.small}>Play ürünleri → Ömür boyu: {prices.lifetime ?? 'bulunamadı'} · Yıllık abonelik: {prices.yearly ?? 'bulunamadı'}</Text>
            <Text style={s.small}>Fiyatları Play Console → Para kazanma bölümünden değiştirirsin (yeni derleme gerekmez).</Text>
            <AdminFreeCount accent={t.accent} onChange={onAdminChange} />
            <Pressable style={[s.btnGhost, { marginTop: 8, alignSelf: 'flex-start' }]} onPress={() => onAdmin(false)}>
              <Text style={s.btnGhostText}>Yönetici modunu kapat</Text>
            </Pressable>
          </View>
        )}
        {!admin && taps >= 7 && (
          <View style={{ marginTop: 10, gap: 8 }}>
            <TextInput value={code} onChangeText={setCode} placeholder="Yönetici kodu" placeholderTextColor="rgba(255,255,255,0.4)"
              autoCapitalize="characters" autoCorrect={false} style={{ backgroundColor: 'rgba(255,255,255,0.1)', color: '#fff', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10 }} />
            <Pressable style={[s.btnPrimary, { backgroundColor: t.accent, alignSelf: 'flex-start' }]} onPress={submitCode}>
              <Text style={s.btnPrimaryText}>Aç</Text>
            </Pressable>
          </View>
        )}
        <Text style={s.small}>{WORDS.length} kelime · 6 dil (Türkçe, İngilizce, Almanca, İspanyolca, Fransızca, Arapça)</Text>
        <Text style={s.small}>Kelimeler bildirim ve widget ile gün içinde sana gelir. İnternet gerekmez, hesap gerekmez.</Text>
        <Pressable onPress={() => Linking.openURL('mailto:yazilimci.alas@gmail.com')}>
          <Text style={[s.small, { color: t.accent, fontWeight: '700' }]}>İletişim: yazilimci.alas@gmail.com</Text>
        </Pressable>
      </Card>

      <Card icon="shield-checkmark" title="Gizlilik politikası">
        <Pressable onPress={() => setShowPrivacy(!showPrivacy)}>
          <Text style={[s.link, { color: t.accent }]}>{showPrivacy ? 'Gizle' : 'Göster'}</Text>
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
