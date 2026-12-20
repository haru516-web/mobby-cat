import assert from 'node:assert/strict';
import test from 'node:test';
import { buildSchedule, cycleMs, layoutCats, stateAt } from '../src/features/deai/streetPlan.ts';

const caps = { roll: true, sleep: true, peekaboo: true, angry: true, hiss: true };
const ids = ['bengal', 'ragdoll', 'maine-coon', 'persian', 'siamese', 'sphynx', 'abyssinian', 'birman', 'manx'];

test('同じ猫・同じ日なら、予定も位置も同じ', () => {
  const a = buildSchedule({ id: 'bengal', day: '2026-12-18', range: 300, speed: 40, caps });
  const b = buildSchedule({ id: 'bengal', day: '2026-12-18', range: 300, speed: 40, caps });
  assert.deepEqual(a, b);
  assert.deepEqual(stateAt(a, 12345), stateAt(b, 12345));
  const c = buildSchedule({ id: 'bengal', day: '2026-12-19', range: 300, speed: 40, caps });
  assert.notDeepEqual(a, c);
});

test('予定は歩きと立ち止まりを交互にし、1周でもとの位置に戻る', () => {
  const segs = buildSchedule({ id: 'ragdoll', day: '2026-12-18', range: 300, speed: 40, caps });
  assert.ok(segs.some((s) => s.kind === 'walk') && segs.some((s) => s.kind !== 'walk'));
  assert.ok(cycleMs(segs) >= 30000);
  const first = stateAt(segs, 0).u;
  const end = stateAt(segs, cycleMs(segs) - 1).u;
  assert.ok(Math.abs(first - end) < 0.02);
  for (const s of segs) assert.ok(s.u0 >= 0 && s.u0 <= 1 && s.u1 >= 0 && s.u1 <= 1);
  // 動きシートの無い猫は、座る・寝る・ばあを使わない
  const plain = buildSchedule({ id: 'x', day: 'd', range: 300, speed: 40, caps: { roll: false, sleep: false, peekaboo: false, angry: false, hiss: false } });
  assert.ok(plain.every((s) => s.kind === 'walk' || s.kind === 'look'));
});

test('候補は何匹でも通りに収まり、同じ段の猫の持ち場は重ならない', () => {
  const sizes = [100, 130, 160];
  for (let n = 1; n <= 12; n++) {
    const list = layoutCats(ids.concat(['a', 'b', 'c']).slice(0, n), '2026-12-18', 850, sizes, 30);
    assert.equal(list.length, n);
    for (const p of list) assert.ok(p.x0 >= 0 && p.x1 <= 850 && p.x0 <= p.x1);
    for (let lane = 0; lane < 3; lane++) {
      const same = list.filter((p) => p.lane === lane).sort((a, b) => a.x0 - b.x0);
      for (let i = 1; i < same.length; i++) assert.ok(same[i].x0 - sizes[lane] / 2 >= same[i - 1].x1 + sizes[lane] / 2 - 1, `n=${n} lane=${lane}`);
    }
  }
});
