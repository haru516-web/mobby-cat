import { Image } from 'expo-image';
import { ReactNode, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, View } from 'react-native';
import { CARE_ANIM_ART, CARE_ITEM_ART } from '../../data/careItemArt';
import { Pic } from '../../ui/Slice';

// お世話したときの演出。位置は、猫の立ち姿が入る四角（部屋の座標）で渡す
export type CatBox = { left: number; top: number; width: number; height: number };
const native = Platform.OS !== 'web';

function useRun(ms: number, onDone: () => void) {
  const t = useState(() => new Animated.Value(0))[0];
  const done = useRef(onDone);
  useEffect(() => { done.current = onDone; });
  useEffect(() => {
    const anim = Animated.timing(t, { toValue: 1, duration: ms, easing: Easing.linear, useNativeDriver: native });
    anim.start(({ finished }) => { if (finished) done.current(); });
    return () => anim.stop();
  }, [t, ms]);
  return t;
}

// 8コマのシート（4列×2行）を順に見せる。loop でなければ最後のコマで止まる
function Frames({ src, size, stepMs, loop }: { src: number; size: number; stepMs: number; loop?: boolean }) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setStep((n) => (loop ? (n + 1) % 8 : Math.min(7, n + 1))), stepMs);
    return () => clearInterval(t);
  }, [stepMs, loop]);
  return (
    <View style={{ width: size, height: size, overflow: 'hidden' }}>
      <Image source={src} contentFit="fill" style={{ position: 'absolute', width: size * 4, height: size * 2, left: -(step % 4) * size, top: -Math.floor(step / 4) * size }} />
    </View>
  );
}

// ブラシ：頭からおなかへ、体の丸みに沿って3回とかす（左→右→まん中）
const STROKES = [-1, 1, 0.25];
const POINTS = 7; // 1回のなでを何点でなぞるか
export function BrushFx({ box, z, onDone }: { box: CatBox; z: number; onDone: () => void }) {
  const t = useRun(2400, onDone);
  const size = box.width * 0.5;
  const at: number[] = [], x: number[] = [], y: number[] = [], rotate: string[] = [];
  STROKES.forEach((side, n) => {
    for (let i = 0; i < POINTS; i++) {
      const p = i / (POINTS - 1);
      at.push((n + 0.04 + p * 0.92) / STROKES.length);
      // 体の輪郭は、まん中の高さでいちばん外にふくらむ
      x.push(box.left + box.width * (0.5 + side * (0.14 + 0.24 * Math.sin(p * Math.PI))) - size / 2);
      y.push(box.top + box.height * (0.08 + p * 0.72) - size / 2);
      rotate.push(`${Math.round(side * (28 - p * 56))}deg`);
    }
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute', left: 0, top: 0, width: size, height: size, zIndex: z,
        opacity: t.interpolate({ inputRange: [0, 0.03, 0.95, 1], outputRange: [0, 1, 1, 0] }),
        transform: [
          { translateX: t.interpolate({ inputRange: at, outputRange: x, extrapolate: 'clamp' }) },
          { translateY: t.interpolate({ inputRange: at, outputRange: y, extrapolate: 'clamp' }) },
          { rotate: t.interpolate({ inputRange: at, outputRange: rotate, extrapolate: 'clamp' }) },
        ],
      }}
    >
      <Image source={CARE_ITEM_ART['tool-brush']} contentFit="contain" style={{ width: size, height: size }} />
    </Animated.View>
  );
}

// ♡ が何個か、時間をずらして浮かぶ。猫の外まで広げて大きく出す（床も猫もオレンジで、小さいと見えない）
const HEARTS = [0.05, 0.92, 0.3, 1.08, -0.1, 0.7, 0.5];
export function HeartsFx({ box, z, onDone }: { box: CatBox; z: number; onDone: () => void }) {
  const t = useRun(2200, onDone);
  const size = box.width * 0.36;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: box.left, top: box.top, width: box.width, height: box.height, zIndex: z }}>
      {HEARTS.map((fx, i) => {
        const from = i * 0.08;
        return (
          <Animated.View
            key={fx}
            style={{
              position: 'absolute', left: fx * box.width - size / 2, top: box.height * 0.2,
              opacity: t.interpolate({ inputRange: [from, from + 0.06, from + 0.35, from + 0.5], outputRange: [0, 1, 1, 0], extrapolate: 'clamp' }),
              transform: [{ translateY: t.interpolate({ inputRange: [from, from + 0.5], outputRange: [0, -box.height * 0.75], extrapolate: 'clamp' }) }],
            }}
          >
            <Pic name="icon/heart-on" height={size} />
          </Animated.View>
        );
      })}
    </View>
  );
}

// 猫じゃらし：紐の先のおもちゃが揺れる絵を、猫の目の前で、手元ごと左右に動かす
const SWINGS = [-1, 1, -1, 1, 0];
const TOY = { x: 0.4, y: 0.68 }; // 絵の中の、おもちゃの真ん中（絵の大きさを1として）
export function TeaserFx({ box, z, onDone }: { box: CatBox; z: number; onDone: () => void }) {
  const t = useRun(2400, onDone);
  const size = box.width * 0.9;
  const at = SWINGS.map((_, i) => i / (SWINGS.length - 1));
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute', left: box.left + box.width / 2 - size * TOY.x, top: box.top + box.height * 0.5 - size * TOY.y, width: size, height: size, zIndex: z,
        opacity: t.interpolate({ inputRange: [0, 0.05, 0.92, 1], outputRange: [0, 1, 1, 0] }),
        transform: [{ translateX: t.interpolate({ inputRange: at, outputRange: SWINGS.map((s) => s * box.width * 0.2) }) }],
      }}
    >
      <Frames src={CARE_ANIM_ART.teaser} size={size} stepMs={120} loop />
    </Animated.View>
  );
}

