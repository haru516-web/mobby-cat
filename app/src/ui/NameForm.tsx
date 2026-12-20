import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { useGame } from '../core/game';
import { NAME_MAX } from '../core/pets';
import { Bobbing, C, CAT_BY_ID, CatImage, T } from './base';
import { ImgButton } from './kit';
import { Popup } from './Popup';
import { Slice } from './Slice';
import { tt } from '../i18n';

// 猫の名前の入力。迎えた直後（features/naming）と、あとから変えるとき（RenamePopup）で同じ画面を使う。
// 空欄で決めると、名前は未設定（カタログの名前）になる
export function NameForm({ uid, title, note, cancelLabel, onClose }: { uid: string; title: string; note: (catName: string) => string; cancelLabel: string; onClose: (name: string | null) => void }) {
  const { state } = useGame();
  const pet = state.pets[uid];
  const [text, setText] = useState(pet?.name ?? '');
  if (!pet) return null;
  const catName = CAT_BY_ID[pet.catId]?.name ?? '';
  return (
    <View style={s.body}>
      <T w="x" size={18} style={{ textAlign: 'center' }}>{title}</T>
      <View style={s.art}>
        <Bobbing><CatImage id={pet.catId} size={150} /></Bobbing>
      </View>
      <T w="m" size={12} color={C.sub} style={{ textAlign: 'center' }}>{note(catName)}</T>
      {/* 虫めがね入りの検索欄は使わない（入力した文字に重なる） */}
      <Slice name="panel/pill-info" style={s.input}>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder={tt(catName)}
          placeholderTextColor="#705B49"
          accessibilityLabel={tt('猫のなまえ')}
          maxLength={NAME_MAX}
          returnKeyType="done"
          onSubmitEditing={() => onClose(text)}
          selectionColor={C.accent}
          // position：ブラウザ版では、指定しないと背景の画像の下に描かれて、文字が見えない
          style={{ position: 'relative', flex: 1, color: C.ink, fontSize: 16, textAlign: 'center' }}
        />
      </Slice>
      <View style={{ flexDirection: 'row', gap: 8, alignSelf: 'stretch' }}>
        <ImgButton skin="ghost-outline" label={cancelLabel} height={48} fontSize={13} onPress={() => onClose(null)} style={{ flex: 1 }} />
        <ImgButton skin="primary-orange" label="これにする" height={48} fontSize={13} onPress={() => onClose(text)} style={{ flex: 1.6 }} />
      </View>
    </View>
  );
}

// あとから名前を変える。uid が null の間は出ない
export function RenamePopup({ uid, onClose }: { uid: string | null; onClose: () => void }) {
  const { nameCat } = useGame();
  return (
    <Popup visible={!!uid} onClose={onClose} maxWidth={340} heightRatio={0.62}>
      {uid && (
        <NameForm
          key={uid}
          uid={uid}
          title="なまえをかえる"
          note={(catName) => `${catName}のなまえ（空欄にすると、もとの呼び名に戻ります）`}
          cancelLabel="やめる"
          onClose={(name) => {
            if (name !== null) nameCat(uid, name);
            onClose();
          }}
        />
      )}
    </Popup>
  );
}

const s = StyleSheet.create({
  body: { flex: 1, padding: 18, alignItems: 'center', gap: 8 },
  art: { flex: 1, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
  input: { alignSelf: 'stretch', height: 48, paddingHorizontal: 16, justifyContent: 'center' },
});
