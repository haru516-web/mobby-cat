import { language, tt } from '../i18n';
import React, { useEffect, useRef, useState } from 'react';
import { shownRarity } from '../core/recipes';
import { Image, Animated, Pressable, PressableProps, StyleProp, StyleSheet, View, ViewStyle, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CatDef } from '../data/catalog';
import { homeRoomsOf, ticketsOf, useGame } from '../core/game';
import { isAway, needsClean, roomsNeedingClean } from '../core/care';
import { fmtNyaan } from '../core/nyaan';
import { SfxId } from '../data/audioAssets';
import { playSfx } from '../services/audio';
import { hapticTap } from '../services/haptics';
import { C, T } from './base';
import { AwaySign, BADGE_CLEAN } from './careArt';
import { nyaanTarget, nyaanWait } from './NyaanFx';
import { Pic, Slice } from './Slice';
import { useChromeHidden, useTuck } from './chrome';
import { TourAnchor } from './TourAnchor';
import { UI } from './uiAssets';

export function Icon({ name, size = 22, style }: { name: string; size?: number; style?: StyleProp<ViewStyle> }) {
  return <Pic name={name} height={size} style={style} />;
}

// 音の鳴る押せる場所。画像だけのボタン（×・ベルなど）や一覧のマスはこれで包む。
// 操作音はどのボタンも同じ sfx_tap。専用の音（シャッターなど）を鳴らすときは sfx で変えるか null
type TapProps = Omit<PressableProps, 'onPress'> & { sfx?: SfxId | null; onPress?: () => void };
export function Tap({ sfx = 'sfx_tap', onPress, ...rest }: TapProps) {
  return <Pressable {...rest} onPress={onPress && withSfx(onPress, sfx)} />;
}
// 文字のリンク（T の onPress）にも同じ音と触覚をつける
export const withSfx = (f: () => void, sfx: SfxId | null = 'sfx_tap') => () => {
  if (sfx) playSfx(sfx);
  hapticTap();
  f();
};

type Skin = 'primary-orange' | 'primary-green' | 'ghost-outline' | 'ghost-green' | 'disabled';
const SKIN_TEXT: Record<Skin, string> = {
  'primary-orange': '#fff', 'primary-green': '#fff', 'ghost-outline': C.accent, 'ghost-green': C.green, disabled: '#9C8F83',
};

export function ImgButton({
  label, onPress, disabled, skin = 'primary-orange', height = 48, icon, badge, style, fontSize,
}: {
  label: string; onPress: () => void; disabled?: boolean; skin?: Skin; height?: number;
  icon?: string; badge?: string; style?: StyleProp<ViewStyle>; fontSize?: number;
}) {
  const [down, setDown] = useState(false);
  const s = disabled ? 'disabled' : skin;
  const name = down && s !== 'disabled' ? `button/${s}-pressed` : `button/${s}`;
  return (
    <Pressable
      onPress={() => {
        playSfx('sfx_tap');
        hapticTap();
        onPress();
      }}
      disabled={disabled}
      onPressIn={() => setDown(true)}
      onPressOut={() => setDown(false)}
      style={[{ height }, style]}
    >
      <Slice name={name} style={[k.btn, { height }]}>
        {icon && <Icon name={icon} size={height * 0.45} style={{ marginRight: 6 }} />}
        <T w="x" size={fontSize ?? (height > 44 ? 16 : 14)} color={SKIN_TEXT[s]} numberOfLines={1} style={{ flexShrink: 1 }}>{label}</T>
        {badge && (
          <Slice name="badge/owned-count" style={k.btnBadge}>
            <T w="x" size={11} color={C.accent}>{badge}</T>
          </Slice>
        )}
      </Slice>
    </Pressable>
  );
}

