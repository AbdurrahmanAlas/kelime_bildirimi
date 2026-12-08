import React, { useState } from 'react';
import { Alert, Linking, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { checkAdminCode } from '../admin';
import { C } from '../theme';
import { WORDS } from '../words';
import { freeTotal, getFreeA2 } from '../entitlement';
import { fetchRemoteConfig, hasAdminOverride, remoteValue, setAdminFreeA2 } from '../remoteConfig';
import { openBatterySettings } from '../battery';
import { Card, ScreenHeader } from '../ui';
import { ScreenProps } from './types';
import { clearShown } from '../scheduler';
import { AdBanner } from '../ads';
import appJson from '../../app.json';

const PRIVACY = `Gizlilik Politikası

Kelime Widget, kişisel verilerinizi kendisi toplamaz veya saklamaz.

• Tüm ayarlarınız (dil, sıklık, görünüm) yalnızca telefonunuzda saklanır.
• Uygulama içinde Google AdMob reklamları gösterilebilir. AdMob, reklam göstermek için cihazınızın reklam kimliğini ve sınırlı cihaz bilgisini kullanabilir. Tek seferlik satın alma ile reklamlar kapatılabilir. Satın alma işlemi Google Play üzerinden yapılır.
• Avrupa Ekonomik Alanı'ndaki kullanıcılara reklam izni penceresi gösterilir.
• İletişim: yazilimci.alas@gmail.com
• Uygulama hesap oluşturmanızı veya giriş yapmanızı istemez.
• Kelime listesi uygulamanın içindedir, internet bağlantısı gerekmez.
• Bildirim izni yalnızca size kelime bildirimleri göstermek için kullanılır.

Uygulamayı sildiğinizde tüm ayarlar telefonunuzdan silinir.`;

export function More({ st, t, pro, granted, count, onTest, prices, onBuyLifetime, onBuySub, onRestore, widgetStamp, onRefreshWidget, admin, onAdmin, onAdminChange }: ScreenProps & { admin: boolean; onAdmin: (on: boolean) => void; onAdminChange: () => void; granted: boolean | null; count: number; onTest: () => void; prices: { lifetime: string | null; yearly: string | null }; onBuyLifetime: () => void; onBuySub: () => void; onRestore: () => void; widgetStamp: number; onRefreshWidget: () => void }) {
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [taps, setTaps] = useState(0);
  const [remote, setRemote] = useState<number | null>(null);
  const [override, setOverride] = useState(false);
  const [, bump] = useState(0);
  React.useEffect(() => {
    if (!admin) return;
    fetchRemoteConfig(true).then(() => remoteValue().then(setRemote));
    remoteValue().then(setRemote);
    hasAdminOverride().then(setOverride);
  }, [admin]);
  const stepFree = async (d: number) => { await setAdminFreeA2(getFreeA2() + d); setOverride(true); bump((n) => n + 1); onAdminChange(); };
  const resetFree = async () => { await setAdminFreeA2(null); setOverride(false); bump((n) => n + 1); onAdminChange(); };
  const [code, setCode] = useState('');
  const submitCode = () => {
    if (checkAdminCode(code)) { setCode(''); setTaps(0); onAdmin(true); Alert.alert('Yönetici modu açıldı', 'Tüm seviyeler bu telefonda açık.'); }
    else Alert.alert('Kod yanlış');
  };
  return (
    <>
      <ScreenHeader title="Ayarlar" subtitle="Bildirim durumu, satın alma ve uygulama bilgisi" />

      <Card icon="diamond" title={pro ? 'Kelime Pro · Aktif' : 'Kelime Pro'}
        hint={pro ? 'Desteğin için teşekkürler! Tüm seviyeler açık, reklam yok.' : (prices.yearly ? 'Ömür boyu tek seferlik ödeme ya da yıllık abonelik. Seçimi sen yaparsın.' : 'Tek seferlik ödeme, abonelik yok. Kalıcı olarak açılır.')}>
        {!pro && (
          <View style={s.perks}>
            <Text style={s.perk}>✓ Tüm {WORDS.length} kelime ve cümle, örnek cümleleriyle</Text>
            <Text style={s.perk}>✓ A2'nin devamı, B1, B2, C1, C2, YDS, IELTS</Text>
            <Text style={s.perk}>✓ 💬 Günlük konuşma cümleleri</Text>
            <Text style={s.perk}>✓ Bildirim ve widget için ayrı seviye seçimi</Text>
            <Text style={s.perk}>✓ Reklamsız deneyim</Text>
            <Text style={s.perkFree}>Ücretsiz paket: A1'in tamamı ve A2'den {getFreeA2()} kelime ({freeTotal()} kelime), reklamlı.</Text>
          </View>
        )}
        {!pro && (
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

      <Card icon="speedometer" title="Widget güncellenmiyorsa"
        hint="Bazı telefonlar (Xiaomi, Oppo, Samsung vb.) arka plandaki uygulamaları durdurur. Widget'ın kelimeyi zamanında değiştirmesi için pil kısıtlamasını kaldır.">
        <Text style={s.small}>1. Aşağıdaki düğmeyle uygulama ayarlarını aç.{'\n'}2. Pil / Pil tasarrufu bölümünde "Kısıtlama yok" seç.{'\n'}3. Varsa "Otomatik başlat" seçeneğini aç.{'\n'}4. Son uygulamalar ekranında Kelime Widget'ı kilitle (kartı basılı tut).</Text>
        <View style={s.btnRow}>
          <Pressable style={s.btnGhost} onPress={() => openBatterySettings()}>
            <Text style={s.btnGhostText}>Pil ayarını aç</Text>
          </Pressable>
        </View>
      </Card>

      <Card icon="notifications" title="Bildirim durumu">
        <View style={s.statusRow}>
          <View style={[s.dot, { backgroundColor: granted ? C.success : C.danger }]} />
          <Text style={s.statusText}>{granted ? 'Bildirim izni verildi' : 'Bildirim izni yok'}</Text>
        </View>
        <Text style={s.small}>{st.enabled ? `${count} bildirim planlandı` : 'Bildirimler kapalı (Bugün sekmesinden aç)'}</Text>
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
        <Pressable onPress={() => setTaps((n) => n + 1)}>
          <Text style={s.small}>Kelime Widget · Sürüm {appJson.expo.version}</Text>
        </Pressable>
        {admin && (
          <View style={{ marginTop: 10 }}>
            <Text style={s.small}>Yönetici modu açık (tüm seviyeler).</Text>
            <Text style={s.small}>Play ürünleri → Ömür boyu: {prices.lifetime ?? 'bulunamadı'} · Yıllık abonelik: {prices.yearly ?? 'bulunamadı'}</Text>
            <Text style={s.small}>Fiyatları Play Console → Para kazanma bölümünden değiştirirsin (yeni derleme gerekmez).</Text>
            <View style={{ marginTop: 10 }}>
              <Text style={s.small}>Ücretsiz kullanıcıya açık A2 kelime sayısı: {getFreeA2()} (A2'de toplam 543)</Text>
              <Text style={s.small}>Uzak ayar (tüm kullanıcılar): {remote ?? 'henüz indirilmedi'}{override ? ' · bu telefonda yerel değer kullanılıyor' : ''}</Text>
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 6, flexWrap: 'wrap' }}>
                <Pressable style={s.btnGhost} onPress={() => stepFree(-50)}><Text style={s.btnGhostText}>−50</Text></Pressable>
                <Pressable style={s.btnGhost} onPress={() => stepFree(50)}><Text style={s.btnGhostText}>+50</Text></Pressable>
                <Pressable style={s.btnGhost} onPress={resetFree}><Text style={s.btnGhostText}>Uzak değere dön</Text></Pressable>
              </View>
              <Text style={s.small}>Bu düğmeler yalnızca bu telefonda ücretsiz kullanıcının ne göreceğini dener. Herkes için değiştirmek için GitHub'daki docs/config.json dosyasındaki freeA2Words sayısını değiştir; kullanıcılar en geç 6 saatte alır.</Text>
            </View>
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
        <Text style={s.small}>{WORDS.length} kelime · 5 dil (Türkçe, İngilizce, Almanca, İspanyolca, Fransızca)</Text>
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
