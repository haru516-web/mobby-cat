import { ComponentRef, useMemo, useRef, useState } from 'react';
import { Image, NativeScrollEvent, NativeSyntheticEvent, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAccount } from '../../core/account';
import { homeRoomsOf, useGame } from '../../core/game';
import { useRoomBgs } from '../../core/homeBg';
import { BUILDING_ROOMS, buildingsOf, roomName } from '../../core/rooms';
import { PRODUCTS } from '../../services/account/products';
import { MANSION as M, windowBgOf } from '../../data/mansionArt';
import { ScreenProps } from '../../navigation';
import { C, CatImage, T } from '../../ui/base';
import { isAway } from '../../core/care';
import { ImgButton, MessMark, Tap, useTabPad } from '../../ui/kit';
import { Slice } from '../../ui/Slice';

// 下のボタン「マンション」で開く、部屋をえらぶ「にゃこマンション」。下の階から 101・102、201・202… と並ぶ。
// 1棟は BUILDING_ROOMS 部屋の3階建てで、いつも全部の階を見せる。住む子がいない部屋は「空室」。横にスワイプして棟を移る。
// 持っている棟の右どなりに、まだ買っていない棟を1つ見せ、そこからショップで1棟ずつ買い足せる（棟の数に上限はない）。
// 縦にはスクロールしない。1棟の全体が下のボタンより上に収まるように、低い画面では建物を縮める。
// 窓を押すと、その部屋がホームのタブに表示される。
// 建物は画像部品（data/mansionArt.ts）を、上から屋根・階・土台の順に積んで組み立てる

const WINDOW_CATS = 3; // 窓の中に見せる猫の数
const FLOORS = BUILDING_ROOMS / 2; // 1棟の階の数
const TOP = 8; // 屋根の上の余白
const GARDEN = 56; // 建物の下（下のボタンより上）に見せる庭の高さ
const GARDEN_MIN = 8; // 画面が低いときは、庭をここまで詰める
const PLATE_FULL = 323; // 名札の文字を元の大きさで出せる建物の幅
const SOIL_MORE = 300; // 庭の下に足りないぶんの土（部品の座標）
const GAP = 4; // 棟と棟の間

