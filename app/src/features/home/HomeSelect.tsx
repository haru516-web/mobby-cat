import { useMemo } from 'react';
import { Image as GoodImage } from 'expo-image';
import { Image, ScrollView, StyleSheet, View } from 'react-native';
import { HOME_SLOTS, goodsCountOf, homeRoomsOf, roomCatsOf, useGame } from '../../core/game';
import { setRoomBg, useRoomBgs } from '../../core/homeBg';
import { roomName } from '../../core/rooms';
import { HOME_BGS, bgKey } from '../../data/homeBg';
import { GOODS, GOODS_BY_ID, GOODS_PER_ROOM } from '../../data/goods';
import { C, CAT_BY_ID, CatImage, T } from '../../ui/base';
import { ImgButton, Tap } from '../../ui/kit';
import { Popup } from '../../ui/Popup';
import { Pic, Slice } from '../../ui/Slice';

// 表示中の部屋（room。0 = 101号室）に出す猫を選ぶ（8体まで）。順番の指定は無く、タップで出す・しまうを切り替える。
// 並びは、ホームを開くたびに入れ替わる。選んでいなければ、入手した順に8体ずつ。同じ子は持っている数だけ置ける
export default function HomeSelect({ visible, onClose, width, room }: { visible: boolean; onClose: () => void; width: number; room: number }) {
  const { state, placeHomeCat, resetRooms, placeGood, removeGood } = useGame();
  const placedGoods = state.homeGoods?.[room] ?? [];
  const ownedGoods = GOODS.filter((good) => goodsCountOf(state, good.id) > 0);
  const usedGood = (id: string) => Object.values(state.homeGoods ?? {}).reduce((n, list) => n + list.filter((v) => v === id).length, 0);
  const rooms = homeRoomsOf(state);
  const slots = rooms[room];
  const owned = useMemo(() => roomCatsOf(state), [state.owned]); // eslint-disable-line react-hooks/exhaustive-deps -- 入手した順
  const cell = Math.floor((Math.min(width - 24, 400) - 28 - 3 * 8) / 4);
  const auto = state.homeSlots === null && state.moreRooms === null;
  const bg = useRoomBgs()(room);
  const bgW = Math.floor((Math.min(width - 24, 400) - 28 - 4 * 6) / 5);

  const shown = slots.filter(Boolean).length;
  // 出す／しまう：あいている場所があれば出し、いっぱい（または持っている数を置ききった）ときは、この部屋にいる1匹をしまう
  const toggle = (id: string, used: number, count: number) => {
    const inRoom = slots.filter((v) => v === id).length;
    const empty = slots.findIndex((v) => !v);
    if (empty >= 0 && (inRoom === 0 || used < count)) placeHomeCat(room, empty, id);
    else if (inRoom > 0) placeHomeCat(room, slots.lastIndexOf(id), null);
  };

  return (
    <Popup visible={visible} onClose={onClose} maxWidth={400} heightRatio={0.84}>
      <View style={{ flex: 1, padding: 14, gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <T w="x" size={18} style={{ flex: 1 }}>{roomName(room)}号室に出す子</T>
          <Tap onPress={onClose} accessibilityLabel="閉じる">
            <Pic name="button/close-round" height={40} />
          </Tap>
        </View>
        {/* 内容が長いので、見出しより下をまとめてスクロールさせる */}
        <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 8 }}>
        <T w="m" size={11} color={C.sub}>
          出したい子をタップします（8匹まで）。もう一度タップすると、しまいます。並びは、ホームを開くたびに入れ替わります。同じ子は、持っている数だけ出せます。{auto ? '（いまは、入手した順に出しています）' : ''}
        </T>

        {/* ホームの背景 */}
        <T w="x" size={13}>背景</T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {HOME_BGS.filter((b) => !b.paid || goodsCountOf(state, bgKey(b.id)) > 0 || bg.id === b.id).map((b) => (
            <Tap key={b.id} style={{ width: bgW, alignItems: 'center' }} onPress={() => setRoomBg(room, b.id)} accessibilityLabel={`背景：${b.name}`}>
              <View style={{ width: bgW, height: bgW * 1.3, borderRadius: 8, overflow: 'hidden', borderWidth: 2, borderColor: bg.id === b.id ? C.accent : 'transparent' }}>
                <Image source={b.src} resizeMode="cover" style={{ width: '100%', height: '100%' }} />
              </View>
              <T w="m" size={10} color={bg.id === b.id ? C.accent : C.sub} numberOfLines={1}>{b.name}</T>
            </Tap>
          ))}
        </View>

        {/* グッズ：この部屋に置いているもの（タップでしまう）と、持っているもの（タップで置く）。猫は、グッズの遊ぶ場所に乗る */}
        <T w="x" size={13}>グッズ（{placedGoods.length}/{GOODS_PER_ROOM}）</T>
        {ownedGoods.length === 0 ? (
          <T w="m" size={11} color={C.sub}>ショップで、キャットタワーやベッドを手に入れると、ここから部屋に置けます。</T>
        ) : (
          <View style={{ gap: 6 }}>
            <View style={s.goodsRow}>
              {placedGoods.length === 0 && <T w="m" size={11} color={C.sub}>この部屋には、まだ置いていません</T>}
              {placedGoods.map((id, i) => (
                <Tap key={`${i}-${id}`} onPress={() => removeGood(room, i)} accessibilityLabel={`${GOODS_BY_ID[id].name}をしまう`}>
                  <View style={[s.goodsTile, s.goodsOn]}>
                    <GoodImage source={GOODS_BY_ID[id].src} contentFit="contain" style={{ width: 44, height: 44 }} />
                    <T w="x" size={9} color={C.sub}>しまう</T>
                  </View>
                </Tap>
              ))}
            </View>
            <View style={s.goodsRow}>
              {ownedGoods.map((good) => {
                const left = goodsCountOf(state, good.id) - usedGood(good.id);
                const can = left > 0 && placedGoods.length < GOODS_PER_ROOM;
                return (
                  <Tap key={good.id} onPress={() => placeGood(room, good.id)} accessibilityLabel={`${good.name}を置く。あと${left}個`}>
                    <View style={[s.goodsTile, !can && { opacity: 0.4 }]}>
                      <GoodImage source={good.src} contentFit="contain" style={{ width: 44, height: 44 }} />
                      <T w="x" size={9} color={C.accent}>{left}/{goodsCountOf(state, good.id)}個</T>
                    </View>
                  </Tap>
                );
              })}
            </View>
          </View>
        )}

        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <T w="x" size={13} style={{ flex: 1 }}>出している子（{shown}/{HOME_SLOTS}）</T>
          <ImgButton skin="ghost-outline" label="全室を入手順に" height={36} fontSize={12} disabled={auto} onPress={resetRooms} style={{ flex: 1 }} />
        </View>

        {/* 持っている子（入手した順）。2匹以上いる子は「置いた数/持っている数」が付く */}
        <View style={s.grid}>
          {owned.map((id) => {
            const count = state.owned[id].count;
            const used = rooms.reduce((n, r) => n + r.filter((v) => v === id).length, 0);
            const at = slots.indexOf(id);
            const away = at >= 0 ? -1 : rooms.findIndex((r) => r.includes(id)); // ほかの部屋にいるとき、その部屋
            return (
              <Tap key={id} style={{ width: cell }} onPress={() => toggle(id, used, count)} accessibilityLabel={count > 1 ? `${CAT_BY_ID[id].name}。${count}匹のうち${used}匹を置いています` : CAT_BY_ID[id].name}>
                <View style={{ width: cell, height: cell }}>
                  <Pic name={at >= 0 ? 'panel/card-selected' : 'panel/photo-well'} width={cell} style={StyleSheet.absoluteFill} />
                  <View style={s.center}><CatImage id={id} size={cell - 10} /></View>
                  {(at >= 0 || away >= 0) && (
                    <Slice name="badge/owned-count" style={s.no}>
                      <T w="x" size={10} color={at >= 0 ? C.accent : C.sub}>{at >= 0 ? 'ここ' : roomName(away)}</T>
                    </Slice>
                  )}
                  {count > 1 && (
                    <Slice name="badge/owned-count" style={s.stock}>
                      <T w="x" size={10} color={used < count ? C.accent : C.sub}>{used}/{count}匹</T>
                    </Slice>
                  )}
                </View>
              </Tap>
            );
          })}
        </View>
        </ScrollView>
      </View>
    </Popup>
  );
}

const s = StyleSheet.create({
  center: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  goodsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' },
  goodsTile: { width: 60, alignItems: 'center', paddingVertical: 4, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.7)', borderWidth: 1, borderColor: 'rgba(0,0,0,0.08)' },
  goodsOn: { borderColor: C.accent, borderWidth: 2 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingBottom: 8 },
  no: { position: 'absolute', right: 2, top: 2, height: 18, minWidth: 34, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center' },
  stock: { position: 'absolute', alignSelf: 'center', bottom: 1, height: 18, minWidth: 40, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center' },
});
