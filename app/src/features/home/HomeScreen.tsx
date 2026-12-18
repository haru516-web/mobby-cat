import { Fragment, useEffect, useMemo, useState, useCallback, useRef, ComponentRef } from 'react';
import { shouldAskReview } from '../../core/reviewPrompt';
import { askReview } from '../../services/review';
import { Animated, Easing, StyleSheet, useWindowDimensions, View, NativeScrollEvent, NativeSyntheticEvent, Platform, ScrollView } from 'react-native';
import { useRoomBgs } from '../../core/homeBg';
import { homeBgOf } from '../../data/homeBg';
import { extentOf, fitOf, footAct, footRoll, footStill, shapeOf, Foot } from '../../data/catFeet';
import { Image as GoodImage } from 'expo-image';
import { GOODS_BY_ID } from '../../data/goods';
import { NyaanBurst, launchNyaan } from '../../ui/NyaanFx';
import { Box, placeMess, Spot } from '../../ui/messSpots';
import { fitHome, spreadFit } from '../../ui/homeFit';
import { upcoming } from '../../core/conditions';
import { daysBetween } from '../../core/dates';
import { homeRoomsOf, useGame } from '../../core/game';
import { MESS_NEEDS_CLEAN, MessItem, isAway, messOf } from '../../core/care';
import { NYAAN_RULES } from '../../core/nyaan';
import { petLabel } from '../../core/pets';
import { AwaySign, CleanFx, MessPic } from '../../ui/careArt';
import { RoomBackdrop, widePan } from './RoomBackdrop';
import HomeSelect from './HomeSelect';
import { playSfx } from '../../services/audio';
import { hapticLight, hapticTap } from '../../services/haptics';
import { Bobbing, C, CAT_BY_ID, CatImage, T } from '../../ui/base';
import { Card, Header, useTabPad, Tap, WORLD_ON } from '../../ui/kit';
import { tapReaction } from '../../data/catPersonality';
import { CAT_ACT } from '../../data/catAct';
import { ActSprite, RollSprite, useRollDirector, CatAction } from '../../ui/CatRoll';
import { PawCover } from '../../ui/PawCover';
import { Pic, Slice } from '../../ui/Slice';
import { TourAnchor } from '../../ui/TourAnchor';
import { UI } from '../../ui/uiAssets';
import { ScreenProps } from '../../navigation';

// 猫の置き場所は ui/homeLayout.ts が決める。手前ほど大きく、重ならないように置く（7匹以上は横に3匹ずつ。重なる動きは再生しない）
const MEOW = ['にゃ！', 'ごろごろ…', 'なでて〜', 'うれしい！', 'にゃーん', 'もっと！'];

// 猫の大きさと置き場所は、どの背景でも「提灯の座敷」にそろえる（背景を変えても、猫の大きさは変わらない）
const CAT_TOP = homeBgOf('lantern').top;

// 旅猫の今いる場所（仮）。あとで「全員共通の静的JSON」を1日1回読む形に置き換える
const TRAVELER = { flag: '📍', country: 'ポルトガル', city: 'リスボン', day: 12 };

// 種から決まる並べ替え（同じ種なら同じ並び）
function shuffled<T>(list: T[], seed: number): T[] {
  const out = [...list];
  let a = seed >>> 0;
  const rnd = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}

