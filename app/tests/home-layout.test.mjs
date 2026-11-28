import test from 'node:test';
import assert from 'node:assert/strict';
import { layoutHome } from '../src/ui/homeLayout.ts';

// 猫ごとの広がり（足元から上・横。大きさに対する割合）：立ち姿は縦長、ごろごろ・寝る姿は横に広い
const EXTENT = { a: { up: 0.78, wide: 0.78 }, b: { up: 0.7, wide: 0.95 }, c: { up: 0.75, wide: 0.9 }, d: { up: 0.8, wide: 0.8 }, e: { up: 0.72, wide: 0.92 }, f: { up: 0.76, wide: 0.85 } };
const ids = ['a', 'b', 'c', 'd', 'e', 'f'];
const extent = (id) => EXTENT[id];
const foot = () => 0.9;

// 猫の動きの途中でも届く範囲（足元から上・横）
const box = (p, id) => ({ l: p.left + p.size / 2 - (EXTENT[id].wide * p.size) / 2, r: p.left + p.size / 2 + (EXTENT[id].wide * p.size) / 2, t: p.foot - EXTENT[id].up * p.size, b: p.foot });
const overlap = (x, y) => x.l < y.r && y.l < x.r && x.t < y.b && y.t < x.b;

for (const [width, roomH, top] of [[393, 573, 0.4], [430, 640, 0.44], [360, 440, 0.4], [375, 520, 0.27], [440, 700, 0.42]]) {
  test(`cats never overlap in any pose, nearer cats are bigger (${width}x${roomH}, top ${top})`, () => {
    const placed = layoutHome(ids, width, roomH, top, extent, foot);
    for (let i = 0; i < ids.length; i++) {
      const bi = box(placed[i], ids[i]);
      assert.ok(bi.l >= -0.5 && bi.r <= width + 0.5, `cat ${i} stays inside the width`);
      assert.ok(bi.b <= roomH, `cat ${i} stays above the room bottom`);
      for (let j = i + 1; j < ids.length; j++) assert.ok(!overlap(bi, box(placed[j], ids[j])), `cats ${i} and ${j} do not overlap`);
    }
    // 画面の下にいる（足元が低い）猫ほど大きい
    for (let i = 0; i < ids.length; i++) for (let j = 0; j < ids.length; j++) if (placed[i].foot > placed[j].foot + 1) assert.ok(placed[i].size >= placed[j].size - 0.01, `cat ${i} is nearer, so not smaller than ${j}`);
    // いちばん奥の猫の頭は、背景の奥の物（top）より上に出ない
    for (let i = 0; i < ids.length; i++) assert.ok(box(placed[i], ids[i]).t >= roomH * top - 0.5, `cat ${i} stays below the back of the room`);
  });
}

test('with fewer cats the remaining ones still do not overlap', () => {
  const some = ['a', null, 'c', null, 'e', 'f'];
  const placed = layoutHome(some, 393, 573, 0.4, extent, foot);
  const live = some.map((id, i) => (id ? box(placed[i], id) : null));
  for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) if (live[i] && live[j]) assert.ok(!overlap(live[i], live[j]));
});

test('cats are scattered, not lined up in rows, and the same cat stays in the same spot', () => {
  const placed = layoutHome(ids, 393, 573, 0.4, extent, foot);
  const feet = placed.map((p) => Math.round(p.foot / 14));
  assert.ok(new Set(feet).size >= 5, 'feet are at (almost) all different depths, so no row of cats');
  const again = layoutHome(ids, 393, 573, 0.4, extent, foot);
  assert.deepEqual(again, placed);
});

const eight = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const extent8 = (id) => EXTENT[id] ?? EXTENT[ids[eight.indexOf(id) - 6]];
const SIZES = [[393, 573, 0.4], [430, 640, 0.44], [375, 400, 0.41], [440, 676, 0.41], [320, 560, 0.4]];
const spot = ({ left, top, size, foot }) => ({ left, top, size, foot });

