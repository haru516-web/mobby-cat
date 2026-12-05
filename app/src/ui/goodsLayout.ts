import { GOODS_ANCHORS, GOODS_BY_ID, GOODS_FRONT_ANCHOR } from '../data/goods';
import type { Placed } from './homeLayout';

// ホームのグッズの配置。画面に依存しない計算だけを置く。
// グッズは床に置く（手前ほど大きい）。猫は、グッズの遊ぶ場所（spot）に乗る。
// 遊ぶ場所を使う猫は、部屋の猫を並び順に、遊ぶ場所の数だけ。残りの猫は、ふだんどおり床に置く。

export type PlacedGood = { id: string; key: string; left: number; top: number; w: number; h: number; foot: number };
export type SpotCat = Placed & { z: 'front' | 'behind'; goodFoot: number };

const BOTTOM = 6;
const CAT_CELL = 512; // 猫の絵の元の大きさ（px）。spots.json の scale は、これに対する倍率（グッズの画像の px で測る）

export function layoutGoods(
  ids: string[],
  cats: (string | null)[],
  width: number,
  roomH: number,
  top: number,
  footOf: (id: string) => { x: number; y: number }, // 猫の絵の中の、足元の中心（絵に対する割合）
): { goods: PlacedGood[]; cats: Map<number, SpotCat> } {
  const limit = roomH * top;
  const floor = roomH - BOTTOM;
  const goods: PlacedGood[] = [];
  const spots: { draw: PlacedGood; front: boolean; spot: (typeof GOODS_BY_ID)[string]['spots'][number] }[] = [];
  let next = 0; // 手前の猫専用でないグッズの、何番目か

  ids.slice(0, GOODS_ANCHORS.length).forEach((id, i) => {
    const g = GOODS_BY_ID[id];
    if (!g) return;
    const a = g.frontCat ? GOODS_FRONT_ANCHOR : GOODS_ANCHORS[next++];
    const foot = limit + a.depth * (floor - limit);
    // 遠近：奥ほど小さく、手前ほど大きく
    let w = width * g.width * (0.8 + 0.4 * a.depth);
    let h = (w * g.h) / g.w;
    if (h > foot) { w *= foot / h; h = foot; } // 部屋の上にはみ出さない
    const left = Math.max(0, Math.min(width - w, a.x * width - w / 2));
    const draw: PlacedGood = { id, key: `${i}-${id}`, left, top: foot - h, w, h, foot };
    goods.push(draw);
    g.spots.filter((spot) => !g.use || g.use.includes(spot.id)).forEach((spot) => spots.push({ draw, front: !!g.frontCat, spot }));
  });

  const onSpot = new Map<number, SpotCat>();
  // 手前の猫専用の場所には、いちばん手前の猫（最初の場所の猫）。ほかの場所には、残りの猫を並び順に
  const free = cats.flatMap((id, i) => (id ? [i] : []));
  const hasFront = spots.some((s) => s.front);
  const front = hasFront ? free[0] : undefined;
  const rest = hasFront ? free.slice(1) : free;
  let frontUsed = false;
  spots.forEach(({ draw, front: forFront, spot }) => {
    let slot: number | undefined;
    if (forFront) { slot = frontUsed ? undefined : front; if (slot !== undefined) frontUsed = true; }
    else slot = rest.shift();
    if (slot === undefined) return;
    const id = cats[slot]!;
    const g = GOODS_BY_ID[draw.id];
    const size = (draw.w / g.w) * CAT_CELL * spot.scale;
    const f = footOf(id);
    const cx = draw.left + spot.x * draw.w;
    const cy = draw.top + spot.y * draw.h;
    onSpot.set(slot, { left: cx - size * f.x, top: cy - size * f.y, size, foot: cy, acts: spot.acts, z: spot.z, goodFoot: draw.foot });
  });
  return { goods, cats: onSpot };
}
