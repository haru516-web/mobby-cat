import { ComponentRef, useRef } from 'react';
import { Image, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Slots, catsToNextRoom, roomName } from '../../core/rooms';
import { HomeBg } from '../../data/homeBg';
import { C, CatImage, T } from '../../ui/base';
import { Tap } from '../../ui/kit';
import { Overlay } from '../../ui/Overlay';
import { Pic, Slice } from '../../ui/Slice';

// 部屋をえらぶ「にゃこマンション」。下の階から 101・102、201・202… と並び、部屋が増えると建物が上に伸びる。
// 窓を押すと、その部屋がホームに表示される。
// 建物は、専用の画像が届くまでの代わりに、色の面で組み立てている（屋根・1階分・入口に分けて、画像に差し替えられる形）

const WINDOW_CATS = 3; // 窓の中に見せる猫の数
const GAP = 10;
const PLATE_H = 28;

type Props = {
  onClose: () => void;
  rooms: Slots[];
  current: number;
  cats: number; // 迎えた猫の数
  bgOf: (room: number) => HomeBg;
  onSelect: (room: number) => void;
};

export default function Mansion({ visible, ...props }: Props & { visible: boolean }) {
  return (
    <Overlay visible={visible} onRequestClose={props.onClose}>
      <Building {...props} />
    </Overlay>
  );
}

