import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C } from '../theme';
import { Lang, WORDS } from '../words';
import { PLevel } from '../grades';
import { clueFor } from '../storage';
import { uiLang, L } from '../i18n';
import { speak } from '../speech';
import { addXp, markKnown } from '../progress';
import { updateWeak } from '../quiz';
import { afterGame, noteGameDone } from '../ads';
import { COUNTDOWN, Me, Room, colorOf, createRoom, getRoom, joinRoom, loadMe, saveMe, serverNow, standings, startRoom, updatePlayer } from '../room';
import { KOSU_HTML } from '../kosu/html';
import { RACE_SECS, RUN_GAME, RunConfig, injectConfig, isRunRoom, raceConfig, soloConfig } from '../kosu/data';
import { ScreenProps } from './types';

const SAVE_KEY = 'kosu.v1';
const RACE_LEVELS: PLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'YDS', 'IELTS', 'G1', 'G2', 'G5', 'G7'];
const msgOf = (e: unknown) => (e instanceof Error ? e.message : String(e));

type Mode = 'solo' | 'lobby' | 'race';

/** Kelime Koşusu: tam ekran oyun (WebView) ve arkadaşla yarış odası. */
export function KosuScreen(props: ScreenProps & { onClose: () => void }) {
  const { st, pro, t, onBuy, onClose } = props;
  const insets = useSafeAreaInsets();
  const web = useRef<WebView<{}>>(null);
  const [mode, setMode] = useState<Mode>('solo');
  const [save, setSave] = useState<unknown>(undefined); // undefined: henüz okunmadı
  const saveRef = useRef<unknown>(null);
  const [to, setTo] = useState<Lang>(() => {
    const native = clueFor(st, 'en') === 'en' ? 'tr' : clueFor(st, 'en');
    return st.langs.find((l) => l !== native) ?? 'en';
  });
  const from = clueFor(st, to);
  const ui = uiLang();

  // ---- yarış durumu
  const [me, setMe] = useState<Me | null>(null);
  const [code, setCode] = useState<string | null>(null);
  const [room, setRoom] = useState<Room | null>(null);
  const [entry, setEntry] = useState('');
  const [level, setLevel] = useState<PLevel>('A1');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(Date.now());
  const waiting = useRef(false);
  const writes = useRef<Promise<unknown>>(Promise.resolve()); // ilerleme yazıları sırayla

  useEffect(() => {
    AsyncStorage.getItem(SAVE_KEY).then((s) => JSON.parse(s ?? 'null')).catch(() => null).then((s) => { saveRef.current = s; setSave(s); });
    void loadMe().then(setMe);
  }, []);

  useEffect(() => {
    if (!code) return;
    let alive = true;
    const pull = () => getRoom(code).then((r) => { if (alive && r) { setRoom(r); setNote(''); } }).catch((e) => { if (alive) setNote(msgOf(e)); });
    const h = setInterval(pull, 1500);
    void pull();
    return () => { alive = false; clearInterval(h); };
  }, [code]);

  const mine = me ? room?.p?.[me.pid] : undefined;
  const startsIn = room?.start ? room.start + COUNTDOWN - serverNow() : null;
  const counting = startsIn !== null && startsIn > 0;
  useEffect(() => {
    if (!counting) return;
    const h = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(h);
  }, [counting]);

  const beginRace = () => {
    if (!me || !code) return;
    waiting.current = false;
    setMode('race');
    void updatePlayer(code, me.pid, { b: 1 }).catch(() => {});
  };
  useEffect(() => {
    if (mode !== 'lobby' || !room || !mine) return;
    if (!room.start || counting) waiting.current = true;
    else if (waiting.current && !mine.b) beginRace();
  }, [room, now, mode]);

  // Yarışta rakiplerin yerini oyuna ilet
  useEffect(() => {
    if (mode !== 'race' || !room || !me) return;
    const others = Object.entries(room.p ?? {}).filter(([id]) => id !== me.pid).map(([id, p]) => {
      const [dist, veh] = (p.m ?? '').split('|');
      return { id, name: p.n, color: colorOf(p.k), score: p.s ?? 0, dist: Number(dist) || 0, veh: Number(veh) || 0 };
    });
    web.current?.injectJavaScript(`window.kosuRakipler&&window.kosuRakipler(${JSON.stringify(others).replace(/</g, '\\u003c')});true;`);
  }, [room, mode, me]);

  const raceRoom = mode === 'race' ? room : null;
  const config: RunConfig | null = useMemo(() => {
    if (save === undefined) return null;
    if (mode === 'solo') return soloConfig({ ui, to, from, langs: st.langs, pro, save: saveRef.current });
    if (!raceRoom || !me) return null;
    return raceConfig({ ui, to: raceRoom.f, from: raceRoom.c, level: raceRoom.l as PLevel, seed: raceRoom.s, color: colorOf(raceRoom.p?.[me.pid]?.k ?? 0), save: saveRef.current });
    // Oda her tazelendiğinde oyun yeniden kurulmasın: yalnızca oda (tohum) değişince.
  }, [save === undefined, mode, to, from, pro, raceRoom?.s]);
  const html = useMemo(() => (config ? injectConfig(KOSU_HTML, config) : null), [config]);

  const close = useCallback(() => { void afterGame(pro).then(onClose); }, [pro, onClose]);

  const leaveRoom = () => { setCode(null); setRoom(null); setNote(''); waiting.current = false; };

  const back = () => {
    if (mode === 'race') {
      return Alert.alert(L('Yarıştan çıkılsın mı?'), L('Çıkarsan bu yarışa geri dönemezsin.'), [
        { text: L('Oyuna devam'), style: 'cancel' },
        { text: L('Çık'), style: 'destructive', onPress: () => setMode('lobby') },
      ]);
    }
    if (mode === 'lobby') { if (code) leaveRoom(); else setMode('solo'); return; }
    close();
  };

  const queue = (fn: () => Promise<unknown>) => { writes.current = writes.current.then(fn).catch(() => {}); };

  const onMessage = (ev: WebViewMessageEvent) => {
    let m: any;
    try { m = JSON.parse(ev.nativeEvent.data); } catch { return; }
    if (m.t === 'speak') speak(String(m.text), m.lang as Lang);
    else if (m.t === 'save') {
      saveRef.current = m.save;
      void AsyncStorage.setItem(SAVE_KEY, JSON.stringify(m.save)).catch(() => {});
      // oyunda yazılan isim yarış odasında da kullanılır
      const name = typeof m.save?.isim === 'string' ? m.save.isim.slice(0, 14) : '';
      if (me && name && name !== me.name) persist({ ...me, name });
    }
    else if (m.t === 'answer') {
      const en = String(m.en);
      queue(async () => {
        if (m.ok) { await markKnown([en]); await updateWeak([], [en]); await addXp(3); }
        else await updateWeak([en], []);
      });
    } else if (m.t === 'lang') setTo(m.lang as Lang);
    else if (m.t === 'buy') { onClose(); onBuy(); }
    else if (m.t === 'race') setMode('lobby');
    else if (m.t === 'exit') back();
    else if (m.t === 'tick' && code && me) void updatePlayer(code, me.pid, { s: m.score, r: m.right, m: `${m.dist}|${m.veh}` }).catch(() => {});
    else if (m.t === 'end') {
      void noteGameDone(pro);
      if (mode === 'race' && code && me) {
        void updatePlayer(code, me.pid, { d: 1, s: m.score, r: m.right, o: m.total, ms: m.ms }).catch((e) => setNote(msgOf(e)));
        setMode('lobby');
      }
    }
  };

  const persist = (next: Me) => { setMe(next); void saveMe(next); };
  const myName = me?.name.trim() || L('Oyuncu');
  const open = async (fn: () => Promise<string>) => {
    if (busy || !me) return;
    setBusy(true); setNote('');
    try {
      const c = await fn();
      setRoom(null); waiting.current = false; setEntry(''); setCode(c);
    } catch (e) { setNote(msgOf(e)); }
    setBusy(false);
  };
  const create = () => open(() => createRoom({ g: RUN_GAME as never, s: Math.floor(Math.random() * 2147483647), l: level, f: to, c: from, x: String(RACE_SECS), v: WORDS.length, n: '' }, me!.pid, myName));
  const join = () => open(async () => {
    const found = await getRoom(entry);
    if (found && !isRunRoom(found)) throw new Error(L('Bu kod başka bir oyunun odası.'));
    await joinRoom(entry, me!.pid, myName, WORDS.length);
    return entry;
  });

  const button = (label: string, onPress: () => void, color: string, disabled?: boolean) => (
    <Pressable onPress={onPress} disabled={disabled} style={[s.btn, { backgroundColor: color }, disabled && { opacity: 0.5 }]}>
      <Text style={s.btnText}>{label}</Text>
    </Pressable>
  );

  const lobby = () => (
    <ScrollView contentContainerStyle={s.lobby} keyboardShouldPersistTaps="handled">
      <Pressable onPress={back} hitSlop={10}><Text style={s.back}>‹ {L('Geri')}</Text></Pressable>
      <Text style={s.title}>⚔️ {L('Koşu yarışı')}</Text>
      {!code ? (
        <>
          <Text style={s.label}>{L('Takma adın')}</Text>
          <TextInput value={me?.name ?? ''} onChangeText={(name) => { if (!me) return; persist({ ...me, name: name.slice(0, 14) }); saveRef.current = { ...(saveRef.current as object), isim: name.slice(0, 14) }; }} style={s.input} maxLength={14} placeholder={L('Örn. Ali')} placeholderTextColor={C.muted} />
          <Text style={s.label}>{L('ODAYA KATIL')}</Text>
          <TextInput value={entry} onChangeText={(v) => setEntry(v.replace(/\D/g, '').slice(0, 4))} keyboardType="number-pad" style={s.input} maxLength={4} placeholder="0000" placeholderTextColor={C.muted} />
          {button(L('Gir'), join, t.accent, busy || entry.length !== 4)}
          <Text style={s.label}>{L('YA DA YENİ ODA KUR')}</Text>
          <View style={s.chips}>
            {RACE_LEVELS.map((l) => (
              <Pressable key={l} onPress={() => setLevel(l)} style={[s.chip, level === l && { backgroundColor: t.accent }]}><Text style={s.chipText}>{l.startsWith('G') ? L('{0}. sınıf', l.slice(1)) : l}</Text></Pressable>
            ))}
          </View>
          {button(busy ? L('Bekle…') : L('🏠 Oda kur'), create, '#22c55e', busy)}
        </>
      ) : (
        <>
          <Text style={s.code}>{code}</Text>
          {button(L('📤 Kodu arkadaşlarına gönder'), () => void Share.share({ message: L('🏃 Kelime Koşusu yarışına gel!\n\n🔑 Oda kodu: {0}\n\nUygulamada: Öğren → Kelime Koşusu → Arkadaşınla yarış.', code) }), 'rgba(255,255,255,0.18)')}
          {!room || !mine ? <Text style={s.hint}>{L('Bağlanıyor…')}</Text> : (
            <>
              {counting ? <Text style={s.count}>{Math.min(3, Math.max(1, Math.ceil(startsIn! / 1000)))}</Text>
                : mine.d ? <Text style={s.label}>{L('🏆 SIRALAMA')}</Text>
                : mine.b ? <Text style={s.hint}>{L('Oyunu yarıda bıraktın. Yeni yarış için yeni oda kur.')}</Text>
                : room.start ? button(L('▶ Oyna'), beginRace, t.accent)
                : room.host === me!.pid ? button(L('🚀 Herkes geldi, başlat'), () => { waiting.current = true; void startRoom(code).catch((e) => setNote(msgOf(e))); }, '#22c55e')
                : <Text style={s.hint}>{L('⏳ Odayı kuran başlatınca oyun kendiliğinden açılacak')}</Text>}
              {standings(room).map(([id, p], i) => (
                <View key={id} style={[s.player, { borderColor: colorOf(p.k) }]}>
                  <Text style={[s.playerName, { color: colorOf(p.k) }]}>{i + 1}. {p.n}{id === me!.pid ? L(' (sen)') : ''}</Text>
                  <Text style={s.playerName}>{p.d ? `🏁 ${p.s} · ✅ ${p.r}/${p.o}` : p.b ? `${p.s ?? 0}…` : L('hazır')}</Text>
                </View>
              ))}
            </>
          )}
        </>
      )}
      {note ? <Text style={s.note}>{note}</Text> : null}
    </ScrollView>
  );

  return (
    <Modal visible animationType="slide" onRequestClose={back}>
      <View style={[s.root, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
        {mode === 'lobby' ? lobby() : html ? (
          <WebView<{}>
            ref={web}
            key={mode === 'race' ? `race-${code}` : `solo-${to}`}
            source={{ html, baseUrl: 'https://kosu.local/' }}
            originWhitelist={['*']}
            onMessage={onMessage}
            mediaPlaybackRequiresUserAction={false}
            allowsInlineMediaPlayback
            overScrollMode="never"
            bounces={false}
            scrollEnabled={false}
            setSupportMultipleWindows={false}
            onRenderProcessGone={close}
            onContentProcessDidTerminate={close}
            style={s.web}
          />
        ) : null}
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0b1e33' },
  web: { flex: 1, backgroundColor: '#0b1e33' },
  lobby: { padding: 18, paddingBottom: 40 },
  back: { color: '#fff', fontSize: 17, fontWeight: '800' },
  title: { color: '#fff', fontSize: 26, fontWeight: '900', textAlign: 'center', marginVertical: 12 },
  label: { color: C.muted, fontSize: 12, fontWeight: '800', letterSpacing: 1, marginTop: 14, marginBottom: 8 },
  input: { color: '#fff', fontSize: 20, fontWeight: '800', textAlign: 'center', backgroundColor: C.card, borderRadius: 16, borderWidth: 1, borderColor: C.cardBorder, paddingVertical: 10, marginBottom: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  chip: { borderRadius: 14, borderWidth: 1, borderColor: C.cardBorder, backgroundColor: C.card, paddingHorizontal: 14, paddingVertical: 9 },
  chipText: { color: '#fff', fontWeight: '800' },
  btn: { borderRadius: 18, paddingVertical: 15, alignItems: 'center', marginTop: 6 },
  btnText: { color: '#fff', fontSize: 17, fontWeight: '900' },
  code: { color: '#fff', fontSize: 52, fontWeight: '900', letterSpacing: 12, textAlign: 'center' },
  count: { color: '#fff', fontSize: 90, fontWeight: '900', textAlign: 'center' },
  hint: { color: C.muted, textAlign: 'center', marginVertical: 14 },
  player: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: C.card, borderRadius: 16, borderWidth: 2, padding: 14, marginTop: 10 },
  playerName: { color: '#fff', fontSize: 16, fontWeight: '800' },
  note: { color: '#fed7aa', marginTop: 12, textAlign: 'center', fontWeight: '700' },
});