// 上部のピル型の情報表示（所持数・今日の出会い・お迎え券）
export function InfoPill({ icon, label, value, onPress, style }: { icon: string; label: string; value: string; onPress?: () => void; style?: StyleProp<ViewStyle> }) {
  // 幅の狭い端末（iPhone SE など）ではラベルを省いて値だけ見せる
  const narrow = useWindowDimensions().width < 390;
  return (
    <Tap onPress={onPress} style={style} accessibilityLabel={tt(`${label} ${value}`)}>
      <Slice name="panel/pill-info" style={k.pill}>
        <Icon name={icon} size={24} />
        {!!label && !narrow && <T w="m" size={11} color={C.sub} style={{ marginLeft: 6, marginRight: 6, flexShrink: 1 }} numberOfLines={1}>{label}</T>}
        <T w="x" size={16} style={{ marginLeft: 'auto', flexShrink: 0 }} numberOfLines={1}>{value}</T>
        {onPress && <Icon name="icon/chevron-right" size={14} style={{ marginLeft: 4 }} />}
      </Slice>
    </Tap>
  );
}

// ニヤーンのアイコン。Codex が本物の絵（docs/codex/CARE_UI_ASSETS_PROMPT.md）を作るまでは、肉球で代用する。差し替えはここだけ
const NYAAN_ICON = UI['icon/nyaan'] ? 'icon/nyaan' : 'icon/ticket-paw';

// ニヤーンの残高。増えたら、コインが着くころに大きく弾んで、数字が数え上がり、下に「+N」が出る
export function NyaanPill() {
  const { state, nyaanGain } = useGame();
  const [rise] = useState(() => new Animated.Value(1));
  const [bump] = useState(() => new Animated.Value(1));
  const [shown, setShown] = useState(state.nyaan);
  const shownRef = useRef(state.nyaan);
  useEffect(() => {
    if (!nyaanGain) return;
    rise.setValue(0);
    bump.setValue(1);
    const anim = Animated.sequence([
      Animated.delay(nyaanWait()),
      Animated.parallel([
        Animated.sequence([
          Animated.timing(bump, { toValue: 1.35, duration: 130, useNativeDriver: true }),
          Animated.spring(bump, { toValue: 1, friction: 3, tension: 140, useNativeDriver: true }),
        ]),
        Animated.timing(rise, { toValue: 1, duration: 1400, useNativeDriver: true }),
      ]),
    ]);
    anim.start();
    return () => anim.stop();
  }, [nyaanGain, rise, bump]);
  // 数字：増えるときは数え上げる。減るとき（使った・戻した）は、すぐ合わせる
  useEffect(() => {
    const from = shownRef.current;
    const to = state.nyaan;
    const show = (v: number) => { shownRef.current = v; setShown(v); };
    let step: ReturnType<typeof setInterval> | undefined;
    const start = setTimeout(() => {
      if (to <= from) return show(to);
      let k = 0;
      step = setInterval(() => {
        k += 1;
        show(Math.round(from + ((to - from) * k) / 10));
        if (k >= 10) clearInterval(step);
      }, 35);
    }, to > from ? nyaanWait() : 0);
    return () => { clearTimeout(start); if (step) clearInterval(step); };
  }, [state.nyaan]);
  return (
    <View ref={(v) => { nyaanTarget.current = v; }} accessible accessibilityLabel={tt(`所持 ${fmtNyaan(state.nyaan)}`)}>
      <Animated.View style={{ transform: [{ scale: bump }] }}>
        <Slice name="panel/pill-currency" style={k.currency}>
          <Icon name={NYAAN_ICON} size={22} />
          <T w="x" size={15} style={{ marginLeft: 3 }} numberOfLines={1}>{shown.toLocaleString('en-US')}</T>
          <T w="m" size={10} color={C.sub} style={{ marginLeft: 3 }}>ニヤーン</T>
        </Slice>
      </Animated.View>
      {nyaanGain && (
        <Animated.View pointerEvents="none" style={[k.gain, { opacity: rise.interpolate({ inputRange: [0, 0.1, 0.75, 1], outputRange: [0, 1, 1, 0] }), transform: [{ translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [14, 30] }) }, { scale: rise.interpolate({ inputRange: [0, 0.15, 0.3, 1], outputRange: [0.6, 1.25, 1, 1] }) }] }]}>
          <T w="x" size={20} color={C.accent}>{`+${nyaanGain.n}`}</T>
        </Animated.View>
      )}
    </View>
  );
}