function RoomCat({ id, petName, size, delay, act: actIn, covered, onRollDone, onPet, onReact }: { id: string; petName: string; size: number; delay: number; act: { run: number; kind: CatAction } | undefined; covered: boolean; onRollDone: () => void; onPet: () => void; onReact?: () => void }) {
  // 肉球カバーは画面いっぱいに描くので、ここでは描かない（HomeScreen の PawCover が描く）
  const act = actIn?.kind === 'cover' ? undefined : actIn;
  const rollRun = act?.run;
  const [rollReady, setRollReady] = useState(false);
  // 影は、いまの絵（立ち姿・ごろごろ・動きの各コマ）の足元に合わせる
  const [pose, setPose] = useState<number | null>(null);
  const playing = rollRun !== undefined && rollReady && pose !== null;
  const foot: Foot = playing ? (act!.kind === 'roll' ? footRoll(id, pose) : footAct(id, act!.kind, pose)) : footStill(id);
  // 動きの絵は、立ち姿より小さく（大きく）描かれていたり、足元の高さがずれていたりする。
  // 立ち姿と同じ大きさ・同じ地面の高さに見えるよう、足元を中心に拡大・縮小してずらす（影も立ち姿の足元に置く）
  const ground = footStill(id)[0];
  const fit = fitOf(id, act?.kind ?? 'roll');
  const on = rollRun !== undefined && rollReady;
  const sc = on ? fit.scale : 1;
  const tx = on ? (1 - sc) * (fit.px - 0.5) * size : 0;
  const ty = on ? (1 - sc) * (fit.py - 0.5) * size + fit.lift * size : 0;
  const shadowW = Math.min(size * 1.0, Math.max(size * 0.4, size * foot[2] * sc * 1.2));
  const shadowX = size * (playing ? fit.px + sc * (foot[1] - fit.px) : foot[1]); // 動きの絵は拡大・縮小されるので、足元の中心もそれに合わせる
  const shadowH = shadowW * (150 / 480);
  const hop = useState(() => new Animated.Value(0))[0];
  const heart = useState(() => new Animated.Value(0))[0];
  const [line, setLine] = useState<string | null>(null);
  const tap = () => {
    onPet();
    onReact?.();
    playSfx('sfx_pet');
    hapticLight();
     
    // 名前をつけた子は、ときどき自分の名前を言う
    setLine(petName && Math.random() < 0.4 ? `${petName}だにゃ` : MEOW[Math.floor(Math.random() * MEOW.length)]);
    hop.setValue(0);
    heart.setValue(0);
    Animated.parallel([
      Animated.sequence([
        Animated.timing(hop, { toValue: 1, duration: 160, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(hop, { toValue: 0, duration: 260, easing: Easing.bounce, useNativeDriver: true }),
      ]),
      Animated.timing(heart, { toValue: 1, duration: 900, easing: Easing.out(Easing.quad), useNativeDriver: true }),
    ]).start(() => setLine(null));
  };
  return (
    <Tap sfx={null} onPress={tap} accessibilityLabel={`${petName || CAT_BY_ID[id].name}をなでる`}>
      <Pic name="camera/shadow-soft" width={shadowW} style={{ position: 'absolute', left: shadowX - shadowW / 2, top: size * ground - shadowH * 0.55 }} />
      <Animated.View style={{ transform: [{ translateY: hop.interpolate({ inputRange: [0, 1], outputRange: [0, -size * 0.18] }) }] }}>
        <Bobbing delay={delay}>
          <View style={{ width: size, height: size }}>
            {/* ごろごろの最初のコマが描けるまで静止画を残す（つなぎ目で一瞬消えないように） */}
            <View style={{ opacity: covered || (rollRun !== undefined && rollReady) ? 0 : 1 }}>
              <CatImage id={id} size={size} />
            </View>
            <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: size, height: size, transform: [{ translateX: tx }, { translateY: ty }, { scale: sc }] }}>
            {act && act.kind === 'roll' && (
              <RollSprite key={act.run} id={id} size={size} onReady={() => setRollReady(true)} onPose={setPose} onDone={() => { setRollReady(false); setPose(null); onRollDone(); }} />
            )}
            {act && act.kind !== 'roll' && (
              <ActSprite key={act.run} id={id} kind={act.kind} size={size} onReady={() => setRollReady(true)} onPose={setPose} onDone={() => { setRollReady(false); setPose(null); onRollDone(); }} />
            )}
            </View>
          </View>
        </Bobbing>
      </Animated.View>
      <Animated.View
        pointerEvents="none"
        style={[s.heart, { left: size * 0.4, opacity: heart.interpolate({ inputRange: [0, 0.05, 0.7, 1], outputRange: [0, 1, 1, 0] }), transform: [{ translateY: heart.interpolate({ inputRange: [0, 1], outputRange: [0, -size * 0.5] }) }] }]}
      >
        <Pic name="icon/heart-on" height={size * 0.2} />
      </Animated.View>
      {line && (
        <Slice name="panel/speech-bubble" style={[s.bubble, { left: size * 0.5 - 60 }]}>
          <T w="x" size={12} numberOfLines={1}>{line}</T>
        </Slice>
      )}
    </Tap>
  );
}

