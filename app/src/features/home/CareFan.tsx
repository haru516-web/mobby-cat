import AsyncStorage from '@react-native-async-storage/async-storage';
import { Image } from 'expo-image';
import { ComponentRef, RefObject, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, PanResponder, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CARE_ITEMS, type CareItemId, type CareStock } from '../../core/items';
import { clearCareAsked, isCareAsked, useTuck } from '../../ui/chrome';
import { CARE_ITEM_ART } from '../../data/careItemArt';
import { T } from '../../ui/base';
import { Tap, withSfx } from '../../ui/kit';
import { Pic, Slice } from '../../ui/Slice';
import { TourAnchor } from '../../ui/TourAnchor';
import { emitTour, onTourEvent } from '../tutorial/tourStore';
import { tt } from '../../i18n';

// ホームの丸ボタン（はじめは右下。ドラッグで好きな場所へ動かせる）。押すと、そのボタンを中心に弧を描いて、
// 持っているお世話アイテムと「さつえい」が開く。数が多いときは二重の弧にする。
// アイテムは、猫の上までドラッグして指を離すと、その子に1回使う
const MAIN = 76; // 開くボタンの大きさ
const ITEM = 54; // 弧に並ぶボタンの大きさ
const GHOST = 76; // ドラッグ中の絵の大きさ
export const FAN_MARGIN = 14; // 画面の端と、下のボタンからの余白
const POS_KEY = 'mobby-cat/care-fan-pos/v1';
const RINGS = [100, 162]; // 内側と外側の弧の半径
const SINGLE_MAX = 4; // 一重に並べる最大の数
const INNER = 3; // 二重のとき、内側に置く数

// 弧の上の角度（0＝上下の向き、90°＝横の向き）。少ないときは両端を空けて寄せる
const angles = (n: number) => Array.from({ length: n }, (_, i) => (Math.PI / 2) * (n === 1 ? 0 : n === 2 ? (i + 0.5) / 2 : i / (n - 1)));

type Props = {
  hidden: boolean; // 下のナビをしまっているか。しまっている間は、ナビのあった高さまで下げられる
  stock: CareStock;
  width: number; // 画面（root）の大きさ
  height: number;
  bottom: number; // 下のナビに隠れる高さ
  rootRef: RefObject<ComponentRef<typeof View> | null>;
  onDrop: (id: CareItemId, x: number, y: number) => void; // x・y は root の座標
  onCamera: () => void;
  onShop: () => void;
};

