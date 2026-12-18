import { Image } from 'expo-image';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, LayoutChangeEvent, Platform, Pressable, StyleSheet, View } from 'react-native';
import { CAT_ACT } from '../../data/catAct';
import { Bobbing, CatImage, useReduceMotion } from '../../ui/base';
import { hasRoll } from '../../ui/CatRoll';
import { Pic, Stretch } from '../../ui/Slice';
import { GestureLoop, StreetCat, CatTap, capsOf } from './StreetCat';
import { LAMPS, LANES, LAYERS, STREET_SRC, WALK_BAND, WALK_SPEED, WORLD_MIN_RATIO } from './streetConfig';
import { buildSchedule, layoutCats } from './streetPlan';

type Props = {
  cats: string[]; // 通りを歩く猫（候補のうち、まだ迎えていない子）
  day: string;
  focusId: string | null; // 選ばれた猫。通りが暗くなり、その子がこちらへ来る
  onPickCat: (id: string) => void;
  onBack: () => void; // 暗くなった通りをタップして戻る
  shadowCatId?: string | null; // 待機中、遠くに見える猫の影
  bottomInset: number; // 下のナビボタンの高さ。猫の足元がここに隠れないようにする
  children?: React.ReactNode; // 通りの手前に重ねる表示（待機の吹き出しなど）
};

const PETALS = 9;
const ZOOM_MS = 900; // 猫が画面の中央へ来るまで（来るあいだも、肉球のアニメは流れている）

// 夕暮れの通り。横にスワイプして見渡せる。背景の3枚は、ずれないように一緒に動く
export function StreetScene({ cats, day, focusId, onPickCat, onBack, shadowCatId, bottomInset, children }: Props) {
  const [box, setBox] = useState({ w: 0, h: 0 });
  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width !== box.w || height !== box.h) setBox({ w: width, h: height });
  };
  const { w: cw, h: ch } = box;
  const ready = cw > 0 && ch > 0;
  // 通りの座標：背景の基準高さを画面の高さに合わせた倍率。幅は約2.2倍
  const f = ready ? ch / LAYERS.far.h : 1;
  const worldW = Math.max(LAYERS.far.w * f, cw * WORLD_MIN_RATIO);
  const midH = LAYERS.mid.h * f;
  const midTop = ch - midH;
  const footY = (lane: number) => Math.min(midTop + (WALK_BAND.top + (WALK_BAND.bottom - WALK_BAND.top) * LANES[lane].feet) * f, ch - bottomInset - 6);
  const sizeOf = (lane: number) => LANES[lane].size * f;

  const scrollX = useState(() => new Animated.Value(0))[0];
  const sx = useState(() => ({ current: 0 }))[0]; // いまのスクロール位置（描き直しは起こさない）
  const [bucket, setBucket] = useState(0); // 見えている範囲（80ptごとに更新）。見えている猫だけ動かす
  const still = useReduceMotion() && Platform.OS !== 'web';

  const plan = useMemo(() => {
    if (!ready) return [];
    const sizes = LANES.map((l) => l.size * f);
    return layoutCats(cats, day, worldW, sizes, sizes[2] * 0.4).map((p) => {
      const size = sizes[p.lane];
      const segs = buildSchedule({ id: p.id, day, range: p.x1 - p.x0, speed: size * WALK_SPEED * LANES[p.lane].pace, caps: capsOf(p.id) });
      return { p, size, segs };
    });
  }, [cats, day, ready, f, worldW, cw]);

  const onScroll = useState(() => Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], {
    useNativeDriver: Platform.OS !== 'web',
    listener: (e: { nativeEvent: { contentOffset: { x: number } } }) => {
      sx.current = e.nativeEvent.contentOffset.x;
      setBucket(Math.round(sx.current / 80));
    },
  }))[0];

  // 選ばれた猫のズーム
  const [focus, setFocus] = useState<(CatTap & { scroll: number }) | null>(null);
  const zoom = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    if (!focusId) {
      Animated.timing(zoom, { toValue: 0, duration: 320, useNativeDriver: true }).start();
      const t = setTimeout(() => setFocus(null), 330);
      return () => clearTimeout(t);
    }
    zoom.setValue(0);
    Animated.timing(zoom, { toValue: 1, duration: ZOOM_MS, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [focusId, zoom]);

  const pressCat = (c: CatTap) => {
    setFocus({ ...c, scroll: sx.current });
    onPickCat(c.id);
  };

  const camScale = zoom.interpolate({ inputRange: [0, 1], outputRange: [1, 1.12] });

  return (
    <View style={StyleSheet.absoluteFill} onLayout={onLayout}>
      {ready && (
        <>
          <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ scale: camScale }] }]}>
            <Animated.ScrollView
              horizontal
              scrollEnabled={!focusId}
              showsHorizontalScrollIndicator={false}
              scrollEventThrottle={16}
              style={StyleSheet.absoluteFill}
              contentContainerStyle={{ width: worldW, height: ch }}
              onScroll={onScroll}
            >
              {/* 空と建物・地面・手前の草花は、同じスクロールの中に同じ横幅で置く（スワイプしても、ずれないように） */}
              <Image source={STREET_SRC.far} contentFit="fill" style={{ position: 'absolute', left: 0, top: 0, width: worldW, height: ch }} />
              <Image source={STREET_SRC.mid} contentFit="fill" style={{ position: 'absolute', left: 0, top: midTop, width: worldW, height: midH }} />
              {!cats.length && LAMPS.map((l, i) => <LampGlow key={i} x={l.x * worldW} y={midTop + l.y * f} still={still} delay={i * 700} />)}
              {!cats.length && shadowCatId && (
                <View pointerEvents="none" style={{ position: 'absolute', left: worldW * 0.66, top: footY(0) - sizeOf(0) * 0.9, opacity: 0.45 }}>
                  <CatImage id={shadowCatId} size={sizeOf(0)} silhouette />
                </View>
              )}
              {plan.map(({ p, size, segs }) => (
                <StreetCat
                  key={p.id}
                  id={p.id}
                  place={p}
                  segs={segs}
                  size={size}
                  feetY={footY(p.lane)}
                  active={p.x1 + size > bucket * 80 - 120 && p.x0 - size < bucket * 80 + cw + 120}
                  hidden={focusId === p.id}
                  onPress={pressCat}
                />
              ))}
              {STREET_SRC.fore != null && (
                <View pointerEvents="none" style={{ position: 'absolute', left: 0, bottom: 0, width: worldW, height: LAYERS.fore.h * f, zIndex: 100000 }}>
                  <Image source={STREET_SRC.fore} contentFit="fill" style={{ width: worldW, height: LAYERS.fore.h * f }} />
                </View>
              )}
            </Animated.ScrollView>
            {!still && <Petals w={cw} h={ch} />}
          </Animated.View>

          {/* 選んだ猫：通りが暗くなり、その子がこちらへ歩いてきて、正面で仕草をする */}
          {focusId && focus && (
            <>
              <Animated.View style={[StyleSheet.absoluteFill, { opacity: zoom }]}>
                <Pressable style={StyleSheet.absoluteFill} onPress={onBack} accessibilityLabel="通りにもどる">
                  <Stretch name="bg/overlay-dim" style={StyleSheet.absoluteFill} />
                </Pressable>
              </Animated.View>
              <Approach key={focusId} c={focus} scrollX={focus.scroll} cw={cw} ch={ch} zoom={zoom} id={focusId} bottomInset={bottomInset} />
            </>
          )}
        </>
      )}
      {/* タップしてすぐ動かせるように、通りにいる猫の肉球と仕草のシートを、先に読み込んでおく */}
      <View pointerEvents="none" style={{ position: 'absolute', width: 1, height: 1, opacity: 0, overflow: 'hidden' }}>
        {cats.flatMap((id) => [CAT_ACT[id]?.cover, CAT_ACT[id]?.peekaboo].map((src, i) => (src ? <Image key={`${id}-${i}`} source={src} style={{ width: 1, height: 1 }} /> : null)))}
      </View>
      {children}
    </View>
  );
}

