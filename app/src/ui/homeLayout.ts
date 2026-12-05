// ホームの猫の配置。列には並べず、気ままにちらばって見えるようにする。
// 遠近：画面の下（手前）にいる猫ほど大きく、上（奥）ほど小さい。
// 重なり：猫ごとの、どの動き（ごろごろ・寝る・ひっくり返る…）の途中でも届く範囲を使って、手前の猫から順に置く。
// 置きたい場所がふさがっていたら、いちばん近い空きへずらす。だから、6匹までは動いている最中も猫どうしは重ならない。
// 7匹以上（7番目より後ろの場所を使うとき）は、奥に3匹、中に3匹、手前に2匹の3段に置く。整列して見えないように、同じ段でも高さを変える。
// 猫の大きさは6匹のときのまま。いちばん奥の猫の場所も6匹のときのままにする（奥の左の子だけは、少し下げる）。
// 動いている最中も猫どうしが重ならないように、猫ごとに「まわりの猫にかからずに再生できる動き」を決めて、それだけを再生する（Placed の acts）。
// 手前の段は大きくて混み合うので、できるだけ多くの動きが入るように横の位置を決める。
// 立ち姿さえ横に入らない組み合わせのときだけ、手前の段を少し縮める。
// 奥の猫は、背景の奥にいる人や像（top より上）に入り込まない。
// 画面に依存しない計算だけを置く（テストできるように）

export type Placed = { left: number; top: number; size: number; foot: number; acts?: string[] }; // acts：再生してよい動き（無ければ全部）
export type Area = readonly [number, number, number, number]; // 絵の中で猫がいる範囲 [左, 上, 右, 下]（絵の大きさに対する割合）
export type Shape = { still: Area; acts: Record<string, Area> }; // 立ち姿と、動きごとの全コマを合わせた範囲
export type Extent = { up: number; wide: number }; // 足元から上・横に広がる大きさ（大きさに対する割合）

// 6匹までの、スロット（0〜5）ごとの置きたい場所のめやす。x：中心の横位置（幅に対する割合）、depth：0＝いちばん奥、1＝いちばん手前
// 0番は手前の大きい場所。猫ごとに少しずつ、決まった量だけずらして、同じ猫は同じあたりにいるようにする
const ANCHORS = [
  { x: 0.3, depth: 0.97 },
  { x: 0.76, depth: 0.74 },
  { x: 0.17, depth: 0.55 },
  { x: 0.55, depth: 0.5 },
  { x: 0.84, depth: 0.28 },
  { x: 0.4, depth: 0.12 },
];
// 7匹以上の、段ごと（奥・中・手前）の、左から順の置き場所。slot はそこに入るスロット（0〜7）
// 整列して見えないように、同じ段でも高さ（depth）と横の位置（x）を1匹ずつ変える
const ROWS = [
  [{ slot: 6, x: 0.13, depth: 0.2 }, { slot: 5, x: 0.52, depth: 0.13 }, { slot: 4, x: 0.78, depth: 0.2 }],
  [{ slot: 2, x: 0.22, depth: 0.55 }, { slot: 3, x: 0.53, depth: 0.66 }, { slot: 1, x: 0.87, depth: 0.6 }],
  [{ slot: 0, x: 0.2, depth: 0.93 }, { slot: 7, x: 0.8, depth: 1 }],
];
// 奥の段の2匹を、いちばん奥の子（pin）よりどれだけ手前に置くか（左から順。床の奥行きに対する割合）
// 3段の置き場所の目安（スロット 0〜7 ごと）。グッズは、この場所に、猫の足元が来るように置く。x：中心の横位置（幅に対する割合）、depth：0＝奥、1＝手前
export const SEATS: { x: number; depth: number }[] = [];
ROWS.forEach((row) => row.forEach((s) => { SEATS[s.slot] = { x: s.x, depth: s.depth }; }));
// グッズのある部屋で、床の猫を、まず大きめに置いてみる倍率（入らなければ、入るまで縮める）
const GOODS_ROOM_SCALE = 1.5;
// グッズで狭くなるので、猫が重ならない広さは、動いたときの範囲より小さく見る（立ち姿どうしは重ならない。動いている最中は、少しかかることがある）
const GOODS_ROOM_EASE = 0.7;
const BACK_STEPS =[0.05, 0.09];
const BACK_LEFT_DROP = 0.08; // 奥の左の子は高く見えるので下げる幅（床の奥行きに対する割合。手前の子にかかるときは、その手前まで）
const NEAR = 0.41; // いちばん手前の猫の大きさ（幅に対する割合）
const FAR = 0.18; // 地平（top）の高さにいる猫の大きさ
const GAP = 5;
const BOTTOM = 6;
const SIDE_GAP = 3; // 手前の段で、猫どうしの間にあける幅
const STEP = 8;

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return ((h >>> 0) % 10000) / 10000;
}

