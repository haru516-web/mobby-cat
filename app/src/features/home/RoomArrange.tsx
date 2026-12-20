import { useEffect, useRef, useState } from 'react';
import { PanResponder, Platform, StyleSheet, View, useWindowDimensions, type ViewStyle } from 'react-native';
import { buildingCountOf, homeRoomsOf, useGame } from '../../core/game';
import { BUILDING_ROOMS, ROOM_SIZE, roomName } from '../../core/rooms';
import { C, CAT_BY_ID, CatImage, T } from '../../ui/base';
import { hapticTap } from '../../services/haptics';
import { ImgButton, Tap } from '../../ui/kit';
import { Popup } from '../../ui/Popup';
import { Pic } from '../../ui/Slice';
import { tt } from '../../i18n';

// 部屋割り：猫を指で引っぱって、ほかの場所で離すと入れ替わる（あいた場所なら移る）。「確定」を押すまでは、この画面の下書きだけを変える
// 画面をスクロールさせると指の操作とぶつかるので、1棟（6部屋）と「部屋なし」の置き場を、1画面に収める。
// 場所は全部こちらで決めて置くので、指の下がどこかは計算だけで分かる
const TRAY_COLS = 6;
const TABS_H = 34;
const LABEL_H = 28;
const PAGE_W = 58; // 前へ・次への押せる幅
const PAD = 5;
const GAP = 8;

type Where = { kind: 'room'; room: number; slot: number } | { kind: 'tray'; slot: number } | { kind: 'tab'; step: 1 | -1 } | { kind: 'page'; step: 1 | -1 } | { kind: 'out' };
type Box = { x: number; y: number; w: number; h: number; to: Where };
type Drag = { uid: string; from: Where; x: number; y: number; over: Where | null };

