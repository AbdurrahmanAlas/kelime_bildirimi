import React, { useEffect, useState } from 'react';
import { Alert, Pressable, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { C } from '../theme';
import { LANGS, LEVEL_SHORT, Lang, Level } from '../words';
import { Chip, Pulse, Row } from '../ui';
import { Collapsible, GAME_COLORS, GameTile, LangPair, LevelPicker, levelLabel, pairLabel } from '../gameUi';
import { PLevel } from '../grades';
import { ScreenProps } from './types';
import { clueFor } from '../storage';
import { WheelGame } from './Wheel';
import { MatchGame } from './Match';
import { PuzzleGame } from './Puzzle';
import { Quiz } from './Quiz';
import { QUIZ_LEVELS } from '../quiz';
import { PUZZLE_LANGS, DIFFS } from '../puzzle';
import { WHEEL_SECS } from '../wheel';
import {
  Challenge, ChallengeRun, GAME_LABEL, Game, Item, Res, Store, addResult, challengeId, decodeChallenge, decodeResult, encodeChallenge, fmtTime,
  loadChallenges, newChallenge, parseText, rank, saveChallenges, shareText,
} from '../challenge';

const flag = (l: Lang) => LANGS.find((x) => x.code === l)?.flag ?? '';
const MEDAL = ['🥇', '🥈', '🥉'];
const SHOWN = 3; // listede başta görünen meydan sayısı

/** Meydan okuma: arkadaşlarınla aynı soruları, farklı zamanlarda çöz; skorları karşılaştır. Sunucu gerekmez. */
export function ChallengeScreen(props: ScreenProps & { onBack: () => void }) {
  const { st, t, onBack } = props;
  const [store, setStore] = useState<Store | null>(null);
  const [active, setActive] = useState<string | null>(null);
  const [mine, setMine] = useState<{ id: string; res: Res } | null>(null);
  const [game, setGame] = useState<Game>('wheel');
  const [lv, setLv] = useState<PLevel | 'ALL'>('ALL');
  const [find, setFind] = useState<Lang>(PUZZLE_LANGS.includes(st.langs[0]) ? st.langs[0] : 'en');
  const [x, setX] = useState<Record<Game, string>>({ wheel: '5', puzzle: 'mid', quiz: '0', match: '0' });
  const [paste, setPaste] = useState('');
  const [note, setNote] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  const [all, setAll] = useState(false);
  const clue: Lang = clueFor(st, find);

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
    const Game_ = it.ch.g === 'wheel' ? WheelGame : it.ch.g === 'puzzle' ? PuzzleGame : it.ch.g === 'match' ? MatchGame : Quiz;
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

  const remove = (id: string) => Alert.alert('Silinsin mi?', 'Bu meydan okuma ve skorları silinecek.', [
    { text: 'Vazgeç', style: 'cancel' },
    { text: 'Sil', style: 'destructive', onPress: () => { const items = { ...store.items }; delete items[id]; persist({ ...store, items }); } },
  ]);

  const list = Object.entries(store.items).sort((a, b) => b[1].at - a[1].at);

  const colors = GAME_COLORS[game];
  const extra = game === 'wheel' ? `${x.wheel} saniye` : game === 'puzzle' ? `${DIFFS.find((d) => d.id === x.puzzle)?.emoji} ${DIFFS.find((d) => d.id === x.puzzle)?.label}` : '10 soru';

  return (
    <>
      <Pressable onPress={onBack} style={{ marginBottom: 8 }}><Text style={s.back}>‹ Öğren</Text></Pressable>
      <LinearGradient colors={['#ef4444', '#8b5cf6']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.hero}>
        <Text style={s.bgSword}>⚔️</Text>
        <Text style={s.heroTitle}>Meydan oku</Text>
        <Text style={s.heroSub}>Arkadaşlarınla aynı soruları çöz, kim kazanıyor gör.{'\n'}İnternet ya da hesap gerekmez.</Text>
      </LinearGradient>

      <View style={s.nameRow}>
        <Text style={s.nameLabel}>Takma adın</Text>
        <TextInput value={store.name} onChangeText={(name) => persist({ ...store, name: name.slice(0, 14) })} placeholder="Örn. Ali" placeholderTextColor={C.muted} style={s.nameInput} maxLength={14} />
      </View>

      <Text style={s.step}>1 · Oyunu seç</Text>
      <View style={{ flexDirection: 'row', gap: 10, marginBottom: 16 }}>
        <GameTile emoji="🎡" label="Harf çarkı" colors={GAME_COLORS.wheel} on={game === 'wheel'} onPress={() => setGame('wheel')} />
        <GameTile emoji="🧩" label="Bulmaca" colors={GAME_COLORS.puzzle} on={game === 'puzzle'} onPress={() => setGame('puzzle')} />
        <GameTile emoji="🔗" label="Eşleştir" colors={GAME_COLORS.match} on={game === 'match'} onPress={() => setGame('match')} />
        <GameTile emoji="🎯" label="Quiz" colors={GAME_COLORS.quiz} on={game === 'quiz'} onPress={() => setGame('quiz')} />
      </View>

      <Text style={s.step}>2 · Ayarla (istersen)</Text>
      <Collapsible title="🌍 Dil" value={pairLabel(clue, find)}>
        <LangPair find={find} clue={clue} onFind={setFind} onClue={(l) => props.update({ clueLang: l })} accent={t.accent} />
      </Collapsible>
      <Collapsible title="📚 Seviye" value={levelLabel(lv)}>
        <LevelPicker value={lv} onChange={setLv} pro={true} accent={t.accent} showLocks={false} />
      </Collapsible>
      {(game === 'wheel' || game === 'puzzle') && (
        <Collapsible title={game === 'wheel' ? '⏱ Süre' : '🎚 Zorluk'} value={extra}>
          {game === 'wheel'
            ? <Row cols={4}>{WHEEL_SECS.map((w) => <Chip key={w} accent={t.accent} on={x.wheel === String(w)} onPress={() => setX({ ...x, wheel: String(w) })} label={`${w} sn`} />)}</Row>
            : <Row cols={4}>{DIFFS.map((d) => <Chip key={d.id} accent={t.accent} on={x.puzzle === d.id} onPress={() => setX({ ...x, puzzle: d.id })} label={`${d.emoji} ${d.label}`} />)}</Row>}
        </Collapsible>
      )}

      <Text style={s.step}>3 · Başla ve gönder</Text>
      <Pulse amount={0.03}>
        <Pressable onPress={create}>
          <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={s.create}>
            <Text style={s.createText}>⚔️ Oluştur ve oyna</Text>
          </LinearGradient>
        </Pressable>
      </Pulse>
      <Text style={s.hint}>Önce sen oyna, sonra sonucunu arkadaşlarına gönder. Davet alan Pro olmasa da oynayabilir.</Text>

      <View style={{ height: 14 }} />
      <Collapsible title="📥 Arkadaşımdan mesaj aldım" value={paste.trim() ? 'Hazır' : 'Yapıştır'}>
        <TextInput value={paste} onChangeText={setPaste} placeholder="Mesajı buraya yapıştır…" placeholderTextColor={C.muted} multiline style={[s.input, { minHeight: 80, textAlignVertical: 'top' }]} />
        <Pressable disabled={!paste.trim()} onPress={submit} style={[s.btn, { backgroundColor: t.accent, marginTop: 10 }, !paste.trim() && { opacity: 0.5 }]}><Text style={s.btnText}>Katıl / Skoru ekle</Text></Pressable>
      </Collapsible>
      {note ? <Text style={s.note}>{note}</Text> : null}

      {list.length > 0 && (
        <View style={s.listCard}>
          <Text style={s.listTitle}>Meydanlarım · {list.length}</Text>
          {(all ? list : list.slice(0, SHOWN)).map(([id, it]) => (
            <Board key={id} it={it} t={t} open={openId === id} onToggle={() => setOpenId(openId === id ? null : id)}
              onPlay={() => { setMine(null); setActive(id); }} onDelete={() => remove(id)} />
          ))}
          {list.length > SHOWN && (
            <Pressable onPress={() => setAll(!all)} style={s.more}>
              <Text style={s.moreText}>{all ? 'Daha az göster ▴' : `Tümünü göster (${list.length}) ▾`}</Text>
            </Pressable>
          )}
        </View>
      )}
    </>
  );
}

/** Tek satırlık kayıt; dokununca skor tablosu ve düğmeler açılır. */
function Board({ it, t, open, onToggle, onPlay, onDelete }: { it: Item; t: ScreenProps['t']; open: boolean; onToggle: () => void; onPlay: () => void; onDelete: () => void }) {
  const ch: Challenge = it.ch;
  const rs = rank(it.results);
  const best = it.played ? rs[0] : undefined;
  const [icon, ...name] = GAME_LABEL[ch.g].split(' ');
  const send = () => Share.share({ message: shareText(it.code, ch, best) });
  const when = new Date(it.at);
  return (
    <View style={s.item}>
      <Pressable onPress={onToggle} style={s.itemHead}>
        <Text style={s.itemIcon}>{icon}</Text>
        <View style={{ flex: 1 }}>
          <Text style={s.itemName} numberOfLines={1}>{name.join(' ')}</Text>
          <Text style={s.itemSub} numberOfLines={1}>
            {flag(ch.f)} {when.getDate()}.{when.getMonth() + 1} · {rs.length ? `🥇 ${rs[0].n} ${rs[0].s}` : 'skor yok'}
          </Text>
        </View>
        {!it.played
          ? <Pressable onPress={onPlay} hitSlop={6} style={[s.act, { backgroundColor: t.accent }]}><Text style={s.actText}>▶</Text></Pressable>
          : <Pressable onPress={send} hitSlop={6} style={s.act}><Text style={s.actText}>📤</Text></Pressable>}
        <Text style={s.chev}>{open ? '▴' : '▾'}</Text>
      </Pressable>
      {open && (
        <View style={{ paddingBottom: 12 }}>
          {rs.map((r, i) => (
            <View key={i} style={s.row}>
              <Text style={s.rank}>{MEDAL[i] ?? `${i + 1}.`}</Text>
              <Text style={s.name} numberOfLines={1}>{r.n}</Text>
              <Text style={s.score}>{r.s}</Text>
              <Text style={s.time}>{r.r}/{r.o} · {fmtTime(r.t)}</Text>
            </View>
          ))}
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
            <Pressable onPress={send} style={[s.small, { flex: 2, backgroundColor: 'rgba(255,255,255,0.14)' }]}><Text style={s.btnText}>📤 Gönder</Text></Pressable>
            <Pressable onPress={onDelete} style={[s.small, { flex: 1, backgroundColor: 'rgba(248,113,113,0.25)' }]}><Text style={s.btnText}>🗑 Sil</Text></Pressable>
          </View>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  hero: { borderRadius: 30, paddingVertical: 24, paddingHorizontal: 20, alignItems: 'center', overflow: 'hidden', marginBottom: 14 },
  bgSword: { position: 'absolute', right: -10, top: -18, fontSize: 130, opacity: 0.16 },
  heroTitle: { color: '#fff', fontSize: 30, fontWeight: '900', letterSpacing: -0.3 },
  heroSub: { color: 'rgba(255,255,255,0.92)', fontSize: 14, marginTop: 6, textAlign: 'center', lineHeight: 20 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderRadius: 20, borderWidth: 1, borderColor: C.cardBorder, paddingLeft: 16, paddingRight: 8, paddingVertical: 6, marginBottom: 18 },
  nameLabel: { color: C.muted, fontSize: 13, fontWeight: '700' },
  nameInput: { flex: 1, color: '#fff', fontSize: 17, fontWeight: '800', paddingVertical: 8, textAlign: 'right', paddingRight: 8 },
  step: { color: C.muted, fontSize: 12, fontWeight: '800', letterSpacing: 1, marginBottom: 10, marginLeft: 4 },
  create: { borderRadius: 24, paddingVertical: 18, alignItems: 'center', elevation: 6 },
  createText: { color: '#fff', fontSize: 19, fontWeight: '900' },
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
  listCard: { backgroundColor: C.card, borderRadius: 24, borderWidth: 1, borderColor: C.cardBorder, paddingHorizontal: 14, paddingTop: 14, marginTop: 8, marginBottom: 14 },
  listTitle: { color: '#fff', fontSize: 17, fontWeight: '900', marginBottom: 4 },
  item: { borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.08)' },
  itemHead: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 11 },
  itemIcon: { fontSize: 24 },
  itemName: { color: '#fff', fontSize: 15, fontWeight: '800' },
  itemSub: { color: C.muted, fontSize: 12, marginTop: 2 },
  act: { width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.14)' },
  actText: { color: '#fff', fontSize: 16, fontWeight: '900' },
  chev: { color: C.muted, fontSize: 13, width: 14, textAlign: 'center' },
  more: { borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.08)', paddingVertical: 14, alignItems: 'center' },
  moreText: { color: '#fed7aa', fontWeight: '800', fontSize: 14 },
  shareCard: { borderRadius: 22, padding: 16, marginBottom: 12, alignItems: 'center' },
  shareTitle: { color: '#fff', fontSize: 24, fontWeight: '900' },
  shareSub: { color: 'rgba(255,255,255,0.92)', fontSize: 14, marginTop: 4 },
  shareBtn: { backgroundColor: 'rgba(0,0,0,0.3)', borderRadius: 16, paddingHorizontal: 22, paddingVertical: 11, marginTop: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.4)' },
  shareBtnText: { color: '#fff', fontSize: 15, fontWeight: '800' },
});
