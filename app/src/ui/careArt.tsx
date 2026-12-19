import { useEffect, useState } from 'react';
import { Animated, Easing, Image, ImageSourcePropType, StyleProp, View, ViewStyle } from 'react-native';
import type { MessKind } from '../core/care';
import { T } from './base';

// 汚れ・掃除道具・掃除のバッジの絵（assets/care。依頼書 docs/codex/CARE_MESS_ASSETS_PROMPT.md）。
// 汚れは種類ごとに複数枚あり、uid＋連番から決まる数（variant）で選ぶ（同じ汚れは、いつも同じ絵）
export const MESS_ART: Record<MessKind, ImageSourcePropType[]> = {
  poop: [require('../../assets/care/mess-poop-1.webp'), require('../../assets/care/mess-poop-2.webp'), require('../../assets/care/mess-poop-3.webp')],
  dust: [require('../../assets/care/mess-dust-1.webp'), require('../../assets/care/mess-dust-2.webp'), require('../../assets/care/mess-dust-3.webp')],
  fur: [require('../../assets/care/mess-hair-1.webp'), require('../../assets/care/mess-hair-2.webp')],
  bug: [require('../../assets/care/bug-cockroach.webp'), require('../../assets/care/bug-spider.webp'), require('../../assets/care/bug-mouse.webp')],
};
export const BADGE_CLEAN: ImageSourcePropType = require('../../assets/care/badge-clean.webp');
const VANISH: ImageSourcePropType = require('../../assets/care/mess-vanish.webp'); // 4列×2行・8コマ。中心は各コマの (96, 120)/192
const BROOM: ImageSourcePropType = require('../../assets/care/tool-broom.webp'); // 384×384。穂先が (60, 324)
const DUSTPAN: ImageSourcePropType = require('../../assets/care/tool-dustpan.webp'); // 384×256。口の縁の中心が (60, 150)

const AWAY_SIGN: ImageSourcePropType = require('../../assets/care-ui/away-sign.webp'); // 384×256。文字を載せる面は y=70〜200

/** 「おでかけ中」の木の札 */
export function AwaySign({ width }: { width: number }) {
  const k = width / 384;
  return (
    <View pointerEvents="none" style={{ width, height: 256 * k }}>
      <Image source={AWAY_SIGN} style={{ width, height: 256 * k }} />
      <View style={{ position: 'absolute', left: 0, right: 0, top: 70 * k, height: 130 * k, alignItems: 'center', justifyContent: 'center' }}>
        <T w="x" size={Math.max(8, 44 * k)}>おでかけ中</T>
      </View>
    </View>
  );
}

/** 汚れの絵（1個ぶん） */
export function MessPic({ kind, size, variant = 0, style }: { kind: MessKind; size: number; variant?: number; style?: StyleProp<ViewStyle> }) {
  const list = MESS_ART[kind];
  return (
    <View pointerEvents="none" style={style}>
      {/* 虫は、みんな同じほうを向かないように回す */}
      <Image source={list[Math.abs(variant) % list.length]} style={[{ width: size, height: size }, kind === 'bug' && { transform: [{ rotate: `${((variant * 73) % 120) - 60}deg` }] }]} resizeMode="contain" />
    </View>
  );
}

const SWEEP_MS = 260; // ほうきで、ちりとりへ掃き入れる
const PUFF_STEP_MS = 60; // 消える煙のコマ送り

/** 掃除の演出：ほうきがちりとりへ掃き入れて、ぽんっと消える。size は汚れの大きさ、left/top は汚れの置き場所 */
export function CleanFx({ kind, variant, size, left, top, onDone }: { kind: MessKind; variant: number; size: number; left: number; top: number; onDone: () => void }) {
  const t = useState(() => new Animated.Value(0))[0];
  const [frame, setFrame] = useState(-1); // -1 は掃いている間
  useEffect(() => {
    Animated.timing(t, { toValue: 1, duration: SWEEP_MS, easing: Easing.inOut(Easing.quad), useNativeDriver: true }).start(() => setFrame(0));
  }, [t]);
  useEffect(() => {
    if (frame < 0) return;
    const timer = setTimeout(() => (frame >= 7 ? onDone() : setFrame(frame + 1)), PUFF_STEP_MS);
    return () => clearTimeout(timer);
  }, [frame, onDone]);
  const tool = size * 1.3;
  const puff = size * 1.5;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left, top, width: size, height: size, zIndex: 99000 }}>
      {frame < 0 && (
        <>
          <Image source={DUSTPAN} resizeMode="contain" style={{ position: 'absolute', left: size * 0.8 - tool * (60 / 384), top: size * 0.82 - tool * (150 / 384), width: tool, height: tool * (256 / 384) }} />
          <Animated.View style={{ position: 'absolute', left: 0, top: 0, width: size, height: size, transform: [{ translateX: t.interpolate({ inputRange: [0, 1], outputRange: [0, size * 0.55] }) }, { scale: t.interpolate({ inputRange: [0, 1], outputRange: [1, 0.7] }) }] }}>
            <MessPic kind={kind} size={size} variant={variant} />
          </Animated.View>
          <Animated.View style={{ position: 'absolute', left: size * 0.05 - tool * (60 / 384), top: size * 0.85 - tool * (324 / 384), width: tool, height: tool, transform: [{ translateX: t.interpolate({ inputRange: [0, 1], outputRange: [-size * 0.15, size * 0.55] }) }, { rotate: t.interpolate({ inputRange: [0, 0.5, 1], outputRange: ['-8deg', '6deg', '-4deg'] }) }] }}>
            <Image source={BROOM} style={{ width: tool, height: tool }} />
          </Animated.View>
        </>
      )}
      {/* 煙は、掃いている間から読み込んでおく */}
      <View style={{ position: 'absolute', left: size * 0.75 - puff * 0.5, top: size * 0.7 - puff * (120 / 192), width: puff, height: puff, overflow: 'hidden', opacity: frame < 0 ? 0 : 1 }}>
        <Image source={VANISH} style={{ position: 'absolute', width: puff * 4, height: puff * 2, left: -(Math.max(0, frame) % 4) * puff, top: -Math.floor(Math.max(0, frame) / 4) * puff }} />
      </View>
    </View>
  );
}
