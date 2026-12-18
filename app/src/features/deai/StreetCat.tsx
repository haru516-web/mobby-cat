import { Image } from 'expo-image';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import { CAT_ACT } from '../../data/catAct';
import { CAT_WALK } from '../../data/catWalk';
import { Bobbing, CAT_BY_ID, CatImage, useReduceMotion } from '../../ui/base';
import { ActSprite, RollSprite, hasRoll } from '../../ui/CatRoll';
import { Tap } from '../../ui/kit';
import { WALK_FRAME_MS } from './streetConfig';
import { Caps, Placement, Seg, stateAt } from './streetPlan';

export const capsOf = (id: string): Caps => ({ roll: hasRoll(id), sleep: !!CAT_ACT[id]?.sleep, peekaboo: !!CAT_ACT[id]?.peekaboo });

// 歩きシートの1コマ（4列×2行・8コマ。右向き）
function WalkFrame({ src, size }: { src: number; size: number }) {
  const [f, setF] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setF((v) => (v + 1) % 8), WALK_FRAME_MS);
    return () => clearInterval(t);
  }, []);
  return (
    <View pointerEvents="none" style={{ width: size, height: size, overflow: 'hidden' }}>
      <Image source={src} contentFit="fill" style={{ position: 'absolute', width: size * 4, height: size * 2, left: -(f % 4) * size, top: -Math.floor(f / 4) * size }} />
    </View>
  );
}

// 歩きシートが無い猫の、簡易の歩き：正面の絵を、左右にゆすりながら跳ねさせる
function Rocker({ id, size, still }: { id: string; size: number; still: boolean }) {
  const v = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    if (still) return;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(v, { toValue: 1, duration: 230, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      Animated.timing(v, { toValue: 0, duration: 230, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [v, still]);
  const rotate = v.interpolate({ inputRange: [0, 1], outputRange: ['-6deg', '6deg'] });
  const translateY = v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, -size * 0.04, 0] });
  return (
    <Animated.View style={{ transform: [{ translateY }, { rotate }] }}>
      <CatImage id={id} size={size} />
    </Animated.View>
  );
}

// 立ち止まって、こちらを見る：首をかしげるように、左右に傾いて小さく跳ねる
function Look({ id, size, still }: { id: string; size: number; still: boolean }) {
  const v = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    if (still) return;
    const step = (to: number, ms: number) => Animated.timing(v, { toValue: to, duration: ms, easing: Easing.inOut(Easing.sin), useNativeDriver: true });
    const loop = Animated.loop(Animated.sequence([step(-1, 420), Animated.delay(250), step(1, 420), Animated.delay(250), step(0, 300)]));
    loop.start();
    return () => loop.stop();
  }, [v, still]);
  const rotate = v.interpolate({ inputRange: [-1, 0, 1], outputRange: ['-9deg', '0deg', '9deg'] });
  const translateY = v.interpolate({ inputRange: [-1, 0, 1], outputRange: [-size * 0.02, 0, -size * 0.02] });
  return (
    <Animated.View style={{ transform: [{ translateY }, { rotate }] }}>
      <CatImage id={id} size={size} />
    </Animated.View>
  );
}

// 動きシート（ごろごろ・寝る・いないいないばあ）を、続けて再生する。kinds が複数なら順番に。
// 最初のコマが描けるまでは正面の絵を出しておく。シートが無いときは、ふわふわ上下に揺れるだけ
export function GestureLoop({ id, kinds, size }: { id: string; kinds: ('roll' | 'sleep' | 'peekaboo')[]; size: number }) {
  const [n, setN] = useState(0);
  const [ready, setReady] = useState(false);
  const kind = kinds[n % kinds.length];
  const next = () => setN((v) => v + 1);
  const has = kind === 'roll' ? hasRoll(id) : !!CAT_ACT[id]?.[kind];
  return (
    <View style={{ width: size, height: size }}>
      {(!ready || !has) && <Bobbing><CatImage id={id} size={size} /></Bobbing>}
      {has && (kind === 'roll'
        ? <RollSprite key={n} id={id} size={size} onReady={() => setReady(true)} onDone={next} />
        : <ActSprite key={n} id={id} kind={kind} size={size} once={kind === 'sleep' ? false : undefined} onReady={() => setReady(true)} onDone={next} />)}
    </View>
  );
}

