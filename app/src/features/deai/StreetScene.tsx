import { Image } from 'expo-image';
import { ComponentRef, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, LayoutChangeEvent, PanResponder, type GestureResponderEvent, Platform, Pressable, StyleSheet, View } from 'react-native';
import { CAT_ACT } from '../../data/catAct';
import { Bobbing, CatImage, useReduceMotion } from '../../ui/base';
import { hasRoll } from '../../ui/CatRoll';
import { Pic, Stretch } from '../../ui/Slice';
import { GestureLoop, StreetCat, CatTap, capsOf } from './StreetCat';
import { LAMPS, LANES, LAYERS, STREET_SRC, WALK_BAND, WALK_SPEED, WORLD_MIN_RATIO } from './streetConfig';
import { buildSchedule, layoutCats, type Placement, type Seg } from './streetPlan';
import { tt } from '../../i18n';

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

  // 引き：指でつまむほど通りが引いていき、候補が全員、一画面に入る（広げると通りに戻る）。
  // view.p は引き具合（0=通り、1=全員が入る）。scroll は、引き始めた瞬間の通りの位置
  const [view, setView] = useState({ p: 0, scroll: 0 });
  // 猫がいない・少ない日も、通りは引いて広く見られる
  const zoomOut = view.p;
  const live = useRef({ p: 0, blocked: false });
  useEffect(() => { live.current = { p: zoomOut, blocked: !!focusId }; });
  const [setP] = useState(() => (next: (p: number) => number) => setView((v) => {
    const p = Math.max(0, Math.min(1, next(v.p)));
    if (p < 0.02) return v.p ? { ...v, p: 0 } : v;
    return v.p ? { ...v, p } : { p, scroll: sx.current };
  }));
  /* eslint-disable react-hooks/refs -- ref を読むのは指の操作のときだけ（描画中には読まない） */
  const [pinch] = useState(() => {
    let start = 0;
    let from = 0;
    const gap = (t: readonly { pageX: number; pageY: number }[]) => (t.length >= 2 ? Math.hypot(t[0].pageX - t[1].pageX, t[0].pageY - t[1].pageY) : 0);
    const two = (e: GestureResponderEvent) => e.nativeEvent.touches.length === 2 && !live.current.blocked;
    return PanResponder.create({
      onStartShouldSetPanResponderCapture: two,
      onMoveShouldSetPanResponderCapture: two,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => { start = 0; },
      onPanResponderMove: (e) => {
        const now = gap(e.nativeEvent.touches);
        if (!now) { start = 0; return; }
        if (!start) { start = now; from = live.current.p; return; }
        setP(() => from + (1 - now / start) * 1.8);
      },
    });
  });
  /* eslint-enable react-hooks/refs */
  // ブラウザ：ホイールの上下（トラックパッドのつまむ操作も同じ）で、同じように引ける
  const root = useRef<ComponentRef<typeof View>>(null);
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const el = root.current as unknown as HTMLElement | null;
    if (!el) return;
    const wheel = (e: WheelEvent) => {
      // 横の操作（Shift＋ホイールも）は、通りの横スワイプに任せる
      if (live.current.blocked || e.shiftKey || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      e.preventDefault();
      setP((p) => p + e.deltaY * (e.ctrlKey ? 0.01 : 0.002));
    };
    el.addEventListener('wheel', wheel, { passive: false });
    // ブラウザの確認用：通りの外（見出しや札の上）でつまんでも、ページ全体は拡大させず、同じように引く（実機には無い操作）
    const noPageZoom = (e: WheelEvent) => { if (e.ctrlKey && !el.contains(e.target as Node)) wheel(e); else if (e.ctrlKey) e.preventDefault(); };
    window.addEventListener('wheel', noPageZoom, { passive: false });
    return () => {
      el.removeEventListener('wheel', wheel);
      window.removeEventListener('wheel', noPageZoom);
    };
  }, [setP]);

  const camScale = zoom.interpolate({ inputRange: [0, 1], outputRange: [1, 1.12] });

  return (
    <View ref={root} style={StyleSheet.absoluteFill} onLayout={onLayout} {...pinch.panHandlers}>
      {ready && (
        <>
          <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ scale: camScale }] }]}>
            <Animated.ScrollView
              horizontal
              scrollEnabled={!focusId && !zoomOut}
              showsHorizontalScrollIndicator={false}
              scrollEventThrottle={16}
              style={[StyleSheet.absoluteFill, { opacity: zoomOut ? 0 : 1 }]}
              pointerEvents={zoomOut ? 'none' : 'auto'}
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
                  active={!zoomOut && p.x1 + size > bucket * 80 - 120 && p.x0 - size < bucket * 80 + cw + 120}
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
            {zoomOut > 0 && (
              <WideView
                t={zoomOut}
                cats={plan.map(({ p, size, segs }) => ({ place: p, segs, size, feetY: footY(p.lane) }))}
                scroll={view.scroll} worldW={worldW} w={cw} h={ch} midTop={midTop} midH={midH} bottom={bottomInset + 96} focusId={focusId}
                onPress={(c) => { setFocus({ ...c, scroll: 0 }); onPickCat(c.id); }}
              />
            )}
            {!still && <Petals w={cw} h={ch} />}
          </Animated.View>

          {/* 選んだ猫：通りが暗くなり、その子がこちらへ歩いてきて、正面で仕草をする */}
          {focusId && focus && (
            <>
              <Animated.View style={[StyleSheet.absoluteFill, { opacity: zoom }]}>
                <Pressable style={StyleSheet.absoluteFill} onPress={onBack} accessibilityLabel={tt('通りにもどる')}>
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

// 引きの表示：猫は通りの並びのまま、背景ごと通り全体を引いていく（t=1 で横幅がぜんぶ画面に入る）。
// 背景は少し持ち上げて、猫が下の操作部に隠れず地面に立つようにする。上下に余るところは、上下に反転した背景でつなぐ
const WIDE_ROW = 54; // 引き切ったときの、段ごとの足元の間隔
const WIDE_CAT = 1.2; // 引き切っても小さくなりすぎないように、猫だけ少し大きめにする
type WideCat = { place: Placement; segs: Seg[]; size: number; feetY: number };
function WideView({ cats, t, scroll, worldW, w, h, midTop, midH, bottom, focusId, onPress }: { cats: WideCat[]; t: number; scroll: number; worldW: number; w: number; h: number; midTop: number; midH: number; bottom: number; focusId: string | null; onPress: (c: CatTap) => void }) {
  const mix = (a: number, b: number) => a + (b - a) * t;
  const end = w / worldW; // 通り全体が画面の幅に収まる倍率
  const k = mix(1, end);
  const left = -scroll * (1 - t);
  const lift = t * (bottom - 56); // 引き切ったときに、背景を持ち上げる高さ
  const farTop = h - h * k - lift;
  const midY = h - (h - midTop) * k - lift;
  const layer = { position: 'absolute' as const, left, width: worldW * k };
  return (
    <View style={[StyleSheet.absoluteFill, { overflow: 'hidden', backgroundColor: '#3A3170' }]}>
      <Image source={STREET_SRC.far} contentFit="fill" style={[layer, { top: farTop - h * k + 1, height: h * k, transform: [{ scaleY: -1 }] }]} />
      <Image source={STREET_SRC.far} contentFit="fill" style={[layer, { top: farTop, height: h * k }]} />
      <Image source={STREET_SRC.mid} contentFit="fill" style={[layer, { top: midY + midH * k - 1, height: midH * k, transform: [{ scaleY: -1 }] }]} />
      <Image source={STREET_SRC.mid} contentFit="fill" style={[layer, { top: midY, height: midH * k }]} />
      {/* 通りと同じ猫を、持ち場ごと縮めて置く（歩きと仕草は、そのまま続く） */}
      {cats.map((c) => {
        const size = mix(c.size, c.size * end * WIDE_CAT);
        const fit = (x: number) => mix(x - scroll, Math.max(size / 2, Math.min(w - size / 2, x * end)));
        const place = { ...c.place, x0: fit(c.place.x0), x1: fit(c.place.x1) };
        const feetY = mix(c.feetY, h - bottom + 16 - (2 - c.place.lane) * WIDE_ROW);
        return <StreetCat key={place.id} id={place.id} place={place} segs={c.segs} size={size} feetY={feetY} active hidden={focusId === place.id} onPress={onPress} />;
      })}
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
