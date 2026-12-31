import React from 'react';
import { View } from 'react-native';
import { Chip } from './ui';
import { L, UiPref, setUiPref, uiPref } from './i18n';

/** Uygulama (menü) dili: telefonun dili, Türkçe ya da İngilizce. */
export function LangSwitch({ accent }: { accent: string }) {
  const options: { id: UiPref; label: string }[] = [
    { id: 'auto', label: L('Telefonun dili') },
    { id: 'tr', label: '🇹🇷 Türkçe' },
    { id: 'en', label: '🇬🇧 English' },
  ];
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {options.map((o) => <Chip key={o.id} accent={accent} label={o.label} on={uiPref() === o.id} onPress={() => { void setUiPref(o.id); }} />)}
    </View>
  );
}