export type CatTap = { id: string; cx: number; feetY: number; size: number }; // タップされた瞬間の、通りの座標の中心と足元

type Props = {
  id: string;
  place: Placement;
  segs: Seg[];
  size: number;
  feetY: number;
  active: boolean; // 画面に見えているときだけ動かす
  hidden: boolean; // 選ばれて、ズームの猫に入れ替わっている間
  onPress: (c: CatTap) => void;
};

export function StreetCat({ id, place, segs, size, feetY, active, hidden, onPress }: Props) {
  const range = place.x1 - place.x0;
  const still = useReduceMotion() && Platform.OS !== 'web';
  const x = useState(() => new Animated.Value(0))[0];
  const [idx, setIdx] = useState(() => stateAt(segs, Date.now()).i);
  const uRef = useRef(0);
  const live = active && !hidden && !still;

  useEffect(() => {
    // 画面の外・停止中は、時刻から決まる場所に置くだけ（動かさない）
    const st = stateAt(segs, Date.now());
    if (!live) {
      x.setValue(st.u * range);
      uRef.current = st.u;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- 動きを止めるときの場面を、時刻から決める
      setIdx(st.i);
      return;
    }
    let dead = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const play = (i: number, elapsed: number) => {
      if (dead) return;
      const seg = segs[i];
      setIdx(i);
      const remain = Math.max(0, seg.ms - elapsed);
      if (seg.kind === 'walk') {
        x.setValue((seg.u0 + (seg.u1 - seg.u0) * (elapsed / seg.ms)) * range);
        Animated.timing(x, { toValue: seg.u1 * range, duration: remain, easing: Easing.linear, useNativeDriver: true }).start();
      } else {
        x.setValue(seg.u0 * range);
      }
      timer = setTimeout(() => play((i + 1) % segs.length, 0), remain);
    };
    play(st.i, st.elapsed);
    return () => { dead = true; if (timer) clearTimeout(timer); x.stopAnimation((v) => { uRef.current = range ? v / range : 0; }); };
  }, [live, segs, range, x]);

  const seg = segs[Math.min(idx, segs.length - 1)];
  const walkSheet = CAT_WALK[id];
  let body;
  if (!live) body = <CatImage id={id} size={size} />;
  else if (seg.kind === 'walk') {
    body = (
      <View style={{ transform: [{ scaleX: seg.face }] }}>
        {walkSheet ? <WalkFrame src={walkSheet} size={size} /> : <Rocker id={id} size={size} still={false} />}
      </View>
    );
  } else if (seg.kind === 'look') body = <View style={{ transform: [{ scaleX: seg.face }] }}><Look id={id} size={size} still={false} /></View>;
  else body = <GestureLoop key={`${idx}`} id={id} kinds={[seg.kind]} size={size} />;

  const press = () => {
    // いまの足元の位置を、時刻から求めて渡す
    const st = stateAt(segs, Date.now());
    onPress({ id, cx: place.x0 + (live ? st.u : uRef.current) * range, feetY, size });
  };
  return (
    <Animated.View
      pointerEvents={hidden ? 'none' : 'auto'}
      style={[s.cat, { left: place.x0 - size / 2, top: feetY - size * 0.96, width: size, height: size, opacity: hidden ? 0 : 1, zIndex: Math.round(feetY), transform: [{ translateX: x }] }]}
    >
      <Tap onPress={press} accessibilityLabel={`${CAT_BY_ID[id]?.name ?? 'ねこ'}を見る`} style={{ width: size, height: size }}>
        {body}
      </Tap>
    </Animated.View>
  );
}

const s = StyleSheet.create({ cat: { position: 'absolute' } });
