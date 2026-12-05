import { GOODS_BY_ID, ROW_CAP, ROW_SEATS, type GoodsRow } from '../data/goods';
import { SEATS } from './homeLayout';
import type { Placed } from './homeLayout';

// ホームのグッズの配置。画面に依存しない計算だけを置く。
// グッズは、猫の3段の置き場所（SEATS）に置く：キャットタワーは奥の段のいちばん右、ほかは手前の段の左から、そのあと中の段の左。
// 猫は、グッズの遊ぶ場所（spot）に乗る。グッズごとに、その置き場所のスロットの猫（いなければ、まだ使っていない後ろの猫）が使う。

export type PlacedGood = { id: string; key: string; left: number; top: number; w: number; h: number; foot: number };
export type SpotCat = Placed & { z: 'front' | 'behind'; goodFoot: number };

const BOTTOM = 6;
const FRONT_BOOST = 1.3;
const TOWER_DEPTH = 0.3; // キャットタワーの足元の、最低の高さ（床の奥行きに対する割合。0＝壁の下の線）
const MID_RAISE = 0.1; // 中の段のグッズを、奥へ上げる幅（床の奥行きに対する割合）
const CAT_CELL = 512; // 猫の絵の元の大きさ（px）。spots.json の scale は、これに対する倍率（グッズの画像の px で測る）

export function layoutGoods(
  ids: string[],
  cats: (string | null)[],
  width: number,
  roomH: number,
  top: number,
  footOf: (id: string) => { x: number; y: number }, // 猫の絵の中の、足元の中心（絵に対する割合）
  tower?: { x: number; y: number }, // キャットタワーの猫の足元の場所（ログイン記録ボタンの横）。無ければ、奥の段の右
  spanOf?: (id: string) => [number, number], // 猫の絵の中で、立ち姿と動きが届く横の範囲（絵の大きさに対する割合 [左, 右]）。画面からはみ出さないために使う
  scale = 1, // グッズの大きさにかける倍率（重ならない範囲で、いちばん大きい倍率を homeFit.ts が探す）
): { goods: PlacedGood[]; cats: Map<number, SpotCat> } {
  const limit = roomH * top;
  const floor = roomH - BOTTOM;
  const goods: PlacedGood[] = [];
  const onSpot = new Map<number, SpotCat>();
  const used = new Set<number>();

  // 置く順：キャットタワー（1つ）、そのあと、ほかのグッズを置いた順
  const known = ids.filter((id) => GOODS_BY_ID[id]);
  const taken: Record<GoodsRow, number> = { front: 0, mid: 0, back: 0 };
  known.forEach((id, n) => {
    const g = GOODS_BY_ID[id];
    if (taken[g.row] >= ROW_CAP[g.row]) return;
    const seat = ROW_SEATS[g.row][taken[g.row]++]; // 段の中では、置いた順に左から
    const at = SEATS[seat];
    let sy = g.row === 'back' && tower ? tower.y : limit + (at.depth - (g.row === 'mid' ? MID_RAISE : 0)) * (floor - limit); // 猫の足元の高さ（中の段のグッズは、手前のベッドの猫にかからないよう、少し奥へ）
    const sx = g.row === 'back' && tower ? tower.x : at.x * width;
    const spot = g.spots[0];
    // 遠近：奥ほど小さく、手前ほど大きく
    // 手前の段（いちばん手前）のグッズは、乗っている猫ごと、もう少し大きく見せる
    const w = width * scale * g.width * (0.8 + 0.4 * at.depth) * (at.depth > 0.9 ? FRONT_BOOST : 1);
    const h = (w * g.h) / g.w;
    // キャットタワーの足元（台の下）が、壁にくっついて見えず、床に着くように：壁の下の線から、床の手前へ少し離す。背の高い画面や、小さく置いたときに、浮いて見えるため
    if (g.row === 'back' && tower) sy = Math.max(sy, limit + TOWER_DEPTH * (floor - limit) - (1 - g.spots[0].y) * h);
    // この場所を使う猫：その置き場所のスロットの猫。いなければ、まだ使っていない、いちばん後ろのスロットの猫
    const free = cats.flatMap((c, i) => (c && !used.has(i) ? [i] : []));
    const slot = cats[seat] && !used.has(seat) ? seat : free[free.length - 1];
    const cat = slot === undefined ? null : cats[slot]!;
    const size = (w / g.w) * CAT_CELL * spot.scale;
    const f = cat ? footOf(cat) : { x: 0.5, y: 1 };
    // 遊ぶ場所が置き場所に来るように置く。グッズも、猫（動いたときの範囲も）も、画面の外にはみ出さない
    let left = Math.max(0, Math.min(width - w, sx - spot.x * w));
    if (cat) {
      const [sl, sr] = spanOf ? spanOf(cat) : [f.x - 0.5, f.x + 0.5];
      const lo = (f.x - sl) * size; // 猫の足元の中心が、これより左に行くと、左にはみ出す
      const hi = width - (sr - f.x) * size; // これより右に行くと、右にはみ出す
      const cx0 = left + spot.x * w;
      const cx = lo <= hi ? Math.max(lo, Math.min(hi, cx0)) : (lo + hi) / 2; // 画面より猫が広いときは、中央に寄せる
      left += cx - cx0;
    }
    const gTop = sy - spot.y * h;
    const draw: PlacedGood = { id, key: `${n}-${id}`, left, top: gTop, w, h, foot: gTop + h };
    goods.push(draw);

    if (slot === undefined || !cat) return;
    used.add(slot);
    const cx = left + spot.x * w;
    const cy = gTop + spot.y * h;
    onSpot.set(slot, { left: cx - size * f.x, top: cy - size * f.y, size, foot: cy, acts: spot.acts, z: spot.z, goodFoot: draw.foot });
  });
  return { goods, cats: onSpot };
}
