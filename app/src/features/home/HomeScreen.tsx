import { Fragment, useEffect, useMemo, useState, useCallback, useRef, ComponentRef } from 'react';
import { shouldAskReview } from '../../core/reviewPrompt';
import { askReview } from '../../services/review';
import { Animated, Easing, StyleSheet, useWindowDimensions, View, Platform, ScrollView } from 'react-native';
import { useRoomBgs } from '../../core/homeBg';
import { homeBgOf } from '../../data/homeBg';
import { extentOf, fitOf, footAct, footRoll, footStill, shapeOf, Foot } from '../../data/catFeet';
import { Image as GoodImage } from 'expo-image';
import { GOODS_BY_ID } from '../../data/goods';
import { NyaanBurst, launchNyaan } from '../../ui/NyaanFx';
import { Box, placeMess, Spot } from '../../ui/messSpots';
import { centerFew, fitHome, spreadFit } from '../../ui/homeFit';
import { fmtDay } from '../../core/dates';
import { careItem, type CareItemId } from '../../core/items';
import { homeRoomsOf, useGame } from '../../core/game';
import { MESS_NEEDS_CLEAN, MessItem, atHome, cleansToReturn, isAway, messOf, returned } from '../../core/care';
import { NYAAN_RULES } from '../../core/nyaan';
import { BOND_MAX, bondRoom, petLabel, unlocked } from '../../core/pets';
import { AwaySign, CleanFx, MessPic } from '../../ui/careArt';
import { RoomBackdrop, widePan } from './RoomBackdrop';
import HomeSelect from './HomeSelect';
import Follower from './Follower';
import RoomBug, { BUG_SIZE } from './RoomBug';
import CareFan from './CareFan';
import { emitTour } from '../tutorial/tourStore';
import { useChromeHidden, useTuck } from '../../ui/chrome';
import { HintMark, HomeHint, useHomeHint } from './HomeHint';
import { BrushFx, EAT_MS, EatFx, EarFx, HeartsFx, TeaserFx, TrimFx, type CatBox } from './CareFx';
import { hasBug } from '../../core/bugs';
import { playSfx } from '../../services/audio';
import { hapticLight, hapticTap } from '../../services/haptics';
import { Bobbing, C, CAT_BY_ID, CatImage, T } from '../../ui/base';
import { Card, Header, useTabPad, Tap, WORLD_ON } from '../../ui/kit';
import { signatureOf, tapReaction } from '../../data/catPersonality';
import { CAT_ACT } from '../../data/catAct';
import { ActSprite, RollSprite, useRollDirector, CatAction } from '../../ui/CatRoll';
import { PawCover } from '../../ui/PawCover';
import { Pic, Slice } from '../../ui/Slice';
import { TourAnchor } from '../../ui/TourAnchor';
import { UI } from '../../ui/uiAssets';
import { ScreenProps } from '../../navigation';
import { tt } from '../../i18n';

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

