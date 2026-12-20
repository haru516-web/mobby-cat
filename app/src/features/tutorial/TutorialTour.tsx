import { ComponentRef, useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { C, T } from '../../ui/base';
import { Card, ImgButton, NAV_KEYS, TabKey, Tap } from '../../ui/kit';
import { Pic, Slice, Stretch } from '../../ui/Slice';
import { Rect, measureAnchor } from '../../ui/TourAnchor';
import { TOUR_STEPS } from './steps';
import { useGame } from '../../core/game';
import { careIsOpen, emitTour, onTourEvent, setTourActions, setTourPopup, tourActions, useTourPopup } from './tourStore';
import { tt } from '../../i18n';

const NAV_ORDER: TabKey[] = NAV_KEYS;
// 暗幕は他のモーダルと同じ素材（bg/overlay-dim）を、明るく残す場所の上下左右に4枚敷いて作る
const DIM = 'bg/overlay-dim';

export default function TutorialTour({ offset, topInset, bottomInset, tabH, onNavigate, onClose, openPopup, closePopups }: {
  offset: number; // この前に済んでいる段の数（初回は、相棒選びが1段目）
  topInset: number;
  bottomInset: number;
  tabH: number; // 下のナビの高さ。明るい場所に重なっていても、タブは切り替えさせない
  onNavigate: (t: TabKey) => void;
  onClose: () => void;
  openPopup: (kind: 'shop' | 'notice') => void; // ショップ・お知らせのポップを、チュートリアルから開く
  closePopups: () => void; // 開いているポップを、チュートリアルから閉じる
}) {
  const [pos, setPos] = useState(0);
  const step = TOUR_STEPS[pos];
  const last = pos >= TOUR_STEPS.length - 1;
  // お世話の段：はじめての案内で、アイテムがあるときは、開く→猫までドラッグ、をやってもらう
  const { state } = useGame();
  const hasItem = Object.values(state.careStock).some((n) => (n ?? 0) > 0);
  const [fanOpen, setFanOpen] = useState(careIsOpen);
  const [caredDone, setCaredDone] = useState(false);
  const must = !!step.care && offset > 0 && (hasItem || caredDone);
  const waiting = must && !caredDone;
  // お世話の段は、ボタンを開くまで、ボタンだけを明るくして印を付ける（どれがお世話ボタンか分かるように）
  const anchor = step.care && !caredDone && !fanOpen ? 'care-fan' : step.anchor;
  useEffect(() => { if (step.care) emitTour('care-reset'); }, [step]);
  // 猫部屋の段では、まだお世話ボタンを押せないようにする（先に使うと、お世話の段で試せなくなる）
  const [fan, setFan] = useState<Rect | null>(null);
  const lockFan = offset > 0 && !step.care && step.anchor === 'home-room';
  useEffect(() => {
    if (!lockFan) return;
    const timers = [200, 700, 1500].map((ms) => setTimeout(() => void measureAnchor('care-fan').then((r) => r && setFan(r)), ms));
    return () => timers.forEach(clearTimeout);
  }, [lockFan]);
  const [pulse] = useState(() => new Animated.Value(0));
  const pointing = anchor === 'care-fan';
  useEffect(() => {
    if (!pointing) return;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 0, duration: 600, useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [pointing, pulse]);
  const detail = !must ? step.detail
    : caredDone ? 'できました！お世話をすると、なかよくなれます。ほかのアイテムはショップで手に入ります。'
    : fanOpen ? '出てきたブラシを、猫の上までドラッグして指を離してください。'
    : 'ブラシを1回分プレゼント！丸いブラシのボタンをタップして、開いてください。';
  useEffect(() => onTourEvent((e) => {
    if (e === 'care-open') setFanOpen(true);
    if (e === 'care-close') setFanOpen(false);
    if (e === 'care-used') setCaredDone(true);
  }), []);
  const [target, setTarget] = useState<Rect | null>(null);
  const [frame, setFrame] = useState<Rect>({ x: 0, y: 0, width: 0, height: 0 });
  const [cardH, setCardH] = useState(170);
  const frameRef = useRef<ComponentRef<typeof View>>(null);
  const live = useRef({ pos });
  // eslint-disable-next-line react-hooks/refs -- 非同期の途中で最新の値を読むための写し。描画のたびに必ず更新する
  live.current = { pos };
  // 呼び出し元は毎回新しい関数を渡すので、最新のものを参照だけして、効果は作り直さない
  const closeRef = useRef(onClose);
  // eslint-disable-next-line react-hooks/refs -- 非同期の途中で最新の値を読むための写し。描画のたびに必ず更新する
  closeRef.current = onClose;
  const popupsRef = useRef({ openPopup, closePopups });
  // eslint-disable-next-line react-hooks/refs -- 非同期の途中で最新の値を読むための写し。描画のたびに必ず更新する
  popupsRef.current = { openPopup, closePopups };

  const goNext = () => {
    const p = live.current.pos;
    if (p >= TOUR_STEPS.length - 1) {
      popupsRef.current.closePopups();
      setTourPopup(null);
      closeRef.current();
    } else setPos(p + 1);
  };

  // 段が変わったら、その段のタブを開き、ショップ／お知らせの段ならポップも開く（そうでなければ閉じる）。
  useEffect(() => {
    onNavigate(step.tab);
    popupsRef.current.closePopups();
    if (step.popup) {
      popupsRef.current.openPopup(step.popup);
      setTourPopup({ kind: step.popup, pos: offset + pos + 1, total: offset + TOUR_STEPS.length, title: step.title, detail: step.detail, canBack: pos > 0, last: pos >= TOUR_STEPS.length - 1 });
    } else setTourPopup(null);
  }, [pos]); // eslint-disable-line react-hooks/exhaustive-deps

  // ポップの背景などで、利用者がポップを閉じてしまったときは、つぎの段へ進む
  useEffect(() => onTourEvent((e) => {
    if (e === 'popup-closed' && TOUR_STEPS[live.current.pos].popup) goNext();
  }), []);  

  // ポップの中の説明の「もどる」「つぎへ」「スキップ」
  useEffect(() => {
    setTourActions({
      back: () => setPos((p) => Math.max(0, p - 1)),
      next: goNext,
      skip: () => {
        popupsRef.current.closePopups();
        setTourPopup(null);
        closeRef.current();
      },
    });
    return () => {
      setTourActions(null);
      setTourPopup(null);
    };
  }, []);  

  // タブが切り替わって描き終わるまで待ってから測る。遅れて出る画面のために数回やり直す
  useEffect(() => {
    let cancelled = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 手順が変わったら、測り直すまで前の枠を消す
    setTarget(null);
    const run = async () => {
      frameRef.current?.measureInWindow((x, y, width, height) => {
        if (!cancelled) setFrame((p) => (p.x === x && p.y === y && p.width === width && p.height === height ? p : { x, y, width, height }));
      });
      if (!anchor && !step.nav) return;
      const rect = await measureAnchor(step.nav ? 'tabbar' : anchor!);
      if (cancelled || !rect) return;
      if (step.nav) {
        const i = NAV_ORDER.indexOf(step.nav);
        const w = rect.width / NAV_ORDER.length;
        setTarget({ x: rect.x + w * i, y: rect.y, width: w, height: rect.height });
      } else {
        setTarget(rect);
      }
    };
    const timers = [160, 600, 1400].map((ms) => setTimeout(() => void run(), ms));
    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
    };
  }, [step, anchor]);

  const width = Math.max(1, frame.width);
  const height = Math.max(1, frame.height);
  // 画面の外にはみ出す分は切り詰める。ほとんど見えないときは説明だけにする
  const hole = (() => {
    if (!target || frame.width <= 0) return null;
    const x0 = Math.max(0, target.x - frame.x - 6);
    const y0 = Math.max(0, target.y - frame.y - 6);
    const x1 = Math.min(width, target.x - frame.x + target.width + 6);
    const y1 = Math.min(height, target.y - frame.y + target.height + 6);
    return x1 - x0 > 24 && y1 - y0 > 24 ? { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } : null;
  })();

  const cardW = Math.max(240, Math.min(360, width - 28));
  const left = Math.max(14, (width - cardW) / 2);
  // 触れる場所がある段は、猫や一覧を隠さないように、説明を画面の上に出す
  const top = anchor ? topInset + 8 : Math.max(12, height - bottomInset - cardH - 90);

  const dimRects = hole
    ? [
        { left: 0, top: 0, width, height: hole.y },
        { left: 0, top: hole.y + hole.h, width, height: Math.max(0, height - hole.y - hole.h) },
        { left: 0, top: hole.y, width: hole.x, height: hole.h },
        { left: hole.x + hole.w, top: hole.y, width: Math.max(0, width - hole.x - hole.w), height: hole.h },
      ]
    : [];

  return (
    <View
      ref={frameRef}
      collapsable={false}
      accessibilityViewIsModal
      onLayout={() => frameRef.current?.measureInWindow((x, y, w, h) => setFrame({ x, y, width: w, height: h }))}
      style={s.overlay}
      pointerEvents="box-none"
    >
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        {hole ? dimRects.map((r, i) => <Stretch key={i} name={DIM} style={[s.dim, r]} />) : <Stretch name={DIM} style={[StyleSheet.absoluteFill, { opacity: 0.6 }]} />}
      </View>
      {/* 明るい場所は下の画面をそのまま触れる。まわりと下のナビはタップを止める。場所が無い（測る前の）段は全面で止める */}
      {hole && anchor ? (
        <>
          {dimRects.map((r, i) => <Pressable key={i} style={[s.dim, r]} accessibilityLabel={tt('説明を読んでね')} />)}
          <Pressable style={[s.navBlock, { height: tabH }]} accessibilityLabel={tt('説明を読んでね')} />
        </>
      ) : (
        <Pressable style={StyleSheet.absoluteFill} accessibilityLabel={tt('説明を読んでね')} />
      )}

      {lockFan && fan && <Pressable style={{ position: 'absolute', left: fan.x - frame.x, top: fan.y - frame.y, width: fan.width, height: fan.height }} accessibilityLabel={tt('説明を読んでね')} />}
      {pointing && hole && (
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <Animated.View style={[s.ring, { left: hole.x - 4, top: hole.y - 4, width: hole.w + 8, height: hole.h + 8, borderRadius: (hole.w + 8) / 2, transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.15] }) }] }]} />
          <View style={[s.pointer, { right: Math.max(8, width - hole.x - hole.w), top: hole.y - 44 }]}>
            <T w="x" size={13} color="#fff">ここをタップ ▼</T>
          </View>
        </View>
      )}

      {!step.popup && (
        <View style={{ position: 'absolute', left, top, width: cardW }} onLayout={(e) => setCardH(Math.round(e.nativeEvent.layout.height))}>
          <Card skin="white" style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Slice name="button/tab-all-on" style={s.badge}>
                <T w="x" size={11} color="#fff">{offset + pos + 1} / {offset + TOUR_STEPS.length}</T>
              </Slice>
              <View style={{ flex: 1 }} />
              {!waiting && (
                <Tap onPress={() => tourActions()?.skip()} hitSlop={10} accessibilityLabel={tt('チュートリアルをとじる')}>
                  <T w="b" size={12} color={C.sub} style={{ textDecorationLine: 'underline' }}>スキップ</T>
                </Tap>
              )}
            </View>
            <T w="x" size={17}>{step.title}</T>
            <>
                <T w="b" size={12.5} style={{ lineHeight: 19 }}>{detail}</T>
                {step.items?.map((it) => (
                  <View key={it.name} style={s.item}>
                    <Pic name={it.icon} height={44} />
                    <View style={{ flex: 1 }}>
                      <T w="x" size={13}>{it.name}</T>
                      <T w="m" size={11.5} color={C.sub} style={{ lineHeight: 17 }}>{it.text}</T>
                    </View>
                  </View>
                ))}
              </>
            {!!hole && !!anchor && !must && <T w="m" size={11} color={C.sub}>明るいところは、実際にさわれます</T>}
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 6 }}>
              <ImgButton skin="ghost-outline" label="もどる" height={42} fontSize={13} disabled={pos === 0} onPress={() => tourActions()?.back()} style={{ flex: 1 }} />
              <ImgButton label={last ? 'はじめる' : 'つぎへ'} height={42} fontSize={13} disabled={waiting} onPress={goNext} style={{ flex: 1 }} />
            </View>
          </Card>
        </View>
      )}
    </View>
  );
}

