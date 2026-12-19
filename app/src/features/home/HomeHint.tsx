import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { T } from '../../ui/base';
import { Slice } from '../../ui/Slice';

// はじめてその場面になったときだけ出す、一言の案内（チュートリアルに入れない分）。
// 読むボタンや閉じるボタンは無い。言われた操作を一度したら、もう出さない
const KEY = 'mobby-cat/hints/v1';
const TEXT = {
  mess: 'タップでそうじ。ニヤーンがもらえるよ',
  bug: '虫はタップで追い払えるよ',
};
export type HintKey = keyof typeof TEXT;

/** show：いまその場面の案内。done(key)：その操作をした */
export function useHomeHint(want: Record<HintKey, boolean>) {
  const [seen, setSeen] = useState<HintKey[] | null>(null); // null は読み込み中（出さない）
  useEffect(() => {
    AsyncStorage.getItem(KEY).then((v) => setSeen(v ? (JSON.parse(v) as HintKey[]) : [])).catch(() => setSeen([]));
  }, []);
  const show = seen ? (['bug', 'mess'] as const).find((k) => want[k] && !seen.includes(k)) : undefined;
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

const s = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center', zIndex: 99600 },
  pill: { minHeight: 36, paddingHorizontal: 18, paddingVertical: 8, alignItems: 'center', justifyContent: 'center' },
});
