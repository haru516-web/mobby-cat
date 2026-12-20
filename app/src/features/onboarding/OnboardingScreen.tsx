import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { REVEAL_HOUR } from '../../core/encounter';
import { useAccount } from '../../core/account';
import { useGame } from '../../core/game';
import { notice } from '../../services/dialog';
import { requestStepAccess } from '../../services/signals';
import { requestWeatherAccess } from '../../services/weather';
import { enableDailyNotification } from '../../services/notify';
import { C, CAT_BY_ID, T } from '../../ui/base';
import { useConfirm } from '../../ui/ConfirmPopup';
import { Popup } from '../../ui/Popup';
import { Card, ImgButton, RarityBadge, TabBar, withSfx } from '../../ui/kit';
import { Pic, Slice } from '../../ui/Slice';
import { TOUR_STEPS } from '../tutorial/steps';
import { playSfx } from '../../services/audio';
import { EncounterTitle } from '../deai/DeaiScreen';
import { StreetScene } from '../deai/StreetScene';

// 相棒を選ぶ前に、1項目ずつポップで見せる。最後の「はじめる」で、歩数・位置・通知の許可を求めて、相棒選びへ進む
const TIPS = [
  { icon: 'icon/calendar-today', title: '毎日の出会い', text: `毎日${REVEAL_HOUR}時に、その日の条件がそろったにゃこモビーが届きます。その中から、1匹は無料でお迎え。20時より前に始めたときは、最初の出会いが、今夜20時に届きます` },
  { icon: 'icon/sun', title: '会える猫が変わる', text: '歩いた日、雨の日、満月の夜、スマホの電池が1%の日…あなたの毎日によって、会える猫が変わります' },
  { icon: 'icon/book', title: '秘密の条件', text: '条件は世界中のみんなと共通。コレクションのヒントを手がかりに、秘密の条件を見つけよう' },
  { icon: 'icon/paw', title: '歩数・天気・通知の許可', text: `歩数と位置情報（天気）を許可しないと、ほとんどの猫に会えません。通知を許可すると、毎日${REVEAL_HOUR}時の出会いをお知らせします。次に出る画面で「許可」を選んでね` },
];

