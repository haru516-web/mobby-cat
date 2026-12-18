import { Image, ImageSourcePropType, View, ViewStyle, StyleProp } from 'react-native';
import type { MessKind } from '../core/care';

// 汚れの絵。いまは仮の画像（assets/care-placeholder）。Codex が本物（assets/care/mess-*.webp。依頼書 docs/codex/CARE_MESS_ASSETS_PROMPT.md）を
// 作ったら、ここの require の行を差し替えるだけで、ホームもマンションも変わる（種類ごとに複数枚あれば、配列に並べると uid＋連番で選ばれる）。
export const MESS_ART: Record<MessKind, ImageSourcePropType[]> = {
  poop: [require('../../assets/care-placeholder/mess-poop.png')],
  dust: [require('../../assets/care-placeholder/mess-dust.png')],
  fur: [require('../../assets/care-placeholder/mess-fur.png')],
};

/** 汚れの絵（1個ぶん）。variant は連番などから決めた数（絵が複数あるとき、同じ汚れはいつも同じ絵になる） */
export function MessPic({ kind, size, variant = 0, style }: { kind: MessKind; size: number; variant?: number; style?: StyleProp<ViewStyle> }) {
  const list = MESS_ART[kind];
  return (
    <View pointerEvents="none" style={style}>
      <Image source={list[Math.abs(variant) % list.length]} style={{ width: size, height: size }} resizeMode="contain" />
    </View>
  );
}