// 道具を、決まった点の順に動かす。点は [横, 縦, 傾き]（横と縦は、猫の四角の中の割合）
function ToolFx({ children, points, scale, ms, box, z, onDone }: { children: (size: number) => ReactNode; points: [number, number, number][]; scale: number; ms: number; box: CatBox; z: number; onDone: () => void }) {
  const t = useRun(ms, onDone);
  const size = box.width * scale;
  const at = points.map((_, i) => i / (points.length - 1));
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute', left: 0, top: 0, width: size, height: size, zIndex: z,
        opacity: t.interpolate({ inputRange: [0, 0.05, 0.93, 1], outputRange: [0, 1, 1, 0] }),
        transform: [
          { translateX: t.interpolate({ inputRange: at, outputRange: points.map(([x]) => box.left + x * box.width - size / 2) }) },
          { translateY: t.interpolate({ inputRange: at, outputRange: points.map(([, y]) => box.top + y * box.height - size / 2) }) },
          { rotate: t.interpolate({ inputRange: at, outputRange: points.map(([, , r]) => `${r}deg`) }) },
        ],
      }}
    >
      {children(size)}
    </Animated.View>
  );
}

type FxProps = { box: CatBox; z: number; onDone: () => void };

// 傾けても、絵の中の一点（先端）が狙った場所に来るように、絵の中心の位置を出す。point は絵の中心から見た位置（絵の大きさを1として）
const tipAt = (point: { x: number; y: number }, deg: number, x: number, y: number, size: number, box: CatBox): [number, number, number] => {
  const r = (deg * Math.PI) / 180;
  const dx = -(point.x * Math.cos(r) - point.y * Math.sin(r)) * size;
  const dy = -(point.x * Math.sin(r) + point.y * Math.cos(r)) * size;
  return [x + dx / box.width, y + dy / box.height, Math.round(deg)];
};

// 爪切り：刃先を手先に当てたまま、ハサミを開閉しながら持ち手を左右に振る。左の手、次に右の手
const TIP = { x: -0.36, y: -0.37 };
const DOWN = 43; // 持ち手が真下に来る傾き
const SWING = 14;
const CLIP_SCALE = 0.55;
export function TrimFx({ box, ...p }: FxProps) {
  const size = box.width * CLIP_SCALE;
  const points = [0.2, 0.8].flatMap((paw) => Array.from({ length: 17 }, (_, i) => tipAt(TIP, DOWN + SWING * Math.sin((i / 8) * Math.PI * 2), paw, 0.68, size, box)));
  return (
    <ToolFx points={points} scale={CLIP_SCALE} ms={2000} box={box} {...p}>
      {(s) => <Frames src={CARE_ANIM_ART.snip} size={s} stepMs={110} loop />}
    </ToolFx>
  );
}

// 耳掃除：耳かきの先で、左の耳に円をかくように2周、次に右の耳で2周（右は逆回り）
const PICK_TIP = { x: -0.42, y: 0.41 };
const PICK_SCALE = 0.62;
const RING = 12; // 1周を何点でなぞるか
export function EarFx({ box, ...p }: FxProps) {
  const size = box.width * PICK_SCALE;
  const circle = (cx: number, dir: number) =>
    Array.from({ length: RING * 2 + 1 }, (_, i) => {
      const a = (i / RING) * Math.PI * 2 * dir;
      // 右の耳は、持ち手が右上のまま。左の耳は、持ち手が顔の上を通らないように立てる
      return tipAt(PICK_TIP, (cx < 0.5 ? -38 : 0) + Math.cos(a) * 8, cx + Math.cos(a) * 0.07, 0.2 + Math.sin(a) * 0.06, size, box);
    });
  return (
    <ToolFx points={[...circle(0.27, 1), ...circle(0.73, -1)]} scale={PICK_SCALE} ms={2400} box={box} {...p}>
      {(s) => <Image source={CARE_ANIM_ART.earPick} contentFit="contain" style={{ width: s, height: s }} />}
    </ToolFx>
  );
}

// ごはん：猫の足元に器が出て、だんだん減っていく
export const EAT_MS = 2800;
export function EatFx({ food, box, z, onDone }: { food: 'food-bonito' | 'food-fish' | 'food-tuna'; box: CatBox; z: number; onDone: () => void }) {
  const t = useRun(EAT_MS, onDone);
  const size = box.width * 0.72;
  return (
    <Animated.View pointerEvents="none" style={{ position: 'absolute', left: box.left + box.width / 2 - size / 2, top: box.top + box.height - size * 0.66, width: size, height: size, zIndex: z, opacity: t.interpolate({ inputRange: [0, 0.06, 0.92, 1], outputRange: [0, 1, 1, 0] }) }}>
      <Frames src={CARE_ANIM_ART[food]} size={size} stepMs={300} />
    </Animated.View>
  );
}
