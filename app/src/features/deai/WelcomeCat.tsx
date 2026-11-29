import { useEffect, useState } from 'react';
import { Animated, View } from 'react-native';
import { fitOf, footAct, footRoll, footStill, Foot } from '../../data/catFeet';
import { CatImage } from '../../ui/base';
import { ActSprite, RollSprite } from '../../ui/CatRoll';
import { Pic } from '../../ui/Slice';
import type { WelcomeMotion } from './welcomeMotion';

// ホームより短く、テンポよく見せる（コマ送りの間隔 ms）
const STEP_MS = { roll: 200, sleep: 360, peekaboo: 260, fall: 250 };
const START_MS = 550; // 立ち姿で登場してから、動き始めるまで

/**
 * お迎えした猫が登場して、選ばれた動きを1回だけ見せる。
 * 肉球カバー（cover）は画面いっぱいに描くので、ここでは立ち姿だけ（hidden で隠す）。
 */
export function WelcomeCat({ id, size, motion, hidden, onDone }: { id: string; size: number; motion: WelcomeMotion; hidden?: boolean; onDone: () => void }) {
  const kind = motion === 'cover' ? null : motion;
  const [started, setStarted] = useState(false);
  const [ready, setReady] = useState(false);
  const [pose, setPose] = useState<number | null>(null);
  const enter = useState(() => new Animated.Value(0))[0];

  useEffect(() => {
    Animated.spring(enter, { toValue: 1, friction: 4.5, tension: 80, useNativeDriver: true }).start();
    const t = setTimeout(() => setStarted(true), START_MS);
    return () => clearTimeout(t);
  }, [enter]);

  // 動きの絵は、立ち姿より小さく（大きく）描かれていることがある。ホームと同じように、足元を中心にそろえる
  const on = !!kind && ready;
  const fit = fitOf(id, kind ?? 'roll');
  const sc = on ? fit.scale : 1;
  const tx = on ? (1 - sc) * (fit.px - 0.5) * size : 0;
  const ty = on ? (1 - sc) * (fit.py - 0.5) * size + fit.lift * size : 0;
  const still = footStill(id);
  const foot: Foot = on && pose !== null ? (kind === 'roll' ? footRoll(id, pose) : footAct(id, kind!, pose)) : still;
  const shadowW = Math.min(size, Math.max(size * 0.4, size * foot[2] * sc * 1.2));
  const shadowX = size * (on ? fit.px + sc * (foot[1] - fit.px) : foot[1]);
  const sprite = { id, size, onReady: () => setReady(true), onPose: setPose, onDone };

  return (
    <Animated.View
      style={{
        width: size, height: size, opacity: hidden ? 0 : enter.interpolate({ inputRange: [0, 0.3], outputRange: [0, 1], extrapolate: 'clamp' }),
        transform: [{ scale: enter.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }) }],
      }}
    >
      <Pic name="camera/shadow-soft" width={shadowW} style={{ position: 'absolute', left: shadowX - shadowW / 2, top: size * still[0] - shadowW * (150 / 480) * 0.55 }} />
      {/* 動きの最初のコマが描けるまで、立ち姿を残す */}
      <View style={{ opacity: on ? 0 : 1 }}>
        <CatImage id={id} size={size} />
      </View>
      {started && kind && (
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: size, height: size, transform: [{ translateX: tx }, { translateY: ty }, { scale: sc }] }}>
          {kind === 'roll'
            ? <RollSprite {...sprite} stepMs={STEP_MS.roll} />
            : <ActSprite {...sprite} kind={kind} stepMs={STEP_MS[kind]} once />}
        </View>
      )}
    </Animated.View>
  );
}
