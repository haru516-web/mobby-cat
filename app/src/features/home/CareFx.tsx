import { Image } from 'expo-image';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, View } from 'react-native';
import { CARE_ITEM_ART } from '../../data/careItemArt';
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

// 猫じゃらし：猫の目の前で、左右に振ってじゃらす（手元を軸に、先が弧を描く）
const SWINGS = [-1, 1, -1, 1, -0.6, 0.9, 0];
export function TeaserFx({ box, z, onDone }: { box: CatBox; z: number; onDone: () => void }) {
  const t = useRun(2000, onDone);
  const size = box.width * 0.7;
  const at = SWINGS.map((_, i) => i / (SWINGS.length - 1));
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute', left: box.left + box.width / 2 - size / 2, top: box.top + box.height * 0.5 - size / 2, width: size, height: size, zIndex: z,
        opacity: t.interpolate({ inputRange: [0, 0.05, 0.92, 1], outputRange: [0, 1, 1, 0] }),
        transform: [
          { translateX: t.interpolate({ inputRange: at, outputRange: SWINGS.map((s) => s * box.width * 0.38) }) },
          { translateY: t.interpolate({ inputRange: at, outputRange: SWINGS.map((s) => -Math.abs(s) * box.height * 0.18) }) },
          { rotate: t.interpolate({ inputRange: at, outputRange: SWINGS.map((s) => `${Math.round(s * 32)}deg`) }) },
        ],
      }}
    >
      <Image source={CARE_ITEM_ART['toy-teaser']} contentFit="contain" style={{ width: size, height: size }} />
    </Animated.View>
  );
}

// 道具を、決まった点の順に動かす。点は [横, 縦, 傾き]（横と縦は、猫の四角の中の割合）
function ToolFx({ art, points, scale, ms, box, z, onDone }: { art: keyof typeof CARE_ITEM_ART; points: [number, number, number][]; scale: number; ms: number; box: CatBox; z: number; onDone: () => void }) {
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
      <Image source={CARE_ITEM_ART[art]} contentFit="contain" style={{ width: size, height: size }} />
    </Animated.View>
  );
}

type FxProps = { box: CatBox; z: number; onDone: () => void };

// 爪切り：刃先を手先に当てたまま、持ち手を左右に振る。左の手、次に右の手
const TIP = { x: -0.38, y: -0.41 }; // 絵の中心から見た刃先の位置（絵の大きさを1として）
const DOWN = 43; // 持ち手が真下に来る傾き
const SWING = 28;
const CLIP_SCALE = 0.5;
export function TrimFx({ box, ...p }: FxProps) {
  const size = box.width * CLIP_SCALE;
  const points = [0.2, 0.8].flatMap((paw) => Array.from({ length: 17 }, (_, i): [number, number, number] => {
    const deg = DOWN + SWING * Math.sin((i / 8) * Math.PI * 2); // 2往復
    const r = (deg * Math.PI) / 180;
    // 刃先が動かないように、傾きに合わせて絵の中心を回り込ませる
    const dx = -(TIP.x * Math.cos(r) - TIP.y * Math.sin(r)) * size;
    const dy = -(TIP.x * Math.sin(r) + TIP.y * Math.cos(r)) * size;
    return [paw + dx / box.width, 0.68 + dy / box.height, Math.round(deg)];
  }));
  return <ToolFx art="tool-nail-clipper" points={points} scale={CLIP_SCALE} ms={1900} box={box} {...p} />;
}

// 耳掃除：左の耳で円をかくように2周、次に右の耳で2周（右は逆回り）
const RING = 12; // 1周を何点でなぞるか
const circle = (cx: number, dir: number): [number, number, number][] =>
  Array.from({ length: RING * 2 + 1 }, (_, i) => {
    const a = (i / RING) * Math.PI * 2 * dir;
    return [cx + Math.cos(a) * 0.09, 0.11 + Math.sin(a) * 0.08, Math.round((cx < 0.5 ? -16 : 16) + Math.cos(a) * 8)];
  });
const DABS = [...circle(0.25, 1), ...circle(0.75, -1)];
export const EarFx = (p: FxProps) => <ToolFx art="tool-ear-care" points={DABS} scale={0.5} ms={2400} {...p} />;
