import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { isAway } from '../../core/care';
import CatRoster from './CatRoster';
import { useGame } from '../../core/game';
import { roomName } from '../../core/rooms';
import { C, CAT_BY_ID, CatImage, T } from '../../ui/base';
import { ImgButton, Tap } from '../../ui/kit';
import { RenamePopup } from '../../ui/NameForm';
import { Popup } from '../../ui/Popup';
import { Slice } from '../../ui/Slice';
import { tt } from '../../i18n';

// マンションの「一覧」：どの部屋に誰がいるかを、名前つきで見る。
// 部屋の「行く」でホームのその部屋へ。猫を押すと名前を変えられる
export default function RoomList({ visible, onClose, rooms, current, onOpen }: { visible: boolean; onClose: () => void; rooms: (string | null)[][]; current: number; onOpen: (room: number) => void }) {
  const { state } = useGame();
  const [renaming, setRenaming] = useState<string | null>(null);
  const [outsideOpen, setOutsideOpen] = useState(false);
  const placed = new Set(rooms.flat());
  const outside = Object.keys(state.pets).filter((uid) => !placed.has(uid));

  const cats = (uids: string[]) => (
    <View style={s.cats}>
      {uids.map((uid) => {
        const p = state.pets[uid];
        const name = p.name || CAT_BY_ID[p.catId]?.name || '';
        return (
          <Tap key={uid} style={s.cat} onPress={() => setRenaming(uid)} accessibilityLabel={tt(`${name}のなまえをかえる`)}>
            <CatImage id={p.catId} size={58} />
            <T w="b" size={10} numberOfLines={2} style={s.name}>{name}</T>
          </Tap>
        );
      })}
    </View>
  );

  return (
    <>
      <Popup visible={visible} onClose={onClose} maxWidth={420} heightRatio={0.82}>
        <View style={s.body}>
          <T w="x" size={18} style={{ textAlign: 'center' }}>だれがどこ？</T>
          <T w="m" size={11} color={C.sub} style={{ textAlign: 'center' }}>猫を押すと、なまえを変えられます</T>
          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 10, paddingVertical: 8 }}>
            {rooms.map((slots, i) => {
              const uids = slots.flatMap((uid) => (uid && state.pets[uid] ? [uid] : []));
              return (
                <Slice key={i} name="panel/card-cream" style={s.room}>
                  <View style={s.head}>
                    <T w="x" size={14}>{roomName(i)}号室</T>
                    <T w="b" size={11} color={C.sub} style={{ flex: 1 }}>{uids.length ? `${uids.length}匹` : '空室'}{i === current ? '・表示中' : ''}{isAway(state.mess, i) ? '・おでかけ中' : ''}</T>
                    <ImgButton label="行く" height={32} fontSize={12} onPress={() => onOpen(i)} style={s.go} />
                  </View>
                  {uids.length > 0 && cats(uids)}
                </Slice>
              );
            })}
            {outside.length > 0 && (
              <Slice name="panel/card-cream" style={s.room}>
                <View style={s.head}>
                  <T w="x" size={14} style={{ flex: 1 }}>どの部屋にもいない子</T>
                  <ImgButton label="名簿" height={32} fontSize={12} onPress={() => setOutsideOpen(true)} style={s.go} />
                </View>
                {cats(outside)}
              </Slice>
            )}
          </ScrollView>
        </View>
      </Popup>
      <CatRoster visible={outsideOpen} title="どの部屋にもいない子の名簿" uids={outside} onClose={() => setOutsideOpen(false)} />
      <RenamePopup uid={renaming} onClose={() => setRenaming(null)} />
    </>
  );
}

const s = StyleSheet.create({
  body: { flex: 1, padding: 14, gap: 4 },
  room: { padding: 12, gap: 6 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  go: { width: 72 },
  cats: { flexDirection: 'row', flexWrap: 'wrap' },
  cat: { width: '25%', alignItems: 'center' },
  name: { textAlign: 'center' },
});
