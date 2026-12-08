import React, { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { getFreeA2 } from './entitlement';
import { fetchRemoteConfig, hasAdminOverride, remoteValue, setAdminFreeA2 } from './remoteConfig';
import { C } from './theme';

/** Yönetici: ücretsiz kullanıcıya açık A2 kelime sayısını elle yazarak belirler (bu telefonda dener). */
export function AdminFreeCount({ accent, onChange }: { accent: string; onChange: () => void }) {
  const [text, setText] = useState(String(getFreeA2()));
  const [remote, setRemote] = useState<number | null>(null);
  const [override, setOverride] = useState(false);

  useEffect(() => {
    remoteValue().then(setRemote);
    hasAdminOverride().then(setOverride);
    fetchRemoteConfig(true).then(() => remoteValue().then(setRemote));
  }, []);

  const apply = async () => {
    const n = parseInt(text.replace(/[^0-9]/g, ''), 10);
    if (!Number.isFinite(n) || n < 0 || n > 543) {
      return Alert.alert('Geçersiz sayı', 'A2 seviyesinde 543 kelime var. 0 ile 543 arasında bir sayı yaz.');
    }
    await setAdminFreeA2(n);
    setOverride(true);
    setText(String(getFreeA2()));
    onChange();
    Alert.alert('Uygulandı', `Ücretsiz kullanıcı A2'den ${getFreeA2()} kelime görecek. (Yalnızca bu telefonda. Herkes için docs/config.json dosyasını değiştir.)`);
  };
  const reset = async () => {
    await setAdminFreeA2(null);
    setOverride(false);
    setText(String(getFreeA2()));
    onChange();
  };

  return (
    <View style={s.box}>
      <Text style={s.title}>Yönetici · ücretsiz A2 kelime sayısı</Text>
      <Text style={s.small}>Şu an: {getFreeA2()} / 543{override ? ' (bu telefonda yerel değer)' : ''} · Uzak ayar (herkes): {remote ?? 'henüz indirilmedi'}</Text>
      <View style={s.row}>
        <TextInput
          value={text}
          onChangeText={setText}
          keyboardType="number-pad"
          maxLength={3}
          placeholder="örn. 200"
          placeholderTextColor="rgba(255,255,255,0.4)"
          style={s.input}
        />
        <Pressable style={[s.btn, { backgroundColor: accent }]} onPress={apply}><Text style={s.btnText}>Uygula</Text></Pressable>
        <Pressable style={s.ghost} onPress={reset}><Text style={s.btnText}>Uzak değere dön</Text></Pressable>
      </View>
      <Text style={s.small}>Bu sayı yalnızca bu telefonda ücretsiz kullanıcının ne göreceğini dener (yönetici modunu kapatınca görürsün). Herkes için GitHub'daki docs/config.json içindeki freeA2Words sayısını değiştir; kullanıcılar en geç 6 saatte alır.</Text>
    </View>
  );
}

const s = StyleSheet.create({
  box: { marginTop: 14, padding: 12, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)', gap: 6 },
  title: { color: C.text, fontSize: 14, fontWeight: '800' },
  small: { color: C.muted, fontSize: 12, lineHeight: 17 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginTop: 4 },
  input: { backgroundColor: 'rgba(255,255,255,0.12)', color: '#fff', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, minWidth: 90, fontSize: 16, fontWeight: '700' },
  btn: { borderRadius: 12, paddingHorizontal: 16, paddingVertical: 11 },
  ghost: { borderRadius: 12, paddingHorizontal: 14, paddingVertical: 11, backgroundColor: 'rgba(255,255,255,0.14)' },
  btnText: { color: '#fff', fontWeight: '800', fontSize: 13 },
});
