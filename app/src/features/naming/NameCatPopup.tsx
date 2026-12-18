import { useEffect, useRef } from 'react';
import { setAdoptHandler } from '../../core/adoptHook';
import { useGame } from '../../core/game';
import { CAT_BY_ID } from '../../ui/base';
import { NameForm } from '../../ui/NameForm';
import { Popup } from '../../ui/Popup';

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
      {pet && cat && uid && (
        <NameForm
          key={uid}
          uid={uid}
          title="なまえをつけよう"
          note={(catName) => `${catName}に、なまえをつけてあげましょう（あとで変えられます）`}
          cancelLabel="あとで"
          onClose={(name) => nameCat(uid, name ?? '')}
        />
      )}
    </Popup>
  );
}