export default function HomeScreen({ go, openShop, openSettings, openLoginRecord, openNotice, openCamera, width }: ScreenProps) {
  const { state, todayKey, pet, cleanMess } = useGame();
  const pad = useTabPad();
  const bgOf = useRoomBgs();
  const bleed = Math.max(0, (useWindowDimensions().width - width) / 2); // 画面が幅の上限より広いとき、背景だけは端まで敷く

  const rooms = useMemo(() => homeRoomsOf(state), [state.pets, state.homePets, state.morePets, state.paid?.buildings]); // eslint-disable-line react-hooks/exhaustive-deps
  const room = Math.min(state.homeRoom, rooms.length - 1); // 表示中の部屋
  // 画面を開くたびに、猫の並びを入れ替える（ホームを離れて戻ると、場所が変わる）
  const [seed] = useState(() => Math.floor(Math.random() * 2 ** 31));
  const roomUids = useMemo(() => shuffled(rooms[room], seed), [rooms, room, seed]);
  // 汚れが上限に達した部屋は、猫が「お出かけ中」（部屋に出ない・なでられない）。掃除するとすぐ帰ってくる
  const away = isAway(state.mess, room);
  const roomSlots = useMemo(() => roomUids.map((uid) => (!away && uid ? state.pets[uid]?.catId ?? null : null)), [roomUids, state.pets, away]);
  const mess = messOf(state.mess, room);
  // うんちがたまった部屋を開いたときは、それらしい音を鳴らす（掃除の途中で鳴り直さないよう、部屋を開いたときだけ）
  useEffect(() => {
    if (mess.filter((it) => it.kind === 'poop').length >= MESS_NEEDS_CLEAN) playSfx('sfx_mess');
  }, [room]); // eslint-disable-line react-hooks/exhaustive-deps
  const [vanishing, setVanishing] = useState<{ key: number; item: MessItem; size: number; left: number; top: number }[]>([]);
  const [bursts, setBursts] = useState<{ key: number; x: number; y: number; n: number }[]>([]); // ニヤーンが増える演出
  const rootRef = useRef<ComponentRef<typeof View>>(null);
  const [said, setSaid] = useState<{ key: number; text: string; left: number; top: number } | null>(null);
  useEffect(() => {
    if (!said) return;
    const t = setTimeout(() => setSaid(null), 1800);
    return () => clearTimeout(t);
  }, [said]);
  const bg = bgOf(room);
  const [selecting, setSelecting] = useState(false);
  // 3日以上たち、3体以上迎えていたら、ホームでレビューをお願いする（回数と間隔は services/review.ts が見る）（落ち着いてから出すため少し待つ）
  const reviewDue = shouldAskReview(state, todayKey);
  useEffect(() => {
    if (!reviewDue) return;
    const t = setTimeout(() => { askReview(); }, 4000);
    return () => clearTimeout(t);
  }, [reviewDue]);
  // ホームはスクロールしない（もび道と同じ）。見出しと下のカードの残りの高さを、ぜんぶ部屋に回す（flex）。
  // 低い端末では部屋が低く、縦に長い端末では高くなる。猫の位置は、部屋の高さ（roomH）に対する割合で決める
  const [roomH, setRoomH] = useState(width * 1.25);
  const [roomPos, setRoomPos] = useState({ x: 0, y: 0 });
  const [rootSize, setRootSize] = useState({ w: width, h: 0 });
  // グッズ：床に置き、猫は遊ぶ場所に乗る。遊ぶ場所を使わない猫は、ふだんどおり床に置く
  const topFrac = Math.max(CAT_TOP, SIDE_BOTTOM / roomH);
  const homeGoods = state.homeGoods?.[room];
  // 猫とグッズは、重ならない範囲でいちばん大きく置く（homeFit.ts が、大きさの倍率を探す）
  // 横長の背景の部屋は、左右にスワイプして見渡す。猫・グッズ・汚れは、その横幅（worldW）に散らばる
  const bgW = rootSize.w + bleed * 2 + 4; // 背景を敷く大きさ
  const bgH = rootSize.h ? rootSize.h + 4 : 0;
  const { range } = widePan(bg, bgW, bgH);
  const worldW = width + range;
  const panX = useState(() => new Animated.Value(0))[0];
  const panAt = useRef(0); // いまのスワイプ位置
  const pager = useRef<ComponentRef<typeof ScrollView>>(null);
  // 開いたとき・部屋や背景が変わったときは、まん中（元の構図）を出す
  const center = useCallback(() => {
    panAt.current = range / 2;
    panX.setValue(range / 2);
    pager.current?.scrollTo({ x: range / 2, animated: false });
  }, [range, panX]);
  useEffect(center, [center, room, bg.id]);
  const narrowFit = useMemo(() => fitHome({
    roomSlots, goodsIds: homeGoods ?? [], width, roomH, top: topFrac,
    footStill: (id) => [footStill(id)[0], footStill(id)[1]], extentOf, shapeOf,
    tower: { x: width - SIDE_RIGHT - SIDE_BTN - 56, y: 8 + SIDE_BTN * 2 + 12 + 6 },
    isTower: (gid) => GOODS_BY_ID[gid]?.row === 'back',
  }), [homeGoods, roomSlots, width, roomH, topFrac]);
  const fit = useMemo(() => spreadFit(narrowFit, width, worldW), [narrowFit, width, worldW]);
  const goodsLay = useMemo(() => ({ goods: fit.goods, cats: fit.spot }), [fit]);
  const placed = fit.cats;
  const slotKey = (id: string, i: number) => `${i}-${id}`; // 同じ子が2匹いても、場所ごとに見分ける
  const roll = useRollDirector(roomSlots.flatMap((id, i) => (id ? [{ id, key: slotKey(id, i), acts: placed[i].acts, loop: goodsLay.cats.has(i) }] : [])));
  // 汚れは、猫とグッズを避けて置く（空きがないときは、顔より足元やグッズに重ねる）
  const messSize = (y: number) => Math.round(48 + y * 28); // 奥は小さく、手前は大きく
  const messTop = topFrac * roomH + 6;
  const obstacles: Box[] = [
    ...roomSlots.flatMap((id, i) => {
      const p = placed[i];
      if (!id || !p.size) return [];
      const [l, t, r, b] = shapeOf(id).still;
      const box = { l: Math.round(p.left + l * p.size), r: Math.round(p.left + r * p.size), t: Math.round(p.top + t * p.size), b: Math.round(p.top + b * p.size) };
      const face = Math.round(box.t + (box.b - box.t) * 0.6);
      return [{ ...box, b: face, weight: 6 }, { ...box, t: face, weight: 3 }];
    }),
    ...goodsLay.goods.map((g) => ({ l: Math.round(g.left), r: Math.round(g.left + g.w), t: Math.round(g.top), b: Math.round(g.foot), weight: 1 })),
  ];
  // 場所は覚えておく（1個掃除しても、ほかの汚れは動かない）。猫やグッズの置き方が変わったら、置き直す
  const spotKey = `${room}:${worldW}:${Math.round(roomH)}:${obstacles.map((o) => `${o.l},${o.t},${o.r},${o.b}`).join(';')}`;
  const messIds = mess.map((it) => it.id).join(',');
  const [spots, setSpots] = useState<{ key: string; ids: string; at: Record<number, Spot> }>({ key: '', ids: '', at: {} });
  if (spots.key !== spotKey || spots.ids !== messIds) {
    const wants = mess.map((it) => ({ id: it.id, size: messSize(it.y), x: it.x, y: it.y }));
    setSpots({ key: spotKey, ids: messIds, at: placeMess(wants, obstacles, { width: worldW, top: messTop, bottom: roomH - 8 }, spots.key === spotKey ? spots.at : {}) });
  }
  // たまに出る「肉球で画面を覆う」：動いている猫のうち cover の子（同時に1匹だけ）を、画面全体に重ねて描く
  const [coverReady, setCoverReady] = useState(false);
  const coverEntry = [...roll.active].find(([, a]) => a.kind === 'cover');
  const coverIdx = coverEntry ? roomSlots.findIndex((id, i) => !!id && slotKey(id, i) === coverEntry[0]) : -1;
  const cover = coverEntry && coverIdx >= 0 ? { key: coverEntry[0], id: roomSlots[coverIdx]!, run: coverEntry[1].run } : undefined;
  const [coverPan, setCoverPan] = useState(0); // 肉球を出す猫の、画面上の位置を出すためのスワイプ量
  useEffect(() => { setCoverPan(panAt.current); }, [cover?.run]); // eslint-disable-line react-hooks/set-state-in-effect
  // 通知の「これから」の、いちばん近い予告（暦や月で決まる特別な猫）
  const next = useMemo(() => upcoming(todayKey, 30, state.birthday)[0], [todayKey, state.birthday]);
  const nextCat = next?.cats[0];
  const nextOwned = !!nextCat && !!state.owned[nextCat.id];
  const nextRare = nextCat ? (CAT_BY_ID[nextCat.id].rarity >= 4 ? 'でんせつの' : CAT_BY_ID[nextCat.id].rarity === 3 ? 'レアな' : '特別な') : '';
  const nextDay = (() => {
    if (!next) return '';
    if (daysBetween(todayKey, next.day) <= 1) return 'あした';
    const [, m, d] = next.day.split('-').map(Number);
    return `${m}/${d}`;
  })();

  return (
    <View ref={rootRef} style={{ flex: 1, overflow: 'hidden' }} onLayout={(e) => setRootSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { left: -bleed - 2, right: -bleed - 2, top: -2, bottom: -2 }]}>
      <RoomBackdrop bg={bg} w={bgW} h={bgH} panX={panX} />
    </View>
    <View style={{ flex: 1, paddingBottom: 24 + pad }}>
      <View style={{ zIndex: 2 }}>
      <Header onShop={openShop} onBell={() => openNotice()} onSettings={openSettings} />
      {WORLD_ON && (
      <View style={{ paddingHorizontal: 14, flexDirection: 'row', gap: 8, alignItems: 'stretch' }}>
        <Tap style={{ flex: 1 }} onPress={() => go('world')} accessibilityLabel="旅するモビーの様子">
          <Card style={s.travel}>
            <View>
              <Pic name="brand/title-travel" height={24} />
              <T w="m" size={10} color={C.sub} style={{ marginTop: 2 }}>いま、ここにいるよ</T>
            </View>
            <T size={28}>{TRAVELER.flag}</T>
            <View style={{ flex: 1 }}>
              <T w="x" size={15} numberOfLines={1}>{TRAVELER.country}</T>
              <T w="m" size={11} color={C.sub} numberOfLines={1}>{TRAVELER.city}・旅{TRAVELER.day}日目</T>
            </View>
            <Pic name="icon/chevron-right" height={14} />
          </Card>
        </Tap>
      </View>
      )}
      </View>

      <TourAnchor id="home-room" style={{ width, flex: 1, maxHeight: width * 1.6, marginTop: 4, zIndex: 1 }} onLayout={(e) => { setRoomH(e.nativeEvent.layout.height); setRoomPos({ x: e.nativeEvent.layout.x, y: e.nativeEvent.layout.y }); }}>
        {roomSlots.every((id) => !id) && (
          <View style={[s.empty, away && s.emptyAway]} pointerEvents="none">
            {away && <AwaySign width={180} />}
            <T w="b" size={14} style={{ textAlign: 'center' }}>
              {away ? 'お部屋をそうじすると、帰ってくるよ' : Object.keys(state.pets).length > 0 ? 'この部屋には、まだ誰もいません\n右上のボタンから出す子をえらべます' : 'まだ誰もいません\n「出会い」からにゃこモビーを迎えましょう'}
            </T>
          </View>
        )}
        <Animated.ScrollView
          ref={pager}
          horizontal
          scrollEnabled={range > 0}
          showsHorizontalScrollIndicator={false}
          bounces={false}
          overScrollMode="never"
          scrollEventThrottle={16}
          onContentSizeChange={center}
          onScroll={Animated.event([{ nativeEvent: { contentOffset: { x: panX } } }], { useNativeDriver: Platform.OS !== 'web', listener: (e: NativeSyntheticEvent<NativeScrollEvent>) => { panAt.current = e.nativeEvent.contentOffset.x; } })}
          style={{ position: 'absolute', left: 0, top: 0, width, height: roomH + FLOOR_OVER }}
        >
        <View style={{ width: worldW, height: roomH }}>
        {goodsLay.goods.map((gd) => (
          // 猫と重なりの順をそろえるため、絵はどちらも、部屋の直下に置く（RN の zIndex は、同じ親の中でだけ効く）
          <Fragment key={gd.key}>
            <GoodImage pointerEvents="none" source={GOODS_BY_ID[gd.id].src} contentFit="fill" style={{ position: 'absolute', left: gd.left, top: gd.top, width: gd.w, height: gd.h, zIndex: Math.round(gd.foot) * 10 }} />
            {GOODS_BY_ID[gd.id].front && <GoodImage pointerEvents="none" source={GOODS_BY_ID[gd.id].front} contentFit="fill" style={{ position: 'absolute', left: gd.left, top: gd.top, width: gd.w, height: gd.h, zIndex: Math.round(gd.foot) * 10 + 2 }} />}
          </Fragment>
        ))}
        {roomSlots.map((id, i) => {
          if (!id) return null;
          const pl = placed[i];
          const spot = goodsLay.cats.get(i);
          const z = spot ? Math.round(spot.goodFoot) * 10 + (spot.z === 'front' ? 3 : 1) : Math.round(pl.foot) * 10;
          return (
            <View key={slotKey(id, i)} style={{ position: 'absolute', left: pl.left, top: pl.top, zIndex: z }}>
              <RoomCat id={id} petName={state.pets[roomUids[i] ?? '']?.name ?? ''} size={pl.size} delay={i * 260} act={roll.active.get(slotKey(id, i))} covered={coverReady && cover?.key === slotKey(id, i)} onRollDone={() => roll.done(slotKey(id, i))} onPet={pet} onReact={() => { if (!spot) roll.play(slotKey(id, i), tapReaction(id, (k) => !!(CAT_ACT[id] as Record<string, unknown> | undefined)?.[k])); }} />
            </View>
          );
        })}
        {/* 汚れ：床の上に落ちる。タップで消える（1個ずつ。うんちは、した子の名前を言う） */}
        {mess.map((it) => {
          const size = messSize(it.y);
          const at = spots.at[it.id];
          if (!at) return null;
          const { left, top } = at;
          const clean = () => {
            if (!cleanMess(room, it.id)) return;
            playSfx('sfx_clean');
            hapticTap();
            setVanishing((v) => [...v, { key: it.id, item: it, size, left, top }]);
            launchNyaan();
            setBursts((v) => [...v, { key: it.id, x: roomPos.x + left + size / 2 - panAt.current, y: roomPos.y + top + size / 2, n: NYAAN_RULES.clean.amount }]);
            const owner = state.pets[it.uid];
            if (it.kind === 'poop' && owner) setSaid({ key: it.id, text: `${petLabel(owner, CAT_BY_ID[owner.catId]?.name ?? '')}の…`, left: Math.max(4, Math.min(worldW - 124, left + size / 2 - 60)), top: Math.max(4, top - 36) });
          };
          return (
            <Tap key={it.id} sfx={null} onPress={clean} accessibilityLabel="汚れをそうじする" style={{ position: 'absolute', left, top, width: size, height: size, zIndex: MESS_Z + Math.round(top + size) }}>
              <MessPic kind={it.kind} size={size} variant={it.id} />
            </Tap>
          );
        })}
        {vanishing.map((v) => <CleanFx key={v.key} kind={v.item.kind} variant={v.item.id} size={v.size} left={v.left} top={v.top} onDone={() => setVanishing((list) => list.filter((x) => x.key !== v.key))} />)}
        {said && (
          <View pointerEvents="none" style={{ position: 'absolute', left: said.left, top: said.top, zIndex: 99500 }}>
            <Slice name="panel/speech-bubble" style={s.bubbleFixed}>
              <T w="x" size={12} numberOfLines={1}>{said.text}</T>
            </Slice>
          </View>
        )}
        </View>
        </Animated.ScrollView>
        {/* 右上の丸いボタン：ホームに出す子を選ぶ、ログイン記録。見出しのベル・設定と同じく、絵だけで見せる（名前は読み上げで伝える） */}
        <View style={s.sideBtns}>
          <Tap onPress={() => setSelecting(true)} accessibilityLabel="ホームに出す子をえらぶ">
            {UI['button/home-cats-round'] ? (
              <Pic name="button/home-cats-round" height={SIDE_BTN} />
            ) : (
              // 専用の丸ボタン（button/home-cats-round）が届くまでの代わり：丸い枠に猫の顔
              <View style={{ width: SIDE_BTN, height: SIDE_BTN, alignItems: 'center', justifyContent: 'center' }}>
                <Pic name="button/account-round" height={SIDE_BTN} style={StyleSheet.absoluteFill} />
                <Pic name="icon/cat-head" height={SIDE_BTN * 0.5} />
              </View>
            )}
          </Tap>
          <Tap onPress={openLoginRecord} accessibilityLabel="ログイン記録">
            <Pic name="button/login-record-round" height={SIDE_BTN} />
          </Tap>
        </View>
      </TourAnchor>

      <View style={s.bottom}>
        {/* 通知の「これから」から、いちばん近い予告を1つ。押すと一覧が開く */}
        <Tap style={{ flex: 1 }} onPress={() => openNotice('upcoming')} accessibilityLabel="これから会えるかもしれない猫">
          <Slice name="home/upcoming-card" style={s.upcoming}>
            <Slice name="home/upcoming-well" style={s.upcomingWell}>
              {nextCat ? <CatImage id={nextCat.id} size={58} silhouette={!nextOwned} /> : <Pic name="cat/silhouette-locked" width={48} />}
            </Slice>
            <View style={{ flex: 1 }}>
              {nextCat ? (
                <T w="x" size={14} style={{ lineHeight: 20 }}>
                  {nextOwned ? `${nextDay}に${CAT_BY_ID[nextCat.id].name}に会えるかも！` : `${nextDay}に出会えるかもしれない${nextRare}にゃこモビー！？`}
                </T>
              ) : (
                <T w="b" size={12} color={C.sub}>30日先までは、特別なにゃこモビーの予告はありません</T>
              )}
            </View>
            <Pic name="icon/chevron-right" height={14} />
          </Slice>
        </Tap>
        <Tap style={s.camera} onPress={openCamera} accessibilityLabel="さつえい">
          <Pic name="button/camera-round" height={84} />
        </Tap>
      </View>
    </View>
    {cover && coverIdx >= 0 && rootSize.h > 0 && (
      <PawCover
        key={cover.run}
        id={cover.id}
        size={placed[coverIdx].size}
        left={roomPos.x + placed[coverIdx].left - coverPan}
        top={roomPos.y + placed[coverIdx].top}
        rootW={rootSize.w}
        rootH={rootSize.h}
        onReady={() => setCoverReady(true)}
        onDone={() => { setCoverReady(false); roll.done(cover.key); }}
      />
    )}
    {bursts.map((b) => <NyaanBurst key={b.key} x={b.x} y={b.y} n={b.n} rootRef={rootRef} onDone={() => setBursts((list) => list.filter((v) => v.key !== b.key))} />)}
    <HomeSelect visible={selecting} onClose={() => setSelecting(false)} width={width} room={room} />
    </View>
  );
}