type Box = { l: number; r: number; t: number; b: number };
const hit = (a: Box, b: Box) => a.l < b.r + GAP && b.l < a.r + GAP && a.t < b.b + GAP && b.t < a.b + GAP;

const sizeOf = (width: number, limit: number, floor: number, foot: number, k: number) =>
  width * (FAR + (NEAR - FAR) * Math.max(0, Math.min(1, (foot - limit) / Math.max(1, floor - limit)))) * k;

// top：背景の奥の物の下端。猫の頭はこれより上に出さない（部屋の高さに対する割合）
// shapeOf：猫の立ち姿と動きの範囲。7匹以上のとき、重ならない位置と、再生してよい動きを決めるのに使う
export function layoutHome(ids: (string | null)[], width: number, roomH: number, top: number, extentOf: (id: string) => Extent, footOf: (id: string) => number, shapeOf: ShapeOf = (id) => {
  const e = extentOf(id);
  return { still: [0.5 - e.wide / 2, footOf(id) - e.up, 0.5 + e.wide / 2, footOf(id)], acts: {} };
}, blocked: Obstacle[] = [], scale = 1): Placed[] { // scale：猫の大きさにかける倍率（重ならない範囲で、いちばん大きい倍率を homeFit.ts が探す）
  // 画面の左右の端で測る広がり：動きの全コマが届く範囲を、猫の中心から左右に測り、広い方（絵は左右対称ではない）
  const edgeOf = (id: string): Extent => {
    const sh = shapeOf(id);
    const a = [sh.still, ...Object.values(sh.acts)];
    return { up: 0, wide: 2 * Math.max(0.5 - Math.min(...a.map((r) => r[0])), Math.max(...a.map((r) => r[2])) - 0.5) };
  };
  // グッズのある部屋：猫の3段の置き場所（SEATS）を目安に、グッズと、グッズに乗った猫の動きの範囲を避けて、重ならないように置く。
  // 避けると置ききれないときだけ、ふだんの置き方に戻す（猫が消えないように）
  if (blocked.length > 0) {
    const r = scatter(ids, width, roomH, top, (id) => {
      // 動いたときの範囲は縮めて見るが、立ち姿の大きさより小さくはしない（立ち姿どうしは、必ず重ならない）
      const e = extentOf(id);
      const [l, t, r, b] = shapeOf(id).still;
      return { up: Math.max(e.up * GOODS_ROOM_EASE, b - t), wide: Math.max(e.wide * GOODS_ROOM_EASE, 2 * Math.max(0.5 - l, r - 0.5)) };
    }, footOf, blocked, SEATS, GOODS_ROOM_SCALE * scale, edgeOf).out;
    if (!r.some((p, i) => ids[i] && !p.size)) return r;
  }
  if (!ids.slice(ANCHORS.length).some(Boolean)) return scatter(ids, width, roomH, top, extentOf, footOf, [], ANCHORS, scale, edgeOf).out;
  return rows(ids, width, roomH, top, extentOf, footOf, shapeOf, scale);
}

type ShapeOf = (id: string) => Shape;
// 猫を置いてはいけない場所（グッズなど）。左・右・上・下の座標（部屋の中の px）
export type Obstacle = { l: number; r: number; t: number; b: number };

