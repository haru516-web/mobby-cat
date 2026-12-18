import { useEffect, useRef, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { setAdoptHandler } from '../../core/adoptHook';
import { useGame } from '../../core/game';
import { NAME_MAX } from '../../core/pets';
import { Bobbing, C, CAT_BY_ID, CatImage, T } from '../../ui/base';
import { ImgButton } from '../../ui/kit';
import { Popup } from '../../ui/Popup';
import { Slice } from '../../ui/Slice';

// 迎えた直後の名前つけ（仮の入力画面）。名前をまだ聞いていない猫（namingQueue）を、迎えた順に1匹ずつ聞く。
// 相棒選びのあとのチュートリアルを見終えるまでは出さない（チュートリアルと重ならないように）。
// 空欄のまま決めるか「あとで」を選ぶと、名前は未設定（カタログの名前）になる。名前は nameCat(uid, name) でつく。
export default function NameCatPopup() {
  const { state, namingQueue, nameCat } = useGame();
  const uid = namingQueue[0];
  const pet = uid ? state.pets[uid] : undefined;
  const cat = pet ? CAT_BY_ID[pet.catId] : undefined;
  // 出会い画面（通り）で迎えたときは、名前を決め終わるまで、家に入る演出と発見カードを待たせる
  const waiting = useRef<(() => void) | null>(null);
  useEffect(() => setAdoptHandler(state.tutorialDone ? () => new Promise<void>((done) => { waiting.current = done; }) : null), [state.tutorialDone]);
  useEffect(() => {
    if (namingQueue.length > 0) return;
    waiting.current?.();
    waiting.current = null;
  }, [namingQueue]);
  return (
    <Popup visible={!!uid && !!cat && state.tutorialDone} onClose={() => uid && nameCat(uid, '')} maxWidth={340} heightRatio={0.62}>
      {pet && cat && uid && <NameForm key={uid} uid={uid} catId={pet.catId} catName={cat.name} />}
    </Popup>
  );
}

// 1匹ぶんの入力（匹が変わるたびに、入力は空から始まる）
function NameForm({ uid, catId, catName }: { uid: string; catId: string; catName: string }) {
  const { nameCat } = useGame();
  const [text, setText] = useState('');
  return (
        <View style={s.body}>
          <T w="x" size={18} style={{ textAlign: 'center' }}>なまえをつけよう</T>
          <View style={s.art}>
            <Bobbing><CatImage id={catId} size={150} /></Bobbing>
          </View>
          <T w="m" size={12} color={C.sub} style={{ textAlign: 'center' }}>{catName}に、なまえをつけてあげましょう（あとで変えられます）</T>
          <Slice name="button/search-bar" style={s.input}>
            <TextInput
              value={text}
              onChangeText={setText}
              placeholder={catName}
              placeholderTextColor="#705B49"
              accessibilityLabel="猫のなまえ"
              maxLength={NAME_MAX}
              returnKeyType="done"
              onSubmitEditing={() => nameCat(uid, text)}
              selectionColor={C.accent}
              style={{ flex: 1, color: C.ink, fontSize: 15 }}
            />
          </Slice>
          <View style={{ flexDirection: 'row', gap: 8, alignSelf: 'stretch' }}>
            <ImgButton skin="ghost-outline" label="あとで" height={48} fontSize={13} onPress={() => nameCat(uid, '')} style={{ flex: 1 }} />
            <ImgButton skin="primary-orange" label="これにする" height={48} fontSize={13} onPress={() => nameCat(uid, text)} style={{ flex: 1.6 }} />
          </View>
        </View>
  );
}

const s = StyleSheet.create({
  body: { flex: 1, padding: 18, alignItems: 'center', gap: 8 },
  art: { flex: 1, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
  input: { alignSelf: 'stretch', height: 48, paddingHorizontal: 16, justifyContent: 'center' },
});