for (const [width, roomH, top] of SIZES.slice(0, 4)) {
  test(`eight cats stand 3, 3 and 2 at uneven heights, same size as six (${width}x${roomH}, top ${top})`, () => {
    const six = layoutHome(eight.slice(0, 6), width, roomH, top, extent8, foot);
    const all = layoutHome(eight, width, roomH, top, extent8, foot, () => ({ still: [0.15, 0.15, 0.85, 0.9], acts: {} })); // 立ち姿は、動きの範囲より狭い
    const back = six.reduce((m, p) => (p.foot < m.foot ? p : m));
    const at = six.indexOf(back);
    // 奥の段の左の子だけは少し下げる。いちばん奥の子がそこにいなければ、場所は変わらない
    const backRow = [...all].sort((a, b) => a.foot - b.foot).slice(0, 3);
    const leftmost = backRow.reduce((m, p) => (p.left + p.size / 2 < m.left + m.size / 2 ? p : m));
    if (all[at] === leftmost) assert.ok(all[at].foot > back.foot + (roomH - 6 - roomH * top) * 0.07, 'the back-left cat is lowered');
    else assert.deepEqual(spot(all[at]), spot(back), 'the back cat does not move');
    const sizePerDepth = (p) => p.size / (0.18 + 0.23 * ((p.foot - roomH * top) / (roomH - 6 - roomH * top)));
    for (let i = 0; i < eight.length; i++) {
      assert.ok(all[i].size > 0, `cat ${i} is placed`);
      assert.ok(Math.abs(sizePerDepth(all[i]) - sizePerDepth(back)) < 0.01, `cat ${i} is not shrunk`);
      assert.ok(all[i].foot >= back.foot, `cat ${i} is not behind where the back cat of six was`);
      const e = extent8(eight[i]);
      assert.ok(all[i].foot - e.up * all[i].size >= roomH * top - 0.5, `cat ${i} stays below the back of the room`);
      assert.ok(all[i].foot <= roomH, `cat ${i} stays above the room bottom`);
    }
    // 足元の高さで奥から 3・3・2 匹に分けると、段どうしは混ざらず、段の中は横に離れ、高さはそろわない
    const order = [...all].sort((a, b) => a.foot - b.foot);
    const unit = roomH - 6 - roomH * top;
    [order.slice(0, 3), order.slice(3, 6), order.slice(6)].forEach((row, r) => {
      const xs = row.map((p) => p.left + p.size / 2).sort((a, b) => a - b);
      for (let j = 1; j < xs.length; j++) assert.ok(xs[j] - xs[j - 1] > width * 0.15, `row ${r} is spread across`);
      assert.ok(row.at(-1).foot - row[0].foot > unit * 0.025, `row ${r} does not stand in a straight line`);
    });
    const front = [all[0], all[7]];
    assert.ok(Math.min(...front.map((p) => p.foot)) > Math.max(...all.filter((p) => !front.includes(p)).map((p) => p.foot)), 'slots 1 and 8 are the front row');
  });
}

test('empty extra slots do not change the layout of six cats', () => {
  assert.deepEqual(layoutHome([...ids, null, null], 393, 573, 0.4, extent, foot).slice(0, 6), layoutHome(ids, 393, 573, 0.4, extent, foot));
});

// 立ち姿と動きの範囲。左右で偏りがあり、横に大きく広がる動き（sleep）もある
const shape8 = (id) => {
  const n = eight.indexOf(id);
  const [l, r] = n % 2 ? [0.08, 0.9] : [0.12, 0.94];
  return { still: [l, 0.15, r, 0.9], acts: { narrow: [l, 0.15, r, 0.9], roll: [l - 0.06, 0.2, r + 0.05, 0.92], sleep: [-0.12, 0.45, 1.12, 0.92], jump: [l, 0, r, 0.9] } };
};
const area = (p, a) => ({ l: p.left + a[0] * p.size, t: p.top + a[1] * p.size, r: p.left + a[2] * p.size, b: p.top + a[3] * p.size });
const shared = (a, b) => Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t));

for (const [width, roomH, top] of SIZES) {
  for (const list of [eight, [...eight.slice(0, 6), null, 'h'], [...eight.slice(0, 7), null]]) {
    test(`cats do not cover each other even while moving (${list.filter(Boolean).length} cats, slot 8 ${list[7] ? 'used' : 'empty'}, ${width}x${roomH}, top ${top})`, () => {
      const placed = layoutHome(list, width, roomH, top, extent8, foot, shape8);
      const cats = list.flatMap((id, i) => (id ? [{ i, p: placed[i], shape: shape8(id) }] : []));
      const front = [0, 7].filter((i) => list[i]).map((i) => area(placed[i], shape8(list[i]).still));
      assert.ok(front[0].l >= -0.5 && front.at(-1).r <= width + 0.5, 'front cats stay on screen');
      for (let j = 1; j < front.length; j++) assert.ok(front[j].l >= front[j - 1].r + 2.5, 'front cats do not cover each other');
      for (const a of cats) {
        assert.ok(Array.isArray(a.p.acts) && a.p.acts.includes('narrow'), `cat ${a.i} can still move`);
        for (const b of cats) {
          if (a === b) continue;
          const base = shared(area(a.p, a.shape.still), area(b.p, b.shape.still));
          const mine = [a.shape.still, ...a.p.acts.map((k) => a.shape.acts[k])];
          const theirs = [b.shape.still, ...b.p.acts.map((k) => b.shape.acts[k])];
          for (const x of mine) for (const y of theirs) assert.ok(shared(area(a.p, x), area(b.p, y)) <= base + 1, `cats ${a.i} and ${b.i} do not overlap while moving`);
        }
      }
    });
  }
}