// ショップ・お知らせのポップが開いている間は、説明をポップの中に出す（ポップはチュートリアルの暗幕より前に出るため）。
// ポップの中の画面は、全面で受けて操作させない。押せるのは「もどる」「つぎへ」「スキップ」だけ
export function TourCoach({ kind }: { kind: 'shop' | 'notice' }) {
  const p = useTourPopup();
  if (!p || p.kind !== kind) return null;
  return (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
      <Pressable style={StyleSheet.absoluteFill} accessibilityLabel={tt('説明を読んでね')} />
      <View pointerEvents="box-none" style={s.coach}>
        <Card skin="white" style={{ gap: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Slice name="button/tab-all-on" style={s.badge}>
              <T w="x" size={11} color="#fff">{p.pos} / {p.total}</T>
            </Slice>
            <View style={{ flex: 1 }} />
            <Tap onPress={() => tourActions()?.skip()} hitSlop={10} accessibilityLabel={tt('チュートリアルをとじる')}>
              <T w="b" size={12} color={C.sub} style={{ textDecorationLine: 'underline' }}>スキップ</T>
            </Tap>
          </View>
          <T w="x" size={17}>{p.title}</T>
          <T w="b" size={12.5} style={{ lineHeight: 19 }}>{p.detail}</T>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 6 }}>
            <ImgButton skin="ghost-outline" label="もどる" height={42} fontSize={13} disabled={!p.canBack} onPress={() => tourActions()?.back()} style={{ flex: 1 }} />
            <ImgButton label={p.last ? 'はじめる' : 'つぎへ'} height={42} fontSize={13} onPress={() => tourActions()?.next()} style={{ flex: 1 }} />
          </View>
        </Card>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFill, zIndex: 300, elevation: 300 },
  dim: { position: 'absolute' },
  ring: { position: 'absolute', borderWidth: 4, borderColor: '#FF8A1F' },
  pointer: { position: 'absolute', backgroundColor: '#FF8A1F', borderRadius: 16, paddingHorizontal: 14, paddingVertical: 7 },
  navBlock: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  coach: { position: 'absolute', left: 8, right: 8, bottom: 8, zIndex: 20 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 4 },
  badge: { minWidth: 60, height: 28, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center' },
});