// 7匹以上：3匹・3匹・2匹の3段に置く
function rows(ids: (string | null)[], width: number, roomH: number, top: number, extentOf: (id: string) => Extent, footOf: (id: string) => number, shapeOf: ShapeOf, scale = 1): Placed[] {
  const limit = roomH * top;
  const floor = roomH - BOTTOM;
  const out: Placed[] = ids.map(() => ({ left: 0, top: 0, size: 0, foot: 0 }));
  // 猫の大きさは、1〜6番目の子だけを置いたときと同じ。そのときいちばん奥（上）にいる子（pin）は、同じ場所のまま
  const six = scatter(ids.slice(0, ANCHORS.length), width, roomH, top, extentOf, footOf, [], ANCHORS, scale);
  let pin = -1;
  six.out.forEach((p, i) => { if (p.size && (pin < 0 || p.foot < six.out[pin].foot)) pin = i; });

  // 段の中の並び。pin は、奥の段の、今の場所にいちばん近い列に入れる（入れ替わる子は、pin がいた所へ）
  const seats = ROWS.map((row) => row.map((s) => s.slot));
  if (pin >= 0) {
    const cx = (six.out[pin].left + six.out[pin].size / 2) / width;
    const col = ROWS[0].reduce((best, s, c) => (Math.abs(s.x - cx) < Math.abs(ROWS[0][best].x - cx) ? c : best), 0);
    const r = seats.findIndex((row) => row.includes(pin));
    const c = seats[r].indexOf(pin);
    seats[r][c] = seats[0][col];
    seats[0][col] = pin;
  }

  let step = 0; // 奥の段で、pin 以外の何匹目か
  ROWS.forEach((row, r) => row.forEach((seat, c) => {
    const i = seats[r][c];
    const id = ids[i];
    if (i === pin) { out[i] = { ...six.out[pin] }; return; }
    const behind = r === 0 && pin >= 0 ? BACK_STEPS[step++] : undefined;
    if (!id) return;
    const ext = extentOf(id);
    // 頭が奥の物に入らない高さまで下げる
    const clear = (from: number) => {
      let at = Math.min(floor, from);
      while (at < floor && at - ext.up * sizeOf(width, limit, floor, at, six.k) < limit) at = Math.min(floor, at + 1);
      return at;
    };
    const jitter = (hash(id + '#') - 0.5) * 0.01;
    // 奥の段は pin より手前にずらす。ほかの段は、決めた高さに置く
    const foot = behind === undefined
      ? clear(limit + (seat.depth + jitter) * (floor - limit))
      : Math.min(floor, clear(six.out[pin].foot) + (behind + jitter) * (floor - limit));
    const size = sizeOf(width, limit, floor, foot, six.k);
    const edge = (ext.wide * size) / 2; // 動きの途中でも、画面の左右からはみ出さない
    const cx = Math.max(edge, Math.min(width - edge, width * (seat.x + (hash(id) - 0.5) * 0.04)));
    out[i] = { size, foot, left: cx - size / 2, top: foot - size * footOf(id) };
  }));
  const left = seats[0][0];
  if (ids[left]) {
    // すぐ手前（中の段の左）の子の頭にかからないところまで
    const next = seats[1][0];
    const head = ids[next] ? out[next].top + shapeOf(ids[next]!).still[1] * out[next].size : floor;
    const by = Math.max(0, Math.min(BACK_LEFT_DROP * (floor - limit), head - SIDE_GAP - out[left].foot));
    out[left] = lower(out[left], ids[left]!, by, width, (foot) => sizeOf(width, limit, floor, foot, six.k), floor, footOf);
  }
  const front = seats[seats.length - 1].filter((i) => ids[i]).map((i) => ({ at: out[i], id: ids[i]! }));
  spreadFront(front, width, footOf, shapeOf);
  apart(ids, out, width, shapeOf);
  allowActs(ids, out, width, shapeOf);
  return out;
}

// 置いた猫を手前（下）へ by だけずらす。大きさは、ずらした先の高さに合わせる
function lower(at: Placed, id: string, by: number, width: number, sizeAt: (foot: number) => number, floor: number, footOf: (id: string) => number): Placed {
  const foot = Math.min(floor, at.foot + by);
  const size = sizeAt(foot);
  const center = Math.max(size / 2, Math.min(width - size / 2, at.left + at.size / 2));
  return { size, foot, left: center - size / 2, top: foot - size * footOf(id) };
}