function RoomCat({ id, petName, size, delay, act: actIn, covered, onRollDone, onPet, onReact, jump }: { id: string; petName: string; size: number; delay: number; act: { run: number; kind: CatAction } | undefined; covered: boolean; onRollDone: () => void; onPet: () => void; jump?: number; onReact?: () => void }) {
  // 肉球カバーは画面いっぱいに描くので、ここでは描かない（HomeScreen の PawCover が描く）
  const act = actIn?.kind === 'cover' ? undefined : actIn;
  const rollRun = act?.run;
  const [readyRun, setReadyRun] = useState<number | null>(null); // 最初のコマが描けた再生
  const rollReady = rollRun !== undefined && readyRun === rollRun;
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
  const jumping = () => Animated.sequence([
    Animated.timing(hop, { toValue: 1, duration: 160, easing: Easing.out(Easing.quad), useNativeDriver: true }),
    Animated.timing(hop, { toValue: 0, duration: 260, easing: Easing.bounce, useNativeDriver: true }),
  ]);
  // お世話のお礼の跳ね（jump が変わるたびに1回）
  useEffect(() => {
    if (!jump) return;
    hop.setValue(0);
    jumping().start();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- jump が変わったときだけ跳ねる
  }, [jump]);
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
      jumping(),
      Animated.timing(heart, { toValue: 1, duration: 900, easing: Easing.out(Easing.quad), useNativeDriver: true }),
    ]).start(() => setLine(null));
  };
  return (
    <Tap sfx={null} onPress={tap} accessibilityLabel={tt(`${petName || CAT_BY_ID[id].name}をなでる`)}>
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
              <RollSprite key={act.run} id={id} size={size} onReady={() => setReadyRun(act.run)} onPose={setPose} onDone={() => { setReadyRun(null); setPose(null); onRollDone(); }} />
            )}
            {act && act.kind !== 'roll' && (
              <ActSprite key={act.run} id={id} kind={act.kind} size={size} onReady={() => setReadyRun(act.run)} onPose={setPose} onDone={() => { setReadyRun(null); setPose(null); onRollDone(); }} />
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
  const { state, now, todayKey, pet, cleanMess, squashBug, useCareItem: applyItem } = useGame();
  const pad = useTabPad();
  const bgOf = useRoomBgs();
  const bleed = Math.max(0, (useWindowDimensions().width - width) / 2); // 画面が幅の上限より広いとき、背景だけは端まで敷く

  const rooms = useMemo(() => homeRoomsOf(state), [state.pets, state.homePets, state.morePets, state.paid?.buildings]); // eslint-disable-line react-hooks/exhaustive-deps
  const room = Math.min(state.homeRoom, rooms.length - 1); // 表示中の部屋
  // 画面を開くたびに、猫の並びを入れ替える（ホームを離れて戻ると、場所が変わる）
  const [seed] = useState(() => Math.floor(Math.random() * 2 ** 31));
  const roomUids = useMemo(() => shuffled(rooms[room], seed), [rooms, room, seed]);
  // 汚れが上限に達した部屋は、猫が「お出かけ中」（部屋に出ない・なでられない）。何個か掃除すると、1匹ずつ帰ってくる
  const away = isAway(state.mess, room);
  const back = returned(state.mess, room);
  const recovering = back !== Infinity; // 出ていった子が、まだそろっていない
  const roomSlots = useMemo(() => atHome(state.mess, room, roomUids).map(uid => uid ? state.pets[uid]?.catId ?? null : null), [state.mess, roomUids, state.pets, room]);
  const mess = messOf(state.mess, room);
  // うんちがたまった部屋を開いたときは、それらしい音を鳴らす（掃除の途中で鳴り直さないよう、部屋を開いたときだけ）
  useEffect(() => {
    if (mess.filter((it) => it.kind === 'poop').length >= MESS_NEEDS_CLEAN) playSfx('sfx_mess');
  }, [room]); // eslint-disable-line react-hooks/exhaustive-deps
  const [vanishing, setVanishing] = useState<{ key: number; item: MessItem; size: number; left: number; top: number }[]>([]);
  const [bursts, setBursts] = useState<{ key: number; x: number; y: number; n: number }[]>([]); // ニヤーンが増える演出
  const rootRef = useRef<ComponentRef<typeof View>>(null);
  const [said, setSaid] = useState<{ key: number; text: string; left: number; top: number; wide?: boolean } | null>(null);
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
  const fit = useMemo(() => centerFew(spreadFit(narrowFit, width, worldW), width, worldW, roomH), [narrowFit, width, worldW, roomH]);
  const goodsLay = useMemo(() => ({ goods: fit.goods, cats: fit.spot }), [fit]);
  const placed = fit.cats;
  const slotKey = (id: string, i: number) => `${i}-${id}`; // 同じ子が2匹いても、場所ごとに見分ける
  const bondOf = (i: number) => state.pets[roomUids[i] ?? '']?.bond ?? 0;
  // 親密度が足りない子は、まだその動きをしない
  const lockedActs = (i: number) => (['sleep', 'peekaboo', 'fall', 'cover'] as const).filter((k) => !unlocked(bondOf(i), k));
  const roll = useRollDirector(roomSlots.flatMap((id, i) => (id ? [{ id, key: slotKey(id, i), acts: placed[i].acts, locked: lockedActs(i), loop: goodsLay.cats.has(i) }] : [])));
  // ついてくる子：スワイプが落ち着いたら、見ているほうへ歩く。虫がいる間は、虫を追いかける
  const [viewShift, setViewShift] = useState(0); // まん中からのスワイプ量
  const settle = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(settle.current), []);
  // スワイプの位置は panX の変化で受け取る（描画中に ref を触らないように、onScroll には値だけ渡す）
  useEffect(() => {
    const sub = panX.addListener(({ value }) => {
      panAt.current = value;
      clearTimeout(settle.current);
      settle.current = setTimeout(() => setViewShift(Math.round(value - range / 2)), 200);
    });
    return () => panX.removeListener(sub);
  }, [panX, range]);
  useEffect(() => { setViewShift(0); }, [room, bg.id, range]); // eslint-disable-line react-hooks/set-state-in-effect -- 部屋が変わると、まん中の構図に戻る
  const bug = hasBug(state.bugs, room);
  // 虫がいる間（歩き回る虫も、汚れにまじった虫も）は、猫が虫を追いかけて、何度も怒る
  const bugOut = bug || mess.some((it) => it.kind === 'bug');
  const angryKind = (id: string) => (['angry', 'hiss'] as const).find((k) => !!(CAT_ACT[id] as Record<string, unknown> | undefined)?.[k]);
  const angry = useRef(() => {});
  useEffect(() => {
    angry.current = () => {
      // 怒っていない子は、みんな怒らせる（怒る・威嚇する のどちらか）。グッズの上の子は、そこで出せる動きだけ
      roomSlots.forEach((id, i) => {
        if (!id || roll.active.get(slotKey(id, i))?.kind.match(/angry|hiss/)) return;
        const kinds = (['angry', 'hiss'] as const).filter((k) => !!(CAT_ACT[id] as Record<string, unknown> | undefined)?.[k] && (!placed[i].acts || placed[i].acts!.includes(k)));
        if (kinds.length) roll.force(slotKey(id, i), [kinds[Math.floor(Math.random() * kinds.length)]]);
      });
    };
  });
  useEffect(() => {
    if (!bugOut) return;
    const first = setTimeout(() => angry.current(), 300);
    const t = setInterval(() => angry.current(), 700);
    return () => { clearTimeout(first); clearInterval(t); };
  }, [bugOut, room]);
  const [bugAt, setBugAt] = useState({ x: width / 2, y: 0 });
  useEffect(() => {
    if (!bug) return;
    const move = () => setBugAt({ x: panAt.current + Math.random() * Math.max(1, width - BUG_SIZE), y: topFrac * roomH + Math.random() * Math.max(1, roomH * (1 - topFrac) - BUG_SIZE) });
    move();
    const t = setInterval(move, 3600); // 猫が追いついて、怒る間がある長さ
    return () => clearInterval(t);
  }, [bug, width, roomH, topFrac]);
  const hint = useHomeHint({
    poop: !away && mess.some((it) => it.kind === 'poop'),
    dust: !away && mess.some((it) => it.kind === 'dust' || it.kind === 'fur'),
    bug: bug || (!away && mess.some((it) => it.kind === 'bug')),
  });
  // i 番目の猫の、元の場所からの横のずれ。グッズに乗っている子は動かない
  const offsetOf = (i: number) => {
    const p = placed[i];
    if (goodsLay.cats.has(i)) return 0;
    // ついてくる子は、見ている範囲に入るまで歩く。まん中の構図で見えている子は、同じ見え方の位置へ。外にいた子は、並びの割合の位置へ
    const seen = p.left - range / 2;
    const room4 = Math.max(0, width - p.size);
    const inView = seen >= 0 && seen <= room4 ? seen : (p.left / Math.max(1, worldW - p.size)) * room4;
    const follow = range > 0 ? range / 2 + viewShift + inView - p.left : 0;
    // 虫は、歩き回る虫が先。いなければ、汚れにまじった虫のところへ集まる
    const still = mess.find((it) => it.kind === 'bug');
    const spot = still && spots.at[still.id];
    const target = bug ? bugAt.x : spot ? spot.left + messSize(still.y) / 2 - BUG_SIZE / 2 : null;
    const want = target !== null ? target - p.left - p.size / 2 + ((i % 3) - 1) * p.size * 0.5 : unlocked(bondOf(i), 'fall') ? follow : 0;
    return Math.max(-p.left, Math.min(worldW - p.size - p.left, want));
  };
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
  // 猫が1匹ずつ帰ってくる間は、汚れを置き直さない（掃除のたびに、残りの汚れが動かないように）
  const spotKey = `${room}:${worldW}:${Math.round(roomH)}:${recovering ? 'recovering' : obstacles.map((o) => `${o.l},${o.t},${o.r},${o.b}`).join(';')}`;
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
  const hidden = useChromeHidden(); // ホームのボタンとカードを画面の外へしまっているか
  const tuck = useTuck(hidden);
  const [careFx, setCareFx] = useState<{ key: number; kind: 'brush' | 'teaser' | 'trim' | 'ear' | 'hearts' | 'food-bonito' | 'food-fish' | 'food-tuna'; box: CatBox }[]>([]);
  const feeding = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [jump, setJump] = useState({ slot: -1, key: 0 }); // お世話のあとに跳ねる子
  useEffect(() => () => feeding.current.forEach(clearTimeout), []);
  // ドラッグしたお世話アイテムを離した場所にいる猫（重なっていれば手前の子）に、1回使う
  const give = (itemId: CareItemId, x: number, y: number) => {
    const hit = roomSlots.flatMap((id, i) => {
      const p = placed[i];
      if (!id || !p.size) return [];
      const left = roomPos.x + p.left + offsetOf(i) - panAt.current;
      const top = roomPos.y + p.top;
      const inside = x >= left && x <= left + p.size && y >= top && y <= top + p.size * 1.15;
      return inside ? [{ i, foot: p.foot, left: p.left + offsetOf(i), top: p.top, size: p.size }] : [];
    }).sort((a, b) => b.foot - a.foot)[0];
    const uid = hit ? roomUids[hit.i] : null;
    const target = uid ? state.pets[uid] : null;
    const it = careItem(itemId);
    if (!hit || !uid || !target || !it) return;
    emitTour('care-used'); // チュートリアル：猫の上で指を離せた（満足していて使えなくても、操作はできた）
    const today = bondRoom(target, fmtDay(now));
    const name = petLabel(target, CAT_BY_ID[target.catId]?.name ?? '');
    // コメントの吹き出し。成功したときは、♡ と同じタイミングで出す
    const say = (text: string) => setSaid({ key: Date.now(), text, wide: true, left: Math.max(4, Math.min(worldW - SAID_WIDE - 4, hit.left + hit.size / 2 - SAID_WIDE / 2)), top: Math.max(4, hit.top - 70) });
    const full = target.bond >= BOND_MAX ? `${name}とは、もう親友！` : `${name}は、今日はもう満足。また明日ね`;
    if (applyItem(itemId, uid)) {
      playSfx('sfx_pet');
      hapticTap();
      const text = `${it.done}！親密度 +${Math.min(it.bond, today)}`;
      // 立ち姿の四角に合わせて、演出を重ねる
      const [l, t, r, b] = shapeOf(target.catId).still;
      const box = { left: hit.left + l * hit.size, top: hit.top + t * hit.size, width: (r - l) * hit.size, height: (b - t) * hit.size };
      // どのアイテムも「♡ が出て、ぴょんと跳ねる」。順番はアイテムで違う
      // ごはん以外は、道具が猫の上で動く
      const tool = ({ 'tool-brush': 'brush', 'tool-nail-clipper': 'trim', 'tool-ear-care': 'ear', 'toy-teaser': 'teaser' } as const)[itemId as 'tool-brush'];
      const food = itemId === 'food-bonito' || itemId === 'food-fish' || itemId === 'food-tuna' ? itemId : null;
      const show = tool ?? food;
      // ごはんは、食べ終わって仕草が済むまで怒らせない
      if (food) roll.calm(slotKey(target.catId, hit.i), EAT_MS + 6000);
      if (show) setCareFx((v) => [...v, { key: Date.now(), kind: show, box }]);
      const hearts = () => { setCareFx((v) => [...v, { key: Date.now(), kind: 'hearts', box }]); say(text); };
      const hopNow = () => setJump({ slot: hit.i, key: Date.now() });
      const later = (ms: number, run: () => void) => feeding.current.push(setTimeout(run, ms));
      // 決まった順の動き（その子に絵がない動きは飛ばす）。解放していない動きも出る
      const perform = (ms: number, kinds: ('angry' | 'peekaboo' | 'roll')[], onEnd?: () => void) => {
        const key = slotKey(target.catId, hit.i);
        const art = CAT_ACT[target.catId] as Record<string, unknown> | undefined;
        if (cover?.key === key) setCoverReady(false);
        later(ms, () => roll.force(key, kinds.filter((k) => k === 'roll' || !!art?.[k]), onEnd));
      };
      if (itemId === 'tool-nail-clipper' || itemId === 'toy-teaser') {
        // 爪切り・猫じゃらし：怒る → ごろごろを始めたところで ♡ とコメント → 終わったら跳ねる
        perform(200, ['angry'], () => { hearts(); perform(0, ['roll'], hopNow); });
      } else {
        // 道具やごはんが動いている途中で ♡ とコメント、終わってから跳ねる
        later(food ? 1500 : 1000, hearts);
        later(food ? EAT_MS : 2400, hopNow);
        // ごはんは、食べ終わって跳ねたあとに、いないいないばあ → ごろごろ
        if (food) perform(EAT_MS + 700, ['peekaboo', 'roll']);
      }
    } else say(full);
  };

  return (
    <View ref={rootRef} style={{ flex: 1, overflow: 'hidden' }} onLayout={(e) => setRootSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { left: -bleed - 2, right: -bleed - 2, top: -2, bottom: -2 }]}>
      <RoomBackdrop bg={bg} w={bgW} h={bgH} panX={panX} />
    </View>
    <View style={{ flex: 1, paddingBottom: pad }}>
      <Animated.View pointerEvents={hidden ? 'none' : 'box-none'} style={{ zIndex: 2, transform: [{ translateY: tuck.interpolate({ inputRange: [0, 1], outputRange: [0, -260] }) }] }}>
      <Header onShop={openShop} onBell={() => openNotice()} onSettings={openSettings} />
      {WORLD_ON && (
      <View style={{ paddingHorizontal: 14, flexDirection: 'row', gap: 8, alignItems: 'stretch' }}>
        <Tap style={{ flex: 1 }} onPress={() => go('world')} accessibilityLabel={tt('旅するモビーの様子')}>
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
      </Animated.View>

      <TourAnchor id="home-room" style={{ width, flex: 1, marginTop: 4, zIndex: 1 }} onLayout={(e) => { setRoomH(e.nativeEvent.layout.height); setRoomPos({ x: e.nativeEvent.layout.x, y: e.nativeEvent.layout.y }); }}>
        {roomSlots.every((id) => !id) && (
          <View style={[s.empty, away && s.emptyAway]} pointerEvents="none">
            {away && <AwaySign width={180} />}
            {away ? (
              // 背景が暗い部屋でも読めるように、札に載せる
              <Slice name="panel/pill-info" style={s.awayNote}>
                <T w="x" size={12}>{`あと${cleansToReturn(state.mess, room)}個そうじすると、1匹帰ってくるよ`}</T>
              </Slice>
            ) : (
              <T w="b" size={14} style={{ textAlign: 'center' }}>
                {Object.keys(state.pets).length > 0 ? 'この部屋には、まだ誰もいません\n右上のボタンから出す子をえらべます' : 'まだ誰もいません\n「出会い」からにゃこモビーを迎えましょう'}
              </T>
            )}
          </View>
        )}
        {hint.show && <HomeHint hint={hint.show} top={roomH * 0.3} />}
        <Animated.ScrollView
          ref={pager}
          horizontal
          scrollEnabled={range > 0}
          showsHorizontalScrollIndicator={false}
          bounces={false}
          overScrollMode="never"
          scrollEventThrottle={16}
          onContentSizeChange={center}
          onScroll={Animated.event([{ nativeEvent: { contentOffset: { x: panX } } }], { useNativeDriver: Platform.OS !== 'web' })}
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
              <Follower id={id} size={pl.size} to={offsetOf(i)} delay={bugOut ? i * 120 : i * 220} run={bugOut}>
              <RoomCat id={id} petName={state.pets[roomUids[i] ?? '']?.name ?? ''} size={pl.size} delay={i * 260} act={roll.active.get(slotKey(id, i))} covered={coverReady && cover?.key === slotKey(id, i)} onRollDone={() => roll.done(slotKey(id, i))} jump={jump.slot === i ? jump.key : 0} onPet={() => pet(roomUids[i] ?? undefined)} onReact={() => { if (!spot) roll.play(slotKey(id, i), (bugOut && angryKind(id)) || tapReaction(id, (k) => (k === signatureOf(id) || !(lockedActs(i) as readonly string[]).includes(k)) && !!(CAT_ACT[id] as Record<string, unknown> | undefined)?.[k])); }} />
              </Follower>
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
            hint.done(it.kind === 'poop' ? 'poop' : it.kind === 'bug' ? 'bug' : 'dust');
            playSfx('sfx_clean');
            hapticTap();
            setVanishing((v) => [...v, { key: it.id, item: it, size, left, top }]);
            launchNyaan();
            setBursts((v) => [...v, { key: it.id, x: roomPos.x + left + size / 2 - panAt.current, y: roomPos.y + top + size / 2, n: NYAAN_RULES.clean.amount }]);
            const owner = state.pets[it.uid];
            if (it.kind === 'poop' && owner) setSaid({ key: it.id, text: `${petLabel(owner, CAT_BY_ID[owner.catId]?.name ?? '')}の…`, wide: true, left: Math.max(4, Math.min(worldW - SAID_WIDE - 4, left + size / 2 - SAID_WIDE / 2)), top: Math.max(4, top - 36) });
          };
          return (
            <Tap key={it.id} sfx={null} onPress={clean} accessibilityLabel={tt('汚れをそうじする')} style={{ position: 'absolute', left, top, width: size, height: size, zIndex: MESS_Z + Math.round(top + size) }}>
              <MessPic kind={it.kind} size={size} variant={it.id} />
            </Tap>
          );
        })}
        {hint.show && (() => {
          const it = mess.find((m) => (m.kind === 'fur' ? 'dust' : m.kind) === hint.show);
          const at = it && spots.at[it.id];
          return it && at ? <HintMark left={at.left} top={at.top} size={messSize(it.y)} z={MESS_Z + 9500} /> : null;
        })()}
        {bug && <RoomBug key={room} since={state.bugs[String(room)]!.since!} x={bugAt.x} y={bugAt.y} z={MESS_Z + 9000} onPress={() => { if (squashBug(room)) { hint.done('bug'); playSfx('sfx_clean'); hapticTap(); } }} />}
        {careFx.map((fx) => {
          const done = () => setCareFx((list) => list.filter((x) => x.key !== fx.key));
          if (fx.kind === 'food-bonito' || fx.kind === 'food-fish' || fx.kind === 'food-tuna') return <EatFx key={fx.key} food={fx.kind} box={fx.box} z={99300} onDone={done} />;
          const Fx = { brush: BrushFx, teaser: TeaserFx, trim: TrimFx, ear: EarFx, hearts: HeartsFx }[fx.kind];
          return <Fx key={fx.key} box={fx.box} z={99400} onDone={done} />;
        })}
        {vanishing.map((v) => <CleanFx key={v.key} kind={v.item.kind} variant={v.item.id} size={v.size} left={v.left} top={v.top} onDone={() => setVanishing((list) => list.filter((x) => x.key !== v.key))} />)}
        {said && (
          <View pointerEvents="none" style={{ position: 'absolute', left: said.left, top: said.top, zIndex: 99500 }}>
            <Slice name="panel/speech-bubble" style={[s.bubbleFixed, said.wide && { width: SAID_WIDE }]}>
              <T w="x" size={12} numberOfLines={said.wide ? 2 : 1} style={{ textAlign: 'center' }}>{said.text}</T>
            </Slice>
          </View>
        )}
        </View>
        </Animated.ScrollView>
        {/* 右上の丸いボタン：ホームに出す子を選ぶ、ログイン記録。見出しのベル・設定と同じく、絵だけで見せる（名前は読み上げで伝える） */}
        <View style={s.sideBtns} pointerEvents="box-none">
          <Animated.View pointerEvents={hidden ? 'none' : 'auto'} style={{ gap: 12, alignItems: 'center', transform: [{ translateX: tuck.interpolate({ inputRange: [0, 1], outputRange: [0, SIDE_BTN + SIDE_RIGHT + 8] }) }] }}>
          <Tap onPress={() => setSelecting(true)} accessibilityLabel={tt('ホームに出す子をえらぶ')}>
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
          <Tap onPress={openLoginRecord} accessibilityLabel={tt('ログイン記録')}>
            <Pic name="button/login-record-round" height={SIDE_BTN} />
          </Tap>
          </Animated.View>
        </View>
      </TourAnchor>

    </View>
    {cover && coverIdx >= 0 && rootSize.h > 0 && (
      <PawCover
        key={cover.run}
        id={cover.id}
        size={placed[coverIdx].size}
        left={roomPos.x + placed[coverIdx].left + offsetOf(coverIdx) - coverPan}
        top={roomPos.y + placed[coverIdx].top}
        rootW={rootSize.w}
        rootH={rootSize.h}
        onReady={() => setCoverReady(true)}
        onDone={() => { setCoverReady(false); roll.done(cover.key); }}
      />
    )}
    {bursts.map((b) => <NyaanBurst key={b.key} x={b.x} y={b.y} n={b.n} rootRef={rootRef} onDone={() => setBursts((list) => list.filter((v) => v.key !== b.key))} />)}
    <CareFan hidden={hidden} stock={state.careStock} width={width} height={rootSize.h} bottom={pad} rootRef={rootRef} onDrop={give} onCamera={openCamera} onShop={openShop} />
    <HomeSelect visible={selecting} onClose={() => setSelecting(false)} width={width} room={room} />
    </View>
  );
}

