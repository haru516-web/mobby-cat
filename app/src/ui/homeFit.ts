import { layoutGoods, type PlacedGood, type SpotCat } from './goodsLayout';
import { layoutHome, type Area, type Extent, type Obstacle, type Placed, type Shape } from './homeLayout';

// ホームの猫とグッズを、重ならない範囲でいちばん大きく置く。
// 大きさの倍率を 1（スマホ。iPad など広い画面は 1.5）から少しずつ小さくして、そのたびに置いてみて、最初に「はみ出しも重なりも無い」置き方になったものを使う。
// 重なりの基準：猫どうし・猫とグッズは、絵が少しでもかぶったらだめ。ただし、奥のキャットタワーに手前の猫がかかるのは、タワーの高さの 45% までなら、よい。
// グッズに乗った猫は、立ち姿を見せず、寝る・ごろごろをくり返すので、その全コマの範囲で測る。
// 画面に依存しない計算だけを置く（テストできるように）

export type HomeFit = { goods: PlacedGood[]; cats: Placed[]; spot: Map<number, SpotCat>; scale: number; clean: boolean };

type Box = { l: number; r: number; t: number; b: number };
const TABLET_W = 600; // この幅以上は、iPad など広い画面。空きが多いので、1 より大きくしてもよい
const TABLET_MAX = 1.5; // 広い画面で、いちばん大きくしてみる倍率
const STEPS = 18; // 試す回数
const SHRINK = 0.92; // 1回ごとに小さくする割合
const TOWER_COVER = 0.45;

const boxOf = (p: Placed, a: Area): Box => ({ l: p.left + a[0] * p.size, t: p.top + a[1] * p.size, r: p.left + a[2] * p.size, b: p.top + a[3] * p.size });
const union = (areas: Area[]): Area => [Math.min(...areas.map((a) => a[0])), Math.min(...areas.map((a) => a[1])), Math.max(...areas.map((a) => a[2])), Math.max(...areas.map((a) => a[3]))];
const hit = (a: Box, b: Box) => a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;

export type HomeInput = {
  roomSlots: (string | null)[]; // 部屋の8つのスロットの猫
  goodsIds: string[];
  width: number;
  roomH: number;
  top: number; // 猫の頭が出てはいけない高さ（部屋の高さに対する割合）
  footStill: (id: string) => [number, number]; // 立ち姿の足元 [高さ, 横]
  extentOf: (id: string) => Extent;
  shapeOf: (id: string) => Shape;
  tower?: { x: number; y: number };
  isTower: (goodsId: string) => boolean;
};

// 動かない（立ち姿の）範囲。グッズに乗った猫は、寝る・ごろごろの全コマの範囲
const bodyOf = (shape: Shape, p: Placed, onGoods: boolean): Box => {
  if (!onGoods) return boxOf(p, shape.still);
  const moving = ['sleep', 'roll'].map((k) => shape.acts[k]).filter(Boolean);
  return boxOf(p, moving.length ? union(moving) : shape.still);
};

function place(inp: HomeInput, scale: number) {
  const { roomSlots, goodsIds, width, roomH, top, footStill, extentOf, shapeOf, tower } = inp;
  const gl = layoutGoods(goodsIds, roomSlots, width, roomH, top, (id) => ({ x: footStill(id)[1], y: footStill(id)[0] }), tower, (id) => { const a = union([shapeOf(id).still, ...Object.values(shapeOf(id).acts)]); return [a[0], a[2]]; }, scale);
  const blocked: Obstacle[] = gl.goods.map((g) => ({ l: g.left, r: g.left + g.w, t: g.top, b: g.foot }));
  gl.cats.forEach((c, slot) => { const b = bodyOf(shapeOf(roomSlots[slot]!), c, true); blocked.push(b); });
  const floor = layoutHome(roomSlots.map((id, i) => (gl.cats.has(i) ? null : id)), width, roomH, top, extentOf, (id) => footStill(id)[0], shapeOf, blocked, blocked.length ? 1 : scale); // グッズのある部屋の床の猫は、置ける場所に合わせて自分で大きさを決める（倍率はグッズ側だけ）
  const cats = floor.map((p, i) => gl.cats.get(i) ?? p);
  return { gl, cats };
}

