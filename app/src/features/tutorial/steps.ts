import { AnchorId } from '../../ui/TourAnchor';
import { TabKey, WORLD_ON } from '../../ui/kit';

// 初回起動後（相棒を選んだあと）に流れるチュートリアル。設定（右上の「設定」）からいつでも見返せる。
// 利用者が押せるのは「もどる」「つぎへ」「スキップ」だけ。画面は、その段の説明に合う状態を実際に映す（タブを切り替える・ショップやお知らせを開く）。
export type TourPopup = 'shop' | 'notice';

export type TourStep = {
  tab: TabKey; // この段で開いておくタブ
  anchor?: AnchorId; // 明るく残す場所（なければ画面ぜんぶ）
  nav?: TabKey; // 下のナビボタンの、この1つだけを明るく残す
  popup?: TourPopup; // あれば、この段のあいだ、ショップ／お知らせを開いておく（説明はポップの中に出す）
  title: string;
  detail: string;
  items?: { icon: string; name: string; text: string }[]; // 画像つきの説明を、項目ごとに並べる
};

// はじめの説明は、最初の1日にやることだけ。掃除や虫は、起きた場面でホームに一言出す（features/home/HomeHint.tsx）。
// ショップやお知らせ、名簿、ボタンの開閉は、画面を見れば分かるので説明しない
const ALL_STEPS: TourStep[] = [
  {
    tab: 'home', anchor: 'home-room',
    title: '猫部屋',
    detail: '猫をタップすると、なでられます。',
  },
  {
    tab: 'home', anchor: 'care-fan',
    title: 'お世話',
    detail: 'ここを開いて、アイテムを猫までドラッグすると、なかよくなれます。',
  },
  {
    tab: 'deai', anchor: 'deai-grid',
    title: '今日の出会い',
    detail: '毎日20時に新しい猫が届きます。気になる子を、1日1匹無料で迎えられます。',
  },
  {
    tab: 'zukan', nav: 'zukan', title: 'コレクション',
    detail: '迎えた猫が記録されます。この説明は、設定からいつでも見返せます。',
  },
  {
    tab: 'world', nav: 'world', title: '世界',
    detail: '世界を旅する猫や、みんなの目標が見られます。',
  },
];

// 世界を出さないあいだは、世界の段を外す
export const TOUR_STEPS: readonly TourStep[] = ALL_STEPS.filter((st) => WORLD_ON || st.tab !== 'world');
