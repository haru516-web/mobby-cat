import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { Animated, Easing, View } from 'react-native';
import { CatImage } from './base';

// 歩く猫の絵（出会いの通りと、猫部屋で使う）
const WALK_FRAME_MS = 110;

// 歩きシートの1コマ（4列×2行・8コマ。右向き）
export function WalkFrame({ src, size }: { src: number; size: number }) {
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
export function Rocker({ id, size, still }: { id: string; size: number; still: boolean }) {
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
