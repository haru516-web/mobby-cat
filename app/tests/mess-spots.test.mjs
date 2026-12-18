import './pure-loader.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
const { placeMess, boxOfSpot } = await import('../src/ui/messSpots.ts');

const area = { width: 400, top: 100, bottom: 400 };
const hit = (a, b) => a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;
const cat = { l: 100, t: 150, r: 300, b: 350, weight: 3 };
const wants = [1, 2, 3, 4].map((id) => ({ id, size: 50, x: 0.5, y: 0.5 }));

test('mess avoids cats and other mess when there is room', () => {
  const out = placeMess(wants, [cat], area);
  const boxes = wants.map((w) => boxOfSpot(out[w.id], w.size));
  boxes.forEach((b, i) => {
    assert.ok(!hit(b, cat), `mess ${i} is off the cat`);
    boxes.slice(i + 1).forEach((o) => assert.ok(!hit(b, o), 'mess do not overlap each other'));
  });
});

test('kept spots do not move when others are cleaned', () => {
  const first = placeMess(wants, [cat], area);
  const after = placeMess(wants.slice(2), [cat], area, first);
  assert.deepEqual(after, { 3: first[3], 4: first[4] });
});

test('a full floor still places every mess inside the area', () => {
  const out = placeMess(wants, [{ l: 0, t: 0, r: 400, b: 400, weight: 3 }], area);
  for (const w of wants) {
    assert.ok(out[w.id].left >= 0 && out[w.id].left <= 350);
    assert.ok(out[w.id].top >= 100 && out[w.id].top <= 350);
  }
});