// 画面の中身。開くたびに作り直されるので、開いた位置は毎回、表示中の部屋になる
function Building({ onClose, rooms, current, cats, bgOf, onSelect }: Props) {
  const screen = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const shown = useRef(false); // 開いたときに一度だけ、表示中の部屋まで動かす
  const viewH = useRef(0);

  const width = Math.min(screen.width - 24, 420);
  const cellW = Math.floor((width - GAP * 3) / 2);
  const winH = Math.round(cellW * 0.68);
  const floorH = winH + PLATE_H + GAP * 2;
  const roofH = Math.round(width * 0.2);
  const baseH = Math.round(width * 0.2);
  const floors = Math.ceil((rooms.length + 1) / 2); // 次に開く部屋の分まで
  const showCurrent = () => {
    if (shown.current || !viewH.current) return;
    shown.current = true;
    const top = roofH + (floors - 1 - Math.floor(current / 2)) * floorH;
    scroll.current?.scrollTo({ y: Math.max(0, top - (viewH.current - floorH) / 2), animated: false });
  };

  const room = (i: number) => {
    if (i === rooms.length) {
      const left = catsToNextRoom(cats);
      return (
        <View key={i} style={{ width: cellW }} accessible accessibilityLabel={`${roomName(i)}号室。あと${left}匹で開きます`}>
          <View style={[s.window, s.locked, { height: winH }]}>
            <View style={[s.lattice, { left: '33%', top: 0, bottom: 0, width: 3 }]} />
            <View style={[s.lattice, { left: '66%', top: 0, bottom: 0, width: 3 }]} />
            <View style={[s.lattice, { top: '50%', left: 0, right: 0, height: 3 }]} />
            <Pic name="cat/silhouette-locked" width={winH * 0.62} />
          </View>
          <View style={s.plate}>
            <T w="x" size={13}>{roomName(i)}</T>
            <View style={{ flex: 1 }} />
            <T w="x" size={13} color={C.accent}>あと{left}匹</T>
          </View>
        </View>
      );
    }
    if (i > rooms.length) return <View key={i} style={[s.wall, { width: cellW, height: winH + PLATE_H }]} />;
    const members = rooms[i].filter((id): id is string => !!id);
    const bg = bgOf(i);
    const here = i === current;
    // 背景は、奥の物と床の境目（bg.top）が、窓の下から3分の1あたりに来るように切り抜く
    const imageH = cellW * (1830 / 858);
    const imageTop = Math.max(winH - imageH, Math.min(0, winH * 0.66 - imageH * bg.top));
    const catSize = Math.min(winH * 0.62, cellW / WINDOW_CATS);
    return (
      <Tap key={i} style={{ width: cellW }} onPress={() => onSelect(i)} accessibilityLabel={`${roomName(i)}号室。${members.length}匹${here ? '。表示中' : ''}`}>
        <View style={[s.frame, here && s.here]}>
          <View style={[s.window, { height: winH }]}>
            <Image source={bg.src} resizeMode="stretch" style={{ position: 'absolute', left: 0, top: imageTop, width: cellW, height: imageH }} />
            <View style={s.members}>
              {members.slice(0, WINDOW_CATS).map((id) => <CatImage key={id} id={id} size={catSize} />)}
            </View>
          </View>
          <View style={s.plate}>
            <T w="x" size={13}>{roomName(i)}</T>
            <T w="b" size={12} color={C.sub} style={{ marginLeft: 8 }}>{members.length}匹</T>
            <View style={{ flex: 1 }} />
            {here && (
              <View style={s.badge}>
                <T w="x" size={11} color="#fff">表示中</T>
              </View>
            )}
          </View>
        </View>
      </Tap>
    );
  };

  return (
    <View style={s.sky}>
      <View style={{ paddingTop: insets.top + 8, alignItems: 'center' }}>
        <Slice name="panel/card-cream" style={[s.header, { width }]}>
          <T w="x" size={18} style={{ flex: 1 }}>にゃこマンション</T>
          <T w="x" size={14} color={C.sub} style={{ marginRight: 10 }}>{rooms.length}部屋</T>
          <Tap onPress={onClose} accessibilityLabel="閉じる">
            <Pic name="button/close-round" height={40} />
          </Tap>
        </Slice>
      </View>
      <ScrollView
        ref={scroll}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={s.content}
        onLayout={(e) => { viewH.current = e.nativeEvent.layout.height; showCurrent(); }}
        onContentSizeChange={showCurrent}
      >
        {/* 屋根 */}
        <View style={{ width, height: roofH, justifyContent: 'flex-end', alignItems: 'center' }}>
          <View style={[s.roof, { width: width - roofH, borderLeftWidth: roofH / 2, borderRightWidth: roofH / 2, borderBottomWidth: roofH - 18 }]} />
          <View style={[s.eave, { width }]} />
        </View>
        {/* 上の階から順に描く */}
        {Array.from({ length: floors }, (_, n) => floors - 1 - n).map((floor) => (
          <View key={floor} style={[s.floor, { width: width - 8, height: floorH }]}>
            <View style={s.rooms}>{[room(floor * 2), room(floor * 2 + 1)]}</View>
            <View style={s.beam} />
          </View>
        ))}
        {/* 入口と石段 */}
        <View style={{ width, height: baseH, alignItems: 'center' }}>
          <View style={[s.entrance, { width: width - 8, height: baseH - 24 }]}>
            <View style={[s.door, { width: width * 0.22 }]} />
          </View>
          <View style={[s.stone, { width }]} />
          <View style={[s.step, { width: width * 0.34 }]} />
        </View>
        <View style={[s.ground, { height: 40 + insets.bottom }]} />
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  sky: { flex: 1, backgroundColor: '#C99BC4' },
  header: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, paddingLeft: 18, paddingRight: 12 },
  content: { flexGrow: 1, justifyContent: 'flex-end', alignItems: 'center', paddingTop: 12 },
  roof: { borderBottomColor: '#4A4252', borderLeftColor: 'transparent', borderRightColor: 'transparent' },
  eave: { height: 18, borderRadius: 6, backgroundColor: '#6E3F22' },
  floor: { backgroundColor: '#A8602F', justifyContent: 'center' },
  rooms: { flexDirection: 'row', justifyContent: 'center', gap: GAP - 4 },
  beam: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 6, backgroundColor: '#6E3F22' },
  frame: { borderWidth: 3, borderColor: 'transparent', borderRadius: 12, margin: -3 },
  here: { borderColor: C.accent, backgroundColor: C.accent },
  window: { borderRadius: 8, borderWidth: 3, borderColor: '#5A311A', overflow: 'hidden', backgroundColor: '#F6E7C8' },
  locked: { alignItems: 'center', justifyContent: 'center' },
  lattice: { position: 'absolute', backgroundColor: '#D8B98C' },
  members: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', justifyContent: 'space-evenly', alignItems: 'flex-end' },
  plate: { height: PLATE_H, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, borderRadius: 8, borderWidth: 1, borderColor: '#E5A23B', backgroundColor: C.card },
  badge: { paddingHorizontal: 8, height: 20, borderRadius: 10, backgroundColor: C.accent, justifyContent: 'center' },
  wall: { borderRadius: 8, backgroundColor: '#8E4F27' },
  entrance: { backgroundColor: '#A8602F', alignItems: 'center', justifyContent: 'flex-end' },
  door: { height: '86%', borderTopLeftRadius: 10, borderTopRightRadius: 10, borderWidth: 3, borderColor: '#5A311A', backgroundColor: '#F6D79A' },
  stone: { height: 14, borderRadius: 4, backgroundColor: '#A39A92' },
  step: { height: 10, borderRadius: 4, backgroundColor: '#BDB4AB' },
  ground: { alignSelf: 'stretch', backgroundColor: '#B9806A' },
});
