import { AnchorId } from '../../ui/TourAnchor';
import { TabKey, WORLD_ON } from '../../ui/kit';

// 初回起動後（相棒を選んだあと）に流れるチュートリアル。設定（右上の「設定」）からいつでも見返せる。
// 画面は、その段の説明に合う状態を実際に映す（タブを切り替える・ショップやお知らせを開く）。
// 明るく残した場所（anchor）は、説明を出したまま実際に触れる。触らなくても「つぎへ」で進める。
export type TourPopup = 'shop' | 'notice';

export type TourStep = {
  care?: boolean; // お世話の段。はじめての案内では、実際にやるまで「つぎへ」を押せない
  tab: TabKey; // この段で開いておくタブ
  anchor?: AnchorId; // 明るく残して、触れるようにする場所（説明は画面の上に出す）
  nav?: TabKey; // 下のナビボタンの、この1つだけを明るく残す
  popup?: TourPopup; // あれば、この段のあいだ、ショップ／お知らせを開いておく（説明はポップの中に出す）
  title: string;
  detail: string;
  items?: { icon: string; name: string; text: string }[]; // 画像つきの説明を、項目ごとに並べる
};

// はじめの説明は、最初の1日にやることだけ。掃除や虫は、起きた場面でホームに一言出す（features/home/HomeHint.tsx）。
// 出会いは、初回の相棒選び（出会いの通り）と、その前の説明ポップで伝えているので、ここでは繰り返さない。
// お知らせ、名簿、ボタンの開閉は、画面を見れば分かるので説明しない
const ALL_STEPS: TourStep[] = [
  {
    tab: 'home', anchor: 'home-room',
    title: '猫部屋',
    detail: '猫をタップすると、なでられます。なでると、なかよくなれます。',
  },
  {
    tab: 'home', anchor: 'home-room', care: true,
    title: 'お世話',
    detail: '丸いブラシのボタンを開いて、アイテムを猫までドラッグすると、なかよくなれます。アイテムはショップで手に入ります。',
  },
  {
    tab: 'home', title: 'ニヤーンの貯め方',
    detail: 'ニヤーンは、お世話アイテムを買うためのコインです。',
    items: [
      { icon: 'icon/nyaan', name: '毎日ひらく・歩く', text: 'その日はじめて開くと20。1,000歩ごとに10（1日50まで）。7日続けると50。' },
      { icon: 'icon/nyaan', name: 'なでる・そうじ', text: 'なでると1（1日30まで）。汚れを1個そうじすると15。' },
      { icon: 'icon/nyaan', name: '出会う', text: '出会いの日の猫を迎えると30。' },
    ],
  },
  {
    tab: 'home', popup: 'shop', title: 'ショップ',
    detail: '「お世話」では、ニヤーンでブラシやごはんを買えます。お迎え券やマンション、グッズもここにあります。',
  },
  {
    tab: 'home', title: '親密度',
    detail: 'なかよくなると、眠ったり、ついてきたり、できることが増えます。いっぱい（300）になると、新しい子を連れてきます。',
    items: [
      { icon: 'icon/nyaan', name: 'なでる・そうじ', text: '1回で+1（なでる分は1匹1日3回まで）。' },
      { icon: 'icon/nav-shop', name: 'お世話アイテム', text: '1回で+2〜10。なでる・そうじと合わせて1匹1日10まで。' },
      { icon: 'icon/nav-zukan', name: 'いっしょに写真', text: '+12（1匹1日1枚。上の10とは別）。' },
    ],
  },
  {
    tab: 'zukan', anchor: 'zukan-list', title: 'コレクション',
    detail: '迎えた猫が記録されます。この説明は、設定からいつでも見返せます。',
  },
  {
    tab: 'world', nav: 'world', title: '世界',
    detail: '世界を旅する猫や、みんなの目標が見られます。',
  },
];

// 世界を出さないあいだは、世界の段を外す
export const TOUR_STEPS: readonly TourStep[] = ALL_STEPS.filter((st) => WORLD_ON || st.tab !== 'world');
