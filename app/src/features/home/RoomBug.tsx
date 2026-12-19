import { useEffect, useRef, useState } from 'react';
import { Animated, Easing } from 'react-native';
import { T } from '../../ui/base';
import { Tap } from '../../ui/kit';

// 部屋の虫。タップで追い払う。絵は静止画1枚（頭が上、上から見た向き）を、ここの動きで歩かせる：
// 行き先のほうへ向きを変える → 体を左右に振りながら、ささっと走る → 止まる
// いまは仮の絵文字で、絵の差し替え先はここだけ（依頼書 docs/codex/BUG_ASSETS_PROMPT.md）
export const BUG_SIZE = 44;
const TURN_MS = 160;
const RUN_MS = 900;
const STEPS = 7; // 走る間に体を振る回数

export default function RoomBug({ x, y, z, onPress }: { x: number; y: number; z: number; onPress: () => void }) {
  const pos = useState(() => new Animated.ValueXY({ x, y }))[0];
  const turn = useState(() => new Animated.Value(0))[0]; // 向き（度。0＝上）
  const wiggle = useState(() => new Animated.Value(0))[0];
  const last = useRef({ x, y, deg: 0 });
  useEffect(() => {
    const from = last.current;
    const dx = x - from.x, dy = y - from.y;
    if (!dx && !dy) return;
    // いまの向きから近いほうへ回る
    const want = (Math.atan2(dx, -dy) * 180) / Math.PI;
    const deg = from.deg + ((((want - from.deg) % 360) + 540) % 360) - 180;
    last.current = { x, y, deg };
    wiggle.setValue(0);
    const anim = Animated.sequence([
      Animated.timing(turn, { toValue: deg, duration: TURN_MS, useNativeDriver: false }),
      Animated.parallel([
        Animated.timing(pos, { toValue: { x, y }, duration: RUN_MS, easing: Easing.inOut(Easing.quad), useNativeDriver: false }),
        Animated.timing(wiggle, { toValue: STEPS, duration: RUN_MS, easing: Easing.linear, useNativeDriver: false }),
      ]),
    ]);
    anim.start();
    return () => anim.stop();
  }, [x, y, pos, turn, wiggle]);
  const at = Array.from({ length: STEPS * 2 + 1 }, (_, i) => i / 2);
  return (
    <Animated.View style={{ position: 'absolute', left: pos.x, top: pos.y, zIndex: z }}>
      <Tap sfx={null} onPress={onPress} accessibilityLabel="虫を追い払う" style={{ width: BUG_SIZE, height: BUG_SIZE, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View
          style={{
            transform: [
              { rotate: turn.interpolate({ inputRange: [-3600, 3600], outputRange: ['-3600deg', '3600deg'] }) },
              { rotate: wiggle.interpolate({ inputRange: at, outputRange: at.map((v) => (v % 1 ? (Math.floor(v) % 2 ? '-11deg' : '11deg') : '0deg')) }) },
            ],
          }}
        >
          <T size={28}>🐛</T>
        </Animated.View>
      </Tap>
    </Animated.View>
  );
}
