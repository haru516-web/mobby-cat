import './pure-loader.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
const bugs = await import('../src/core/bugs.ts');
const { MESS_CAP } = await import('../src/core/care.ts');
const { giftFromBond, BOND_MAX } = await import('../src/core/pets.ts');

const MIN = 60_000;
const pet = (bond = 0) => ({ catId: 'x', name: '', adoptedAt: '2026-12-19', bond, nameAsked: true });
const home = (bond) => ({ bugs: { 0: { next: 1000, dust: 0 } }, mess: {}, pets: { a: pet(bond) } });

test('a bug makes cats raise at most six dust, and tapping it removes it', () => {
  let s = bugs.advanceBugs(home(0), [['a']], 1000).next;
  assert.ok(bugs.hasBug(s.bugs, 0));
  s = bugs.advanceBugs(s, [['a']], 1000 + 25 * MIN).next;
  assert.equal(s.mess['0'].items.length, 2);
  s = bugs.advanceBugs(s, [['a']], 1000 + 600 * MIN).next;
  assert.equal(s.mess['0'].items.length, bugs.BUG_DUST_MAX);
  assert.ok(bugs.BUG_DUST_MAX < MESS_CAP);
  assert.ok(s.mess['0'].items.every((it) => it.kind === 'dust'));
  s = bugs.squashBug(s, 0, 2000);
  assert.ok(!bugs.hasBug(s.bugs, 0));
  assert.equal(bugs.squashBug(s, 0, 2000), null);
});

test('a close enough cat exterminates the bug before any dust', () => {
  const r = bugs.advanceBugs(home(255), [['a']], 1000 + 600 * MIN);
  assert.deepEqual(r.killed, ['a']);
  assert.ok(!bugs.hasBug(r.next.bugs, 0));
  assert.equal(r.next.mess['0'], undefined);
});

test('a maxed cat brings one unowned cat, only once', () => {
  const s = { owned: { x: { count: 1, firstDay: '2026-12-19', firstReason: '' } }, pets: { a: pet(BOND_MAX) } };
  const first = giftFromBond(s, '2027-01-01', ['x', 'y']);
  assert.deepEqual(first.gifts, [{ from: 'a', catId: 'y' }]);
  assert.ok(first.next.owned.y);
  assert.equal(giftFromBond(first.next, '2027-01-02', ['x', 'y', 'z']).gifts.length, 0);
});
