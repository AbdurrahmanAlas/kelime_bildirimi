import React, { useEffect, useRef, useState } from 'react';
import { Alert, BackHandler, Pressable, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { C } from '../theme';
import { Lang, WORDS } from '../words';
import { Chip, Pulse, Row } from '../ui';
import { Collapsible, GAME_COLORS, GameTile, LangPair, LevelPicker, levelLabel, pairLabel } from '../gameUi';
import { PLevel } from '../grades';
import { ScreenProps } from './types';
import { clueFor } from '../storage';
import { WheelGame } from './Wheel';
import { MatchGame } from './Match';
import { PuzzleGame } from './Puzzle';
import { Quiz } from './Quiz';
import { PUZZLE_LANGS, DIFFS } from '../puzzle';
import { WHEEL_SECS } from '../wheel';
import { Challenge, ChallengeRun, GAME_LABEL, Game, fmtTime, newChallenge } from '../challenge';
import { COUNTDOWN, Me, Player, Room, colorOf, createRoom, getRoom, joinRoom, loadMe, saveMe, serverNow, standings, startRoom, updatePlayer, RoomError } from '../room';
import { isRunRoom } from '../kosu/data';
import { L } from '../i18n';

const MEDAL = ['🥇', '🥈', '🥉'];
// Kalabalık odada oyun ekranı dolmasın: üstte ilk birkaç kişi + sen, çarkta en çok 8 renkli nokta.
const STRIP_TOP = 5, MAX_PIPS = 8, CROWD = 10;
const msgOf = (e: unknown) => (e instanceof Error ? e.message : L('Bir sorun oldu.'));

/** Meydan okuma: oda kur, 4 haneli kodu söyle, aynı soruları aynı anda (ya da sonradan) çöz. */
export function ChallengeScreen(props: ScreenProps & { onBack: () => void; joinCode?: string }) {
  const { st, t, onBack, joinCode, onRace } = props;
  const [me, setMe] = useState<Me | null>(null);
  const [code, setCode] = useState<string | null>(null);
  const [room, setRoom] = useState<Room | null>(null);
  const [playing, setPlaying] = useState(false);
  const [entry, setEntry] = useState(joinCode ?? '');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(Date.now());
  const waiting = useRef(false); // lobide bekliyordum → başlayınca oyun kendiliğinden açılsın
  const finished = useRef(false); // bu yarışı bitirdim: çıkarken sorma
  const [game, setGame] = useState<Game>('wheel');
  const [lv, setLv] = useState<PLevel | 'ALL'>('ALL');
  const [find, setFind] = useState<Lang>(PUZZLE_LANGS.includes(st.langs[0]) ? st.langs[0] : 'en');
  const [x, setX] = useState<Record<Game, string>>({ wheel: '5', puzzle: 'mid', quiz: '0', match: '0' });
  const clue: Lang = clueFor(st, find);

  useEffect(() => { loadMe().then(setMe); }, []);

  const crowded = Object.keys(room?.p ?? {}).length > CROWD;

  // Oda açıkken sunucudan tazele.
  useEffect(() => {
    if (!code) return;
    let alive = true;
    const pull = () => getRoom(code).then((r) => { if (alive && r) { setRoom(r); setNote(''); } }).catch((e) => { if (alive) setNote(msgOf(e)); });
    // Kalabalık odada daha seyrek sor: her istekte tüm oyuncular iner (Firebase ücretsiz indirme kotası).
    const h = setInterval(pull, crowded ? 4000 : playing ? 2500 : 1500);
    void pull();
    return () => { alive = false; clearInterval(h); };
  }, [code, playing, crowded]);

  const mine: Player | undefined = me ? room?.p?.[me.pid] : undefined;
  const startsIn = room?.start ? room.start + COUNTDOWN - serverNow() : null;
  const counting = startsIn !== null && startsIn > 0;

  useEffect(() => {
    if (!counting) return;
    const h = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(h);
  }, [counting]);

  const begin = () => {
    if (!me || !code) return;
    finished.current = false;
    waiting.current = false;
    setPlaying(true);
    void updatePlayer(code, me.pid, { b: 1 }).catch(() => {});
  };
  useEffect(() => {
    if (!room || !mine || playing) return;
    if (!room.start || counting) waiting.current = true;
    else if (waiting.current && !mine.b) begin();
  }, [room, now]);

  const persist = (m: Me) => { setMe(m); void saveMe(m); };
  const myName = me?.name.trim() || L('Oyuncu');

  const open = async (fn: () => Promise<string>) => {
    if (busy) return;
    setBusy(true); setNote('');
    try {
      const c = await fn();
      setRoom(null); setPlaying(false); waiting.current = false; setEntry('');
      setCode(c); persist({ ...me!, code: c });
    } catch (e) { setNote(msgOf(e)); }
    setBusy(false);
  };
  const create = () => open(() => createRoom(newChallenge(game, lv, find, clue, x[game], myName), me!.pid, myName));
  const join = (c: string) => open(async () => {
    if (isRunRoom(await getRoom(c))) throw new RoomError(L('Bu bir Koşu odası. Öğren → Kelime Koşusu içinden katıl.'));
    await joinRoom(c, me!.pid, myName, WORDS.length);
    return c;
  });
  const leave = () => { setCode(null); setRoom(null); setPlaying(false); setNote(''); persist({ ...me!, code: undefined }); };

  // Öğren sayfasından kodla gelindiyse ve takma ad kayıtlıysa doğrudan odaya gir
  const autoJoined = useRef(false);
  useEffect(() => {
    if (!me || !joinCode || autoJoined.current) return;
    autoJoined.current = true;
    if (me.name.trim()) void join(joinCode);
    else setNote(L('Takma adını yaz, sonra "Gir"e bas.'));
  }, [me]);

  // Yarış sürerken geri tuşu / kaydırma / ✕ ile kendiliğinden çıkılmaz: önce sorulur
  const exitGame = () => {
    if (finished.current) return setPlaying(false);
    Alert.alert(L('Yarıştan çıkılsın mı?'), L('Çıkarsan bu yarışa geri dönemezsin.'), [
      { text: L('Oyuna devam'), style: 'cancel' },
      { text: L('Çık'), style: 'destructive', onPress: () => setPlaying(false) },
    ]);
  };
  useEffect(() => { onRace?.(playing); return () => onRace?.(false); }, [playing]);

  // Telefonun geri tuşu: oyundan odaya, odadan giriş ekranına, oradan Öğren'e döner
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (playing) exitGame();
      else if (code) leave();
      else onBack();
      return true;
    });
    return () => sub.remove();
  }, [playing, code, me, onBack]);

  if (!me) return null;
  // ---------- Oyun
  if (playing && room && code) {
    const ch: Challenge = { g: room.g, s: room.s, l: room.l, f: room.f, c: room.c, x: room.x, v: room.v, n: '' };
    const all = standings(room);
    const others = all.filter(([id]) => id !== me.pid).slice(0, MAX_PIPS);
    const strip = all.filter(([id], i) => i < STRIP_TOP || id === me.pid);
    const run: ChallengeRun = {
      ch,
      firstPlay: true,
      others: others.map(([, p]) => ({ color: colorOf(p.k), marks: p.m ?? '' })),
      onMarks: (m) => { void updatePlayer(code, me.pid, { m }).catch(() => {}); },
      onDone: ({ score, right, total, ms }) => {
        finished.current = true;
        void updatePlayer(code, me.pid, { d: 1, s: score, r: right, o: total, ms }).catch((e) => setNote(msgOf(e)));
      },
      onExit: exitGame,
    };
    const Game_ = ch.g === 'wheel' ? WheelGame : ch.g === 'puzzle' ? PuzzleGame : ch.g === 'match' ? MatchGame : Quiz;
    return (
      <>
        <View style={s.strip}>
          {strip.map(([id, p]) => (
            <View key={id} style={[s.tag, { borderColor: colorOf(p.k) }]}>
              <View style={[s.tagDot, { backgroundColor: colorOf(p.k) }]} />
              <Text style={s.tagText} numberOfLines={1}>{id === me.pid ? L('Sen') : p.n}</Text>
              <Text style={[s.tagText, { color: colorOf(p.k) }]}>{p.d ? `🏁 ${p.s}` : room.g === 'wheel' ? `✓${(p.m ?? '').split('o').length - 1}` : p.b ? '…' : '⏳'}</Text>
            </View>
          ))}
          {all.length > strip.length && <Text style={s.tagText}>{L('+{0} kişi', all.length - strip.length)}</Text>}
        </View>
        <Game_ {...props} challenge={run} key={`${code}-${room.s}`} />
      </>
    );
  }

  // ---------- Oda
  if (code) {
    const list = room ? standings(room) : [];
    const host = room?.host === me.pid;
    const invite = () => Share.share({ message: L('⚔️ Kelime Pop\'ta odama gel!\n{0}\n\n🔑 Oda kodu: {1}\n\nUygulamada: Öğren → Meydan oku → kodu yaz.', room ? GAME_LABEL[room.g] : '', code) });
    return (
      <>
        <Pressable onPress={leave} style={s.backBtn} hitSlop={10}><Text style={s.back}>{L('‹  Geri (odadan çık)')}</Text></Pressable>
        <LinearGradient colors={['#ef4444', '#8b5cf6']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.hero}>
          <Text style={s.heroSub}>{L('ODA KODU')}</Text>
          <View style={s.digits}>
            {code.split('').map((d, i) => <View key={i} style={s.digit}><Text style={s.digitText}>{d}</Text></View>)}
          </View>
          {room && <Text style={s.heroSub}>{GAME_LABEL[room.g]} · {pairLabel(room.c, room.f)}{room.g === 'wheel' ? L(' · {0} sn', room.x) : ''}</Text>}
          <Pressable onPress={invite} style={s.invite}><Text style={s.btnText}>{L('📤 Kodu arkadaşlarına gönder')}</Text></Pressable>
        </LinearGradient>

        {!room || !mine ? <Text style={s.hint}>{L('Bağlanıyor…')}</Text> : (
          <>
            {counting ? (
              <Text style={s.count}>{Math.min(3, Math.max(1, Math.ceil(startsIn! / 1000)))}</Text>
            ) : mine.d ? null : mine.b ? (
              <Text style={s.hint}>{L('Oyunu yarıda bıraktın. Yeni yarış için yeni oda kur.')}</Text>
            ) : room.start ? (
              <Pulse><Pressable onPress={begin} style={[s.big, { backgroundColor: t.accent }]}><Text style={s.bigText}>{L('▶ Oyna')}</Text></Pressable></Pulse>
            ) : host ? (
              <Pulse><Pressable onPress={() => { waiting.current = true; void startRoom(code).catch((e) => setNote(msgOf(e))); }} style={[s.big, { backgroundColor: '#22c55e' }]}>
                <Text style={s.bigText}>{L('🚀 Herkes geldi, başlat')}</Text>
              </Pressable></Pulse>
            ) : (
              <Text style={s.wait}>{L('⏳ Odayı kuran başlatınca oyun kendiliğinden açılacak')}</Text>
            )}

            <Text style={s.step}>{mine.d ? L('🏆 SIRALAMA') : L('OYUNCULAR · {0}', list.length)}</Text>
            {list.map(([id, p], i) => (
              <View key={id} style={[s.player, { borderColor: colorOf(p.k) }]}>
                <View style={[s.avatar, { backgroundColor: colorOf(p.k) }]}><Text style={s.avatarText}>{p.d ? MEDAL[i] ?? i + 1 : p.n.slice(0, 1).toUpperCase()}</Text></View>
                <View style={{ flex: 1 }}>
                  <Text style={s.name} numberOfLines={1}>{p.n}{id === me.pid ? L(' (sen)') : ''}{id === room.host ? ' 👑' : ''}</Text>
                  <Text style={s.sub}>{p.d ? `${p.r}/${p.o} · ${fmtTime(p.ms ?? 0)}` : p.b ? L('oynuyor…') : L('hazır')}</Text>
                </View>
                {p.d ? <Text style={[s.score, { color: colorOf(p.k) }]}>{p.s}</Text> : null}
              </View>
            ))}
          </>
        )}
        {note ? <Text style={s.note}>{note}</Text> : null}
      </>
    );
  }

  // ---------- Giriş
  const extra = game === 'wheel' ? L('{0} saniye', x.wheel) : game === 'puzzle' ? `${DIFFS.find((d) => d.id === x.puzzle)?.emoji} ${DIFFS.find((d) => d.id === x.puzzle)?.label}` : L('10 soru');
  return (
    <>
      <LinearGradient colors={['#ef4444', '#8b5cf6']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.entryHero}>
        <Pressable onPress={onBack} style={s.cornerBack} hitSlop={12} accessibilityLabel={L('Geri')}><Text style={s.cornerBackText}>‹</Text></Pressable>
        <Text style={s.heroTitle}>{L('⚔️ Meydan oku')}</Text>
        <Text style={s.entrySub}>{L('4 haneli kodla yarış · internet gerekir')}</Text>
      </LinearGradient>

      <View style={s.nameRow}>
        <Text style={s.nameLabel}>{L('Takma adın')}</Text>
        <TextInput value={me.name} onChangeText={(name) => persist({ ...me, name: name.slice(0, 14) })} placeholder={L('Örn. Ali')} placeholderTextColor={C.muted} style={s.nameInput} maxLength={14} />
      </View>

      <Text style={s.step}>{L('ODAYA KATIL')}</Text>
      <View style={s.joinRow}>
        <TextInput value={entry} onChangeText={(v) => setEntry(v.replace(/\D/g, '').slice(0, 4))} keyboardType="number-pad" placeholder="0000" placeholderTextColor="rgba(255,255,255,0.25)" style={s.codeInput} maxLength={4} />
        <Pressable disabled={entry.length !== 4 || busy} onPress={() => join(entry)} style={[s.joinBtn, { backgroundColor: t.accent }, (entry.length !== 4 || busy) && { opacity: 0.5 }]}><Text style={s.bigText}>{L('Gir')}</Text></Pressable>
      </View>
      {me.code ? <Pressable onPress={() => join(me.code!)} style={s.last}><Text style={s.lastText}>{L('↩ Son odama dön ({0})', me.code)}</Text></Pressable> : null}
      {note ? <Text style={s.note}>{note}</Text> : null}

      <Text style={[s.step, { marginTop: 18 }]}>{L('YA DA YENİ ODA KUR')}</Text>
      <View style={{ flexDirection: 'row', gap: 10, marginBottom: 14 }}>
        <GameTile emoji="🎡" label={L('Harf çarkı')} colors={GAME_COLORS.wheel} on={game === 'wheel'} onPress={() => setGame('wheel')} />
        <GameTile emoji="🧩" label={L('Bulmaca')} colors={GAME_COLORS.puzzle} on={game === 'puzzle'} onPress={() => setGame('puzzle')} />
        <GameTile emoji="🔗" label={L('Eşleştir')} colors={GAME_COLORS.match} on={game === 'match'} onPress={() => setGame('match')} />
        <GameTile emoji="🎯" label={L('Quiz')} colors={GAME_COLORS.quiz} on={game === 'quiz'} onPress={() => setGame('quiz')} />
      </View>
      <Collapsible title={L('🌍 Dil')} value={pairLabel(clue, find)}>
        <LangPair find={find} clue={clue} onFind={setFind} onClue={(l) => props.update({ clueLang: l })} accent={t.accent} />
      </Collapsible>
      <Collapsible title={L('📚 Seviye')} value={levelLabel(lv)}>
        <LevelPicker value={lv} onChange={setLv} pro={true} accent={t.accent} showLocks={false} />
      </Collapsible>
      {(game === 'wheel' || game === 'puzzle') && (
        <Collapsible title={game === 'wheel' ? L('⏱ Süre') : L('🎚 Zorluk')} value={extra}>
          {game === 'wheel'
            ? <Row cols={4}>{WHEEL_SECS.map((w) => <Chip key={w} accent={t.accent} on={x.wheel === String(w)} onPress={() => setX({ ...x, wheel: String(w) })} label={L('{0} sn', w)} />)}</Row>
            : <Row cols={4}>{DIFFS.map((d) => <Chip key={d.id} accent={t.accent} on={x.puzzle === d.id} onPress={() => setX({ ...x, puzzle: d.id })} label={`${d.emoji} ${d.label}`} />)}</Row>}
        </Collapsible>
      )}
      <Pulse amount={0.03}>
        <Pressable disabled={busy} onPress={create}>
          <LinearGradient colors={GAME_COLORS[game]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={s.big}>
            <Text style={s.bigText}>{busy ? L('Bekle…') : L('🏠 Oda kur')}</Text>
          </LinearGradient>
        </Pressable>
      </Pulse>
    </>
  );
}