const FLOOR_OVER = 40; // 部屋の下にはみ出すぶん（クッションなど）を切らないための余白
const MESS_Z = 90000; // 汚れは猫とグッズより手前に出す（避けきれずに重なっても、掃除できるように）。演出や吹き出しよりは下
const SIDE_BTN = 52; // 右上の丸いボタンの大きさ（2つとも同じ）
const SIDE_RIGHT = 14;
const SIDE_BOTTOM = 8 + SIDE_BTN * 2 + 12 + 8; // 2つのボタンの下端（上の余白8、ボタンの間12）に、余白8

const s = StyleSheet.create({
  empty: { position: 'absolute', left: 0, right: 0, top: '40%', alignItems: 'center' },
  emptyAway: { top: '12%' }, // 床の汚れと重ならないように、壁の側に出す
  bubble: { position: 'absolute', top: -40, width: 120, paddingHorizontal: 14, paddingTop: 8, paddingBottom: 16, alignItems: 'center' },
  bubbleFixed: { width: 120, paddingHorizontal: 14, paddingTop: 8, paddingBottom: 16, alignItems: 'center' },
  heart: { position: 'absolute', top: 0 },
  camera: { alignItems: 'center' },
  sideBtns: { position: 'absolute', right: SIDE_RIGHT, top: 8, gap: 12, alignItems: 'center', zIndex: 100000 },
  travel: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, paddingHorizontal: 12 },
  // 部屋の絵（クッションなど）が下にはみ出しても切らず、このボタンの列の下に回り込ませる（部屋より手前に描く）
  bottom: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, marginTop: 2, zIndex: 3 },
  upcomingWell: { width: 64, height: 64, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  upcoming: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, paddingHorizontal: 12, minHeight: 96 },
});
