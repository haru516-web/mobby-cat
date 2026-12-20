import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { T } from '../../ui/base';
import { Slice } from '../../ui/Slice';

// はじめてその場面になったときだけ出す、一言の案内（チュートリアルに入れない分）。
// 読むボタンや閉じるボタンは無い。言われた操作を一度したら、もう出さない
const KEY = 'mobby-cat/hints/v1';
const TEXT = {
  poop: 'うんちはタップでそうじ。ニヤーンがもらえるよ',
  dust: 'ほこりや毛玉はタップでそうじ。ニヤーンがもらえるよ',
  bug: '虫はタップで追い払えるよ',
};
export type HintKey = keyof typeof TEXT;

/** show：いまその場面の案内。done(key)：その操作をした */
export function useHomeHint(want: Record<HintKey, boolean>) {
  const [seen, setSeen] = useState<HintKey[] | null>(null); // null は読み込み中（出さない）
  useEffect(() => {
    AsyncStorage.getItem(KEY).then((v) => setSeen(v ? (JSON.parse(v) as HintKey[]) : [])).catch(() => setSeen([]));
  }, []);
  const show = seen ? (['bug', 'poop', 'dust'] as const).find((k) => want[k] && !seen.includes(k)) : undefined;
  const done = (key: HintKey) => {
    if (!seen || seen.includes(key)) return;
    const next = [...seen, key];
    setSeen(next);
    AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
  };
  return { show, done };
}

export function HomeHint({ hint, top }: { hint: HintKey; top: number }) {
  return (
    <View pointerEvents="none" style={[s.wrap, { top }]}>
      <Slice name="panel/pill-info" style={s.pill}>
        <T w="x" size={12}>{TEXT[hint]}</T>
      </Slice>
    </View>
  );
}

// 案内している汚れ・虫の上に出す、大きくなったり戻ったりする枠と矢印
export function HintMark({ left, top, size, z }: { left: number; top: number; size: number; z: number }) {
  const [pulse] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 0, duration: 600, useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [pulse]);
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left, top, width: size, height: size, zIndex: z }}>
      <Animated.View style={[s.ring, { borderRadius: size / 2, transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.2] }) }] }]} />
      <View style={s.arrow}><T w="x" size={18} color="#FF8A1F">▼</T></View>
    </View>
  );
}

const s = StyleSheet.create({
  ring: { ...StyleSheet.absoluteFill, borderWidth: 4, borderColor: '#FF8A1F' },
  arrow: { position: 'absolute', left: 0, right: 0, top: -26, alignItems: 'center' },
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center', zIndex: 99600 },
  pill: { minHeight: 36, paddingHorizontal: 18, paddingVertical: 8, alignItems: 'center', justifyContent: 'center' },
});
