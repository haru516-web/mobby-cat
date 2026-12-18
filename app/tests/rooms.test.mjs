import './pure-loader.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
const { ROOM_SIZE, BUILDING_ROOMS, roomCountOf, roomName, buildingsOf, roomsOf, placeCat } = await import('../src/core/rooms.ts');
const { checkSaved } = await import('../src/core/saveShape.ts');

// 迎えた猫は1匹ずつ。uid は u0, u1…（入手した順）、種類 id は counts で同じ種類をまとめて作る
const mk = (n, counts = {}) => {
  const out = [];
  for (let i = 0; i < n; i++) for (let k = 0; k < (counts[`c${i}`] ?? 1); k++) out.push({ uid: `u${i}${k ? `-${k}` : ''}`, catId: `c${i}` });
  return out;
};
const uids = (n) => mk(n).map((p) => p.uid);
const auto = { homePets: null, morePets: null };
const filled = (slots) => slots.filter(Boolean);
const everyone = (rooms) => rooms.flatMap(filled);

test('a building has six rooms on three floors, and rooms are numbered from the bottom', () => {
  assert.equal(ROOM_SIZE, 8);
  assert.equal(BUILDING_ROOMS, 6);
  assert.deepEqual([1, 2, 7].map(roomCountOf), [6, 12, 42]);
  assert.deepEqual([0, 1, 2, 3, 20, 21].map(roomName), ['101', '102', '201', '202', '1101', '1102']);
});

test('one more building than the owned ones is shown locked, with no upper limit', () => {
  assert.deepEqual(buildingsOf(1), [{ start: 0, locked: false }, { start: 6, locked: true }]);
  assert.deepEqual(buildingsOf(3).map((b) => b.locked), [false, false, false, true]);
  assert.equal(buildingsOf(100).length, 101);
});

test('every room of an owned building exists even with nobody in it', () => {
  const rooms = roomsOf(mk(3), auto);
  assert.equal(rooms.length, 6);
  assert.deepEqual(rooms.map((r) => filled(r).length), [3, 0, 0, 0, 0, 0]);
  assert.equal(roomsOf([], auto, 2).length, 12);
});

test('untouched rooms show different cats first; second copies of a kind come after every kind', () => {
  const rooms = roomsOf(mk(19, { c0: 3 }), auto);
  assert.deepEqual(rooms.map((r) => filled(r).length), [8, 8, 5, 0, 0, 0]);
  assert.deepEqual(rooms[0].map((u) => u), uids(8));
  assert.deepEqual(everyone(rooms).slice(0, 19), uids(19));
  assert.equal(new Set(everyone(rooms)).size, 21); // 全員が、ちょうど1か所
});

test('cats beyond the owned rooms move in when a building is added', () => {
  assert.deepEqual(everyone(roomsOf(mk(60), auto)), uids(48));
  assert.deepEqual(everyone(roomsOf(mk(60), auto, 2)), uids(60));
});

test('two cats of the same kind are two residents: both can be in one room, or in different rooms', () => {
  const have = mk(1, { c0: 3 }); // u0, u0-1, u0-2
  let state = placeCat(have, { homePets: ['u0'], morePets: null }, 0, 1, 'u0-1');
  state = placeCat(have, state, 4, 0, 'u0-2');
  const rooms = roomsOf(have, state);
  assert.deepEqual([rooms[0][0], rooms[0][1], rooms[4][0]], ['u0', 'u0-1', 'u0-2']);
  // 全員を置いたあとは、増えずに動くだけ
  const moved = roomsOf(have, placeCat(have, state, 5, 7, 'u0-1'));
  assert.equal(everyone(moved).length, 3);
  assert.equal(moved[5][7], 'u0-1');
  assert.equal(moved[0][1], null);
});

test('a saved room never holds a resident twice, nor one that is gone', () => {
  const rooms = roomsOf(mk(1), { homePets: ['u0', 'u0', 'gone'], morePets: { slots: [['u0']], known: 1 } });
  assert.deepEqual(everyone(rooms), ['u0']);
});

test('choosing a resident that is already placed swaps the two and keeps every other room as it was', () => {
  const have = mk(19);
  const before = roomsOf(have, auto);
  const after = roomsOf(have, placeCat(have, auto, 0, 2, 'u12'));
  assert.equal(after[0][2], 'u12');
  assert.equal(after[1][4], 'u2');
  assert.deepEqual(after[2], before[2]);
  assert.equal(new Set(everyone(after)).size, 19);
});

test('moving a resident into an empty room leaves its old place empty', () => {
  const have = mk(3);
  const rooms = roomsOf(have, placeCat(have, auto, 5, 0, 'u1'));
  assert.equal(rooms[5][0], 'u1');
  assert.equal(rooms[0][1], null);
});

test('an emptied place stays empty, and cats welcomed later fill the upper rooms', () => {
  const have = mk(10);
  let state = placeCat(have, auto, 1, 0, null);
  state = placeCat(have, state, 0, 7, null);
  assert.deepEqual(everyone(roomsOf(have, state)).sort(), uids(10).filter((id) => id !== 'u8' && id !== 'u7').sort());
  const rooms = roomsOf(mk(18), state);
  assert.equal(rooms[0][7], null, 'room 101 keeps the choice');
  assert.deepEqual(everyone(rooms).filter((id) => Number(id.slice(1)) >= 10), uids(18).slice(10));
});

test('the arrangement of a building that is not usable now is kept for later', () => {
  const have = mk(3);
  const two = placeCat(have, auto, 7, 0, 'u2', 2);
  const one = placeCat(have, two, 0, 6, 'u0', 1);
  assert.equal(roomsOf(have, one, 1).length, 6);
  assert.equal(roomsOf(have, one, 2)[7][0], 'u2');
});

test('rooms that do not exist or residents that were not welcomed change nothing', () => {
  assert.equal(placeCat(mk(3), auto, 6, 0, 'u0'), auto);
  assert.equal(placeCat(mk(3), auto, 0, 8, 'u0'), auto);
  assert.equal(placeCat(mk(3), auto, 0, 0, 'stranger'), auto);
});

test('saved resident rooms are restored, and malformed ones are dropped', () => {
  const owned = { 'british-shorthair': { count: 2, firstDay: '2026-10-28', firstReason: '' } };
  const good = checkSaved({ owned, morePets: { slots: [['u1', null]], known: 9 }, homePets: ['u2', null], homeRoom: 1 });
  assert.deepEqual(good.saved.morePets, { slots: [['u1', null]], known: 9 });
  assert.deepEqual(good.saved.homePets, ['u2', null]);
  assert.equal(good.repaired, false);
  const bad = checkSaved({ owned, morePets: { slots: [1], known: 9 }, homePets: [1], homeRoom: -1 });
  assert.equal(bad.repaired, true);
  for (const key of ['morePets', 'homePets', 'homeRoom']) assert.equal(key in bad.saved, false);
});

test('a saved balance from before buildings reads as no extra buildings', () => {
  const owned = {};
  assert.deepEqual(checkSaved({ owned, paid: { tickets: 3 } }).saved.paid, { tickets: 3, buildings: 0 });
  assert.deepEqual(checkSaved({ owned, paid: { tickets: 0, buildings: 2 } }).saved.paid, { tickets: 0, buildings: 2 });
});