// 通りの猫が、いまの場所から、画面の中央へ近づく
function Approach({ c, scrollX, cw, ch, zoom, id, bottomInset }: { c: CatTap; scrollX: number; cw: number; ch: number; zoom: Animated.Value; id: string; bottomInset: number }) {
  const S = Math.min(cw * 0.66, 250, ch * 0.3);
  const cx1 = cw / 2;
  const cy1 = Math.min(ch * 0.52, ch - bottomInset - 200 - S / 2);
  const cx0 = c.cx - scrollX;
  const cy0 = c.feetY - c.size / 2;
  const s0 = c.size / S;
  const translateX = zoom.interpolate({ inputRange: [0, 1], outputRange: [cx0 - cx1, 0] });
  const translateY = zoom.interpolate({ inputRange: [0, 1], outputRange: [cy0 - cy1, 0] });
  const scale = zoom.interpolate({ inputRange: [0, 1], outputRange: [s0, 1] });
  const [arrived, setArrived] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setArrived(true), ZOOM_MS);
    return () => clearTimeout(t);
  }, []);
  const [pawDone, setPawDone] = useState(false);
  const kinds: ('roll' | 'sleep' | 'peekaboo')[] = [];
  if (CAT_ACT[id]?.peekaboo) kinds.push('peekaboo');
  if (hasRoll(id)) kinds.push('roll');
  return (
    <Animated.View pointerEvents="none" style={{ position: 'absolute', left: cx1 - S / 2, top: cy1 - S / 2, width: S, height: S, transform: [{ translateX }, { translateY }, { scale }] }}>
      {/* 肉球のシートがある猫は、近づきながら両手の肉球をこちらへ出し（画面を覆う手前まで）、そのあといつもの仕草に続ける。無い猫は、歩いて近づいて仕草 */}
      {CAT_ACT[id]?.cover && !(pawDone && kinds.length) ? <PawReach src={CAT_ACT[id].cover!} id={id} size={S} onDone={() => setPawDone(true)} />
        : (arrived || pawDone) && kinds.length ? <GestureLoop id={id} kinds={kinds} size={S} /> : <ApproachWalk id={id} size={S} moving={!arrived} />}
    </Animated.View>
  );
}

