import React, { useEffect, useState } from 'react';
import { Pressable, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { C } from '../theme';
import { LANGS, LEVEL_SHORT, Lang, Level } from '../words';
import { Card, Chip, Pulse, Row, ScreenHeader } from '../ui';
import { ScreenProps } from './types';
import { WheelGame } from './Wheel';
import { PuzzleGame } from './Puzzle';
import { Quiz } from './Quiz';
import { QUIZ_LEVELS } from '../quiz';
import { PUZZLE_LANGS, DIFFS } from '../puzzle';
import { WHEEL_TIMES } from '../wheel';
import {
  Challenge, ChallengeRun, GAME_LABEL, Game, Item, Res, Store, addResult, challengeId, decodeChallenge, decodeResult, encodeChallenge, fmtTime,
  loadChallenges, newChallenge, parseText, rank, saveChallenges, shareText,
} from '../challenge';

const flag = (l: Lang) => LANGS.find((x) => x.code === l)?.flag ?? '';
const MEDAL = ['🥇', '🥈', '🥉'];

/** Meydan okuma: arkadaşlarınla aynı soruları, farklı zamanlarda çöz; skorları karşılaştır. Sunucu gerekmez. */
export function ChallengeScreen(props: ScreenProps & { onBack: () => void }) {
  const { st, t, onBack } = props;
  const [store, setStore] = useState<Store | null>(null);
  const [active, setActive] = useState<string | null>(null);
  const [mine, setMine] = useState<{ id: string; res: Res } | null>(null);
  const [game, setGame] = useState<Game>('wheel');
  const [lv, setLv] = useState<Level | 'ALL'>('ALL');
  const [find, setFind] = useState<Lang>(PUZZLE_LANGS.includes(st.langs[0]) ? st.langs[0] : 'en');
  const [x, setX] = useState<Record<Game, string>>({ wheel: '1', puzzle: 'mid', quiz: '0' });
  const [paste, setPaste] = useState('');
  const [note, setNote] = useState('');
  const clue: Lang = st.langs.find((l) => l !== find) ?? (find === 'tr' ? 'en' : 'tr');

  useEffect(() => { loadChallenges().then(setStore); }, []);
  if (!store) return null;
  const persist = (s: Store) => { setStore(s); void saveChallenges(s); };
  const myName = store.name.trim() || 'Oyuncu';

  // ---------- Oyun
  if (active && store.items[active]) {
    const it = store.items[active];
    const run: ChallengeRun = {
      ch: it.ch,
      firstPlay: true, // oyun yalnızca henüz oynanmamış meydanlarda açılır
      onDone: ({ score, right, total, ms }) => {
        const res: Res = { n: myName, s: score, t: ms, r: right, o: total };
        const cur = store.items[active];
        const next: Store = { ...store, items: { ...store.items, [active]: addResult({ ...cur, played: true }, res) } };
        persist(next);
        setMine({ id: active, res });
      },
      onExit: () => { setActive(null); setMine(null); },
    };
    const Game_ = it.ch.g === 'wheel' ? WheelGame : it.ch.g === 'puzzle' ? PuzzleGame : Quiz;
    return (
      <>
        {mine && mine.id === active && (
          <LinearGradient colors={[t.g1, t.g2]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.shareCard}>
            <Text style={s.shareTitle}>⚔️ {mine.res.s} puan</Text>
            <Text style={s.shareSub}>{mine.res.r}/{mine.res.o} · {fmtTime(mine.res.t)}</Text>
            <Pulse><Pressable onPress={() => Share.share({ message: shareText(it.code, it.ch, mine.res) })} style={s.shareBtn}><Text style={s.shareBtnText}>📤 Sonucumu paylaş ve arkadaşlarına meydan oku</Text></Pressable></Pulse>
          </LinearGradient>
        )}
        <Game_ {...props} challenge={run} key={active} />
      </>
    );
  }

  const create = () => {
    const ch = newChallenge(game, lv, find, clue, x[game], myName);
    const code = encodeChallenge(ch);
    const id = challengeId(code);
    persist({ ...store, items: { ...store.items, [id]: { code, ch, results: [], played: false, at: Date.now() } } });
    setNote('');
    setActive(id);
  };

  const submit = () => {
    const { invite, results } = parseText(paste);
    if (!invite && !results.length) { setNote('Kod bulunamadı. Arkadaşından gelen mesajın tamamını yapıştır.'); return; }
    let items = { ...store.items };
    let added = 0, joined: string | null = null;
    if (invite) {
      const ch = decodeChallenge(invite);
      if (!ch) { setNote('Bu davet kodu bozuk görünüyor.'); return; }
      const id = challengeId(invite);
      if (!items[id]) items[id] = { code: invite, ch, results: [], played: false, at: Date.now() };
      joined = id;
    }
    for (const tok of results) {
      const r = decodeResult(tok);
      if (!r) { setNote('Skor kodunun imzası tutmuyor, eklenmedi.'); continue; }
      const it = items[r.id];
      if (!it) { setNote('Bu skorun meydan okuması sende yok. Önce davet kodunu da yapıştır.'); continue; }
      const nx = addResult(it, r.res);
      if (nx !== it) { items[r.id] = nx; added++; }
    }
    persist({ ...store, items });
    setPaste('');
    if (added) { setNote(`✅ ${added} skor tabloya eklendi.`); return; }
    if (joined) { setNote(''); if (!items[joined].played) setActive(joined); else setNote('Bu meydan okumayı zaten oynadın.'); }
  };

  const list = Object.entries(store.items).sort((a, b) => b[1].at - a[1].at);

  return (
    <>
      <Pressable onPress={onBack} style={{ marginBottom: 6 }}><Text style={s.back}>‹ Öğren</Text></Pressable>
      <ScreenHeader emoji="⚔️" title="Meydan oku" subtitle="Arkadaşlarınla aynı soruları çöz, skorları karşılaştır. İnternet ya da hesap gerekmez." />

      <Card title="Takma adın" hint="Skor tablosunda bu görünür">
        <TextInput value={store.name} onChangeText={(name) => persist({ ...store, name: name.slice(0, 14) })} placeholder="Örn. Ali" placeholderTextColor={C.muted} style={s.input} maxLength={14} />
      </Card>

      <Card title="Yeni meydan okuma" hint="Oluştur, ilk sen oyna, sonra arkadaşlarına gönder">
        <Row cols={3}>
          {(['wheel', 'puzzle', 'quiz'] as Game[]).map((g) => <Chip key={g} accent={t.accent} on={game === g} onPress={() => setGame(g)} label={GAME_LABEL[g].replace('Kelime ', '')} />)}
        </Row>
        <Text style={s.label}>Aranacak dil (soru {flag(clue)} gelir)</Text>
        <Row cols={3}>
          {PUZZLE_LANGS.map((l) => <Chip key={l} accent={t.accent} on={find === l} onPress={() => setFind(l)} label={`${flag(l)} ${LANGS.find((y) => y.code === l)?.name}`} />)}
        </Row>
        <Text style={s.label}>Seviye</Text>
        <Row cols={3}>
          <Chip accent={t.accent} on={lv === 'ALL'} onPress={() => setLv('ALL')} label="Hepsi" />
          {QUIZ_LEVELS.map((l) => <Chip key={l} accent={t.accent} on={lv === l} onPress={() => setLv(l)} label={LEVEL_SHORT[l]} />)}
        </Row>
        {game === 'wheel' && (
          <>
            <Text style={s.label}>Süre</Text>
            <Row cols={3}>{WHEEL_TIMES.map((w, i) => <Chip key={w.sec} accent={t.accent} on={x.wheel === String(i)} onPress={() => setX({ ...x, wheel: String(i) })} label={`${w.emoji} ${w.sec}sn`} />)}</Row>
          </>
        )}
        {game === 'puzzle' && (
          <>
            <Text style={s.label}>Zorluk</Text>
            <Row cols={4}>{DIFFS.map((d) => <Chip key={d.id} accent={t.accent} on={x.puzzle === d.id} onPress={() => setX({ ...x, puzzle: d.id })} label={`${d.emoji} ${d.label}`} />)}</Row>
          </>
        )}
        <Pressable onPress={create} style={[s.btn, { backgroundColor: t.accent, marginTop: 16 }]}><Text style={s.btnText}>⚔️ Oluştur ve oyna</Text></Pressable>
        <Text style={s.hint}>Davet gelen kişiler Pro olmasa bile bu seviyeyi oynayabilir.</Text>
      </Card>

      <Card title="Mesajı yapıştır" hint="Arkadaşından gelen davet ya da skor mesajının tamamını buraya yapıştır">
        <TextInput value={paste} onChangeText={setPaste} placeholder="Mesajı buraya yapıştır…" placeholderTextColor={C.muted} multiline style={[s.input, { minHeight: 80, textAlignVertical: 'top' }]} />
        <Pressable disabled={!paste.trim()} onPress={submit} style={[s.btn, { backgroundColor: t.accent, marginTop: 10 }, !paste.trim() && { opacity: 0.5 }]}><Text style={s.btnText}>Katıl / Skoru ekle</Text></Pressable>
        {note ? <Text style={s.note}>{note}</Text> : null}
      </Card>

      {list.length > 0 && <Text style={s.section}>Meydanlarım</Text>}
      {list.map(([id, it]) => <Board key={id} it={it} id={id} t={t} onPlay={() => { setMine(null); setActive(id); }} />)}
    </>
  );
}

function Board({ it, id, t, onPlay }: { it: Item; id: string; t: ScreenProps['t']; onPlay: () => void }) {
  const ch: Challenge = it.ch;
  const rs = rank(it.results);
  const best = rs.find((r) => it.played);
  return (
    <Card title={GAME_LABEL[ch.g]} hint={`${flag(ch.f)} ${ch.l === 'ALL' ? 'Hepsi' : LEVEL_SHORT[ch.l]}${ch.n ? ` · ${ch.n}` : ''}`}>
      {rs.length === 0 && <Text style={s.hint}>Henüz skor yok. Oynayıp arkadaşlarına gönder.</Text>}
      {rs.map((r, i) => (
        <View key={i} style={s.row}>
          <Text style={s.rank}>{MEDAL[i] ?? `${i + 1}.`}</Text>
          <Text style={s.name} numberOfLines={1}>{r.n}</Text>
          <Text style={s.score}>{r.s}</Text>
          <Text style={s.time}>{r.r}/{r.o} · {fmtTime(r.t)}</Text>
        </View>
      ))}
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
        {!it.played && <Pressable onPress={onPlay} style={[s.small, { backgroundColor: t.accent, flex: 1 }]}><Text style={s.btnText}>▶ Oyna</Text></Pressable>}
        <Pressable onPress={() => Share.share({ message: shareText(it.code, ch, it.played ? it.results.find((r) => r.s === best?.s) : undefined) })} style={[s.small, { flex: 1, backgroundColor: 'rgba(255,255,255,0.14)' }]}>
          <Text style={s.btnText}>📤 Gönder</Text>
        </Pressable>
      </View>
    </Card>
  );
}

const s = StyleSheet.create({
  back: { color: C.muted, fontSize: 15, fontWeight: '700' },
  input: { color: '#fff', fontSize: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, backgroundColor: 'rgba(255,255,255,0.06)' },
  label: { color: C.text, fontSize: 14, fontWeight: '700', marginTop: 16, marginBottom: 10 },
  hint: { color: C.muted, fontSize: 13, lineHeight: 18, marginTop: 10 },
  note: { color: '#fed7aa', fontSize: 13, marginTop: 10, fontWeight: '700' },
  section: { color: C.muted, fontSize: 13, fontWeight: '800', letterSpacing: 1, marginTop: 8, marginBottom: 8, marginLeft: 6 },
  btn: { borderRadius: 18, paddingVertical: 15, alignItems: 'center', paddingHorizontal: 12 },
  small: { borderRadius: 14, paddingVertical: 12, alignItems: 'center' },
  btnText: { color: '#fff', fontSize: 15, fontWeight: '800', textAlign: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.08)' },
  rank: { width: 34, fontSize: 18 },
  name: { flex: 1, color: '#fff', fontSize: 15, fontWeight: '700' },
  score: { color: '#fed7aa', fontSize: 17, fontWeight: '900', width: 56, textAlign: 'right' },
  time: { color: C.muted, fontSize: 12, width: 86, textAlign: 'right' },
  shareCard: { borderRadius: 22, padding: 16, marginBottom: 12, alignItems: 'center' },
  shareTitle: { color: '#fff', fontSize: 24, fontWeight: '900' },
  shareSub: { color: 'rgba(255,255,255,0.92)', fontSize: 14, marginTop: 4 },
  shareBtn: { backgroundColor: 'rgba(0,0,0,0.3)', borderRadius: 16, paddingHorizontal: 22, paddingVertical: 11, marginTop: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.4)' },
  shareBtnText: { color: '#fff', fontSize: 15, fontWeight: '800' },
});
