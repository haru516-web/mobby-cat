import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Animated, Easing, LayoutChangeEvent, Platform, Pressable, StyleSheet, View } from 'react-native';
import { shownRarity } from '../../core/recipes';
import { hapticLight } from '../../services/haptics';
import { CAT_BY_ID, T, useReduceMotion } from '../../ui/base';
import { actionsOf } from '../../ui/CatRoll';
import { PawCover } from '../../ui/PawCover';
import { Pic } from '../../ui/Slice';
import { BURST, FlyingBits, RAYS, makePaws, makeSparks } from './RevealFx';
import { WelcomeCat } from './WelcomeCat';
import { pickWelcomeMotion, WelcomeMotion } from './welcomeMotion';
import { tt } from '../../i18n';

const HOLD_MS = 600; // 動き終わった姿を少し見せてから、カードを出す
const LIMIT_MS = 8000; // 絵が読めないなどで動きが終わらなくても、カードは必ず出す
const COVER_START_MS = 550; // 立ち姿で登場してから、飛びかかるまで

let previous: WelcomeMotion | null = null; // 続けて同じ動きにならないように、直前の動きを覚えておく

/*
 * 猫をお迎えした瞬間の演出。
 *   1. 光の輪がぱっと広がり、猫が大きく登場して、動きを1つ（くじ引き）見せる。押すと飛ばせる
 *   2. 発見カードが、はずんで出てくる。レア以上は、きらめきが多い
 *   3. 下のボタンが出る
 * 「視差効果を減らす」がオンのときは、動きも光も出さずに、カードをそのまま見せる。
 * カードは普通の View のまま（画像の保存・共有で、そのまま撮れるように）。最初から置いておき、見せるまで透明にする。
 */