// 初回起動：毎日の出会いのしくみを伝えて（記録の引き継ぎもここで）、出会いの通りに候補の猫を全部出し、相棒を1匹選んでもらう
export default function OnboardingScreen({ width }: { width: number }) {
  const { chooseStarter, reset, setNotify, state } = useGame();
  const acc = useAccount();
  const [restoring, setRestoring] = useState(false);
  // 以前のiPhoneの記録を、Appleでサインインして戻す（記録が戻ると、この画面は閉じる）
  const restore = async () => {
    if (restoring) return;
    setRestoring(true);
    try {
      const r = await acc.restoreWithApple();
      if (r === 'nothing') notice('記録が見つかりません', 'このApple IDで預けた記録はありません。');
      else if (r === 'offline') notice('つながりませんでした', '電波のよいところで、もう一度お試しください。');
      else if (r === 'unavailable') notice('この環境ではサインインできません', 'iPhoneの実機で、Appleにサインインしている状態でお試しください。');
      else if (r === 'failed') notice('引き継げませんでした', 'もう一度お試しください。');
      else if (r === 'local_paid') notice('この端末に購入したものがあります', '相棒を選んだあと、設定の「アカウント」から、内容を確かめて引き継いでください。');
    } finally {
      setRestoring(false);
    }
  };
  const offer = useMemo(() => state.starterOffer ?? [], [state.starterOffer]);
  const insets = useSafeAreaInsets();
  const [confirm, confirmEl] = useConfirm(); // 相棒は、大きく見せるポップで最終決定する
  const [sel, setSel] = useState<string | null>(null);
  const [step, setStep] = useState<'how' | 'pick'>('how');
  const [starting, setStarting] = useState(false);
  const [tip, setTip] = useState(0); // 説明のポップの番号（1項目ずつ、連続して出す）
  const [tabH, setTabH] = useState(0);
  const cat = sel ? CAT_BY_ID[sel] : null;

  return (
    <View style={{ flex: 1 }}>
      <StreetScene cats={offer} day="starter" focusId={sel} onPickCat={setSel} onBack={() => setSel(null)} bottomInset={tabH} />
      <View style={s.top} pointerEvents="box-none">
        <EncounterTitle width={width} />
        <View style={s.lead}>
          {/* チュートリアルの1段目。相棒は決めないと先へ進めないので、「つぎへ」「スキップ」は出さない */}
          <Card skin="white" style={{ gap: 6 }}>
            <Slice name="button/tab-all-on" style={s.badge}>
              <T w="x" size={11} color="#fff">1 / {TOUR_STEPS.length + 1}</T>
            </Slice>
            <T w="x" size={17}>最初の相棒を選んでね</T>
            <T w="b" size={12.5} style={{ lineHeight: 19 }}>通りの猫から、今日いっしょに暮らす子を1匹選びます。</T>
            {/* 開発ビルドだけ：記録を消して、候補を引き直す */}
            {__DEV__ && <T w="b" size={11} color={C.sub} style={s.link} onPress={withSfx(reset)}>（開発用）候補を引き直す</T>}
          </Card>
        </View>
      </View>

      <View style={[s.bar, { bottom: tabH + 4 }]} pointerEvents="box-none">
        {cat ? (
          <>
            <Card skin="white" style={s.selInfo}>
              <T w="x" size={13} style={{ flex: 1 }}>{cat.name}</T>
              <RarityBadge cat={cat} />
            </Card>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <ImgButton skin="ghost-outline" label="考え直す" height={50} fontSize={14} onPress={() => setSel(null)} style={{ flex: 1 }} />
              <View style={{ flex: 1.6 }}>
                <ImgButton
                  label="この子を相棒にする"
                  icon="icon/paw"
                  height={50}
                  fontSize={14}
                  onPress={() => confirm(
                    `${cat.name}を相棒にしますか？`,
                    '選んだ子は、今日からあなたの猫部屋で暮らします。決めたあとは変えられません。',
                    '相棒にする',
                    () => { chooseStarter(cat.id); playSfx('sfx_welcome'); },
                    { catId: cat.id, cancelLabel: 'もどる' },
                  )}
                />
              </View>
            </View>
          </>
        ) : null}
      </View>

      {/* ほかのタブは、相棒を決めてから。押しても無反応にならないように、理由を出す */}
      <View style={s.tabbar} onLayout={(e) => setTabH(e.nativeEvent.layout.height)}>
        <TabBar tab="deai" onChange={(t) => { if (t !== 'deai') notice('まずは相棒を選んでね', '最初の相棒を決めると、ほかの画面も使えます。'); }} bottomInset={insets.bottom} />
      </View>

      <Popup visible={step === 'how'} onClose={() => {}} maxWidth={340} heightRatio={0.58}>
        <View style={{ flex: 1, padding: 20, alignItems: 'center', justifyContent: 'center', gap: 10 }}>
          <Pic name={TIPS[tip].icon} height={72} />
          <T w="x" size={18} style={{ textAlign: 'center' }}>{TIPS[tip].title}</T>
          <T w="b" size={13} style={{ textAlign: 'center', lineHeight: 20 }}>{TIPS[tip].text}</T>
          <View style={{ flexDirection: 'row', gap: 8, alignSelf: 'stretch', marginTop: 12 }}>
            {tip > 0 && <ImgButton skin="ghost-outline" label="まえへ" height={48} fontSize={13} onPress={() => setTip(tip - 1)} style={{ flex: 1 }} />}
            <ImgButton
              label={tip < TIPS.length - 1 ? 'つぎへ' : 'はじめる'}
              icon="icon/paw"
              height={48}
              fontSize={14}
              disabled={starting}
              onPress={async () => {
                if (tip < TIPS.length - 1) return setTip(tip + 1);
                // 歩数の条件を説明したあとで許可を求める。断られても遊べる
                setStarting(true);
                await requestStepAccess();
                await requestWeatherAccess();
                // 毎日の出会いのお知らせ。断られても、アプリを開けば出会える
                if (await enableDailyNotification()) setNotify(true);
                setStarting(false);
                setStep('pick');
              }}
              style={{ flex: 1.6 }}
            />
          </View>
          <T w="b" size={12} color={C.accent} style={s.link} onPress={withSfx(restore)}>
            以前のiPhoneの記録を引き継ぐ（Appleでサインイン）
          </T>
        </View>
      </Popup>
      {confirmEl}
    </View>
  );
}

const s = StyleSheet.create({
  top: { position: 'absolute', left: 0, right: 0, top: 0, paddingTop: 8 },
  lead: { paddingHorizontal: 16, paddingTop: 6 },
  badge: { alignSelf: 'flex-start', minWidth: 60, height: 28, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center' },
  link: { textAlign: 'center', marginTop: 8 },
  bar: { position: 'absolute', left: 0, right: 0, paddingHorizontal: 16, gap: 8 },
  selInfo: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 12, paddingHorizontal: 22 },
  tabbar: { position: 'absolute', left: 0, right: 0, bottom: 0 },
});