export default function RoomArrange({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { width: winW } = useWindowDimensions();
  const inner = Math.min(winW - 24, 420) - 28;
  const [session, setSession] = useState(0); // 閉じるたびに作り直して、確定していない下書きを捨てる
  const close = () => { setSession((n) => n + 1); onClose(); };
  return (
    <Popup visible={visible} onClose={close} maxWidth={420} heightRatio={0.9}>
      <View style={{ flex: 1, padding: 14, gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <T w="x" size={18} style={{ flex: 1 }}>部屋割り</T>
          <Tap onPress={close} accessibilityLabel={tt('閉じる')}>
            <Pic name="button/close-round" height={40} />
          </Tap>
        </View>
        <Board key={session} width={inner} onDone={close} />
      </View>
    </Popup>
  );
}

function Board({ width, onDone }: { width: number; onDone: () => void }) {
  const { state, placeHomeCat } = useGame();
  const { height: winH } = useWindowDimensions();
  const saved = homeRoomsOf(state);
  const [draft, setDraft] = useState<(string | null)[][] | null>(null); // null は、まだ何も動かしていない
  const rooms = draft ?? saved;
  const changed = !!draft && draft.some((r, i) => r.some((uid, k) => uid !== saved[i]?.[k]));
  const buildings = buildingCountOf(state);
  const [building, setBuilding] = useState(0);
  const [trayPage, setTrayPage] = useState(0);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [note, setNote] = useState('猫を引っぱって入れ替えたら、「確定」を押してください');

  const roomW = Math.floor((width - GAP) / 2);
  const cell = Math.floor((roomW - PAD * 2) / 4);
  const roomH = LABEL_H + cell * 2 + PAD;
  const top = TABS_H; // 棟の名前（1号棟…）。棟が1つでも見出しとして出す
  const trayTop = top + (roomH + GAP) * 3 + 4;
  const trayCell = Math.floor((width - PAD * 2) / TRAY_COLS);
  // 部屋なしの置き場は、画面の高さに余裕があるだけ段を増やす（2〜4段）
  const trayRows = Math.max(2, Math.min(4, Math.floor((winH * 0.9 - 176 - trayTop - LABEL_H - PAD) / trayCell)));
  const height = trayTop + LABEL_H + trayCell * trayRows + PAD;

  // 部屋は、建物と同じく下の階から 101・102
  const roomAt = (i: number) => ({ x: (i % 2) * (roomW + GAP), y: top + (2 - Math.floor(i / 2)) * (roomH + GAP) });
  const cellAt = (i: number, slot: number) => ({ x: roomAt(i).x + PAD + (slot % 4) * cell, y: roomAt(i).y + LABEL_H + Math.floor(slot / 4) * cell });
  const trayAt = (slot: number) => ({ x: PAD + (slot % TRAY_COLS) * trayCell, y: trayTop + LABEL_H + Math.floor(slot / TRAY_COLS) * trayCell });

  const placed = new Set(rooms.flat().filter(Boolean));
  const homeless = Object.keys(state.pets).filter((uid) => !placed.has(uid) && CAT_BY_ID[state.pets[uid].catId]);
  const perPage = TRAY_COLS * trayRows;
  const pages = Math.max(1, Math.ceil((homeless.length + 1) / perPage)); // 1マスは、いつも置き場所としてあけておく
  const page = Math.min(trayPage, pages - 1);
  const first = building * BUILDING_ROOMS;
  // 棟の切り替え：左右に、前の棟・次の棟の名前を出す（端の棟では、無い側を出さない）
  const TAB_W = 88;
  const tabX = (step: 1 | -1) => (step === 1 ? width - PAD - TAB_W : PAD);
  const tabSteps = ([-1, 1] as const).filter((step) => building + step >= 0 && building + step < buildings);

  const pageX = (step: 1 | -1) => width - PAD - (step === 1 ? PAGE_W : PAGE_W * 2 + 44);
  const boxes: Box[] = [
    // 「部屋なし」の見出しの帯。置き場のマスが猫で埋まっていても、ここで離せば部屋から出せる
    { x: 0, y: trayTop - 4, w: pages > 1 ? pageX(-1) - 4 : width, h: LABEL_H + 4, to: { kind: 'out' } },
    ...tabSteps.map((step): Box => ({ x: tabX(step), y: 0, w: TAB_W, h: TABS_H, to: { kind: 'tab', step } })),
    ...Array.from({ length: BUILDING_ROOMS }, (_, n) => n).flatMap((n) => Array.from({ length: ROOM_SIZE }, (_, slot): Box => ({ ...cellAt(n, slot), w: cell, h: cell, to: { kind: 'room', room: first + n, slot } }))),
    ...Array.from({ length: perPage }, (_, slot): Box => ({ ...trayAt(slot), w: trayCell, h: trayCell, to: { kind: 'tray', slot: page * perPage + slot } })),
    ...(pages > 1 ? ([-1, 1] as const).map((step): Box => ({ x: pageX(step), y: trayTop - 4, w: PAGE_W, h: LABEL_H + 4, to: { kind: 'page', step } })) : []),
  ];
  const uidOf = (w: Where) => (w.kind === 'room' ? rooms[w.room]?.[w.slot] ?? null : w.kind === 'tray' ? homeless[w.slot] ?? null : null);
  const hit = (x: number, y: number) => boxes.find((b) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h)?.to ?? null;
  const nameOf = (uid: string) => state.pets[uid]?.name || CAT_BY_ID[state.pets[uid].catId].name;
  const placeName = (w: Where) => (w.kind === 'room' ? `${roomName(w.room)}号室` : '部屋なし');

  const drop = (d: Drag) => {
    const to = d.over;
    if (!to || to.kind === 'tab' || to.kind === 'page') return;
    if (to.kind === 'out' && d.from.kind !== 'room') return;
    const other = uidOf(to);
    if (other === d.uid || (to.kind === 'tray' && d.from.kind === 'tray')) return;
    const next = rooms.map((r) => [...r]);
    if (d.from.kind === 'room') next[d.from.room][d.from.slot] = other; // 相手がいれば、元の場所へ入れ替わる
    if (to.kind === 'room') next[to.room][to.slot] = d.uid; // 部屋なしへ運んだときは、元の場所に相手（いなければ空き）が入るだけ
    setDraft(next);
    hapticTap();
    setNote(to.kind === 'out' ? `${nameOf(d.uid)}を部屋から出しました` : other ? `${nameOf(d.uid)}と${nameOf(other)}を入れ替えました` : `${nameOf(d.uid)}を${placeName(to)}へ移しました`);
  };

  // 下書きを反映する：先に猫を置き（同じ子がいた場所とは入れ替わる）、そのあと空きにする場所を空ける
  const commit = () => {
    rooms.forEach((r, i) => r.forEach((uid, k) => { if (uid) placeHomeCat(i, k, uid); }));
    rooms.forEach((r, i) => r.forEach((uid, k) => { if (!uid) placeHomeCat(i, k, null); }));
    hapticTap();
    onDone();
  };

  // 指の操作は、板ぜんたいで受ける。最新の値は live から読む（PanResponder は1回だけ作る）
  const live = useRef({ hit, uidOf, drop, nameOf, placeName, pages, buildings });
  useEffect(() => { live.current = { hit, uidOf, drop, nameOf, placeName, pages, buildings }; });
  /* eslint-disable react-hooks/refs -- ref を読むのは指の操作のときだけ（描画中には読まない） */
  const [pan] = useState(() => {
    const origin = { x: 0, y: 0 };
    let cur: Drag | null = null;
    let over = ''; // 同じ場所の上にいる間は、タブの切り替えをくり返さない
    const set = (d: Drag | null) => { cur = d; setDrag(d); };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        // 板の中の子は指を受けないので、locationX は板の中の位置。あとから測ると、速い操作を取りこぼすので、その場で決める
        const { pageX, pageY, locationX, locationY } = e.nativeEvent;
        origin.x = pageX - locationX;
        origin.y = pageY - locationY;
        const at = live.current.hit(locationX, locationY);
        if (at?.kind === 'tab') setBuilding((b) => Math.max(0, Math.min(live.current.buildings - 1, b + at.step)));
        if (at?.kind === 'page') setTrayPage((p) => (p + at.step + live.current.pages) % live.current.pages);
        const uid = at && live.current.uidOf(at);
        if (!at || !uid) return;
        hapticTap();
        setNote(`${live.current.nameOf(uid)}（${live.current.placeName(at)}）`);
        set({ uid, from: at, x: locationX, y: locationY, over: at });
      },
      onPanResponderMove: (e) => {
        if (!cur) return;
        const x = e.nativeEvent.pageX - origin.x;
        const y = e.nativeEvent.pageY - origin.y;
        const at = live.current.hit(x, y);
        // 引っぱったまま棟のタブに重ねると、その棟が開く（ほかの棟へ移せる）
        const key = JSON.stringify(at);
        if (key !== over) {
          over = key;
          if (at?.kind === 'tab') setBuilding((b) => Math.max(0, Math.min(live.current.buildings - 1, b + at.step)));
          if (at?.kind === 'page') setTrayPage((p) => (p + at.step + live.current.pages) % live.current.pages);
        }
        set({ ...cur, x, y, over: at });
      },
      onPanResponderRelease: () => { if (cur) live.current.drop(cur); set(null); },
      onPanResponderTerminate: () => set(null),
    });
  });
  /* eslint-enable react-hooks/refs */

  const isOver = (w: Where) => !!drag?.over && JSON.stringify(drag.over) === JSON.stringify(w);
  const tile = (uid: string | null, at: { x: number; y: number }, size: number, w: Where, key: string) => (
    <View key={key} style={[s.cell, { left: at.x + 1, top: at.y + 1, width: size - 2, height: size - 2 }, isOver(w) && s.over]}>
      {!!uid && <View style={{ opacity: drag?.uid === uid ? 0.25 : 1 }}><CatImage id={state.pets[uid].catId} size={size - 4} /></View>}
    </View>
  );
  const ghost = Math.max(64, cell * 1.6);

  return (
    <View style={{ gap: 6 }}>
      <View collapsable={false} style={[{ width, height }, Platform.OS === 'web' && ({ userSelect: 'none', touchAction: 'none', cursor: 'grab' } as unknown as ViewStyle)]} {...pan.panHandlers}>
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <T w="x" size={14} style={{ position: 'absolute', left: 0, width, top: 5, textAlign: 'center' }}>{building + 1}号棟</T>
          {tabSteps.map((step) => (
            <View key={step} style={[s.tab, { left: tabX(step), width: TAB_W }, isOver({ kind: 'tab', step }) && s.over]}>
              <T w="x" size={11} color={C.accent}>{step === 1 ? `${building + 2}号棟 ▶` : `◀ ${building}号棟`}</T>
            </View>
          ))}
          {Array.from({ length: BUILDING_ROOMS }, (_, n) => (
            <View key={n} style={[s.room, { left: roomAt(n).x, top: roomAt(n).y, width: roomW, height: roomH }]}>
              <T w="x" size={11} color={C.sub} style={s.label}>{roomName(first + n)}号室</T>
            </View>
          ))}
          {Array.from({ length: BUILDING_ROOMS }, (_, n) => Array.from({ length: ROOM_SIZE }, (_, slot) => tile(rooms[first + n]?.[slot] ?? null, cellAt(n, slot), cell, { kind: 'room', room: first + n, slot }, `${n}-${slot}`)))}
          <View style={[s.room, { left: 0, top: trayTop - 4, width, height: LABEL_H + trayCell * trayRows + PAD + 4 }]} />
          {drag?.from.kind === 'room' && <View style={[s.out, { left: PAD, top: trayTop - 1, width: (pages > 1 ? pageX(-1) - 8 : width - PAD) - PAD }, isOver({ kind: 'out' }) && s.over]} />}
          <T w="x" size={11} color={drag?.from.kind === 'room' ? C.accent : C.sub} style={{ position: 'absolute', left: PAD + 8, top: trayTop + 4 }}>{drag?.from.kind === 'room' ? 'ここで離すと部屋から出す' : `部屋なし（${homeless.length}匹）`}</T>
          {pages > 1 && ([-1, 1] as const).map((step) => (
            <View key={step} style={[s.pageButton, { left: pageX(step), top: trayTop - 1 }, isOver({ kind: 'page', step }) && s.over]}>
              <T w="x" size={11} color={C.accent}>{step === 1 ? '次へ ▶' : '◀ 前へ'}</T>
            </View>
          ))}
          {pages > 1 && <T w="x" size={11} color={C.sub} style={{ position: 'absolute', left: pageX(-1) + PAGE_W, width: 44, top: trayTop + 4, textAlign: 'center' }}>{page + 1}/{pages}</T>}
          {Array.from({ length: perPage }, (_, i) => tile(homeless[page * perPage + i] ?? null, trayAt(i), trayCell, { kind: 'tray', slot: page * perPage + i }, `tray-${i}`))}
          {drag && state.pets[drag.uid] && (
            <View style={{ position: 'absolute', left: drag.x - ghost / 2, top: drag.y - ghost * 0.8 }}>
              <CatImage id={state.pets[drag.uid].catId} size={ghost} />
            </View>
          )}
        </View>
      </View>
      <T w="b" size={12} color={C.sub} style={{ textAlign: 'center' }} numberOfLines={2}>{note}</T>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <ImgButton skin="ghost-outline" label="元に戻す" height={44} fontSize={13} disabled={!changed} onPress={() => setDraft(null)} style={{ flex: 1 }} />
        <ImgButton label="確定" height={44} fontSize={14} disabled={!changed} onPress={commit} style={{ flex: 1.6 }} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  tab: { position: 'absolute', top: 2, height: TABS_H - 8, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff', borderWidth: 1, borderColor: C.accent },
  room: { position: 'absolute', borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.75)', borderWidth: 1, borderColor: 'rgba(0,0,0,0.1)' },
  label: { position: 'absolute', left: 8, top: 2 },
  pageButton: { position: 'absolute', width: PAGE_W, height: LABEL_H - 3, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff', borderWidth: 1, borderColor: C.accent },
  out: { position: 'absolute', height: LABEL_H - 3, borderRadius: 12, borderWidth: 1, borderStyle: 'dashed', borderColor: C.accent },
  cell: { position: 'absolute', borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(214,170,120,0.18)' },
  over: { borderWidth: 2, borderColor: C.accent, backgroundColor: 'rgba(255,138,31,0.3)' },
});
