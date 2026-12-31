import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, AppState, Pressable, StyleSheet, Text } from 'react-native';
import { getWidgetInfo } from 'react-native-android-widget';
import { addWidgetToHome } from './pin';
import { L } from '../i18n';

const COLOR = '#f97316';
const count = async () => { try { return (await getWidgetInfo('WheelWidget')).length; } catch { return 0; } };

/**
 * "Mini çarkı ana ekrana ekle" düğmesi: eklenmemişken boş (çerçeveli), basılınca renklenir,
 * widget ana ekrana eklenince dolu ve "✓ eklendi" olur, bir de uyarı verir.
 */
export function AddWheelButton() {
  const [added, setAdded] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const before = useRef(0);
  const pending = useRef(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const stop = () => { if (timer.current) clearInterval(timer.current); timer.current = null; };
  const check = useCallback(async () => {
    const n = await count();
    setAdded(n > 0);
    if (pending.current && n > before.current) {
      pending.current = false; stop(); setWaiting(false);
      Alert.alert(L('Eklendi ✓'), L('Mini çark ana ekranına eklendi. Ana ekrana dönüp oynayabilirsin.'));
    }
  }, []);

  useEffect(() => {
    void check();
    const sub = AppState.addEventListener('change', (st) => { if (st === 'active') void check(); });
    return () => { sub.remove(); stop(); };
  }, [check]);

  const press = async () => {
    before.current = await count();
    pending.current = true;
    setWaiting(true);
    await addWidgetToHome('WheelWidget');
    // Bazı telefonlar (Xiaomi gibi) pencere açmadan ekler: kısa süre kendimiz de kontrol ederiz
    stop();
    let tries = 0;
    timer.current = setInterval(() => {
      tries += 1;
      void check();
      if (tries >= 20) { stop(); setWaiting(false); }
    }, 1000);
  };

  return (
    <Pressable onPress={press} style={({ pressed }) => [s.btn, (pressed || waiting || added) && s.on]}>
      <Text style={s.text}>
        {waiting ? L('⏳ Ekleniyor…') : added ? L('✓ Mini çark ana ekranda (bir tane daha ekle)') : L('🎡 Mini çarkı ana ekrana ekle')}
      </Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  btn: { borderRadius: 16, paddingVertical: 13, alignItems: 'center', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.3)', backgroundColor: 'transparent', marginBottom: 14, paddingHorizontal: 10 },
  on: { backgroundColor: COLOR, borderColor: COLOR },
  text: { color: '#fff', fontSize: 15, fontWeight: '800', textAlign: 'center' },
});
