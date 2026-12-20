import { Image } from 'expo-image';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useGame } from '../../core/game';
import { CARE_ITEMS, type CareItem } from '../../core/items';
import { fmtNyaan } from '../../core/nyaan';
import { BOND_DAILY, BOND_MAX, BOND_UNLOCKS, bondLevel, bondRoom, petLabel, type Pet } from '../../core/pets';
import { fmtDay } from '../../core/dates';
import { CARE_ITEM_ART } from '../../data/careItemArt';
import { PERSONALITY_DESC, PERSONALITY_NAME, personalityOf } from '../../data/catPersonality';
import { C, CAT_BY_ID, CatImage, T } from '../../ui/base';
import { useConfirm } from '../../ui/ConfirmPopup';
import { Gauge, ImgButton } from '../../ui/kit';
import { RenamePopup } from '../../ui/NameForm';
import { Popup } from '../../ui/Popup';
import { Slice } from '../../ui/Slice';
import { tt } from '../../i18n';

// 名簿：部屋の猫を、名前・親密度・性格つきで一覧にする。ここからお世話アイテムを使う
// onVisit があるとき（部屋の名簿）は、その部屋へ行ってお世話する。無いとき（どの部屋にもいない子）は、ここでアイテムを使う
export default function CatRoster({ visible, title, uids, onClose, onVisit }: { visible: boolean; title: string; uids: string[]; onClose: () => void; onVisit?: () => void }) {
  const { state } = useGame();
  const [caring, setCaring] = useState<string | null>(null);
  const [renaming, setRenaming] = useState<string | null>(null);
  const list = uids.filter((uid) => state.pets[uid]);

  return (
    <>
      <Popup visible={visible} onClose={onClose} maxWidth={420} heightRatio={0.82}>
        <View style={s.body}>
          <T w="x" size={18} style={s.center}>{title}</T>
          <T w="m" size={11} color={C.sub} style={s.center}>なでたり、お世話アイテムを使ったり、一緒に写真を撮ったりすると、親密度が上がります</T>
          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 10, paddingVertical: 8 }}>
            {list.map((uid) => {
              const p = state.pets[uid];
              const breed = CAT_BY_ID[p.catId]?.name ?? '';
              const type = personalityOf(p.catId);
              return (
                <Slice key={uid} name="panel/card-cream" style={s.card}>
                  <View style={s.row}>
                    <CatImage id={p.catId} size={72} />
                    <View style={{ flex: 1, gap: 3 }}>
                      <T w="x" size={15}>{petLabel(p, breed)}</T>
                      {!!p.name && <T w="m" size={10} color={C.sub}>{breed}</T>}
                      <Bond pet={p} />
                    </View>
                  </View>
                  <T w="b" size={11} color={C.accent}>{`性格：${PERSONALITY_NAME[type]}`}</T>
                  <T w="m" size={11} color={C.sub}>{PERSONALITY_DESC[type]}</T>
                  <View style={s.buttons}>
                    <ImgButton skin="ghost-outline" label="なまえ" height={36} fontSize={12} onPress={() => setRenaming(uid)} style={{ flex: 1 }} />
                    <ImgButton label={onVisit ? 'お世話しに行く' : 'お世話する'} height={36} fontSize={12} onPress={() => (onVisit ? onVisit() : setCaring(uid))} style={{ flex: 1.6 }} />
                  </View>
                </Slice>
              );
            })}
            {list.length === 0 && <T w="b" size={12} color={C.sub} style={s.center}>この部屋には、まだ猫がいません</T>}
          </ScrollView>
          <ImgButton skin="ghost-outline" label="閉じる" height={44} fontSize={13} onPress={onClose} />
        </View>
      </Popup>
      <CarePopup uid={caring} onClose={() => setCaring(null)} />
      <RenamePopup uid={renaming} onClose={() => setRenaming(null)} />
    </>
  );
}

// 親密度：段階と点数、次に解放されるもの、今日あと上がる点数
function Bond({ pet }: { pet: Pet }) {
  const { now } = useGame();
  const next = BOND_UNLOCKS.find((u) => pet.bond < u.at);
  return (
    <View style={{ gap: 2 }}>
      <T w="b" size={11}>{`親密度 Lv.${bondLevel(pet.bond)}（${pet.bond} / ${BOND_MAX}）`}</T>
      <Gauge value={pet.bond} max={BOND_MAX} height={12} />
      {next && <T w="m" size={10} color={C.sub}>{`あと${next.at - pet.bond}で「${next.label}」`}</T>}
      {next && <T w="m" size={10} color={C.sub}>{`今日はあと${bondRoom(pet, fmtDay(now))}（1日${BOND_DAILY}まで）`}</T>}
    </View>
  );
}