const s = StyleSheet.create({
  backBtn: { alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.16)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)', borderRadius: 16, paddingHorizontal: 18, paddingVertical: 11, marginBottom: 12 },
  back: { color: '#fff', fontSize: 16, fontWeight: '800' },
  hero: { borderRadius: 30, paddingVertical: 20, paddingHorizontal: 18, alignItems: 'center', marginBottom: 14 },
  entryHero: { borderRadius: 22, paddingVertical: 12, paddingHorizontal: 52, alignItems: 'center', marginBottom: 10 },
  cornerBack: { position: 'absolute', left: 10, top: 10, width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(0,0,0,0.25)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.45)', alignItems: 'center', justifyContent: 'center' },
  cornerBackText: { color: '#fff', fontSize: 28, lineHeight: 30, fontWeight: '900', marginTop: -2 },
  entrySub: { color: 'rgba(255,255,255,0.92)', fontSize: 12, fontWeight: '700', marginTop: 2, textAlign: 'center' },
  heroTitle: { color: '#fff', fontSize: 24, fontWeight: '900' },
  heroSub: { color: 'rgba(255,255,255,0.92)', fontSize: 14, fontWeight: '700', marginTop: 6, textAlign: 'center', lineHeight: 20 },
  digits: { flexDirection: 'row', gap: 10, marginTop: 10, marginBottom: 6 },
  digit: { width: 58, height: 72, borderRadius: 18, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', elevation: 6 },
  digitText: { color: '#3b1d80', fontSize: 40, fontWeight: '900' },
  invite: { backgroundColor: 'rgba(0,0,0,0.3)', borderRadius: 16, paddingHorizontal: 20, paddingVertical: 11, marginTop: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.4)' },
  btnText: { color: '#fff', fontSize: 15, fontWeight: '800', textAlign: 'center' },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderRadius: 20, borderWidth: 1, borderColor: C.cardBorder, paddingLeft: 16, paddingRight: 8, paddingVertical: 2, marginBottom: 8 },
  nameLabel: { color: C.muted, fontSize: 13, fontWeight: '700' },
  nameInput: { flex: 1, color: '#fff', fontSize: 17, fontWeight: '800', paddingVertical: 8, textAlign: 'right', paddingRight: 8 },
  step: { color: C.muted, fontSize: 12, fontWeight: '800', letterSpacing: 1, marginBottom: 10, marginLeft: 4, marginTop: 6 },
  joinRow: { flexDirection: 'row', gap: 10 },
  codeInput: { flex: 1, color: '#fff', fontSize: 30, fontWeight: '900', letterSpacing: 10, textAlign: 'center', backgroundColor: C.card, borderRadius: 20, borderWidth: 2, borderColor: C.cardBorder, paddingVertical: 8 },
  joinBtn: { borderRadius: 20, paddingHorizontal: 30, alignItems: 'center', justifyContent: 'center' },
  last: { paddingVertical: 10, alignItems: 'center' },
  lastText: { color: '#fed7aa', fontWeight: '800', fontSize: 14 },
  big: { borderRadius: 24, paddingVertical: 18, alignItems: 'center', elevation: 6, marginBottom: 14 },
  bigText: { color: '#fff', fontSize: 19, fontWeight: '900' },
  count: { color: '#fff', fontSize: 96, fontWeight: '900', textAlign: 'center' },
  wait: { color: '#fed7aa', fontSize: 15, fontWeight: '800', textAlign: 'center', marginBottom: 14, lineHeight: 22 },
  hint: { color: C.muted, fontSize: 14, textAlign: 'center', marginVertical: 12 },
  note: { color: '#fed7aa', fontSize: 13, marginTop: 10, fontWeight: '700', textAlign: 'center' },
  player: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderRadius: 20, borderWidth: 2, padding: 12, marginBottom: 10 },
  avatar: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#0b1020', fontSize: 20, fontWeight: '900' },
  name: { color: '#fff', fontSize: 17, fontWeight: '800' },
  sub: { color: C.muted, fontSize: 12, marginTop: 2 },
  score: { fontSize: 24, fontWeight: '900' },
  strip: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center', marginBottom: 6 },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 5, borderWidth: 1.5, borderRadius: 14, paddingHorizontal: 9, paddingVertical: 4 },
  tagDot: { width: 10, height: 10, borderRadius: 5 },
  tagText: { color: '#fff', fontSize: 13, fontWeight: '800', maxWidth: 90 },
});
