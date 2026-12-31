import React, { useState } from 'react';
import { Alert, Platform, Switch, Text, View } from 'react-native';
import { AddWheelButton } from '../widget/AddWheelButton';
import { LANGS, Lang } from '../words';
import { LevelPicker } from '../LevelPicker';
import { levelsPatch } from '../levelChange';
import { poolFor } from '../wordPicker';
import { getFree } from '../entitlement';
import { AdminFreeCount } from '../AdminFreeCount';
import { Card, Chip, Row, ScreenHeader, Segmented, Stepper } from '../ui';
import { C } from '../theme';
import { StyleSheet } from 'react-native';
import { ScreenProps } from './types';
import { L, lz } from '../i18n';

const INTERVALS = lz([
  { label: '5 dk', min: 5 }, { label: '10 dk', min: 10 }, { label: '15 dk', min: 15 },
  { label: '30 dk', min: 30 }, { label: '1 saat', min: 60 }, { label: '2 saat', min: 120 },
]);
const COUNTS = lz([
  { label: '1', n: 1 }, { label: '2', n: 2 }, { label: '3', n: 3 }, { label: '5', n: 5 },
  { label: '7', n: 7 }, { label: '10', n: 10 }, { label: 'Sınırsız', n: 0 },
]);

/** "İçerik" ekranı: hangi diller, hangi seviye, ne gösterilsin, kaç tane, ne sıklıkla. */
export function Content({ st, t, update, pro, onBuy, admin, onAdminChange }: ScreenProps) {
  const [part, setPart] = useState<'general' | 'notif' | 'widget'>('general');
  const names = Object.fromEntries(LANGS.map((l) => [l.code, l.name]));

  const toggleLang = (code: Lang) => {
    const has = st.langs.includes(code);
    if (has && st.langs.length <= 2) return Alert.alert(L('En az 2 dil seçmelisin'));
    if (!has && st.langs.length >= 5) return Alert.alert(L('En fazla 5 dil seçebilirsin'));
    const langs = has ? st.langs.filter((l) => l !== code) : [...st.langs, code];
    if (poolFor({ ...st, langs }).length === 0) return Alert.alert(L('Kelime kalmıyor'), L('Bu dil kombinasyonunda seçili seviyelerde hiç kelime yok (İspanyolca, Fransızca ve Arapça her seviyede bulunmaz). Önce A1, A2 veya B1 seviyesini seç.'));
    update({ langs });
  };
  const setPrimary = (code: Lang) => update({ langs: [code, ...st.langs.filter((l) => l !== code)] });

  const count = st.visibleCount; // 0 = sınırsız
  const maxEx = Math.max(1, count || 10);
  const exCount = Math.min(Math.max(1, st.exampleCount), maxEx);

  return (
    <>
      <ScreenHeader emoji="🎯" title={L('İçerik')} subtitle={L('Önce genel ayarlar, sonra bildirim ve widget\'a özel olanlar.')} />

      <View style={{ marginBottom: 14 }}>
        <Segmented accent={t.accent} value={part} onChange={setPart} options={[{ id: 'general', label: L('📚 Genel') }, { id: 'notif', label: L('🔔 Bildirim') }, { id: 'widget', label: L('🧩 Widget') }]} />
      </View>
      {part === 'general' && (
        <>
      <Card icon="language" title={L('Diller')} hint={L('2 ile 5 dil seç')}>
        <Row cols={2}>
          {LANGS.map((l) => (
            <Chip key={l.code} accent={t.accent} label={`${l.flag} ${l.name}`} on={st.langs.includes(l.code)} onPress={() => toggleLang(l.code)} />
          ))}
        </Row>
        <Text style={s.sub}>{L('Ana dil (en büyük yazılır)')}</Text>
        <Row>
          {st.langs.map((code, i) => (
            <Chip key={code} accent={t.accent} label={`${i === 0 ? '★ ' : ''}${names[code]}`} on={i === 0} onPress={() => setPrimary(code)} />
          ))}
        </Row>
      </Card>

      <Card icon="stats-chart" title={st.widgetSeparate && pro ? L('Seviye (bildirim)') : L('Seviye')}
        hint={st.levels.includes('DAILY') && pro ? L('Günlük konuşma açık: yalnızca kullanışlı konuşma cümleleri gelir. Bir seviyeye dokununca kelimelere dönersin.') : st.langs.some((l) => l === 'es' || l === 'fr' || l === 'ar')
          ? L('İspanyolca, Fransızca ve Arapça seçiliyken yalnızca çevirisi hazır olanlar gelir. Arapça şimdilik A1-B1 seviyelerinin yaygın kelimelerinde var; diğerleri zamanla eklenir.')
          : pro ? L('Bir ya da birkaç seviye seç. YDS, YÖKDİL, TOEFL, TOEIC, IELTS ve Almanca sınavları için.') : L('Ücretsiz pakette A1\'den {0}, A2\'den {1} kelime açık. 🔒 ve kısmen kilitli seviyeler Pro ile tamamen açılır.', getFree('A1'), getFree('A2'))}>
        <LevelPicker levels={st.levels} pro={pro} accent={t.accent} onChange={(levels) => { const r = levelsPatch(levels, st.langs); if (poolFor({ ...st, ...r.patch }).length === 0) { Alert.alert(L('Kelime kalmıyor'), L('Seçili dillerde bu seviyelerde kelime yok. Arapça, İspanyolca ve Fransızca için A1-B1 seviyelerini seç ya da bu dilleri kapat.')); return; } update(r.patch); if (r.droppedLangs) Alert.alert(L('Günlük konuşma'), L('Bu cümleler Türkçe, İngilizce ve Almancadır. İspanyolca ve Fransızca seçimin kaldırıldı.')); }} onBuy={onBuy} />
        {admin && <AdminFreeCount accent={t.accent} onChange={onAdminChange} />}
      </Card>

      <Card icon="repeat" title={L('Döngü uzunluğu')} hint={L('Her seviyede çok kelime var. Döngünün çok uzun sürmesini istemezsen her seviyeden yalnızca ilk kelimeler gelsin.')}>
        <Text style={s.label}>{L('Her seviyeden kaç kelime döngüye girsin?')}</Text>
        <Row cols={4}>
          {[{ l: '100', n: 100 }, { l: '200', n: 200 }, { l: '300', n: 300 }, { l: '400', n: 400 }, { l: '500', n: 500 }, { l: '700', n: 700 }, { l: L('Hepsi'), n: 0 }].map((c) => (
            <Chip key={c.n} accent={t.accent} label={c.l} on={(st.levelLimit ?? 0) === c.n} onPress={() => update({ levelLimit: c.n })} />
          ))}
        </Row>
      </Card>

      <Card icon="albums" title={L('Ne gösterilsin?')}>
        <Segmented
          accent={t.accent}
          value={st.showExamples ? 'both' : 'word'}
          onChange={(v) => update({ showExamples: v === 'both' })}
          options={[{ id: 'word', label: L('Sadece kelime') }, { id: 'both', label: L('Kelime + cümle') }]}
        />
        <Text style={s.hint}>
          {st.showExamples
            ? L('Kelimenin altında, seçtiğin her dilde bir örnek cümle görünür.')
            : L('Yalnızca kelimeler ve karşılıkları görünür.')}
        </Text>

        {st.showExamples && (
          <View style={s.block}>
            <Text style={s.label}>{L('Kaç kelimenin altında cümle olsun?')}</Text>
            <Stepper
              valueText={String(exCount)}
              onMinus={() => update({ exampleCount: Math.max(1, exCount - 1) })}
              onPlus={() => update({ exampleCount: Math.min(maxEx, exCount + 1) })}
            />
            <Text style={s.hint}>
              {L('Örnek: {0} kelime görünür, ilk {1} tanesinin altında cümlesi olur. Widget yeterince yüksek değilse sığmayanlar gizlenir.', Math.max(count, exCount), exCount)}
            </Text>
          </View>
        )}
      </Card>

        </>
      )}
      {part === 'notif' && (
        <>
      <Card icon="notifications" title={L('Bildirimde kaç kelime?')}>
        <View>
          <Text style={s.label}>{L('Bildirimde aynı anda kaç kelime kalsın?')}</Text>
          <Row cols={4}>
            {COUNTS.map((c) => (
              <Chip key={c.n} accent={t.accent} label={c.label} on={count === c.n} onPress={() => update({ visibleCount: c.n })} />
            ))}
          </Row>
          <Text style={s.hint}>
            {count > 0
              ? L('Bildirim panelinde en yeni {0} kelime kalır. Yenisi gelince en eskisi silinir.', count)
              : L('Sınırsız: bildirimler sen silene kadar birikir.')}
          </Text>
        </View>
        <View style={s.block}>
          <Text style={s.label}>{L('Bildirimde ne görünsün?')}</Text>
          <Segmented
            accent={t.accent}
            value={st.showExamples ? 'both' : 'word'}
            onChange={(v) => update({ showExamples: v === 'both' })}
            options={[{ id: 'word', label: L('Sadece kelime') }, { id: 'both', label: L('Kelime + cümle') }]}
          />
          <Text style={s.hint}>{L('Bildirim ekranın üstünden açılmıyorsa telefon ayarlarından Kelime Pop için "Kayan bildirim" iznini aç.')}</Text>
        </View>

      </Card>

      <Card icon="timer" title={L('Bildirim zamanlaması')}>
        <Text style={s.label}>{L('Bildirim: ne sıklıkla yeni kelime gelsin?')}</Text>
        <Row cols={3}>
          {INTERVALS.map((i) => (
            <Chip key={i.min} accent={t.accent} label={i.label} on={st.intervalMin === i.min} onPress={() => update({ intervalMin: i.min })} />
          ))}
        </Row>
        <View style={s.block}>
          <Text style={s.label}>{L('Bildirim hangi saatler arasında gelsin?')}</Text>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <Stepper label={L('Başlangıç')} valueText={`${String(st.startHour).padStart(2, '0')}:00`}
              onMinus={() => update({ startHour: Math.max(0, st.startHour - 1) })}
              onPlus={() => update({ startHour: Math.min(st.endHour - 1, st.startHour + 1) })} />
            <Stepper label={L('Bitiş')} valueText={`${String(st.endHour).padStart(2, '0')}:00`}
              onMinus={() => update({ endHour: Math.max(st.startHour + 1, st.endHour - 1) })}
              onPlus={() => update({ endHour: Math.min(24, st.endHour + 1) })} />
          </View>
        </View>
      </Card>
        </>
      )}
      {part === 'widget' && (
        <>
      {Platform.OS === 'android' && (
        <Card icon="game-controller" title={L('Mini çark widget\'ı')} hint={L('Ana ekranda bir kelime ve 3 şık. Dokun, doğru mu yanlış mı gör, Sonraki ile devam et. Uygulamayı açmadan oyna.')}>
          <AddWheelButton />
        </Card>
      )}
      <Card icon="apps" title={L('Widget için ayrı seviye')}
        hint={pro ? L('Bildirimde bir seviye, widget\'ta başka bir seviye gelsin. Örnek: bildirimde A1-A2, widget\'ta YDS-IELTS.') : L('Pro ile bildirim ve widget için ayrı seviye seçebilirsin. Örnek: bildirimde A1-A2, widget\'ta YDS-IELTS.')}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={[s.label, { marginBottom: 0, flex: 1 }]}>{pro ? L('Widget kendi seviyesini kullansın') : L('🔒 Pro ile açılır')}</Text>
          <Switch
            value={pro && st.widgetSeparate}
            onValueChange={(v) => {
              if (!pro) {
                Alert.alert(L('Pro ile açılır'), L('Bildirim ve widget için ayrı seviye seçmek Kelime Pro ile açılır. Tek seferlik ödeme, reklamlar da kalkar.'), [{ text: L('Vazgeç'), style: 'cancel' }, { text: L('Pro\'yu gör'), onPress: onBuy }]);
                return;
              }
              update({ widgetSeparate: v, widgetLevels: v && !st.widgetLevels?.length ? st.levels : st.widgetLevels });
            }}
            trackColor={{ true: t.accent, false: 'rgba(255,255,255,0.2)' }}
            thumbColor="#fff"
          />
        </View>
        {pro && st.widgetSeparate && (
          <View style={{ marginTop: 12 }}>
            <Text style={s.sub}>{L('Widget\'ta gelecek seviyeler')}</Text>
            <LevelPicker levels={st.widgetLevels} pro={pro} accent={t.accent} onChange={(widgetLevels) => update({ widgetLevels })} onBuy={onBuy} />
          </View>
        )}
      </Card>

      <Card icon="apps" title={L('Widget\'ta kaç kelime?')}>
        <View>
          <Text style={s.label}>{L('Widget\'ta aynı anda kaç kelime görünsün?')}</Text>
          <Row cols={4}>
            {COUNTS.filter((c) => c.n > 0 && c.n <= 5).map((c) => (
              <Chip key={c.n} accent={t.accent} label={c.label} on={(st.widgetVisibleCount ?? 1) === c.n} onPress={() => update({ widgetVisibleCount: c.n })} />
            ))}
          </Row>
          <Text style={s.hint}>{L('Widget küçükse 1 kelime en rahat okunur.')}</Text>
        </View>

      </Card>

      <Card icon="timer" title={L('Widget zamanlaması')}>
        <View>
          <Text style={s.label}>{L('Widget: kelime ne sıklıkla değişsin?')}</Text>
          <Row cols={3}>
            {INTERVALS.map((i) => (
              <Chip key={i.min} accent={t.accent} label={i.label} on={st.widgetIntervalMin === i.min} onPress={() => update({ widgetIntervalMin: i.min })} />
            ))}
          </Row>
          <Text style={s.hint}>{L('Widget en sık 5 dakikada bir yenilenir. Telefonun pil ayarları gecikmeye neden olabilir.')}</Text>
        </View>
      </Card>
        </>
      )}
    </>
  );
}

const s = StyleSheet.create({
  sub: { color: C.muted, fontSize: 13, marginTop: 16, marginBottom: 8 },
  label: { color: C.text, fontSize: 14, fontWeight: '700', marginBottom: 10 },
  hint: { color: C.muted, fontSize: 13, lineHeight: 18, marginTop: 10 },
  block: { marginTop: 18 },
});
