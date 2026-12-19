import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { buildingCountOf, goodsCountOf, ticketsOf, useGame } from '../../core/game';
import { CARE_ITEMS } from '../../core/items';
import { CARE_ITEM_ART } from '../../data/careItemArt';
import { GOODS } from '../../data/goods';
import { PAID_BGS, bgKey } from '../../data/homeBg';
import { C, T } from '../../ui/base';
import { Icon, ImgButton } from '../../ui/kit';
import { Popup } from '../../ui/Popup';
import { Slice } from '../../ui/Slice';

const THUMB = 40;

function Row({ thumb, name, count }: { thumb: ReactNode; name: string; count: string }) {
  return (
    <Slice name="panel/card-cream" style={s.row}>
      <View style={s.thumb}>{thumb}</View>
      <T w="b" size={12} style={{ flex: 1 }}>{name}</T>
      <T w="x" size={13} color={C.accent}>{count}</T>
    </Slice>
  );
}

function Section({ title, empty, children }: { title: string; empty: string; children: ReactNode[] }) {
  return (
    <View style={{ gap: 6 }}>
      <T w="x" size={13}>{title}</T>
      {children.length > 0 ? children : <T w="m" size={11} color={C.sub}>{empty}</T>}
    </View>
  );
}

// ショップの「いま もっているもの」の一覧。お迎え券・マンション・グッズ・背景・お世話アイテム
export function OwnedPopup({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { state } = useGame();
  return (
    <Popup visible={visible} onClose={onClose} maxWidth={420} heightRatio={0.82}>
      <View style={s.body}>
        <T w="x" size={18} style={s.center}>いま もっているもの</T>
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 14, paddingVertical: 8 }}>
          <Section title="お迎え券・マンション" empty="">
            {[
              <Row key="ticket" thumb={<Icon name="icon/shop-ticket-1" size={THUMB} />} name="お迎え券" count={`${ticketsOf(state)}枚`} />,
              <Row key="building" thumb={<Icon name="icon/shop-building" size={THUMB} />} name="マンション" count={`${buildingCountOf(state)}棟`} />,
            ]}
          </Section>
          <Section title="お世話アイテム" empty="まだありません">
            {CARE_ITEMS.filter((it) => (state.careStock[it.id] ?? 0) > 0).map((it) => (
              <Row key={it.id} thumb={<Image source={CARE_ITEM_ART[it.id]} contentFit="contain" style={s.art} />} name={it.name} count={`残り${state.careStock[it.id]}回`} />
            ))}
          </Section>
          <Section title="グッズ" empty="まだありません">
            {GOODS.filter((g) => goodsCountOf(state, g.id) > 0).map((g) => (
              <Row key={g.id} thumb={<Image source={g.src} contentFit="contain" style={s.art} />} name={g.name} count={`×${goodsCountOf(state, g.id)}`} />
            ))}
          </Section>
          <Section title="買った背景" empty="まだありません（無料の背景は、いつでも使えます）">
            {PAID_BGS.filter((bg) => goodsCountOf(state, bgKey(bg.id)) > 0).map((bg) => (
              <Row key={bg.id} thumb={<Image source={bg.src} contentFit="cover" style={[s.art, { width: THUMB * 0.75, borderRadius: 4 }]} />} name={bg.name} count="持っている" />
            ))}
          </Section>
        </ScrollView>
        <ImgButton skin="ghost-outline" label="閉じる" height={44} fontSize={13} onPress={onClose} />
      </View>
    </Popup>
  );
}

// 上のまとめの帯。タップした先の一覧と同じ数え方にする
export function OwnedSummary({ onPress }: { onPress: () => void }) {
  const { state } = useGame();
  const goods = GOODS.reduce((n, g) => n + goodsCountOf(state, g.id), 0);
  const parts = [
    { icon: 'icon/shop-ticket-1', label: `${ticketsOf(state)}枚` },
    { icon: 'icon/shop-building', label: `${buildingCountOf(state)}棟` },
    { icon: 'icon/shop-cat-bed', label: `グッズ${goods}` },
  ];
  return (
    <View style={s.summary}>
      <Slice name="panel/pill-currency" style={s.pill}>
        {parts.map((p) => (
          <View key={p.icon} style={s.part}>
            <Icon name={p.icon} size={22} />
            <T w="x" size={13} numberOfLines={1}>{p.label}</T>
          </View>
        ))}
      </Slice>
      <ImgButton skin="ghost-outline" label="くわしく" height={40} fontSize={12} onPress={onPress} />
    </View>
  );
}

const s = StyleSheet.create({
  body: { flex: 1, padding: 16, gap: 8 },
  center: { textAlign: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, paddingHorizontal: 18 },
  thumb: { width: THUMB, height: THUMB, alignItems: 'center', justifyContent: 'center' },
  art: { width: THUMB, height: THUMB },
  summary: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginBottom: 8 },
  pill: { height: 44, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 18 },
  part: { flexDirection: 'row', alignItems: 'center', gap: 3 },
});