export default function CareFan({ hidden, stock, width, height, bottom: navBottom, rootRef, onDrop, onCamera, onShop }: Props) {
  const [open, setOpen] = useState(isCareAsked); // 「お世話しに行く」で来たときは、はじめから開いておく
  useEffect(clearCareAsked, []);
  useEffect(() => { emitTour(open ? 'care-open' : 'care-close'); }, [open]);
  useEffect(() => () => emitTour('care-close'), []);
  // チュートリアルのお世話の段は、閉じたボタンから始める
  useEffect(() => onTourEvent((e) => { if (e === 'care-reset') setOpen(false); }), []);
  const [drag, setDrag] = useState<{ id: CareItemId; x: number; y: number } | null>(null);
  const [hint, setHint] = useState(false);
  const t = useState(() => new Animated.Value(isCareAsked() ? 1 : 0))[0];
  useEffect(() => {
    Animated.timing(t, { toValue: open ? 1 : 0, duration: 200, easing: Easing.out(Easing.quad), useNativeDriver: false }).start();
  }, [open, t]);
  useEffect(() => {
    if (!hint) return;
    const timer = setTimeout(() => setHint(false), 1800);
    return () => clearTimeout(timer);
  }, [hint]);

  const owned = CARE_ITEMS.filter((it) => (stock[it.id] ?? 0) > 0);
  const entries: ('camera' | 'shop' | CareItemId)[] = ['camera', ...owned.map((it) => it.id), ...(owned.length ? [] : ['shop' as const])];
  // ボタンの位置は、動かせる範囲の中の割合で覚える（画面の大きさが違っても端からはみ出さない）
  const [pos, setPos] = useState({ x: 1, y: 1 });
  useEffect(() => {
    AsyncStorage.getItem(POS_KEY).then((raw) => {
      const p = raw ? JSON.parse(raw) : null;
      if (p && p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1) setPos({ x: p.x, y: p.y });
    }).catch(() => {});
  }, []);
  const safeBottom = useSafeAreaInsets().bottom;
  const bottom = hidden ? safeBottom : navBottom;
  const tuck = useTuck(hidden);
  const minX = FAN_MARGIN + MAIN / 2, spanX = Math.max(1, width - minX * 2);
  const minY = FAN_MARGIN + MAIN / 2, spanY = Math.max(1, height - bottom - FAN_MARGIN - MAIN / 2 - minY);
  const cx = minX + pos.x * spanX; // 開くボタンの中心
  const cy = minY + pos.y * spanY;
  // ナビをしまう／戻すときは、前の位置からなめらかに移る（位置は割合なので、下の端に置いたボタンはそのまま下の端についていく）
  const slide = pos.y * (navBottom - safeBottom);
  const sx = cx > width / 2 ? -1 : 1; // 弧は、画面の広いほうへ開く
  const sy = cy > height / 2 ? -1 : 1;

  const live = useRef({ cx, cy, minX, spanX, minY, spanY });
  useEffect(() => { live.current = { cx, cy, minX, spanX, minY, spanY }; });
  const from = useRef({ x: 0, y: 0, pos });
  const toggle = () => setOpen((v) => !v);
  const mover = useMemo(() => {
    const at = (dx: number, dy: number) => {
      const c = live.current;
      const clamp = (v: number) => Math.max(0, Math.min(1, v));
      return { x: clamp((from.current.x + dx - c.minX) / c.spanX), y: clamp((from.current.y + dy - c.minY) / c.spanY) };
    };
    // eslint-disable-next-line react-hooks/refs -- ref を読むのは指の操作のときだけ（描画中には読まない）
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => { from.current = { ...from.current, x: live.current.cx, y: live.current.cy }; },
      onPanResponderMove: (_, g) => { if (Math.hypot(g.dx, g.dy) > 6) { setOpen(false); setPos(at(g.dx, g.dy)); } },
      onPanResponderRelease: (_, g) => {
        if (Math.hypot(g.dx, g.dy) <= 6) { withSfx(toggle)(); return; }
        const p = at(g.dx, g.dy);
        setPos(p);
        AsyncStorage.setItem(POS_KEY, JSON.stringify(p)).catch(() => {});
      },
    });
  }, []);

  const inner = entries.length > SINGLE_MAX ? INNER : entries.length;
  const slots = [
    ...angles(inner).map((a) => ({ a, radius: RINGS[0] })),
    ...angles(entries.length - inner).map((a) => ({ a, radius: RINGS[1] })),
  ];
  const reach = (entries.length > inner ? RINGS[1] : RINGS[0]) + ITEM / 2;

  return (
    <Animated.View pointerEvents="box-none" style={[StyleSheet.absoluteFill, s.layer, { transform: [{ translateY: tuck.interpolate({ inputRange: [0, 1], outputRange: hidden ? [-slide, 0] : [0, slide] }) }] }]}>
      {entries.map((key, i) => {
        const { a, radius } = slots[i];
        const x = Math.max(ITEM / 2 + 2, Math.min(width - ITEM / 2 - 2, cx + sx * Math.sin(a) * radius));
        const y = cy + sy * Math.cos(a) * radius;
        const style = {
          position: 'absolute' as const, width: ITEM, height: ITEM, opacity: t,
          left: t.interpolate({ inputRange: [0, 1], outputRange: [cx - ITEM / 2, x - ITEM / 2] }),
          top: t.interpolate({ inputRange: [0, 1], outputRange: [cy - ITEM / 2, y - ITEM / 2] }),
        };
        return (
          <Animated.View key={key} pointerEvents={open ? 'auto' : 'none'} style={style}>
            {key === 'camera' ? (
              <Tap onPress={() => { setOpen(false); onCamera(); }} accessibilityLabel={tt('さつえい')}>
                <Pic name="button/camera-round" height={ITEM} />
              </Tap>
            ) : key === 'shop' ? (
              <Tap onPress={() => { setOpen(false); onShop(); }} accessibilityLabel={tt('お世話アイテムをショップで手に入れる')} style={s.round}>
                <Pic name="button/account-round" height={ITEM} style={StyleSheet.absoluteFill} />
                <Pic name="icon/nav-shop" height={ITEM * 0.46} />
                <T w="x" size={9} style={{ marginTop: -1 }}>ショップ</T>
              </Tap>
            ) : (
              <DragItem id={key} count={stock[key] ?? 0} rootRef={rootRef} onDrag={setDrag} onDrop={onDrop} onTap={() => setHint(true)} />
            )}
          </Animated.View>
        );
      })}
      <View
        {...mover.panHandlers}
        accessible
        accessibilityRole="button"
        accessibilityLabel={tt(open ? 'お世話メニューを閉じる' : 'お世話メニューを開く')}
        accessibilityHint={tt('ドラッグすると、ボタンの場所を動かせます')}
        onAccessibilityTap={toggle}
        style={[s.main, s.noSelect, { left: cx - MAIN / 2, top: cy - MAIN / 2 }]}
      >
        <TourAnchor id="care-fan" style={StyleSheet.absoluteFill}>{null}</TourAnchor>
        <View pointerEvents="none" style={s.main0}>
          <Pic name="button/account-round" height={MAIN} style={StyleSheet.absoluteFill} />
          {open ? <Pic name="button/close-round" height={MAIN * 0.5} /> : <Image source={CARE_ITEM_ART['tool-brush']} contentFit="contain" style={s.mainArt} />}
        </View>
      </View>
      {open && hint && (
        <Slice name="panel/pill-info" style={[s.hint, { top: sy < 0 ? cy - reach - 42 : cy + reach + 8 }, sx < 0 ? { right: Math.max(8, width - cx - MAIN / 2) } : { left: Math.max(8, cx - MAIN / 2) }]}>
          <T w="x" size={12}>猫のところまでドラッグしてね</T>
        </Slice>
      )}
      {drag && <Image source={CARE_ITEM_ART[drag.id]} contentFit="contain" style={[s.ghost, { left: drag.x - GHOST / 2, top: drag.y - GHOST * 0.7 }]} />}
    </Animated.View>
  );
}