// 左に所持品、右にベルと設定。いまの画面は下のタブで分かるので、ロゴや画面の名前は出さない
export function Header({ onShop, onBell, onSettings }: { onShop: () => void; onBell: () => void; onSettings: () => void }) {
  const { state } = useGame();
  // 背景は画面の一番上（ノッチ・時刻の帯の裏）まで広げ、見出しだけをその下に置く
  const top = useSafeAreaInsets().top;
  return (
    <View style={[k.header, { paddingTop: k.header.paddingTop + top }]}>
      {/* 所持品は左、ベルと設定は右 */}
      <TourAnchor id="header-items">
        <Tap onPress={onShop}>
          <Slice name="panel/pill-currency" style={k.currency}>
            <Icon name="icon/ticket-paw" size={20} />
            <T w="x" size={14} style={{ marginLeft: 3, marginRight: 8 }}>{ticketsOf(state)}</T>
            {/* 押すとショップが開くことを伝える */}
            <Icon name="icon/plus-round" size={22} style={{ marginLeft: 8 }} />
          </Slice>
        </Tap>
      </TourAnchor>
      <View style={{ marginLeft: 6 }}><NyaanPill /></View>
      <View style={{ flex: 1 }} />
      <TourAnchor id="header-bell">
        <Tap onPress={onBell} accessibilityLabel={tt('お知らせ')}>
          <Pic name="button/bell-round" height={44} />
          {state.inbox.length > state.inboxRead && <Pic name="button/bell-badge" height={14} style={k.bellBadge} />}
        </Tap>
      </TourAnchor>
      <Tap onPress={onSettings} accessibilityLabel={tt('設定')} style={{ marginLeft: 6 }}>
        {UI['button/settings-round'] ? (
          <Pic name="button/settings-round" height={44} />
        ) : (
          // 歯車の画像（button/settings-round）が届くまでの代わり。docs/codex/UI_SETTINGS_PROMPT.md
          <Slice name="button/ghost-outline" style={k.gearFallback}>
            <T w="x" size={11} color={C.accent}>設定</T>
          </Slice>
        )}
      </Tap>
    </View>
  );
}

// レア度バッジ。条件つきの猫は「限定」、世界の猫・旅猫は「世界」
export function RarityBadge({ cat, height = 22 }: { cat: CatDef; height?: number }) {
  const world = cat.kind === 'world' || cat.kind === 'travel';
  const [name, label, color] = world
    ? ['travel-cat', '世界', '#fff']
    : shownRarity(cat) === 4 ? ['rarity-legend', 'でんせつ', '#fff']
    : shownRarity(cat) === 3 ? ['rarity-rare', 'レア', '#2F5DA8']
    : ['rarity-normal', 'ノーマル', C.ink];
  // 文字まで描いたバッジ（badge/label-*）があれば、それだけを出す
  const labelPic = `badge/label-${world ? 'world' : name === 'rarity-legend' ? 'legend' : name === 'rarity-rare' ? 'rare' : 'normal'}`;
  if (language() === 'ja' && UI[labelPic]) return <View accessible accessibilityLabel={tt(label)}><Pic name={labelPic} height={height} /></View>;
  return (
    <Slice name={`badge/${name}`} style={[k.badge, { height, minWidth: height * 2.8 }]}>
      <T w="x" size={height * 0.52} color={color} style={world ? { marginLeft: height * 0.6 } : undefined}>{label}</T>
    </Slice>
  );
}

