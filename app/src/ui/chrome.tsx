import { useEffect, useState, useSyncExternalStore } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { Tap } from './kit';
import { Pic } from './Slice';
import { tt } from '../i18n';

// ホームの「ボタンをしまう」状態。ホームの見出し・丸ボタンと、下のナビが一緒に画面の外へ出る（お世話ボタンは残る）。
// アプリを開き直すと、出た状態に戻る
let hidden = false;
const listeners = new Set<() => void>();
export function setChromeHidden(v: boolean) {
  if (v === hidden) return;
  hidden = v;
  listeners.forEach((f) => f());
}
const subscribe = (f: () => void) => {
  listeners.add(f);
  return () => { listeners.delete(f); };
};
export const useChromeHidden = () => useSyncExternalStore(subscribe, () => hidden, () => hidden);

// 名簿の「お世話しに行く」：次にホームを開いたとき、ボタンをしまって、お世話の弧を開いておく
let careAsked = false;
export function visitForCare() {
  careAsked = true;
  setChromeHidden(true);
}
export const isCareAsked = () => careAsked;
export const clearCareAsked = () => { careAsked = false; };

// 0＝出ている、1＝しまった。しまう動きをそろえるための値
export function useTuck(on: boolean) {
  const t = useState(() => new Animated.Value(on ? 1 : 0))[0];
  useEffect(() => {
    Animated.timing(t, { toValue: on ? 1 : 0, duration: 260, easing: Easing.out(Easing.quad), useNativeDriver: false }).start();
  }, [on, t]);
  return t;
}

const SIZE = 44;
// 開閉ボタン。ふだんは下のナビの「ホーム」の上。しまうと、ホームボタンがあった場所へ下りる
export function ChromeToggle({ tabH, width, tabs }: { tabH: number; width: number; tabs: number }) {
  const off = useChromeHidden();
  const t = useTuck(off);
  if (!tabH) return null;
  return (
    <Animated.View
      style={[s.wrap, {
        left: 10 + (width - 20) / tabs / 2 - SIZE / 2, // ナビの左右の余白は 10
        bottom: tabH + 2,
        transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [0, 59] }) }],
      }]}
    >
      <Tap onPress={() => setChromeHidden(!off)} accessibilityLabel={tt(off ? 'ボタンを出す' : 'ボタンをしまう')} style={s.btn}>
        <Pic name="button/account-round" height={SIZE} style={StyleSheet.absoluteFill} />
        <View style={{ transform: [{ rotate: off ? '-90deg' : '90deg' }] }}>
          <Pic name="icon/chevron-right" height={18} />
        </View>
      </Tap>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  wrap: { position: 'absolute', width: SIZE, height: SIZE },
  btn: { width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' },
});