const SAID_WIDE = 220; // お世話したときの吹き出しの幅
const FLOOR_OVER = 40; // 部屋の下にはみ出すぶん（クッションなど）を切らないための余白
const MESS_Z = 90000; // 汚れは猫とグッズより手前に出す（避けきれずに重なっても、掃除できるように）。演出や吹き出しよりは下
const SIDE_BTN = 52; // 右上の丸いボタンの大きさ（2つとも同じ）
const SIDE_RIGHT = 14;
const SIDE_BOTTOM = 8 + SIDE_BTN * 2 + 12 + 8; // 2つのボタンの下端（上の余白8、ボタンの間12）に、余白8

const s = StyleSheet.create({
  empty: { position: 'absolute', left: 0, right: 0, top: '40%', alignItems: 'center' },
  awayNote: { minHeight: 36, marginTop: 6, paddingHorizontal: 18, paddingVertical: 8, alignItems: 'center', justifyContent: 'center' },
  emptyAway: { zIndex: 99700, top: '12%' }, // 床の汚れと重ならないように、壁の側に出す
  bubble: { position: 'absolute', top: -40, width: 120, paddingHorizontal: 14, paddingTop: 8, paddingBottom: 16, alignItems: 'center' },
  bubbleFixed: { width: 120, paddingHorizontal: 14, paddingTop: 8, paddingBottom: 16, alignItems: 'center' },
  heart: { position: 'absolute', top: 0 },
  sideBtns: { position: 'absolute', right: SIDE_RIGHT, top: 8, gap: 12, alignItems: 'center', zIndex: 100000 },
  travel: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, paddingHorizontal: 12 },
});
