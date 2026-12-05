import spotsJson from '../../assets/goods/spots.json';

// ホームの部屋に置くグッズ。猫は「遊ぶ場所（spot）」に乗り、そこで、ごろごろなどの動きを見せる。
// 画像と、遊ぶ場所の座標（画像に対する割合）は、assets/goods/ にある（spots.json は Codex の作った素材。編集しない）。

export type GoodsCategory = 'tower' | 'bed' | 'house';
export const GOODS_CATEGORIES: { id: GoodsCategory; name: string }[] = [
  { id: 'tower', name: 'タワー・爪とぎ' },
  { id: 'bed', name: 'ベッド' },
  { id: 'house', name: 'おうち・はこ' },
];

export type Spot = { id: string; x: number; y: number; scale: number; acts: string[]; z: 'front' | 'behind'; note?: string };
export type Good = {
  id: string;
  name: string;
  category: GoodsCategory;
  yen: string; // 製品の価格（表示用。実際に請求される金額は、App Store が表示する価格）
  desc: string;
  src: number;
  front?: number; // 猫の手前に重ねる画像（猫が中に入るグッズだけ）
  w: number; // 画像の大きさ（px）
  h: number;
  width: number; // 部屋の幅に対する、置いたときの横幅の割合（いちばん手前に置いたとき）
  spots: Spot[]; // 遊ぶ場所（assets/goods/spots.json）
  frontCat?: boolean; // 床のいちばん手前に置き、いちばん手前の猫（1番の場所の猫）が使う
  use?: string[]; // 使う遊ぶ場所の id（無ければ全部）。キャットタワーは、2匹までしか乗せない
};

const SPOTS = spotsJson as unknown as Record<string, Spot[]>;

// キャットタワーは1匹だけ。上から2番目の、白いクッションの台に乗せる（spots.json には無い場所なので、ここで決める）
const TOWER_SPOTS: Spot[] = [{ id: 'white-cushion', x: 0.4, y: 0.355, scale: 0.76, acts: ['roll', 'sleep'], z: 'front', note: '上から2番目の白いクッション' }];

export const GOODS: Good[] = [
  { id: 'cat-tower', name: 'キャットタワー', category: 'tower', yen: '¥600', desc: '3つの台とハンモック。猫が高い所で遊びます', src: require('../../assets/goods/cat-tower.webp'), w: 900, h: 1400, width: 0.5, spots: TOWER_SPOTS },
  { id: 'scratcher', name: '爪とぎ', category: 'tower', yen: '¥200', desc: 'ダンボールの爪とぎ。上で猫がごろごろします', src: require('../../assets/goods/scratcher.webp'), w: 480, h: 480, width: 0.26, spots: SPOTS.scratcher },
  { id: 'cardboard-box', name: 'ダンボール', category: 'house', yen: '¥200', desc: '猫が入ってのぞきます', src: require('../../assets/goods/cardboard-box.webp'), front: require('../../assets/goods/cardboard-box-front.webp'), w: 640, h: 520, width: 0.34, spots: SPOTS['cardboard-box'] },
  { id: 'cat-house', name: 'ねこハウス', category: 'house', yen: '¥400', desc: '屋根の上でも、中でも遊べる小さな家', src: require('../../assets/goods/cat-house.webp'), front: require('../../assets/goods/cat-house-front.webp'), w: 720, h: 640, width: 0.38, spots: SPOTS['cat-house'] },
  { id: 'cat-bed', name: 'ねこベッド', category: 'bed', yen: '¥300', desc: 'ふかふかのベッドで、猫が丸くなります', src: require('../../assets/goods/cat-bed.webp'), w: 640, h: 360, width: 0.34, spots: SPOTS['cat-bed'] },
  { id: 'cushion', name: '座布団', category: 'bed', yen: '¥200', desc: '和風の座布団。上でくつろぎます', src: require('../../assets/goods/cushion.webp'), w: 560, h: 280, width: 0.28, spots: SPOTS.cushion, frontCat: true },
];

export const GOODS_BY_ID: Record<string, Good> = Object.fromEntries(GOODS.map((g) => [g.id, g]));
export const isGoodsId = (id: string) => id in GOODS_BY_ID;

// 1つの部屋に置ける数
export const GOODS_PER_ROOM = 3;

// この版では、製品としての購入（App Store）がまだ無いので、開発中の環境だけ、ボタンで無料で手に入る。
// 製品の版では、サーバーが検証してから足す形（お迎え券・マンションと同じ）に置き換える
export const GOODS_FREE_LOCAL = __DEV__;

// 置く場所（部屋の中の、床のどのあたりか）。x：中心の横位置（幅に対する割合）、depth：0＝奥、1＝手前。
// 猫がふだんいる床にも重なるので、猫は、グッズの遊ぶ場所を使う猫と、床にいる猫に分かれる
export const GOODS_ANCHORS = [
  { x: 0.72, depth: 0.5 },
  { x: 0.22, depth: 0.58 },
  { x: 0.66, depth: 0.9 },
];
// いちばん手前の猫が使うグッズ（座布団）の置き場所。ほかのグッズの順番には数えない
export const GOODS_FRONT_ANCHOR = { x: 0.24, depth: 0.95 };