// 1匹に使うアイテムを選ぶ。残りが無ければ、その場でニヤーンで買える
function CarePopup({ uid, onClose }: { uid: string | null; onClose: () => void }) {
  return (
    <Popup visible={!!uid} onClose={onClose} maxWidth={380} heightRatio={0.82}>
      {uid && <CareBody key={uid} uid={uid} onClose={onClose} />}
    </Popup>
  );
}

function CareBody({ uid, onClose }: { uid: string; onClose: () => void }) {
  const { state, now, useCareItem, buyCareItem } = useGame();
  const [message, setMessage] = useState('');
  const [confirm, confirmEl] = useConfirm();
  const p = state.pets[uid];
  if (!p) return null;
  const name = petLabel(p, CAT_BY_ID[p.catId]?.name ?? '');
  const room = bondRoom(p, fmtDay(now));
  const full = room <= 0;

  const act = (it: CareItem, have: number) => {
    if (have > 0) {
      // eslint-disable-next-line react-hooks/rules-of-hooks -- useCareItem は React のフックではなく、アイテムを使う操作
      if (useCareItem(it.id, uid)) setMessage(`${it.done}！親密度 +${Math.min(it.bond, room)}`);
    } else if (state.nyaan < it.price) setMessage(`ニヤーンが足りません（${it.name}は${fmtNyaan(it.price)}）`);
    else confirm(`${it.name}を\n手に入れますか？`, `${fmtNyaan(it.price)}で、${it.uses}回使えます。`, '買う', () => {
      if (buyCareItem(it.id)) setMessage(`${it.name}を手に入れました`);
    }, { picture: <Image source={CARE_ITEM_ART[it.id]} contentFit="contain" style={{ width: 160, height: 160 }} accessibilityLabel={tt(it.name)} /> });
  };

  return (
    <View style={s.body}>
      <T w="x" size={18} style={s.center}>{`${name}のお世話`}</T>
      <View style={s.row}>
        <CatImage id={p.catId} size={88} />
        <View style={{ flex: 1 }}><Bond pet={p} /></View>
      </View>
      <T w="b" size={12} color={C.accent} style={[s.center, s.message]} accessibilityLiveRegion="polite">{p.bond >= BOND_MAX ? '親密度は、もういっぱいです' : full ? `${message ? `${message}。` : ''}今日はもう十分。また明日ね` : message}</T>
      <T w="m" size={11} color={C.sub} style={s.center}>{`残高 ${fmtNyaan(state.nyaan)}`}</T>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 8, paddingVertical: 6 }}>
        {CARE_ITEMS.map((it) => {
          const have = state.careStock[it.id] ?? 0;
          return (
            <Slice key={it.id} name="panel/card-cream" style={[s.card, s.row]}>
              <Image source={CARE_ITEM_ART[it.id]} contentFit="contain" style={{ width: 48, height: 48 }} />
              <View style={{ flex: 1 }}>
                <T w="x" size={13}>{it.name}</T>
                <T w="m" size={10} color={C.sub}>{`親密度+${it.bond}・${have > 0 ? `残り${have}回` : `${it.uses}回分`}`}</T>
              </View>
              <ImgButton
                skin={have > 0 ? 'primary-orange' : 'ghost-outline'}
                label={have > 0 ? '使う' : `${it.price}ニヤーン`}
                height={36}
                fontSize={11}
                disabled={full}
                onPress={() => act(it, have)}
                style={{ width: 104 }}
              />
            </Slice>
          );
        })}
      </ScrollView>
      <ImgButton skin="ghost-outline" label="もどる" height={44} fontSize={13} onPress={onClose} />
      {confirmEl}
    </View>
  );
}

const s = StyleSheet.create({
  body: { flex: 1, padding: 14, gap: 6 },
  center: { textAlign: 'center' },
  card: { padding: 12, gap: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  buttons: { flexDirection: 'row', gap: 8 },
  message: { minHeight: 18 },
});
