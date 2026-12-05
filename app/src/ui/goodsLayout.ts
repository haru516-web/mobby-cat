import { GOODS_BY_ID, GOODS_SEATS, TOWER_SEAT } from '../data/goods';
import { SEATS } from './homeLayout';
import type { Placed } from './homeLayout';

// ホームのグッズの配置。画面に依存しない計算だけを置く。
// グッズは、猫の3段の置き場所（SEATS）に置く：キャットタワーは奥の段のいちばん右、ほかは手前の段の左から、そのあと中の段の左。
// 猫は、グッズの遊ぶ場所（spot）に乗る。グッズごとに、その置き場所のスロットの猫（いなければ、まだ使っていない後ろの猫）が使う。

export type PlacedGood = { id: string; key: string; left: number; top: number; w: number; h: number; foot: number };
export type SpotCat = Placed & { z: 'front' | 'behind'; goodFoot: number };

const BOTTOM = 6;
const FRONT_BOOST = 1.3;
const CAT_CELL = 512; // 猫の絵の元の大きさ（px）。spots.json の scale は、これに対する倍率（グッズの画像の px で測る）

export function layoutGoods(
  ids: string[],
  cats: (string | null)[],
  width: number,
  roomH: number,
  top: number,
  footOf: (id: string) => { x: number; y: number }, // 猫の絵の中の、足元の中心（絵に対する割合）
  tower?: { x: number; y: number }, // キャットタワーの猫の足元の場所（ログイン記録ボタンの横）。無ければ、奥の段の右
): { goods: PlacedGood[]; cats: Map<number, SpotCat> } {
  const limit = roomH * top;
  const floor = roomH - BOTTOM;
  const goods: PlacedGood[] = [];
  const onSpot = new Map<number, SpotCat>();
  const used = new Set<number>();

  // 置く順：キャットタワー（1つ）、そのあと、ほかのグッズを置いた順
  const known = ids.filter((id) => GOODS_BY_ID[id]);
  const order = [...known.filter((id) => GOODS_BY_ID[id].unique).slice(0, 1), ...known.filter((id) => !GOODS_BY_ID[id].unique)];
  let next = 0;
  order.forEach((id, n) => {
    const g = GOODS_BY_ID[id];
    const seat = g.unique ? TOWER_SEAT : GOODS_SEATS[next++];
    if (seat === undefined) return;
    const at = SEATS[seat];
    const sy = g.unique && tower ? tower.y : limit + at.depth * (floor - limit); // 猫の足元の高さ
    const sx = g.unique && tower ? tower.x : at.x * width;
    const spot = g.spots[0];
    // 遠近：奥ほど小さく、手前ほど大きく
    // 手前の段（いちばん手前）のグッズは、乗っている猫ごと、もう少し大きく見せる
    const w = width * g.width * (0.8 + 0.4 * at.depth) * (at.depth > 0.9 ? FRONT_BOOST : 1);
    const h = (w * g.h) / g.w;
    // 遊ぶ場所が置き場所に来るように置く。画面の外にはみ出さない
    const left = Math.max(0, Math.min(width - w, sx - spot.x * w));
    const gTop = sy - spot.y * h;
    const draw: PlacedGood = { id, key: `${n}-${id}`, left, top: gTop, w, h, foot: gTop + h };
    goods.push(draw);

    // この場所を使う猫：その置き場所のスロットの猫。いなければ、まだ使っていない、いちばん後ろのスロットの猫
    const free = cats.flatMap((c, i) => (c && !used.has(i) ? [i] : []));
    const slot = cats[seat] && !used.has(seat) ? seat : free[free.length - 1];
    if (slot === undefined) return;
    used.add(slot);
    const cat = cats[slot]!;
    const size = (w / g.w) * CAT_CELL * spot.scale;
    const f = footOf(cat);
    const cx = left + spot.x * w;
    const cy = gTop + spot.y * h;
    onSpot.set(slot, { left: cx - size * f.x, top: cy - size * f.y, size, foot: cy, acts: spot.acts, z: spot.z, goodFoot: draw.foot });
  });
  return { goods, cats: onSpot };
}
