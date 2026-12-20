import { Image } from 'expo-image';
import React, { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleProp, Text, TextProps, TextStyle, View, ViewStyle } from 'react-native';
import { CATS, CatDef } from '../data/catalog';
import { language, tt } from '../i18n';

export const C = {
  bg: '#FFF8F0',
  card: '#FFFDF8',
  ink: '#4A3B32',
  sub: '#8C7A6B',
  accent: '#F08A20',
  green: '#5E9B3F',
  line: '#EADBC8',
  ok: '#6BAF8D',
};

export const FONT = {
  m: 'MPLUSRounded1c_500Medium',
  b: 'MPLUSRounded1c_700Bold',
  x: 'MPLUSRounded1c_800ExtraBold',
  title: 'MochiyPopOne_400Regular', // 画面の表題（マンション・出会い・コレクション）
};

export const CAT_BY_ID: Record<string, CatDef> = Object.fromEntries(CATS.map((c) => [c.id, c]));
export const catNo = (id: string) => String(CATS.findIndex((c) => c.id === id) + 1).padStart(3, '0');

type TProps = TextProps & { w?: keyof typeof FONT; size?: number; color?: string; style?: StyleProp<TextStyle> };

// 丸ゴシック（M PLUS Rounded 1c）で描くテキスト。画面の表題だけ w="title"（Mochiy Pop One）
// 丸ゴシックにはハングルが無いので、韓国語は端末の書体を太さだけ合わせて使う
const KO_WEIGHT = { m: '500', b: '700', x: '800', title: '800' } as const;

// 並んだ文字と数は1つの文にまとめてから訳す（<T>残り{n}回</T> は「残り3回」として引く）
function translated(children: React.ReactNode): React.ReactNode {
  const out: React.ReactNode[] = [];
  let text = '';
  const flush = () => { if (text) out.push(tt(text)); text = ''; };
  React.Children.toArray(children).forEach((c) => {
    if (typeof c === 'string' || typeof c === 'number') text += c;
    else { flush(); out.push(c); }
  });
  flush();
  return out.length === 1 ? out[0] : out;
}

export function T({ w = 'b', size = 14, color = C.ink, style, children, accessibilityLabel, ...rest }: TProps) {
  const ja = language() === 'ja';
  const font: TextStyle = language() === 'ko' ? { fontWeight: KO_WEIGHT[w] } : { fontFamily: FONT[w] };
  return (
    <Text {...rest} accessibilityLabel={accessibilityLabel && tt(accessibilityLabel)} style={[{ ...font, fontSize: size, color }, style]}>
      {ja ? children : translated(children)}
    </Text>
  );
}

// silhouette: その猫の形のまま、単色に塗りつぶして見せる（未所持）
export const SILHOUETTE = '#6F6258';
export function CatImage({ id, size, silhouette }: { id: string; size: number; silhouette?: boolean }) {
  const cat = CAT_BY_ID[id];
  if (!cat) return <View style={{ width: size, height: size }} />; // 知らない猫（新しい版の記録）は、場所だけあける
  return (
    <Image
      source={cat.image}
      style={{ width: size, height: size }}
      contentFit="contain"
      tintColor={silhouette ? SILHOUETTE : undefined}
    />
  );
}

// 端末の「視差効果を減らす」がオンか。オンのときは、ずっと続く動き（揺れ・落下・きらめき）を止める（C-03）
let reduceMotion = false;
void AccessibilityInfo.isReduceMotionEnabled().then((v) => { reduceMotion = v; }).catch(() => {});
export function useReduceMotion(): boolean {
  const [value, setValue] = useState(reduceMotion);
  useEffect(() => {
    let alive = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((v) => { reduceMotion = v; if (alive) setValue(v); }).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', (v) => { reduceMotion = v; setValue(v); });
    return () => { alive = false; sub.remove(); };
  }, []);
  return value;
}

// ふわふわ上下に揺れる（呼吸）
export function Bobbing({ children, delay = 0, style }: { children: React.ReactNode; delay?: number; style?: StyleProp<ViewStyle> }) {
  const still = useReduceMotion();
  const v = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    if (still) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration: 1400, delay, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(v, { toValue: 0, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [v, delay, still]);
  if (still) return <View style={style}>{children}</View>;
  const translateY = v.interpolate({ inputRange: [0, 1], outputRange: [0, -6] });
  const scaleY = v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.03] });
  return <Animated.View style={[style, { transform: [{ translateY }, { scaleY }] }]}>{children}</Animated.View>;
}
