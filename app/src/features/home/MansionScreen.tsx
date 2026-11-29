import { ComponentRef, useMemo, useRef } from 'react';
import { Image, NativeScrollEvent, NativeSyntheticEvent, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { homeRoomsOf, roomCatsOf, useGame } from '../../core/game';
import { useRoomBgs } from '../../core/homeBg';
import { BUILDING_ROOMS, buildingsOf, catsToOpen, roomCountOf, roomName } from '../../core/rooms';
import { CATS } from '../../data/catalog';
import { MANSION as M, WINDOW_BGS } from '../../data/mansionArt';
import { ScreenProps } from '../../navigation';
import { C, CatImage, T } from '../../ui/base';
import { Tap, useTabPad } from '../../ui/kit';
import { Slice } from '../../ui/Slice';

// 下のボタン「マンション」で開く、部屋をえらぶ「にゃこマンション」。下の階から 101・102、201・202… と並び、部屋が増えると建物が上に伸びる。
// 1棟は BUILDING_ROOMS 部屋までで、その先は隣の棟になる。横にスワイプして棟を移る。
// 窓を押すと、その部屋がホームのタブに表示される。
// 建物は画像部品（data/mansionArt.ts）を、上から屋根・階・土台の順に積んで組み立てる

const WINDOW_CATS = 3; // 窓の中に見せる猫の数
const TOP = 8; // 屋根の上の余白
const GARDEN = 56; // いちばん下まで見たときに、建物の下（下のボタンより上）に見せる庭の高さ
const SOIL_MORE = 300; // 庭の下に足りないぶんの土（部品の座標）
const GAP = 4; // 棟と棟の間
const MAX_ROOMS = roomCountOf(CATS.length); // 全部の猫を迎えたときの部屋の数

export default function MansionScreen({ go, width: screenW }: ScreenProps) {
  const { state, setHomeRoom } = useGame();
  const rooms = useMemo(() => homeRoomsOf(state), [state.owned, state.homeSlots, state.moreRooms]); // eslint-disable-line react-hooks/exhaustive-deps
  const current = Math.min(state.homeRoom, rooms.length - 1); // ホームに表示中の部屋
  const cats = roomCatsOf(state).length;
  const bgOf = useRoomBgs();
  const pad = useTabPad(); // 下のボタンに隠れる高さ
  const insets = useSafeAreaInsets();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null); // 上下
  const pager = useRef<ComponentRef<typeof ScrollView>>(null); // 左右
  const shown = useRef(false); // このタブを開いたときに一度だけ、表示中の部屋まで動かす
  const paged = useRef(false); // 同じく一度だけ、表示中の部屋の棟まで動かす
  const viewH = useRef(0);
  const scrollY = useRef(0);
  const home = Math.floor(current / BUILDING_ROOMS); // 表示中の部屋がある棟
  const page = useRef(home); // いま正面にある棟

  const width = Math.min(screenW - 52, 420); // 建物の幅。両わきに、隣の棟が少し見える余白を残す
  const side = (screenW - width) / 2;
  const pitch = width + GAP; // 隣の棟までの距離
  const k = width / M.width; // 部品の座標を画面の大きさにする倍率
  const floorH = M.floor.h * k;
  const buildings = buildingsOf(rooms.length, MAX_ROOMS);
  const baseAreaH = Math.max(M.base.h * k, M.base.contact * k + GARDEN + pad); // 土台と、その下の庭の高さ
  const heightOf = (floors: number) => M.roof.eave * k + floors * floorH + baseAreaH;
  const maxFloors = Math.max(...buildings.map((b) => b.floors));
  const rowH = heightOf(maxFloors); // 棟は下をそろえて並べる
  const showCurrent = () => {
    if (shown.current || !viewH.current) return;
    shown.current = true;
    const top = TOP + M.roof.eave * k + (maxFloors - 1 - Math.floor((current % BUILDING_ROOMS) / 2)) * floorH;
    // 屋根まで見える位置（いちばん上）で部屋が下のボタンに隠れないなら、そのまま。隠れるときは、部屋を中ほどに出す
    const y = top + floorH <= viewH.current - pad ? 0 : Math.max(0, top - (viewH.current - floorH) / 2);
    scrollY.current = y;
    scroll.current?.scrollTo({ y, animated: false });
  };
  // 低い棟に移ったとき、空ばかりが見えないように、その棟の屋根の高さまで下げる
  const onPage = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = Math.max(0, Math.min(buildings.length - 1, Math.round(e.nativeEvent.contentOffset.x / pitch)));
    if (next === page.current) return;
    page.current = next;
    const y = Math.min(rowH - heightOf(buildings[next].floors), TOP + rowH - viewH.current);
    if (y > scrollY.current) scroll.current?.scrollTo({ y, animated: true });
  };

  // 部品の座標で置く場所を指定する
  const at = (x: number, y: number, w: number, h: number) => ({ position: 'absolute' as const, left: x * k, top: y * k, width: w * k, height: h * k });

  const plate = (i: number, right: React.ReactNode, count?: number) => (
    <Slice name="panel/pill-info" style={[at(0, M.room.plateY - M.room.y, M.room.w, M.room.plateH), s.plate]}>
      <T w="x" size={13}>{roomName(i)}</T>
      {count !== undefined && <T w="b" size={11} color={C.sub} style={{ marginLeft: 6 }}>{count}匹</T>}
      <View style={{ flex: 1 }} />
      {right}
    </Slice>
  );

  const room = (i: number, start: number) => {
    const slot = at(M.room.x[i % 2], M.room.y, M.room.w, M.room.h);
    if (i >= rooms.length) {
      // 鍵の窓は、次に開く部屋と、まだ先の棟の最初の部屋。ほかは、階の壁をそのまま見せる
      if (i >= MAX_ROOMS || (i !== rooms.length && i !== start)) return null;
      const left = catsToOpen(i, cats);
      return (
        <View key={i} style={slot} accessible accessibilityLabel={`${roomName(i)}号室。あと${left}匹で開きます`}>
          <Image source={M.locked} resizeMode="stretch" style={at(0, 0, M.room.w, M.room.windowH)} />
          {plate(i, <T w="x" size={12} color={C.accent}>あと{left}匹</T>)}
        </View>
      );
    }
    const members = rooms[i].filter((id): id is string => !!id);
    const here = i === current;
    const inset = M.frame.inset;
    const catSize = Math.min(M.room.windowH * 0.55, (M.room.w - inset * 2) / WINDOW_CATS) * k; // 3匹が窓に収まる大きさ
    return (
      <Tap key={i} style={slot} onPress={() => { setHomeRoom(i); go('home'); }} accessibilityLabel={`${roomName(i)}号室。${members.length}匹${here ? '。表示中' : ''}`}>
        <Image source={WINDOW_BGS[bgOf(i).id]} resizeMode="cover" style={[at(inset, inset, M.room.w - inset * 2, M.room.windowH - inset * 2), { borderRadius: 18 * k }]} />
        <View style={[at(inset, 0, M.room.w - inset * 2, M.room.windowH - inset - 6), s.members]}>
          {members.slice(0, WINDOW_CATS).map((id) => <CatImage key={id} id={id} size={catSize} />)}
        </View>
        <Image source={M.frame.src} resizeMode="stretch" style={at(0, 0, M.room.w, M.room.windowH)} />
        {plate(i, here && (
          <View style={{ width: 200 * k, height: 60 * k, alignItems: 'center', justifyContent: 'center' }}>
            {/* 画像は大きさを指定しないと、元の寸法で描かれる */}
            <Image source={M.badge} resizeMode="stretch" style={at(0, 0, 200, 60)} />
            <T w="x" size={10} color="#fff">表示中</T>
          </View>
        ), members.length)}
        {here && (
          <View style={[at(M.current.x, M.current.y - M.room.y, M.current.w, M.current.h), { pointerEvents: 'none' }]}>
            {/* 画像の枠は細くて見分けにくいので、線を足している。太い枠の画像が届いたら、線は外す */}
            <View style={[s.here, { left: 6 * k, top: 6 * k, right: 6 * k, bottom: 6 * k, borderRadius: 26 * k }]} />
            <Image source={M.current.src} resizeMode="stretch" style={at(0, 0, M.current.w, M.current.h)} />
          </View>
        )}
      </Tap>
    );
  };

  // 庭の左右の位置と、土台に対する高さ（土の始まりを、土台の接地線にそろえる）
  const groundX = (M.width - M.ground.w) / 2;
  const groundY = M.base.contact - M.ground.soil;
  const garden = (x: number, flip?: boolean) => (
    <Image source={M.garden.src} resizeMode="stretch" style={[at(x, groundY, M.garden.w, M.garden.h), flip && s.flip]} />
  );
  // 1棟ぶんの庭。隣との境目で切り、1棟おきに左右を反転すると、土が継ぎ目なくつながる
  const ground = (b: number) => {
    const x = side + b * pitch; // この棟の左端
    const left = b === 0 ? 0 : x - GAP / 2;
    const right = b === buildings.length - 1 ? x + width + side : x + width + GAP / 2 + 1; // 間に線が出ないよう、1px だけ重ねる
    return (
      <View key={`ground-${b}`} style={[s.ground, { left, width: right - left, height: baseAreaH }]}>
        <View style={[{ position: 'absolute', left: x - left, top: 0, width, height: baseAreaH }, b % 2 === 1 && s.flip]}>
          <Image source={M.ground.src} resizeMode="stretch" style={at(groundX, groundY, M.ground.w, M.ground.h)} />
          {/* 画面の下まで足りないときは、庭の下の土を折り返して続ける（継ぎ目が出ない）。その先は土の色 */}
          <View style={[at(groundX, groundY + M.ground.h - 1, M.ground.w, SOIL_MORE), { overflow: 'hidden' }]}>
            <Image source={M.ground.src} resizeMode="stretch" style={[at(0, 0, M.ground.w, M.ground.h), { transform: [{ scaleY: -1 }] }]} />
          </View>
          <View style={[at(groundX, groundY + M.ground.h + SOIL_MORE - 2, M.ground.w, M.ground.h), { backgroundColor: M.ground.fill }]} />
        </View>
      </View>
    );
  };

  // 1棟ぶん。上から屋根・階・土台
  const building = ({ start, floors }: { start: number; floors: number }, b: number) => (
    <View key={start} style={{ width, marginLeft: b ? GAP : 0 }}>
      {/* 屋根。下の透明な部分は、いちばん上の階に重ねる */}
      <View style={{ width, height: M.roof.eave * k, zIndex: 1, pointerEvents: 'none' }}>
        <Image source={M.roof.src} resizeMode="stretch" style={at(0, 0, M.width, M.roof.h)} />
      </View>
      {/* 上の階から順に積む */}
      {Array.from({ length: floors }, (_, n) => floors - 1 - n).map((floor) => (
        <View key={floor} style={{ width, height: floorH }}>
          {/* 階どうしのすき間に線が出ないよう、1px だけ重ねる */}
          <Image source={M.floor.src} resizeMode="stretch" style={{ position: 'absolute', left: 0, top: 0, width, height: floorH + 1 }} />
          {room(start + floor * 2, start)}
          {room(start + floor * 2 + 1, start)}
        </View>
      ))}
      {/* 土台。灯籠と植え込みは土台の手前に重ねる。棟の間には、境目に1つ置く */}
      <View style={{ width, height: baseAreaH }}>
        <Image source={M.base.src} resizeMode="stretch" style={at(0, 0, M.width, M.base.h)} />
        {garden(b === 0 ? groundX : -GAP / 2 / k - M.garden.post)}
        {b === buildings.length - 1 && garden(M.width - groundX - M.garden.w, true)}
      </View>
    </View>
  );

  return (
    <View style={s.screen}>
      <Image source={M.sky} resizeMode="cover" style={[StyleSheet.absoluteFill, s.sky]} />
      <View style={{ paddingTop: insets.top + 8, alignItems: 'center' }}>
        <Slice name="panel/card-cream" style={[s.header, { width }]}>
          <T w="x" size={18} style={s.title}>にゃこマンション</T>
          {/* 見出しが中央からずれないよう、部屋の数は右端に重ねて置く */}
          <T w="x" size={14} color={C.sub} style={s.count}>{rooms.length}部屋</T>
        </Slice>
      </View>
      <ScrollView
        ref={scroll}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={s.content}
        onLayout={(e) => { viewH.current = e.nativeEvent.layout.height; showCurrent(); }}
        onContentSizeChange={showCurrent}
        onScroll={(e) => { scrollY.current = e.nativeEvent.contentOffset.y; }}
        scrollEventThrottle={32}
      >
        <ScrollView
          ref={pager}
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={pitch}
          decelerationRate="fast"
          disableIntervalMomentum
          bounces={false}
          overScrollMode="never"
          style={{ width: screenW, flexGrow: 0 }}
          onContentSizeChange={() => {
            if (paged.current) return;
            paged.current = true;
            pager.current?.scrollTo({ x: home * pitch, animated: false });
          }}
          onScroll={onPage}
          scrollEventThrottle={32}
        >
          {/* 庭は下に長いので、この高さで切る（切らないと、土だけの所までスクロールできてしまう） */}
          <View style={[s.row, { height: rowH, paddingHorizontal: side }]}>
            {/* 庭は全部の棟の後ろに敷いて、横につなげる */}
            {buildings.map((_, b) => ground(b))}
            {buildings.map(building)}
          </View>
        </ScrollView>
      </ScrollView>
      {/* 庭の土は暗いので、下のボタンの名前が読めるように、明るい帯を敷く */}
      <View style={[s.navShade, { height: Math.max(0, pad - 40) }]} />
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, overflow: 'hidden' },
  sky: { width: '100%', height: '100%' },
  header: { flexDirection: 'row', alignItems: 'center', height: 58, paddingHorizontal: 18 },
  title: { flex: 1, textAlign: 'center' },
  count: { position: 'absolute', right: 24 },
  content: { flexGrow: 1, justifyContent: 'flex-end', paddingTop: TOP },
  row: { flexDirection: 'row', alignItems: 'flex-end', overflow: 'hidden' },
  ground: { position: 'absolute', bottom: 0, overflow: 'hidden', pointerEvents: 'none' },
  flip: { transform: [{ scaleX: -1 }] },
  members: { flexDirection: 'row', justifyContent: 'space-evenly', alignItems: 'flex-end' },
  here: { position: 'absolute', borderWidth: 3, borderColor: C.accent },
  navShade: { position: 'absolute', left: 0, right: 0, bottom: 0, borderTopLeftRadius: 18, borderTopRightRadius: 18, backgroundColor: 'rgba(255, 244, 230, 0.78)', pointerEvents: 'none' },
  plate: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16 }, // 左右の端には飾りがある
});