// 横に並ぶ手前の猫（左から順）の位置を決める。まず立ち姿の幅を確保し、画面の幅に余りがあるぶんだけ、動きに使う幅を広げていく
// （動きの少ない猫から順に、幅の増え方がいちばん小さい動きを足す）。確保した幅が重ならないように、必要なぶんだけ横にずらす。
// 立ち姿だけでも幅に入らないときは、全員を同じ割合で縮める
function spreadFront(row: { at: Placed; id: string }[], width: number, footOf: (id: string) => number, shapeOf: ShapeOf) {
  const room = width - SIDE_GAP * Math.max(0, row.length - 1);
  const standing = row.reduce((sum, c) => sum + (shapeOf(c.id).still[2] - shapeOf(c.id).still[0]) * c.at.size, 0);
  const k = standing > 0 ? Math.min(1, room / standing) : 1;
  const cats = row.map((c) => {
    const center = c.at.left + c.at.size / 2;
    c.at.size *= k;
    c.at.top = c.at.foot - c.at.size * footOf(c.id);
    c.at.left = center - c.at.size / 2;
    const { still, acts } = shapeOf(c.id);
    return { c, l: still[0], r: still[2], rest: Object.values(acts), taken: 0 };
  });
  for (;;) {
    const spare = room - cats.reduce((sum, a) => sum + (a.r - a.l) * a.c.at.size, 0);
    let pick: { a: (typeof cats)[number]; n: number; cost: number } | null = null;
    for (const a of cats) {
      a.rest.forEach((area, n) => {
        const cost = (Math.max(a.r, area[2]) - Math.min(a.l, area[0]) - (a.r - a.l)) * a.c.at.size;
        if (cost > spare + 0.01) return;
        if (!pick || a.taken < pick.a.taken || (a.taken === pick.a.taken && cost < pick.cost)) pick = { a, n, cost };
      });
    }
    if (!pick) break;
    const { a, n } = pick as { a: (typeof cats)[number]; n: number };
    const [area] = a.rest.splice(n, 1);
    a.l = Math.min(a.l, area[0]);
    a.r = Math.max(a.r, area[2]);
    a.taken += 1;
  }
  const boxes = cats.map((a) => ({ a, w: (a.r - a.l) * a.c.at.size, x: a.c.at.left + a.l * a.c.at.size }));
  // 左から順に、左の猫より右へ。次に右から順に、右の猫と画面の右端より左へ
  let from = 0;
  for (const b of boxes) { b.x = Math.max(b.x, from); from = b.x + b.w + SIDE_GAP; }
  let to = width;
  for (const b of [...boxes].reverse()) { b.x = Math.min(b.x, to - b.w); to = b.x - SIDE_GAP; }
  for (const b of boxes) b.a.c.at.left = b.x - b.a.l * b.a.c.at.size;
}

// 立ち姿の絵が重なっている猫がいたら、奥の猫を横にずらして離す（段の位置は変えない）。ずらす先は、画面の中で、どの猫にもかからない、いちばん近い所。
// そんな所がなければ、動かさない（猫の大きさは変えない。それでも重なるときは、homeFit.ts が全体を小さくして置き直す）
function apart(ids: (string | null)[], out: Placed[], width: number, shapeOf: ShapeOf) {
  const box = (i: number, dx = 0): Box => { const a = shapeOf(ids[i]!).still; const p = out[i]; return { l: p.left + dx + a[0] * p.size, r: p.left + dx + a[2] * p.size, t: p.top + a[1] * p.size, b: p.top + a[3] * p.size }; };
  const live = ids.flatMap((id, i) => (id && out[i].size ? [i] : []));
  const clash = (a: Box, b: Box) => a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;
  for (let pass = 0; pass < 24; pass++) {
    let moved = false;
    for (const i of live) for (const j of live) {
      if (i >= j) continue;
      const [far, near] = out[i].foot <= out[j].foot ? [i, j] : [j, i];
      if (!clash(box(far), box(near))) continue;
      const a = box(far);
      const b = box(near);
      // ずらす先の候補：手前の猫の右側・左側（ほかにかかる猫の端もふくめる）
      const edges = live.filter((k) => k !== far && clash({ ...a, l: -width, r: width * 2 }, box(k))).flatMap((k) => [box(k).r + 1 - a.l, -(a.r - (box(k).l - 1))]);
      const ok = [...new Set([b.r + 1 - a.l, -(a.r - (b.l - 1)), ...edges])]
        .filter((dx) => a.l + dx >= 0 && a.r + dx <= width && live.every((k) => k === far || !clash(box(far, dx), box(k))))
        .sort((x, y) => Math.abs(x) - Math.abs(y))[0];
      if (ok === undefined) continue; // 逃げ場がなければ、そのまま（全体を小さくして置き直すのは homeFit.ts）
      out[far].left += ok;
      moved = true;
    }
    if (!moved) break;
  }
}