function DragItem({ id, count, rootRef, onDrag, onDrop, onTap }: {
  id: CareItemId; count: number; rootRef: RefObject<ComponentRef<typeof View> | null>;
  onDrag: (d: { id: CareItemId; x: number; y: number } | null) => void;
  onDrop: (id: CareItemId, x: number, y: number) => void; onTap: () => void;
}) {
  const cb = useRef({ onDrag, onDrop, onTap });
  useEffect(() => { cb.current = { onDrag, onDrop, onTap }; });
  const origin = useRef({ x: 0, y: 0 });
  // eslint-disable-next-line react-hooks/refs -- ref を読むのは指の操作のときだけ（描画中には読まない）
  const responder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: () => { rootRef.current?.measureInWindow((x, y) => { origin.current = { x, y }; }); },
    onPanResponderMove: (_, g) => { if (Math.hypot(g.dx, g.dy) > 6) cb.current.onDrag({ id, x: g.moveX - origin.current.x, y: g.moveY - origin.current.y }); },
    onPanResponderRelease: (_, g) => {
      cb.current.onDrag(null);
      if (Math.hypot(g.dx, g.dy) <= 6) cb.current.onTap();
      else cb.current.onDrop(id, g.moveX - origin.current.x, g.moveY - origin.current.y);
    },
    onPanResponderTerminate: () => cb.current.onDrag(null),
  }), [id, rootRef]);
  const name = CARE_ITEMS.find((it) => it.id === id)!.name;
  return (
    <View {...responder.panHandlers} accessible accessibilityLabel={tt(`${name}。残り${count}回。猫までドラッグして使います`)} style={[s.round, s.noSelect]}>
      <View pointerEvents="none" style={s.round}>
        <Pic name="button/account-round" height={ITEM} style={StyleSheet.absoluteFill} />
        <Image source={CARE_ITEM_ART[id]} contentFit="contain" style={s.art} />
      </View>
      <Slice name="panel/pill-info" style={s.count}>
        <T w="x" size={10}>{count}</T>
      </Slice>
    </View>
  );
}

const s = StyleSheet.create({
  layer: { zIndex: 100500 },
  main: { position: 'absolute', width: MAIN, height: MAIN },
  main0: { width: MAIN, height: MAIN, alignItems: 'center', justifyContent: 'center' },
  mainArt: { width: MAIN * 0.66, height: MAIN * 0.66 },
  round: { width: ITEM, height: ITEM, alignItems: 'center', justifyContent: 'center' },
  noSelect: { userSelect: 'none', cursor: 'pointer' },
  art: { width: ITEM * 0.72, height: ITEM * 0.72 },
  count: { position: 'absolute', right: -6, bottom: -4, minWidth: 28, height: 20, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  hint: { position: 'absolute', paddingHorizontal: 20, height: 34, justifyContent: 'center', pointerEvents: 'none' },
  ghost: { position: 'absolute', width: GHOST, height: GHOST, pointerEvents: 'none' },
});
