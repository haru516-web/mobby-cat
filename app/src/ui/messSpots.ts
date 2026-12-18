// ホームの汚れの置き場所。元の場所（want）を目安に、猫・グッズ・ほかの汚れを避けて置く。
// 空きがないときは、重なりがいちばん小さい所にする（猫の顔より、足元やグッズに重ねる）。
// 画面に依存しない計算だけを置く（テストできるように）

export type Box = { l: number; t: number; r: number; b: number; weight: number }; // weight：重なりを避けたい強さ
export type Spot = { left: number; top: number };
export type Want = { id: number; size: number; x: number; y: number }; // x, y：置ける範囲の中の位置（0〜1）

const STEP = 10;
const PAD = 0.1; // 汚れの絵のまわりの余白（大きさに対する割合）
export const MESS_WEIGHT = 2;

const overlap = (a: Box, l: number, t: number, r: number, b: number) => Math.max(0, Math.min(a.r, r) - Math.max(a.l, l)) * Math.max(0, Math.min(a.b, b) - Math.max(a.t, t));
export const boxOfSpot = (s: Spot, size: number): Box => ({ l: s.left + size * PAD, t: s.top + size * PAD, r: s.left + size * (1 - PAD), b: s.top + size * (1 - PAD), weight: MESS_WEIGHT });

/** keep：すでに場所が決まっている汚れ（動かさない）。それ以外を、順に置く */
export function placeMess(wants: Want[], obstacles: Box[], area: { width: number; top: number; bottom: number }, keep: Record<number, Spot> = {}): Record<number, Spot> {
  const out: Record<number, Spot> = {};
  const taken = [...obstacles];
  for (const w of wants) if (keep[w.id]) { out[w.id] = keep[w.id]; taken.push(boxOfSpot(keep[w.id], w.size)); }
  for (const w of wants) {
    if (out[w.id]) continue;
    const maxL = Math.max(0, area.width - w.size);
    const maxT = Math.max(area.top, area.bottom - w.size);
    const want = { left: w.x * maxL, top: area.top + w.y * (maxT - area.top) };
    let best = want;
    let bestCost = Infinity;
    let bestFar = Infinity;
    const consider = (left: number, top: number) => {
      const far = (left - want.left) ** 2 + (top - want.top) ** 2;
      const b = boxOfSpot({ left, top }, w.size);
      let cost = 0;
      for (const o of taken) cost += overlap(o, b.l, b.t, b.r, b.b) * o.weight;
      if (cost < bestCost || (cost === bestCost && far < bestFar)) { best = { left, top }; bestCost = cost; bestFar = far; }
    };
    consider(want.left, want.top);
    if (bestCost > 0) for (let left = 0; left <= maxL; left += STEP) for (let top = area.top; top <= maxT; top += STEP) consider(left, top);
    out[w.id] = best;
    taken.push(boxOfSpot(best, w.size));
  }
  return out;
}