// 猫ごとに、再生してよい動きを決める。その動きの範囲が、画面の左右からはみ出さず、ほかの猫が使う範囲に
// （立ち姿どうしがもともと重なっているぶんより多くは）かからないものを許す。許した動きの範囲は、その猫が使う範囲に加える
function allowActs(ids: (string | null)[], out: Placed[], width: number, shapeOf: ShapeOf) {
  const boxOf = (p: Placed, a: Area): Box => ({ l: p.left + a[0] * p.size, t: p.top + a[1] * p.size, r: p.left + a[2] * p.size, b: p.top + a[3] * p.size });
  const cats = ids.flatMap((id, i) => {
    if (!id || !out[i].size) return [];
    const { still, acts } = shapeOf(id);
    const used = [boxOf(out[i], still)]; // この猫が使う範囲（立ち姿と、許した動き）
    return [{ at: out[i], used, rest: Object.entries(acts), ok: [] as string[] }];
  });
  const shared = (a: Box, b: Box) => Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t));
  // 1匹に偏らないように、1匹1つずつ順番に決める
  while (cats.some((c) => c.rest.length)) {
    for (const c of cats) {
      while (c.rest.length) {
        const [kind, area] = c.rest.shift()!;
        const box = boxOf(c.at, area);
        const still = c.used[0];
        const inside = box.l >= Math.min(0, still.l) - 0.5 && box.r <= Math.max(width, still.r) + 0.5;
        const clear = cats.every((o) => o === c || o.used.every((u) => shared(box, u) <= shared(still, o.used[0]) + 0.5));
        if (inside && clear) { c.used.push(box); c.ok.push(kind); break; }
      }
    }
  }
  for (const c of cats) c.at.acts = c.ok;
}

// 6匹まで：ちらばって置く。k は、全員を置くために縮めた倍率
function scatter(ids: (string | null)[], width: number, roomH: number, top: number, extentOf: (id: string) => Extent, footOf: (id: string) => number, blocked: Obstacle[] = [], anchors: { x: number; depth: number }[] = ANCHORS, k0 = 1, edgeOf: (id: string) => Extent = extentOf): { out: Placed[]; k: number } {
  const limit = roomH * top;
  const floor = roomH - BOTTOM; // 足元がいちばん手前にこられる高さ
  const out: Placed[] = ids.map(() => ({ left: 0, top: 0, size: 0, foot: 0 }));

  // 手前の猫から順に置く（手前の猫が先に場所をとる）
  const order = ids.map((_, i) => i).filter((i) => ids[i]).sort((a, b) => anchors[b].depth - anchors[a].depth);
  let k = k0; // 全体の縮み具合。置けない猫がいたら小さくして、やり直す
  for (let attempt = 0; attempt < 16; attempt++) {
    const placed: Box[] = [...blocked];
    let ok = true;
    for (const i of order) {
      const id = ids[i]!;
      const ext = extentOf(id);
      const a = anchors[i];
      const wantX = width * Math.max(0.08, Math.min(0.92, a.x + (hash(id) - 0.5) * 0.14));
      const wantDepth = Math.max(0.04, Math.min(1, a.depth + (hash(id + '#') - 0.5) * 0.1));
      const wantFoot = limit + wantDepth * (floor - limit);
      // 置きたい場所から近い順に、空いている場所をさがす
      let best: { cx: number; foot: number; size: number; box: Box } | null = null;
      let bestCost = Infinity;
      for (let dy = -floor; dy <= floor; dy += STEP) {
        const foot = wantFoot + dy;
        if (foot > floor) continue;
        const size = sizeOf(width, limit, floor, foot, k);
        if (foot - ext.up * size < limit) continue; // 頭が奥の物に入る
        const half = (ext.wide * size) / 2;
        const edge = (edgeOf(id).wide * size) / 2; // 画面の左右の端は、動いたときの範囲の全部で測る（重なりの判定のように縮めない）
        for (let dx = -width; dx <= width; dx += STEP) {
          const cx = wantX + dx;
          if (cx - edge < 0 || cx + edge > width) continue;
          const cost = dx * dx + dy * dy * 1.4;
          if (cost >= bestCost) continue;
          const box = { l: cx - half, r: cx + half, t: foot - ext.up * size, b: foot };
          if (placed.some((p) => hit(box, p))) continue;
          best = { cx, foot, size, box };
          bestCost = cost;
        }
      }
      if (!best) { ok = false; break; }
      placed.push(best.box);
      out[i] = { size: best.size, foot: best.foot, left: best.cx - best.size / 2, top: best.foot - best.size * footOf(id) };
    }
    if (ok) return { out, k };
    k *= 0.93;
  }
  return { out, k };
}
