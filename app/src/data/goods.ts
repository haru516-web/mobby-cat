import spotsJson from '../../assets/goods/spots.json';

// ホームの部屋に置くグッズ。猫は「遊ぶ場所（spot）」に乗り、そこで、ごろごろなどの動きを見せる。
// 画像と、遊ぶ場所の座標（画像に対する割合）は、assets/goods/ にある（spots.json は Codex の作った素材。編集しない）。

// 猫の3段の置き場所のうち、どの段に置くか（段ごとに置ける数が決まっている）
export type GoodsRow = 'front' | 'mid' | 'back';
export type GoodsCategory = 'tower' | 'bed';
export const GOODS_CATEGORIES: { id: GoodsCategory; name: string }[] = [
  { id: 'tower', name: 'タワー・爪とぎ' },
  { id: 'bed', name: 'ベッド' },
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
  row: GoodsRow; // 置く段。手前の段は座布団・ベッド、奥の段はキャットタワー、中の段は爪とぎ・ダンボール（今後増やすグッズも、どれかの段に決める）
  free?: boolean; // 基本のグッズ。誰でも無料で1つ持っている（売らない）
  use?: string[]; // 使う遊ぶ場所の id（無ければ全部）。キャットタワーは、2匹までしか乗せない
};

const SPOTS = spotsJson as unknown as Record<string, Spot[]>;

// キャットタワーは1匹だけ。上から2番目の、白いクッションの台に乗せる（spots.json には無い場所なので、ここで決める）
const TOWER_SPOTS: Spot[] = [{ id: 'white-cushion', x: 0.4, y: 0.355, scale: 0.76, acts: ['roll', 'sleep'], z: 'front', note: '上から2番目の白いクッション' }];

// デザイン違いのタワーは、台の形・位置が少しずつ違うので、猫の足元をそれぞれ台の上面に合わせる（spots.json の座標を使わない）
const towerSpot = (x: number, y: number): Spot[] => [{ id: 'upper-middle-platform', x, y, scale: 0.76, acts: ['roll', 'sleep'], z: 'front' }];
const TOWER_VARIANT_SPOTS: Record<string, Spot[]> = {
  'cat-tower-02': towerSpot(0.43, 0.365),
  'cat-tower-03': towerSpot(0.45, 0.385),
  'cat-tower-04': towerSpot(0.45, 0.39),
  'cat-tower-05': towerSpot(0.39, 0.405),
  'cat-tower-06': towerSpot(0.45, 0.40),
  'cat-tower-xmas': towerSpot(0.50, 0.41), // 緑の台の面の、まん中（Codex の報告の 0.40, 0.375 は、台の奥のふちで、猫が浮いて見えた）
  'cat-tower-newyear': towerSpot(0.40, 0.355),
};