export default function MansionScreen({ go, openShop, width: screenW }: ScreenProps) {
  const { state, setHomeRoom } = useGame();
  const { prices } = useAccount();
  const price = prices[PRODUCTS.building.sku] ?? `¥${PRODUCTS.building.priceYen}`;
  const rooms = useMemo(() => homeRoomsOf(state), [state.pets, state.homePets, state.morePets, state.paid?.buildings]); // eslint-disable-line react-hooks/exhaustive-deps
  const current = Math.min(state.homeRoom, rooms.length - 1); // ホームに表示中の部屋
  const bgOf = useRoomBgs();
  const pad = useTabPad(); // 下のボタンに隠れる高さ
  const insets = useSafeAreaInsets();
  const pager = useRef<ComponentRef<typeof ScrollView>>(null); // 左右
  const [viewH, setViewH] = useState(0); // 見出しより下の高さ（測るまでは 0）
  const home = Math.floor(current / BUILDING_ROOMS); // 表示中の部屋がある棟
  const page = useRef(home); // いま正面にある棟

  const maxW = Math.min(screenW - 52, Math.max(420, screenW * 0.62)); // 建物の幅の上限（スマホは420。iPadなど広い画面では、画面に合わせて広げる）。両わきに、隣の棟が少し見える余白を残す
  const tall = M.roof.eave + FLOORS * M.floor.h + M.base.contact; // 屋根の上から地面まで（部品の座標）
  const fitW = ((viewH - TOP - GARDEN_MIN - pad) / tall) * M.width; // 1棟の全体が縦に収まる幅
  const width = viewH ? Math.max(1, Math.min(maxW, fitW)) : maxW;
  const side = (screenW - width) / 2;
  const pitch = width + GAP; // 隣の棟までの距離
  const k = width / M.width; // 部品の座標を画面の大きさにする倍率
  const plateK = Math.min(1, width / PLATE_FULL); // 建物を縮めたときは、名札の中身も縮める
  const floorH = M.floor.h * k;
  const buildings = buildingsOf(rooms.length / BUILDING_ROOMS);
  const gardenH = Math.max(GARDEN_MIN, Math.min(GARDEN, viewH - TOP - pad - tall * k));
  const baseAreaH = Math.max(M.base.h * k, M.base.contact * k + gardenH + pad); // 土台と、その下の庭の高さ
  const heightOf = (floors: number) => M.roof.eave * k + floors * floorH + baseAreaH;
  const rowH = heightOf(FLOORS);
  const onPage = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    page.current = Math.max(0, Math.min(buildings.length - 1, Math.round(e.nativeEvent.contentOffset.x / pitch)));
  };

  // 部品の座標で置く場所を指定する
  const at = (x: number, y: number, w: number, h: number) => ({ position: 'absolute' as const, left: x * k, top: y * k, width: w * k, height: h * k });

  const plate = (i: number, right: React.ReactNode) => (
    <Slice name="panel/pill-info" style={[at(0, M.room.plateY - M.room.y, M.room.w, M.room.plateH), s.plate, { paddingHorizontal: 16 * plateK }]}>
      <T w="x" size={13 * plateK}>{roomName(i)}</T>
      <View style={{ flex: 1 }} />
      {right}
    </Slice>
  );

  const room = (i: number) => {
    const slot = at(M.room.x[i % 2], M.room.y, M.room.w, M.room.h);
    if (i >= rooms.length) {
      // まだ買っていない棟。どの窓を押してもショップが開く
      return (
        <Tap key={i} style={slot} onPress={openShop} accessibilityLabel={`${roomName(i)}号室。棟を買い足すと使えます`}>
          <Image source={M.locked} resizeMode="stretch" style={at(0, 0, M.room.w, M.room.windowH)} />
          {plate(i, <T w="x" size={12 * plateK} color={C.sub}>未開放</T>)}
        </Tap>
      );
    }
    const away = isAway(state.mess, i); // お出かけ中：猫は窓から消える
    const members = away ? [] : rooms[i].flatMap((uid) => (uid && state.pets[uid] ? [state.pets[uid].catId] : []));
    const here = i === current;
    const inset = M.frame.inset;
    const catSize = Math.min(M.room.windowH * 0.55, (M.room.w - inset * 2) / WINDOW_CATS) * k; // 3匹が窓に収まる大きさ
    return (
      <Tap key={i} style={slot} onPress={() => { setHomeRoom(i); go('home'); }} accessibilityLabel={`${roomName(i)}号室。${away ? 'おでかけ中。掃除すると帰ってきます' : members.length ? `${members.length}匹` : '空室'}${here ? '。表示中' : ''}`}>
        <Image source={windowBgOf(bgOf(i))} resizeMode="cover" style={[at(inset, inset, M.room.w - inset * 2, M.room.windowH - inset * 2), { borderRadius: 18 * k }]} />
        <View style={[at(inset, 0, M.room.w - inset * 2, M.room.windowH - inset - 6), s.members]}>
          {members.slice(0, WINDOW_CATS).map((id, n) => <CatImage key={`${n}-${id}`} id={id} size={catSize} />)}
        </View>
        {members.length === 0 && !away && (
          <View style={[at(0, 0, M.room.w, M.room.windowH), s.center]}>
            <Slice name="panel/pill-info" style={[s.sign, { width: 260 * k, height: 96 * k }]}>
              <T w="x" size={14 * plateK} color={C.sub}>空室</T>
            </Slice>
          </View>
        )}
        <Image source={M.frame.src} resizeMode="stretch" style={at(0, 0, M.room.w, M.room.windowH)} />
        <View pointerEvents="none" style={[at(0, 0, M.room.w, M.room.windowH), s.mark]}><MessMark room={i} size={Math.max(16, 26 * k)} /></View>
        {plate(i, here && (
          <View style={{ width: 200 * k, height: 60 * k, alignItems: 'center', justifyContent: 'center' }}>
            {/* 画像は大きさを指定しないと、元の寸法で描かれる */}
            <Image source={M.badge} resizeMode="stretch" style={at(0, 0, 200, 60)} />
            <T w="x" size={10 * plateK} color="#fff">表示中</T>
          </View>
        ))}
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
  const building = ({ start, locked }: { start: number; locked: boolean }, b: number) => (
    <View key={start} style={{ width, marginLeft: b ? GAP : 0 }}>
      {/* 屋根。下の透明な部分は、いちばん上の階に重ねる */}
      <View style={{ width, height: M.roof.eave * k, zIndex: 1, pointerEvents: 'none' }}>
        <Image source={M.roof.src} resizeMode="stretch" style={at(0, 0, M.width, M.roof.h)} />
      </View>
      {/* 上の階から順に積む */}
      {Array.from({ length: FLOORS }, (_, n) => FLOORS - 1 - n).map((floor) => (
        <View key={floor} style={{ width, height: floorH }}>
          {/* 階どうしのすき間に線が出ないよう、1px だけ重ねる */}
          <Image source={M.floor.src} resizeMode="stretch" style={{ position: 'absolute', left: 0, top: 0, width, height: floorH + 1 }} />
          {room(start + floor * 2)}
          {room(start + floor * 2 + 1)}
        </View>
      ))}
      {/* 買い足せる棟には、まん中の階に値段の看板を重ねる */}
      {locked && (
        <View style={[s.offer, { top: M.roof.eave * k + floorH * 0.5, height: floorH * 2, pointerEvents: 'box-none' }]}>
          <Slice name="panel/card-cream" style={[s.offerCard, { width: width * 0.74 }]}>
            <T w="x" size={15 * plateK}>{b + 1}棟目</T>
            <T w="b" size={11 * plateK} color={C.sub} style={s.offerText}>お部屋が{BUILDING_ROOMS}つ増えます</T>
            <ImgButton label={`${price}で増やす`} height={40 * plateK} fontSize={13 * plateK} onPress={openShop} style={s.offerButton} />
          </Slice>
        </View>
      )}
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
        <Slice name="panel/card-cream" style={[s.header, { width: maxW }]}>
          <T w="title" size={18} style={s.title}>にゃこマンション</T>
          {/* 見出しが中央からずれないよう、部屋の数は右端に重ねて置く */}
          <T w="x" size={14} color={C.sub} style={s.count}>{rooms.length}部屋</T>
        </Slice>
      </View>
      <View style={s.content} onLayout={(e) => setViewH(e.nativeEvent.layout.height)}>
        {viewH > 0 && (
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
            // 開いたときは表示中の部屋の棟を、建物の幅が変わったときは正面の棟を、まん中に出す
            onContentSizeChange={() => pager.current?.scrollTo({ x: page.current * pitch, animated: false })}
            onScroll={onPage}
            scrollEventThrottle={32}
          >
            {/* 庭は下に長いので、この高さで切る */}
            <View style={[s.row, { height: rowH, paddingHorizontal: side }]}>
              {/* 庭は全部の棟の後ろに敷いて、横につなげる */}
              {buildings.map((_, b) => ground(b))}
              {buildings.map(building)}
            </View>
          </ScrollView>
        )}
      </View>
      {/* 庭の土は暗いので、下のボタンの名前が読めるように、明るい帯を敷く */}
      <View style={[s.navShade, { height: Math.max(0, pad - 40) }]} />
    </View>
  );
}

const s = StyleSheet.create({
  mark: { alignItems: 'flex-end', justifyContent: 'flex-start', padding: 6 },
  screen: { flex: 1, overflow: 'hidden' },
  sky: { width: '100%', height: '100%' },
  header: { flexDirection: 'row', alignItems: 'center', height: 58, paddingHorizontal: 18 },
  title: { flex: 1, textAlign: 'center' },
  count: { position: 'absolute', right: 24 },
  content: { flex: 1, justifyContent: 'flex-end', overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'flex-end', overflow: 'hidden' },
  ground: { position: 'absolute', bottom: 0, overflow: 'hidden', pointerEvents: 'none' },
  flip: { transform: [{ scaleX: -1 }] },
  members: { flexDirection: 'row', justifyContent: 'space-evenly', alignItems: 'flex-end' },
  here: { position: 'absolute', borderWidth: 3, borderColor: C.accent },
  center: { alignItems: 'center', justifyContent: 'center' },
  sign: { alignItems: 'center', justifyContent: 'center' },
  offer: { position: 'absolute', left: 0, right: 0, alignItems: 'center', justifyContent: 'center', zIndex: 2 },
  offerCard: { alignItems: 'center', paddingVertical: 14, paddingHorizontal: 16, gap: 4 },
  offerText: { textAlign: 'center' },
  offerButton: { alignSelf: 'stretch', marginTop: 4 },
  navShade: { position: 'absolute', left: 0, right: 0, bottom: 0, borderTopLeftRadius: 18, borderTopRightRadius: 18, backgroundColor: 'rgba(255, 244, 230, 0.78)', pointerEvents: 'none' },
  plate: { flexDirection: 'row', alignItems: 'center' }, // 左右の端には飾りがあるので、内側に余白を取る
});
