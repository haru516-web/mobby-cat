import { ComponentRef, RefObject, useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { playSfx } from '../services/audio';
import { T } from './base';
import { Pic } from './Slice';

// ニヤーンが増えるときの演出：その場に大きな「+N」が出て、コインが上の残高へ飛んでいく。
// 残高の表示（ui/kit.tsx の NyaanPill）は、コインが着くころ（NYAAN_FLY_MS 後）に弾んで数字が増える

export const NYAAN_FLY_MS = 750;
/** 飛んでいく先（残高の表示）。NyaanPill が入れる */
export const nyaanTarget: { current: ComponentRef<typeof View> | null } = { current: null };

/** コインが飛んでいるあいだだけ、残高の表示は着くのを待つ（なでて増える分は、すぐ出す） */
let landsAt = 0;
export const launchNyaan = () => { landsAt = Date.now() + NYAAN_FLY_MS; };
export const nyaanWait = () => Math.max(0, landsAt - Date.now());

const COIN = 30;
const BURST = [[-46, -30], [-20, -56], [14, -60], [44, -34], [30, -6], [-30, -2]]; // いったん散らばる先
const STAGGER = 45;

export function NyaanBurst({ x, y, n, rootRef, onDone }: { x: number; y: number; n: number; rootRef: RefObject<ComponentRef<typeof View> | null>; onDone: () => void }) {
  const [to, setTo] = useState<{ x: number; y: number } | null>(null);
  const [coins] = useState(() => BURST.map(() => new Animated.Value(0)));
  const [label] = useState(() => new Animated.Value(0));
  // onDone は呼ぶ側の描き直しのたびに変わるので、持ち替えるだけにする（依存に入れると、動きが最初からになって消える）
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });
  // 残高の位置を、この演出を置く画面の座標で測る
  useEffect(() => {
    const root = rootRef.current;
    const pill = nyaanTarget.current;
    if (!root || !pill) {
      setTo({ x, y: -60 });
      return;
    }
    root.measureInWindow((rx, ry) => {
      pill.measureInWindow((px, py, pw, ph) => setTo({ x: px - rx + Math.min(18, pw / 2), y: py - ry + ph / 2 }));
    });
  }, [rootRef, x, y]);
  useEffect(() => {
    if (!to) return;
    Animated.timing(label, { toValue: 1, duration: 1100, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
    Animated.stagger(STAGGER, coins.map((c) => Animated.timing(c, { toValue: 1, duration: NYAAN_FLY_MS - STAGGER, easing: Easing.inOut(Easing.quad), useNativeDriver: true }))).start(({ finished }) => { if (finished) done.current(); });
    const chime = setTimeout(() => playSfx('sfx_saved'), NYAAN_FLY_MS - 150);
    return () => clearTimeout(chime);
  }, [to, coins, label]);
  if (!to) return null;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, s.layer]}>
      {coins.map((c, i) => (
        <Animated.View
          key={i}
          style={{
            position: 'absolute', left: -COIN / 2, top: -COIN / 2,
            opacity: c.interpolate({ inputRange: [0, 0.05, 0.92, 1], outputRange: [0, 1, 1, 0] }),
            transform: [
              { translateX: c.interpolate({ inputRange: [0, 0.35, 1], outputRange: [x, x + BURST[i][0], to.x] }) },
              { translateY: c.interpolate({ inputRange: [0, 0.35, 1], outputRange: [y, y + BURST[i][1], to.y] }) },
              { scale: c.interpolate({ inputRange: [0, 0.35, 1], outputRange: [0.5, 1.25, 0.8] }) },
            ],
          }}
        >
          <Pic name="icon/nyaan" height={COIN} />
        </Animated.View>
      ))}
      <Animated.View
        style={[s.label, {
          left: x - 70, top: y - 66,
          opacity: label.interpolate({ inputRange: [0, 0.08, 0.75, 1], outputRange: [0, 1, 1, 0] }),
          transform: [
            { translateY: label.interpolate({ inputRange: [0, 1], outputRange: [10, -30] }) },
            { scale: label.interpolate({ inputRange: [0, 0.15, 0.3, 1], outputRange: [0.4, 1.3, 1, 1] }) },
          ],
        }]}
      >
        <T w="title" size={34} color="#FFFFFF" style={s.text}>{`+${n}`}</T>
      </Animated.View>
    </View>
  );
}

const s = StyleSheet.create({
  layer: { zIndex: 100 },
  label: { position: 'absolute', width: 140, alignItems: 'center' },
  text: { textShadowColor: '#8A3200', textShadowRadius: 5, textShadowOffset: { width: 0, height: 2 } },
});