// はみ出し・かぶり・置けない猫が、あるか
export function problemsOf(inp: HomeInput, gl: { goods: PlacedGood[]; cats: Map<number, SpotCat> }, cats: Placed[]): number {
  const { roomSlots, width, shapeOf } = inp;
  let n = 0;
  cats.forEach((p, i) => {
    const id = roomSlots[i];
    if (!id) return;
    if (!p.size) { n++; return; }
    const sh = shapeOf(id);
    const on = gl.cats.has(i);
    const areas = on ? [union(['sleep', 'roll'].map((k) => sh.acts[k]).filter(Boolean).concat(sh.still))] : [sh.still, ...(p.acts ?? Object.keys(sh.acts)).map((k) => sh.acts[k]).filter(Boolean)];
    for (const a of areas) { const b = boxOf(p, a); if (b.l < -0.5 || b.r > width + 0.5) { n++; break; } }
  });
  const live = roomSlots.flatMap((id, i) => (id && cats[i].size ? [i] : []));
  for (const i of live) {
    const bi = bodyOf(shapeOf(roomSlots[i]!), cats[i], gl.cats.has(i));
    for (const j of live) if (j > i && hit(bi, bodyOf(shapeOf(roomSlots[j]!), cats[j], gl.cats.has(j)))) n++;
    if (!gl.cats.has(i)) for (const g of gl.goods) {
      const gb: Box = { l: g.left, r: g.left + g.w, t: g.top, b: g.foot };
      if (!hit(bi, gb)) continue;
      // 奥のキャットタワーに、手前の猫が下からかかるだけなら、よい
      const behindTower = inp.isTower(g.id) && g.foot < cats[i].foot;
      if (!(behindTower && Math.min(gb.b, bi.b) - Math.max(gb.t, bi.t) <= TOWER_COVER * (gb.b - gb.t))) n++;
    }
  }
  return n;
}


export function fitHome(inp: HomeInput): HomeFit {
  let scale = inp.width >= TABLET_W ? TABLET_MAX : 1;
  let best: HomeFit | undefined;
  let fallback: HomeFit | undefined;
  for (let i = 0; i < STEPS; i++, scale *= SHRINK) {
    const { gl, cats } = place(inp, scale);
    const cur: HomeFit = { goods: gl.goods, cats, spot: gl.cats, scale, clean: problemsOf(inp, gl, cats) === 0 };
    fallback = cur;
    if (cur.clean && !best) { best = cur; break; } // 重ならずに置ける、いちばん大きい倍率を使う（猫の合計で選ぶと、猫の並びしだいでグッズが小さくなりすぎる）
  }
  return best ?? fallback!;
}

// 横長の部屋（worldW）へ広げる：大きさはそのままで、横の位置だけを引き伸ばす（間は広がるだけなので、重ならない）。
// グッズに乗った猫は、そのグッズと一緒に動かす
export function spreadFit(fit: HomeFit, width: number, worldW: number): HomeFit {
  if (worldW <= width) return fit;
  const k = worldW / width;
  const shift = (left: number, w: number) => (left + w / 2) * (k - 1);
  const goods = fit.goods.map((g) => ({ ...g, left: g.left + shift(g.left, g.w) }));
  const cats = fit.cats.map((p, i) => {
    const spot = fit.spot.get(i);
    if (!spot) return { ...p, left: p.left + shift(p.left, p.size) };
    const center = p.left + p.size / 2;
    const under = fit.goods.filter((g) => g.foot === spot.goodFoot).sort((a, b) => Math.abs(a.left + a.w / 2 - center) - Math.abs(b.left + b.w / 2 - center))[0];
    return { ...p, left: p.left + (under ? shift(under.left, under.w) : shift(p.left, p.size)) };
  });
  return { ...fit, goods, cats };
}

// 猫が少ない部屋（グッズなし）は、端のボタンや説明に被らないように、まん中にまとめて置く。
// 横に並びきるなら中央の1列、並びきらなければ中央の縦1列
export const FEW_CATS = 3;
const FEW_GAP = 8;
const FEW_CENTER = 0.55; // 部屋の高さに対する、猫の中心の位置
export function centerFew(fit: HomeFit, width: number, worldW: number, roomH: number): HomeFit {
  const live = fit.cats.flatMap((p, i) => (p.size ? [i] : []));
  if (!live.length || live.length > FEW_CATS || fit.goods.length) return fit;
  const sizes = live.map((i) => fit.cats[i].size);
  const sum = sizes.reduce((a, b) => a + b, 0) + FEW_GAP * (live.length - 1);
  const row = sum <= width - 24;
  let at = row ? (worldW - sum) / 2 : Math.max(0, roomH * FEW_CENTER - sum / 2);
  const cats = [...fit.cats];
  for (const i of live) {
    const p = fit.cats[i];
    const left = row ? at : (worldW - p.size) / 2;
    const top = row ? Math.min(roomH - p.size, roomH * FEW_CENTER - p.size / 2) : at;
    cats[i] = { ...p, left, top, foot: p.foot + (top - p.top) };
    at += p.size + FEW_GAP;
  }
  return { ...fit, cats };
}
