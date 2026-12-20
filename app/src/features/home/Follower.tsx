import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { CAT_WALK } from '../../data/catWalk';
import { Rocker, WalkFrame } from '../../ui/WalkSprite';

// 猫部屋の猫を、横方向の目的地（元の場所からのずれ）まで歩かせる。歩いている間は、歩く絵に差し替える。
// ついてくる子（スワイプ先へ）と、虫を追いかける子が使う
const SPEED = 0.16; // 1ミリ秒あたりに進む点
const RUN_SPEED = 0.34; // 虫を追いかけるとき

export default function Follower({ id, size, to, delay, run = false, children }: { id: string; size: number; to: number; delay: number; run?: boolean; children: React.ReactNode }) {
  const x = useState(() => new Animated.Value(0))[0];
  const at = useRef(0);
  const [face, setFace] = useState<1 | -1 | 0>(0); // 0 は立ち止まっている
  useEffect(() => {
    const sub = x.addListener(({ value }) => { at.current = value; });
    return () => x.removeListener(sub);
  }, [x]);
  useEffect(() => {
    const dist = to - at.current;
    if (Math.abs(dist) < 4) return;
    const anim = Animated.timing(x, { toValue: to, duration: Math.abs(dist) / (run ? RUN_SPEED : SPEED), easing: Easing.linear, useNativeDriver: false });
    const start = setTimeout(() => {
      setFace(dist > 0 ? 1 : -1);
      anim.start(({ finished }) => { if (finished) setFace(0); });
    }, delay);
    return () => { clearTimeout(start); anim.stop(); };
  }, [to, delay, run, x]);
  const sheet = CAT_WALK[id];
  return (
    <Animated.View style={{ transform: [{ translateX: x }] }}>
      <View style={{ opacity: face ? 0 : 1 }} pointerEvents={face ? 'none' : 'auto'}>{children}</View>
      {face !== 0 && (
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, { transform: [{ scaleX: face }] }]}>
          {sheet ? <WalkFrame src={sheet} size={size} /> : <Rocker id={id} size={size} still={false} />}
        </View>
      )}
    </Animated.View>
  );
}