export const GOODS: Good[] = [
  { id: 'cat-tower', name: 'キャットタワー', category: 'tower', yen: '無料', free: true, desc: '3つの台とハンモック。猫が高い所で遊びます', src: require('../../assets/goods/cat-tower.webp'), w: 900, h: 1400, width: 0.5, spots: TOWER_SPOTS, row: 'back' },
  { id: 'scratcher', name: '爪とぎ', category: 'tower', yen: '無料', free: true, desc: 'ダンボールの爪とぎ。上で猫がごろごろします', src: require('../../assets/goods/scratcher.webp'), w: 480, h: 480, width: 0.26, spots: SPOTS.scratcher, row: 'mid' },
  { id: 'cat-bed', name: 'ねこベッド', category: 'bed', yen: '無料', free: true, desc: 'ふかふかのベッドで、猫が丸くなります', src: require('../../assets/goods/cat-bed.webp'), w: 640, h: 360, width: 0.34, spots: SPOTS['cat-bed'], row: 'front' },
  { id: 'cushion', name: '座布団', category: 'bed', yen: '無料', free: true, desc: '和風の座布団。上でくつろぎます', src: require('../../assets/goods/cushion.webp'), w: 560, h: 280, width: 0.28, spots: SPOTS.cushion, row: 'front' },
  { id: 'cat-tower-02', name: 'キャットタワー（白木）', category: 'tower', yen: '¥400', desc: '白木と麻縄の、やさしい色のタワー', src: require('../../assets/goods/cat-tower-02.webp'), w: 900, h: 1400, width: 0.5, spots: TOWER_VARIANT_SPOTS['cat-tower-02'], row: 'back' },
  { id: 'cat-tower-03', name: 'キャットタワー（桜）', category: 'tower', yen: '¥400', desc: '桜色の台と花びらのタワー', src: require('../../assets/goods/cat-tower-03.webp'), w: 900, h: 1400, width: 0.5, spots: TOWER_VARIANT_SPOTS['cat-tower-03'], row: 'back' },
  { id: 'cat-tower-04', name: 'キャットタワー（星空）', category: 'tower', yen: '¥400', desc: '紺のベルベットに金の星のタワー', src: require('../../assets/goods/cat-tower-04.webp'), w: 900, h: 1400, width: 0.5, spots: TOWER_VARIANT_SPOTS['cat-tower-04'], row: 'back' },
  { id: 'cat-tower-05', name: 'キャットタワー（和風）', category: 'tower', yen: '¥400', desc: '朱と金の、提灯つきの和風タワー', src: require('../../assets/goods/cat-tower-05.webp'), w: 900, h: 1400, width: 0.5, spots: TOWER_VARIANT_SPOTS['cat-tower-05'], row: 'back' },
  { id: 'cat-tower-06', name: 'キャットタワー（森）', category: 'tower', yen: '¥400', desc: '木の枝と緑のクッションのタワー', src: require('../../assets/goods/cat-tower-06.webp'), w: 900, h: 1400, width: 0.5, spots: TOWER_VARIANT_SPOTS['cat-tower-06'], row: 'back' },
  { id: 'cushion-02', name: '座布団（藍）', category: 'bed', yen: '¥100', desc: '麻の葉模様の藍色の座布団', src: require('../../assets/goods/cushion-02.webp'), w: 560, h: 280, width: 0.28, spots: SPOTS['cushion-02'], row: 'front' },
  { id: 'cushion-03', name: '座布団（市松）', category: 'bed', yen: '¥100', desc: 'こげ茶とクリームの市松模様', src: require('../../assets/goods/cushion-03.webp'), w: 560, h: 280, width: 0.28, spots: SPOTS['cushion-03'], row: 'front' },
  { id: 'cushion-04', name: '座布団（紅白）', category: 'bed', yen: '¥100', desc: '金の房のついた、お祝いの紅白', src: require('../../assets/goods/cushion-04.webp'), w: 560, h: 280, width: 0.28, spots: SPOTS['cushion-04'], row: 'front' },
  { id: 'cushion-05', name: '座布団（青海波）', category: 'bed', yen: '¥100', desc: '水色の青海波模様の座布団', src: require('../../assets/goods/cushion-05.webp'), w: 560, h: 280, width: 0.28, spots: SPOTS['cushion-05'], row: 'front' },
  { id: 'cushion-06', name: '座布団（梅）', category: 'bed', yen: '¥100', desc: '梅の刺繍の入った薄紫の座布団', src: require('../../assets/goods/cushion-06.webp'), w: 560, h: 280, width: 0.28, spots: SPOTS['cushion-06'], row: 'front' },
  { id: 'cat-bed-02', name: 'ねこベッド（まる）', category: 'bed', yen: '¥100', desc: 'ふかふかの丸い大きなクッション', src: require('../../assets/goods/cat-bed-02.webp'), w: 640, h: 360, width: 0.34, spots: SPOTS['cat-bed-02'], row: 'front' },
  { id: 'cat-bed-03', name: 'ねこベッド（ミルクティー）', category: 'bed', yen: '¥100', desc: '毛足の長い、ミルクティー色のベッド', src: require('../../assets/goods/cat-bed-03.webp'), w: 640, h: 360, width: 0.34, spots: SPOTS['cat-bed-03'], row: 'front' },
  { id: 'cat-bed-04', name: 'ねこベッド（いちご）', category: 'bed', yen: '¥100', desc: '小さな苺飾りのついたピンクのベッド', src: require('../../assets/goods/cat-bed-04.webp'), w: 640, h: 360, width: 0.34, spots: SPOTS['cat-bed-04'], row: 'front' },
  { id: 'cat-bed-05', name: 'ねこベッド（かご）', category: 'bed', yen: '¥100', desc: '編みかごに、クリーム色のクッション', src: require('../../assets/goods/cat-bed-05.webp'), w: 640, h: 360, width: 0.34, spots: SPOTS['cat-bed-05'], row: 'front' },
  { id: 'cat-bed-06', name: 'ねこベッド（星）', category: 'bed', yen: '¥100', desc: '金の星と三日月の、紺色のベッド', src: require('../../assets/goods/cat-bed-06.webp'), w: 640, h: 360, width: 0.34, spots: SPOTS['cat-bed-06'], row: 'front' },
  { id: 'cat-tower-xmas', name: 'キャットタワー（クリスマス）', category: 'tower', yen: '¥400', desc: '深緑と赤の台に、金のベルと星を飾ったタワー', src: require('../../assets/goods/cat-tower-xmas.webp'), w: 900, h: 1400, width: 0.5, spots: TOWER_VARIANT_SPOTS['cat-tower-xmas'], row: 'back' },
  { id: 'cat-tower-newyear', name: 'キャットタワー（お正月）', category: 'tower', yen: '¥400', desc: '紅白の台に、しめ縄と鏡餅を飾ったタワー', src: require('../../assets/goods/cat-tower-newyear.webp'), w: 900, h: 1400, width: 0.5, spots: TOWER_VARIANT_SPOTS['cat-tower-newyear'], row: 'back' },
  { id: 'cat-bed-xmas', name: 'ねこベッド（クリスマス）', category: 'bed', yen: '¥100', desc: 'サンタ帽のような白いふちの、赤いベッド', src: require('../../assets/goods/cat-bed-xmas.webp'), w: 640, h: 360, width: 0.34, spots: SPOTS['cat-bed-xmas'], row: 'front' },
  { id: 'cat-bed-newyear', name: 'ねこベッド（お正月）', category: 'bed', yen: '¥100', desc: '金の水引と梅の刺繍の、紅白のベッド', src: require('../../assets/goods/cat-bed-newyear.webp'), w: 640, h: 360, width: 0.34, spots: SPOTS['cat-bed-newyear'], row: 'front' },
];

export const GOODS_BY_ID: Record<string, Good> = Object.fromEntries(GOODS.map((g) => [g.id, g]));
export const isGoodsId = (id: string) => id in GOODS_BY_ID;

// 1つの部屋に置ける数
export const GOODS_PER_ROOM = 4;

// この版では、製品としての購入（App Store）がまだ無いので、開発中の環境だけ、ボタンで無料で手に入る。
// 製品の版では、サーバーが検証してから足す形（お迎え券・マンションと同じ）に置き換える
export const GOODS_FREE_LOCAL = __DEV__;

// 段ごとの置き場所（猫の3段の置き場所。ui/homeLayout.ts の SEATS のスロット 0〜7）と、置ける数。
// 手前の段：座布団・ベッドなど。左から順に（スロット0、7）。中の段：まん中（スロット3。手前の2つの間に置いて、手前のベッドの猫と重ならないようにする）。奥の段：キャットタワー（いちばん右）。
// 段は固定。グッズの遊ぶ場所に猫の足元が来るように置く。
export const ROW_SEATS: Record<GoodsRow, number[]> = { front: [0, 7], mid: [3], back: [4] };
export const ROW_CAP: Record<GoodsRow, number> = { front: 2, mid: 1, back: 1 };
