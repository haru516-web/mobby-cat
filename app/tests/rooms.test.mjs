import './pure-loader.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
const { ROOM_SIZE, BUILDING_ROOMS, roomCountOf, roomName, buildingsOf, roomsOf, placeCat } = await import('../src/core/rooms.ts');
const { checkSaved } = await import('../src/core/saveShape.ts');

const stock = (n, counts = {}) => Array.from({ length: n }, (_, i) => ({ id: `c${i}`, count: counts[`c${i}`] ?? 1 }));
const ids = (n) => stock(n).map((c) => c.id);
const auto = { homeSlots: null, moreRooms: null };
const filled = (slots) => slots.filter(Boolean);
const everyone = (rooms) => rooms.flatMap(filled);
const how = (rooms, id) => everyone(rooms).filter((v) => v === id).length;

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
  const rooms = roomsOf(stock(3), auto);
  assert.equal(rooms.length, 6);
  assert.deepEqual(rooms.map((r) => filled(r).length), [3, 0, 0, 0, 0, 0]);
  assert.equal(roomsOf(stock(0), auto, 2).length, 12);
});

test('untouched rooms hold one of each cat in the order they were welcomed; extra copies wait', () => {
  const rooms = roomsOf(stock(19, { c0: 3 }), auto);
  assert.deepEqual(rooms.map((r) => filled(r).length), [8, 8, 3, 0, 0, 0]);
  assert.deepEqual(everyone(rooms), ids(19));
});

test('cats beyond the owned rooms move in when a building is added', () => {
  assert.deepEqual(everyone(roomsOf(stock(60), auto)), ids(48));
  assert.deepEqual(everyone(roomsOf(stock(60), auto, 2)), ids(60));
});

test('a home chosen before rooms existed stays as room 101 and the others move upstairs', () => {
  const rooms = roomsOf(stock(10), { homeSlots: ['c9', null, 'c0'], moreRooms: null });
  assert.deepEqual(rooms[0], ['c9', null, 'c0', null, null, null, null, null]);
  assert.deepEqual(filled(rooms[1]), ids(10).filter((id) => id !== 'c9' && id !== 'c0'));
});

test('a cat can be placed as many times as it is owned, in the same room or another', () => {
  const have = stock(1, { c0: 3 });
  let state = placeCat(have, auto, 0, 1, 'c0');
  state = placeCat(have, state, 4, 0, 'c0');
  const rooms = roomsOf(have, state);
  assert.deepEqual([rooms[0][0], rooms[0][1], rooms[4][0]], ['c0', 'c0', 'c0']);
  // 3匹とも置いたあとは、増えずに動くだけ
  const moved = roomsOf(have, placeCat(have, state, 5, 7, 'c0'));
  assert.equal(how(moved, 'c0'), 3);
  assert.equal(moved[5][7], 'c0');
});

test('a saved room never holds more of a cat than are owned', () => {
  const rooms = roomsOf(stock(1), { homeSlots: ['c0', 'c0'], moreRooms: { slots: [['c0']], known: 1 } });
  assert.equal(how(rooms, 'c0'), 1);
});

test('choosing a cat that is already placed swaps the two and keeps every other room as it was', () => {
  const have = stock(19);
  const before = roomsOf(have, auto);
  const after = roomsOf(have, placeCat(have, auto, 0, 2, 'c12'));
  assert.equal(after[0][2], 'c12');
  assert.equal(after[1][4], 'c2');
  assert.deepEqual(after[2], before[2]);
  assert.equal(new Set(everyone(after)).size, 19);
});

test('moving a cat into an empty room leaves its old place empty', () => {
  const have = stock(3);
  const rooms = roomsOf(have, placeCat(have, auto, 5, 0, 'c1'));
  assert.equal(rooms[5][0], 'c1');
  assert.equal(rooms[0][1], null);
});

test('an emptied place stays empty, and cats welcomed later fill the upper rooms', () => {
  const have = stock(10);
  let state = placeCat(have, auto, 1, 0, null);
  state = placeCat(have, state, 0, 7, null);
  assert.deepEqual(everyone(roomsOf(have, state)).sort(), ids(10).filter((id) => id !== 'c8' && id !== 'c7').sort());
  const rooms = roomsOf(stock(18), state);
  assert.equal(rooms[0][7], null, 'room 101 keeps the choice');
  assert.deepEqual(everyone(rooms).filter((id) => Number(id.slice(1)) >= 10), ids(18).slice(10));
});

test('the arrangement of a building that is not usable now is kept for later', () => {
  const have = stock(3, { c2: 2 });
  const two = placeCat(have, auto, 7, 0, 'c2', 2);
  const one = placeCat(have, two, 0, 6, 'c0', 1);
  assert.equal(roomsOf(have, one, 1).length, 6);
  assert.equal(roomsOf(have, one, 2)[7][0], 'c2');
});

test('rooms that do not exist or cats that were not welcomed change nothing', () => {
  assert.equal(placeCat(stock(3), auto, 6, 0, 'c0'), auto);
  assert.equal(placeCat(stock(3), auto, 0, 8, 'c0'), auto);
  assert.equal(placeCat(stock(3), auto, 0, 0, 'stranger'), auto);
});

test('saved rooms are restored, and malformed ones are dropped', () => {
  const id = 'british-shorthair';
  const owned = { [id]: { count: 2, firstDay: '2026-10-28', firstReason: '' } };
  const good = checkSaved({ owned, moreRooms: { slots: [[id, 'unknown-cat', null]], known: 9 }, homeRoom: 1 });
  assert.deepEqual(good.saved.moreRooms, { slots: [[id, null, null]], known: 9 });
  assert.equal(good.saved.homeRoom, 1);
  assert.equal(good.repaired, false);
  const bad = checkSaved({ owned, moreRooms: { slots: [1], known: 9 }, homeRoom: -1 });
  assert.equal(bad.repaired, true);
  assert.equal('moreRooms' in bad.saved, false);
  assert.equal('homeRoom' in bad.saved, false);
});

test('a saved balance from before buildings reads as no extra buildings', () => {
  const owned = {};
  assert.deepEqual(checkSaved({ owned, paid: { tickets: 3 } }).saved.paid, { tickets: 3, buildings: 0 });
  assert.deepEqual(checkSaved({ owned, paid: { tickets: 0, buildings: 2 } }).saved.paid, { tickets: 0, buildings: 2 });
});