// 「肉球で画面を覆う」のシート（4列×2行・8コマ）を、両手の肉球を出すコマ（5コマ目。顔が隠れない）まで再生して止める。
// 残りの3コマは肉球が顔や画面を覆うので、ここでは使わない。少し止めて onDone（次の仕草がある猫は、そこで切り替わる。無い猫は、そのまま上下する）
const PAW_LAST = 4;
const PAW_FIRST_MS = 60; // タップしてすぐ動き出す
const PAW_STEP_MS = 320;
const PAW_HOLD_MS = 1600; // 肉球を出したまま見せる時間
function PawReach({ src, id, size, onDone }: { src: number; id: string; size: number; onDone: () => void }) {
  const [pose, setPose] = useState(0);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    if (!loaded) return;
    if (pose >= PAW_LAST) return;
    const t = setTimeout(() => setPose(pose + 1), pose === 0 ? PAW_FIRST_MS : PAW_STEP_MS);
    return () => clearTimeout(t);
  }, [loaded, pose]);
  const done = useRef(onDone);
  useEffect(() => { done.current = onDone; });
  useEffect(() => {
    if (pose < PAW_LAST) return;
    const t = setTimeout(() => done.current(), PAW_HOLD_MS);
    return () => clearTimeout(t);
  }, [pose]);
  const cell = size * 1.2; // シートの猫は枠の中で小さめに始まるので、少し大きく描く
  return (
    <Bobbing>
      <View style={{ width: size, height: size }}>
        {!loaded && <CatImage id={id} size={size} />}
        <View style={{ position: 'absolute', left: (size - cell) / 2, top: (size - cell) / 2, width: cell, height: cell, overflow: 'hidden', opacity: loaded ? 1 : 0 }}>
          <Image source={src} onLoad={() => setLoaded(true)} contentFit="fill" style={{ position: 'absolute', width: cell * 4, height: cell * 2, left: -(pose % 4) * cell, top: -Math.floor(pose / 4) * cell }} />
        </View>
      </View>
    </Bobbing>
  );
}

function ApproachWalk({ id, size, moving }: { id: string; size: number; moving: boolean }) {
  // 近づく間だけ、歩きの揺れ。着いたら（動きシートが無い猫は）ふわふわ上下
  const v = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(v, { toValue: 1, duration: moving ? 230 : 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(v, { toValue: 0, duration: moving ? 230 : 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [v, moving]);
  const rotate = v.interpolate({ inputRange: [0, 1], outputRange: moving ? ['-5deg', '5deg'] : ['0deg', '0deg'] });
  const translateY = v.interpolate({ inputRange: [0, 1], outputRange: [0, moving ? -size * 0.03 : -6] });
  return (
    <Animated.View style={{ transform: [{ translateY }, { rotate }] }}>
      <CatImage id={id} size={size} />
    </Animated.View>
  );
}

function LampGlow({ x, y, still, delay }: { x: number; y: number; still: boolean; delay: number }) {
  const v = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    if (still) return;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(v, { toValue: 1, duration: 1800, delay, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(v, { toValue: 0, duration: 1800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [v, still, delay]);
  const opacity = v.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0.75] });
  return (
    <Animated.View pointerEvents="none" style={{ position: 'absolute', left: x - 70, top: y - 70, opacity }}>
      <Pic name="navbtn/glow" width={140} />
    </Animated.View>
  );
}

// 風に舞う花びら（仮：葉の絵）。画面の上から、ゆらゆら落ちる
function Petals({ w, h }: { w: number; h: number }) {
  const items = useMemo(() => Array.from({ length: PETALS }, (_, i) => ({ k: i, left: ((i * 0.37 + 0.11) % 1) * w, size: 16 + (i % 3) * 6, dur: 9000 + (i % 4) * 2500, phase: (i * 0.173) % 1 })), [w]);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {items.map((it) => <Petal key={it.k} {...it} h={h} />)}
    </View>
  );
}
function Petal({ left, size, dur, phase, h }: { left: number; size: number; dur: number; phase: number; h: number }) {
  const v = useState(() => new Animated.Value(phase))[0];
  useEffect(() => {
    let dead = false;
    const run = (from: number) => {
      v.setValue(from);
      Animated.timing(v, { toValue: 1, duration: dur * (1 - from), easing: Easing.linear, useNativeDriver: true }).start(({ finished }) => { if (finished && !dead) run(0); });
    };
    run(phase);
    return () => { dead = true; v.stopAnimation(); };
  }, [v, dur, phase]);
  const translateY = v.interpolate({ inputRange: [0, 1], outputRange: [-30, h * 0.9] });
  const translateX = v.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: [0, 26, 0, -26, 10] });
  const rotate = v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '300deg'] });
  return (
    <Animated.View style={{ position: 'absolute', left, top: 0, opacity: 0.8, transform: [{ translateY }, { translateX }, { rotate }] }}>
      <Pic name="icon/maple" height={size} />
    </Animated.View>
  );
}
