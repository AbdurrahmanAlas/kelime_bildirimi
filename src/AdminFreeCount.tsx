import React, { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { getFree } from './entitlement';
import { fetchRemoteConfig, hasAdminOverride, remoteValue, setAdminFree } from './remoteConfig';
import { C } from './theme';

const MAX = { A1: 526, A2: 543 } as const;

/** Yönetici: ücretsiz kullanıcıya açık A1 ve A2 kelime sayılarını elle yazarak belirler (bu telefonda dener). */
export function AdminFreeCount({ accent, onChange }: { accent: string; onChange: () => void }) {
  const [a1, setA1] = useState(String(getFree('A1')));
  const [a2, setA2] = useState(String(getFree('A2')));
  const [remote, setRemote] = useState<string>('henüz indirilmedi');
  const [override, setOverride] = useState(false);

  const refreshInfo = async () => {
    const r = await remoteValue();
    setRemote(r ? `A1 ${r.A1 ?? '-'} · A2 ${r.A2 ?? '-'}` : 'henüz indirilmedi');
    setOverride(await hasAdminOverride());
  };
  useEffect(() => {
    refreshInfo();
    fetchRemoteConfig(true).then(refreshInfo);
  }, []);

  const apply = async () => {
    const n1 = parseInt(a1.replace(/[^0-9]/g, ''), 10);
    const n2 = parseInt(a2.replace(/[^0-9]/g, ''), 10);
    if (!(n1 >= 0 && n1 <= MAX.A1) || !(n2 >= 0 && n2 <= MAX.A2)) {
      return Alert.alert('Geçersiz sayı', `A1'de ${MAX.A1}, A2'de ${MAX.A2} kelime var. A1 için 0-${MAX.A1}, A2 için 0-${MAX.A2} arasında yaz.`);
    }
    await setAdminFree({ A1: n1, A2: n2 });
    await refreshInfo();
    setA1(String(getFree('A1'))); setA2(String(getFree('A2')));
    onChange();
    Alert.alert('Uygulandı', `Ücretsiz kullanıcı A1'den ${getFree('A1')}, A2'den ${getFree('A2')} kelime görecek. (Yalnızca bu telefonda. Herkes için docs/config.json dosyasını değiştir.)`);
  };
  const reset = async () => {
    await setAdminFree(null);
    await refreshInfo();
    setA1(String(getFree('A1'))); setA2(String(getFree('A2')));
    onChange();
  };

  return (
    <View style={s.box}>
      <Text style={s.title}>Yönetici · ücretsiz kelime sayıları</Text>
      <Text style={s.small}>Şu an: A1 {getFree('A1')}/{MAX.A1} · A2 {getFree('A2')}/{MAX.A2}{override ? ' (bu telefonda yerel değer)' : ''}</Text>
      <Text style={s.small}>Uzak ayar (herkes): {remote}</Text>
      <View style={s.row}>
        <View style={s.field}>
          <Text style={s.label}>A1</Text>
          <TextInput value={a1} onChangeText={setA1} keyboardType="number-pad" maxLength={3} placeholder="150" placeholderTextColor="rgba(255,255,255,0.4)" style={s.input} />
        </View>
        <View style={s.field}>
          <Text style={s.label}>A2</Text>
          <TextInput value={a2} onChangeText={setA2} keyboardType="number-pad" maxLength={3} placeholder="100" placeholderTextColor="rgba(255,255,255,0.4)" style={s.input} />
        </View>
      </View>
      <View style={s.row}>
        <Pressable style={[s.btn, { backgroundColor: accent }]} onPress={apply}><Text style={s.btnText}>Uygula</Text></Pressable>
        <Pressable style={s.ghost} onPress={reset}><Text style={s.btnText}>Uzak değere dön</Text></Pressable>
      </View>
      <Text style={s.small}>Bu sayılar yalnızca bu telefonda ücretsiz kullanıcının ne göreceğini dener (yönetici modunu kapatınca görürsün). Herkes için GitHub'daki docs/config.json içindeki freeA1Words ve freeA2Words sayılarını değiştir; kullanıcılar en geç 6 saatte alır.</Text>
    </View>
  );
}

const s = StyleSheet.create({
  box: { marginTop: 14, padding: 12, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)', gap: 6 },
  title: { color: C.text, fontSize: 14, fontWeight: '800' },
  small: { color: C.muted, fontSize: 12, lineHeight: 17 },
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, flexWrap: 'wrap', marginTop: 4 },
  field: { gap: 4 },
  label: { color: C.muted, fontSize: 12, fontWeight: '700' },
  input: { backgroundColor: 'rgba(255,255,255,0.12)', color: '#fff', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, minWidth: 90, fontSize: 16, fontWeight: '700' },
  btn: { borderRadius: 12, paddingHorizontal: 16, paddingVertical: 11 },
  ghost: { borderRadius: 12, paddingHorizontal: 14, paddingVertical: 11, backgroundColor: 'rgba(255,255,255,0.14)' },
  btnText: { color: '#fff', fontWeight: '800', fontSize: 13 },
});
