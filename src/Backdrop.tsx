import React from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Theme } from './theme';

/** Arka plana derinlik katan, yumuşak renkli ışık küreleri (temaya göre renk değiştirir). */
export function Backdrop({ t }: { t: Theme }) {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <LinearGradient
        colors={[`${t.g1}66`, `${t.g1}00`]}
        start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }}
        style={[b.orb, { width: 360, height: 360, top: -140, right: -120 }]}
      />
      <LinearGradient
        colors={[`${t.g2}4D`, `${t.g2}00`]}
        start={{ x: 0.8, y: 0 }} end={{ x: 0.2, y: 1 }}
        style={[b.orb, { width: 420, height: 420, bottom: -180, left: -160 }]}
      />
    </View>
  );
}

const b = StyleSheet.create({
  orb: { position: 'absolute', borderRadius: 999 },
});