export function Gauge({ value, max, color = 'orange', height = 14 }: { value: number; max: number; color?: 'orange' | 'yellow'; height?: number }) {
  const pct = Math.max(0, Math.min(1, max ? value / max : 0));
  return (
    <Slice name="gauge/track" style={{ height }}>
      {pct > 0 && (
        <Slice name={`gauge/fill-${color}`} style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${Math.max(pct * 100, 8)}%` }} />
      )}
    </Slice>
  );
}

export function Card({ children, style, skin = 'cream' }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; skin?: 'cream' | 'white' | 'selected' }) {
  return <Slice name={`panel/card-${skin}`} style={[k.card, style]}>{children}</Slice>;
}

// 写真や猫を置くくぼみ
export function Well({ children, style }: { children?: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <Slice name="panel/photo-well" style={[{ alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }, style]}>{children}</Slice>;
}

// ポラロイド枠（写真領域は元画像の 上下左右 24/24/24/84px）
export function Polaroid({ width, children, style }: { width: number; children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const h = width * (420 / 360);
  const m = width * (24 / 360);
  return (
    <View style={[{ width, height: h }, style]}>
      <Pic name="panel/polaroid" width={width} style={StyleSheet.absoluteFill} />
      <Well style={{ position: 'absolute', left: m * 1.3, right: m * 1.3, top: m * 1.3, bottom: width * (84 / 360) }}>{children}</Well>
    </View>
  );
}

// 設定のスイッチ
export function Toggle({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <Pressable
      onPress={() => {
        playSfx('sfx_tap');
        hapticTap();
        onChange(!value);
      }}
      accessibilityRole="switch" accessibilityLabel={tt(label)} accessibilityState={{ checked: value }}>
      <Pic name={value ? 'button/toggle-on' : 'button/toggle-off'} height={36} />
    </Pressable>
  );
}

export type TabKey = 'home' | 'mansion' | 'deai' | 'zukan' | 'shop' | 'world';
// 世界（旅猫・世界ミッション・世界の猫）は、サーバーが整うまで出さない。サンプル表示のまま審査に出すと、未完成の機能とみなされる
export const WORLD_ON = false;
const TABS: { key: TabKey; label: string }[] = [
  { key: 'home', label: 'ホーム' }, { key: 'mansion', label: 'マンション' }, { key: 'deai', label: '出会い' }, { key: 'zukan', label: 'コレクション' }, { key: 'shop', label: 'ショップ' }, { key: 'world', label: '世界' },
].filter((t) => WORLD_ON || t.key !== 'world') as { key: TabKey; label: string }[];
export const NAV_KEYS: TabKey[] = TABS.map((t) => t.key);

// ナビバーは画面下に重ねて置く。各画面はこの高さぶんだけ下に余白を取る
export const TabPadCtx = React.createContext(0);
export const useTabPad = () => React.useContext(TabPadCtx);

export function TabBar({ tab, onChange, bottomInset }: { tab: TabKey; onChange: (t: TabKey) => void; bottomInset: number }) {
  const { state, availableDays } = useGame();
  // 今日か、まだ受け取れるきのうに、候補がいて無料のお迎えがまだなら「出会い」に赤い点
  // 掃除が必要な部屋の数（ホームのボタンにバッジ）
  const cleanRooms = roomsNeedingClean(state.mess, homeRoomsOf(state).length);
  const waiting = availableDays.some((k) => !!state.days[k]?.candidates.length && !state.days[k].freePick);
  const narrow = useWindowDimensions().width < 390;
  const off = useChromeHidden() && tab === 'home'; // ホームでしまっている間は、ナビも下へ出す
  const tuck = useTuck(off);
  // 独立したボタンが画面下に浮かぶ。選択中は光を敷いて、少し大きく上に出す
  return (
    <Animated.View pointerEvents={off ? 'none' : 'box-none'} style={[k.tabbar, { paddingBottom: Math.max(bottomInset, 8), transform: [{ translateY: tuck.interpolate({ inputRange: [0, 1], outputRange: [0, 200] }) }] }]}>
      {TABS.map((t) => {
        const on = t.key === tab;
        return (
          <Pressable key={t.key} style={k.tab} accessibilityLabel={tt(t.label)} accessibilityState={{ selected: on }} onPress={() => {
              if (!on) playSfx('sfx_tap');
              onChange(t.key);
            }}>
            <View style={[k.navBox, on && k.navBoxOn]}>
              {on && <Pic name="navbtn/glow" width={NAV_SIZE * 1.3} style={k.navGlow} />}
              {/* ボタンの地は全部同じ形。マンションとショップ専用の地は無いので、ホームのものを使う */}
              <Pic name={`navbtn/${t.key === 'mansion' || t.key === 'shop' ? 'home' : t.key}-${on ? 'on' : 'off'}`} width={NAV_SIZE} />
              <Pic name={`icon/nav-${t.key}`} height={26} style={k.navIcon} />
              {t.key === 'deai' && waiting && <Pic name="button/bell-badge" height={16} style={k.navDot} />}
              {t.key === 'home' && cleanRooms > 0 && (
                <View style={k.navCount} accessible accessibilityLabel={tt(`掃除が必要な部屋 ${cleanRooms}`)}>
                  <Pic name="button/bell-badge" height={20} />
                  <T w="x" size={11} color={C.card} style={k.navCountText}>{String(cleanRooms)}</T>
                </View>
              )}
            </View>
            {/* 選んでいるタブは、ボタンが光って浮くことで見せる。文字はどれも同じ濃い色（オレンジの床の上でも読めるように） */}
            {/* 幅の狭い端末（iPhone SE など）では、「コレクション」が切れないように一回り小さくする */}
            <T w="x" size={narrow ? 11 : 12} color={C.ink} numberOfLines={1} style={k.navLabel}>{t.label}</T>
          </Pressable>
        );
      })}
    </Animated.View>
  );
}

const NAV_SIZE = 58;

const k = StyleSheet.create({
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18 },
  btnBadge: { marginLeft: 8, height: 20, minWidth: 40, paddingHorizontal: 8, alignItems: 'center', justifyContent: 'center' },
  // 左右の端（9スライスの 26pt）には花の飾りがあるので、中身はその内側に置く
  pill: { height: 44, flexDirection: 'row', alignItems: 'center', paddingLeft: 14, paddingRight: 20 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingTop: 6, paddingBottom: 6 },
  currency: { height: 40, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 22 },
  gain: { position: 'absolute', right: 10, top: -4 },
  badge: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 },
  card: { padding: 14 },
  tabbar: { flexDirection: 'row', paddingTop: 10, paddingHorizontal: 10 },
  tab: { flex: 1, alignItems: 'center' },
  navBox: { width: NAV_SIZE, height: NAV_SIZE, alignItems: 'center', justifyContent: 'center' },
  navBoxOn: { transform: [{ translateY: -4 }, { scale: 1.08 }] },
  navGlow: { position: 'absolute', left: -NAV_SIZE * 0.15, top: -NAV_SIZE * 0.15 },
  navIcon: { position: 'absolute' },
  navDot: { position: 'absolute', right: 2, top: 2 },
  navCount: { position: 'absolute', right: 0, top: 0, width: 20, height: 20, alignItems: 'center', justifyContent: 'center' },
  navCountText: { position: 'absolute', lineHeight: 14, textAlign: 'center' },
  navLabel: { marginTop: 1 },
  gearFallback: { height: 36, minWidth: 52, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  bellBadge: { position: 'absolute', right: 2, top: 2 },
});

// 部屋の掃除の目印（マンションの窓に重ねる）：お出かけ中なら札、汚れが溜まっていれば赤い点。何もなければ出さない
export function MessMark({ room, size = 20 }: { room: number; size?: number }) {
  const { state } = useGame();
  if (isAway(state.mess, room)) return <AwaySign width={size * 3.2} />;
  return needsClean(state.mess, room) ? <Image source={BADGE_CLEAN} style={{ width: size, height: size }} /> : null;
}
