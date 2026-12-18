import { Animated, Image, StyleSheet, View } from 'react-native';
import { HomeBg, WIDE_BG } from '../../data/homeBg';

// 部屋の背景。ふだんは画面いっぱいの1枚絵。横長の版（wide）がある部屋は、3層を重ねて、スワイプ（panX）に合わせて横へ動かす

/** 横長の背景を、画面（w×h）を覆う大きさにしたときの倍率と、左右に動かせる幅 */
export function widePan(bg: HomeBg, w: number, h: number) {
  if (!bg.wide || !h) return { scale: 0, range: 0 };
  const scale = Math.max(w / (WIDE_BG.w / 2.2), h / WIDE_BG.h);
  return { scale, range: Math.max(0, Math.round(WIDE_BG.w * scale - w)) };
}

export function RoomBackdrop({ bg, w, h, panX }: { bg: HomeBg; w: number; h: number; panX: Animated.Value }) {
  const { scale, range } = widePan(bg, w, h);
  if (!bg.wide || !scale) return <Image source={bg.src} resizeMode="cover" style={{ width: '100%', height: '100%' }} />;
  const at = (y: number, height: number) => ({ position: 'absolute' as const, left: 0, top: y * scale, width: WIDE_BG.w * scale, height: height * scale });
  return (
    <View style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
      <Animated.View style={{ position: 'absolute', left: 0, top: (h - WIDE_BG.h * scale) / 2, width: WIDE_BG.w * scale, height: WIDE_BG.h * scale, transform: [{ translateX: panX.interpolate({ inputRange: [0, Math.max(1, range)], outputRange: [0, -Math.max(1, range)] }) }] }}>
        <Image source={bg.wide.far} resizeMode="stretch" style={at(0, WIDE_BG.h)} />
        <Image source={bg.wide.mid} resizeMode="stretch" style={at(WIDE_BG.midY, WIDE_BG.midH)} />
        <Image source={bg.wide.fore} resizeMode="stretch" style={at(WIDE_BG.foreY, WIDE_BG.foreH)} />
      </Animated.View>
    </View>
  );
}