export function WelcomeFx({ id, width, cardHeight, card, footer }: { id: string; width: number; cardHeight: number; card: ReactNode; footer: ReactNode }) {
  // Webは開発用の確認画面なので、ホームの猫と同じく、「視差効果を減らす」に関係なく動かす（実機ではこの設定に従う）
  const still = useReduceMotion() && Platform.OS !== 'web';
  const cat = CAT_BY_ID[id];
  const rare = !!cat && shownRarity(cat) >= 3;
  const [motion] = useState(() => pickWelcomeMotion(actionsOf(id), previous));
  const [finished, setFinished] = useState(false); // 動きを最後まで見せた
  const [revealed, setRevealed] = useState(false); // カードを出した
  const [coverOn, setCoverOn] = useState(false);
  const [coverReady, setCoverReady] = useState(false);
  const [coverGone, setCoverGone] = useState(false);
  const show = still || !motion || revealed;

  const flash = useState(() => new Animated.Value(0))[0];
  const burst = useState(() => new Animated.Value(0))[0];
  const rays = useState(() => new Animated.Value(0))[0];
  const spin = useState(() => new Animated.Value(0))[0];
  const pop = useState(() => new Animated.Value(0))[0];
  const flash2 = useState(() => new Animated.Value(0))[0];
  const burst2 = useState(() => new Animated.Value(0))[0];
  const foot = useState(() => new Animated.Value(0))[0];

  const reach = width * 0.8;
  const sparks = useMemo(() => makeSparks(reach, 16), [reach]);
  const paws = useMemo(() => makePaws(reach, 9), [reach]);
  const sparks2 = useMemo(() => makeSparks(reach * 1.1, rare ? 22 : 12), [reach, rare]);

  useEffect(() => {
    previous = motion;
  }, [motion]);

  // 登場：光とはじける粒。後ろの光は、ゆっくり回り続ける
  useEffect(() => {
    if (still) return;
    const ease = Easing.out(Easing.cubic);
    const enter = Animated.parallel([
      Animated.timing(flash, { toValue: 1, duration: 650, easing: ease, useNativeDriver: true }),
      Animated.timing(burst, { toValue: 1, duration: 1000, easing: ease, useNativeDriver: true }),
      Animated.timing(rays, { toValue: 1, duration: 600, easing: ease, useNativeDriver: true }),
    ]);
    enter.start();
    const loop = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 9000, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    return () => {
      enter.stop();
      loop.stop();
    };
  }, [flash, burst, rays, spin, still]);

  useEffect(() => {
    if (show) return;
    const limit = setTimeout(() => setRevealed(true), LIMIT_MS);
    const cover = motion === 'cover' ? setTimeout(() => setCoverOn(true), COVER_START_MS) : undefined;
    return () => {
      clearTimeout(limit);
      clearTimeout(cover);
    };
  }, [show, motion]);

  useEffect(() => {
    if (!finished) return;
    const t = setTimeout(() => setRevealed(true), HOLD_MS);
    return () => clearTimeout(t);
  }, [finished]);

  // カードの登場
  useEffect(() => {
    if (!show) return;
    if (still) {
      for (const v of [pop, rays, foot]) v.setValue(1);
      return;
    }
    hapticLight();
    const ease = Easing.out(Easing.cubic);
    const seq = Animated.parallel([
      Animated.spring(pop, { toValue: 1, friction: 5, tension: 70, useNativeDriver: true }),
      Animated.timing(flash2, { toValue: 1, duration: 600, easing: ease, useNativeDriver: true }),
      Animated.timing(burst2, { toValue: 1, duration: 1100, easing: ease, useNativeDriver: true }),
      Animated.sequence([Animated.delay(450), Animated.timing(foot, { toValue: 1, duration: 300, easing: ease, useNativeDriver: true })]),
    ]);
    seq.start();
    return () => seq.stop();
  }, [show, still, pop, rays, flash2, burst2, foot]);

  const skip = () => {
    setRevealed(true);
    setCoverGone(true);
  };

  // 肉球カバーは演出全体の大きさに広がるので、猫の位置を、演出全体の左上から測る
  const [root, setRoot] = useState({ x: 0, y: 0, w: 0, h: 0 });
  const [column, setColumn] = useState({ x: 0, y: 0, w: 0, h: 0 });
  const [stage, setStage] = useState({ x: 0, y: 0, w: 0, h: 0 });
  const measure = (set: typeof setRoot) => (e: LayoutChangeEvent) => {
    const { x, y, width: w, height: h } = e.nativeEvent.layout;
    set({ x, y, w, h });
  };
  const catSize = Math.min(width * 0.8, 270);

  const spinDeg = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const flashStyle = (v: Animated.Value) => ({
    opacity: v.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 1, 0] }),
    transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.3, 2.8] }) }],
  });
  return (
    <View style={s.root} onLayout={measure(setRoot)}>
      <View style={s.column} onLayout={measure(setColumn)}>
        <View style={s.headline} accessibilityLiveRegion="polite">
          {show ? (
            <T w="title" size={22} color="#fff" style={s.text}>お迎えしました！</T>
          ) : (
            <>
              <T w="x" size={14} color="#fff" style={s.text} numberOfLines={2}>{cat?.name}が</T>
              <T w="title" size={22} color="#fff" style={s.text}>やってきた！</T>
            </>
          )}
        </View>

        <View style={{ width, height: cardHeight, alignItems: 'center', justifyContent: 'center' }} onLayout={measure(setStage)}>
          {/* 効果は、中心から広がる */}
          <View pointerEvents="none" style={s.fill}>
            <Animated.View style={[s.center, { opacity: rays.interpolate({ inputRange: [0, 1], outputRange: [0, rare ? 1 : 0.85] }), transform: [{ rotate: spinDeg }] }]}>
              <Pic name={RAYS} width={width * 1.7} />
            </Animated.View>
            <Animated.View style={[s.center, flashStyle(flash)]}>
              <Pic name={BURST} width={width * 0.8} />
            </Animated.View>
            <FlyingBits v={burst} list={sparks} name="opening/sparkle" />
            <FlyingBits v={burst} list={paws} name="icon/paw" />
          </View>

          <Animated.View
            accessibilityElementsHidden={!show}
            importantForAccessibility={show ? 'auto' : 'no-hide-descendants'}
            style={[s.fill, {
              opacity: pop.interpolate({ inputRange: [0, 0.2], outputRange: [0, 1], extrapolate: 'clamp' }),
              transform: [
                { scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) },
                { rotate: pop.interpolate({ inputRange: [0, 1], outputRange: ['-10deg', '0deg'] }) },
              ],
            }]}
          >
            {card}
          </Animated.View>

          {!show && motion && (
            <WelcomeCat id={id} size={catSize} motion={motion} hidden={coverReady} onDone={() => setFinished(true)} />
          )}

          {/* カードが出た瞬間のきらめきは、カードの手前に飛ばす（画像には写らない） */}
          {show && !still && (
            <View pointerEvents="none" style={s.fill}>
              <Animated.View style={[s.center, flashStyle(flash2)]}>
                <Pic name={BURST} width={width * 0.7} />
              </Animated.View>
              <FlyingBits v={burst2} list={sparks2} name="opening/sparkle" />
            </View>
          )}
        </View>

        <View style={{ width }}>
          <Animated.View pointerEvents={show ? 'auto' : 'none'} accessibilityElementsHidden={!show} importantForAccessibility={show ? 'auto' : 'no-hide-descendants'} style={{ opacity: foot }}>
            {footer}
          </Animated.View>
          {!show && <T w="b" size={12} color="#fff" style={s.hint}>タップでとばす</T>}
        </View>
      </View>

      {!show && <Pressable style={StyleSheet.absoluteFill} onPress={skip} accessibilityRole="button" accessibilityLabel={tt('演出をとばしてカードを見る')} />}

      {motion === 'cover' && coverOn && !coverGone && !still && root.h > 0 && stage.h > 0 && (
        <PawCover
          id={id}
          size={catSize}
          left={column.x + stage.x + (width - catSize) / 2}
          top={column.y + stage.y + (cardHeight - catSize) / 2}
          rootW={root.w}
          rootH={root.h}
          onReady={() => setCoverReady(true)}
          onFade={() => setRevealed(true)}
          onDone={() => setCoverGone(true)}
        />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
  column: { alignItems: 'center', gap: 12 },
  headline: { height: 64, alignItems: 'center', justifyContent: 'flex-end', paddingHorizontal: 12 },
  text: { textAlign: 'center' },
  fill: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  center: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  hint: { position: 'absolute', left: 0, right: 0, top: 16, textAlign: 'center' },
});
