import './pure-loader.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
const { ROOM_SIZE, roomCountOf, catsToOpen, roomName, BUILDING_ROOMS, buildingsOf, roomsOf, placeCat } = await import('../src/core/rooms.ts');
const { checkSaved } = await import('../src/core/saveShape.ts');

const cats = (n) => Array.from({ length: n }, (_, i) => `c${i}`);
const auto = { homeSlots: null, moreRooms: null };
const filled = (slots) => slots.filter(Boolean);
const everyone = (rooms) => rooms.flatMap(filled);

test('a new room opens every time the cats outgrow the rooms', () => {
  assert.equal(ROOM_SIZE, 8);
  assert.deepEqual([0, 1, 8, 9, 16, 17].map(roomCountOf), [1, 1, 1, 2, 2, 3]);
  assert.deepEqual([3, 8, 9, 25].map((n) => catsToOpen(roomCountOf(n), n)), [6, 1, 8, 8]);
  assert.deepEqual([0, 1, 2, 3, 20, 21].map(roomName), ['101', '102', '201', '202', '1101', '1102']);
});

test('a neighbouring building always stands beside, and more are added as rooms open', () => {
  assert.equal(BUILDING_ROOMS, 6);
  const shape = (rooms, max = 34) => buildingsOf(rooms, max).map((b) => [b.start, b.floors]);
  assert.deepEqual(shape(1), [[0, 1], [6, 1]]); // 101 と次の 102。隣は最初の1部屋だけ
  assert.deepEqual(shape(4), [[0, 3], [6, 1]]);
  assert.deepEqual(shape(6), [[0, 3], [6, 1]]); // 1棟目が埋まると、次に開くのは隣の棟
  assert.deepEqual(shape(9), [[0, 3], [6, 2]]);
  assert.deepEqual(shape(12), [[0, 3], [6, 3], [12, 1]]);
  assert.deepEqual(shape(34), [[0, 3], [6, 3], [12, 3], [18, 3], [24, 3], [30, 2]]); // 全部開いたら、その先の棟は無い
  assert.deepEqual(shape(2, 6), [[0, 2]]); // 1棟に収まる数しか無ければ、1棟だけ
});

test('untouched rooms hold the cats in the order they were welcomed', () => {
  const rooms = roomsOf(cats(19), auto);
  assert.deepEqual(rooms.map((r) => filled(r).length), [8, 8, 3]);
  assert.deepEqual(everyone(rooms), cats(19));
  for (const r of rooms) assert.equal(r.length, ROOM_SIZE);
});

test('a home chosen before rooms existed stays as room 101 and the others move upstairs', () => {
  const rooms = roomsOf(cats(10), { homeSlots: ['c9', null, 'c0'], moreRooms: null });
  assert.deepEqual(rooms[0], ['c9', null, 'c0', null, null, null, null, null]);
  assert.deepEqual(filled(rooms[1]), cats(10).filter((id) => id !== 'c9' && id !== 'c0'));
});

test('choosing a cat from another room swaps the two and keeps every other room as it was', () => {
  const ids = cats(19);
  const before = roomsOf(ids, auto);
  const next = placeCat(ids, auto, 0, 2, 'c12');
  const after = roomsOf(ids, next);
  assert.equal(after[0][2], 'c12');
  assert.equal(after[1][4], 'c2');
  assert.deepEqual(after[2], before[2]);
  assert.equal(new Set(everyone(after)).size, 19);
});

test('an emptied place stays empty, and cats welcomed later fill the upper rooms', () => {
  const ids = cats(10);
  let state = placeCat(ids, auto, 1, 0, null);
  state = placeCat(ids, state, 0, 7, null);
  assert.deepEqual(everyone(roomsOf(ids, state)).sort(), ids.filter((id) => id !== 'c8' && id !== 'c7').sort());
  const rooms = roomsOf(cats(18), state);
  assert.equal(rooms.length, 3);
  assert.equal(rooms[0][7], null, 'room 101 keeps the choice');
  assert.deepEqual(everyone(rooms).filter((id) => Number(id.slice(1)) >= 10), cats(18).slice(10));
});

test('with a single room, choosing cats works as it did before', () => {
  const state = placeCat(cats(3), auto, 0, 5, 'c0');
  assert.deepEqual(state, { homeSlots: [null, 'c1', 'c2', null, null, 'c0', null, null], moreRooms: null });
});

test('rooms that do not exist or cats that were not welcomed change nothing', () => {
  assert.equal(placeCat(cats(3), auto, 1, 0, 'c0'), auto);
  assert.equal(placeCat(cats(3), auto, 0, 8, 'c0'), auto);
  assert.equal(placeCat(cats(3), auto, 0, 0, 'stranger'), auto);
});

test('saved rooms are restored, and malformed ones are dropped', () => {
  const id = 'british-shorthair';
  const owned = { [id]: { count: 1, firstDay: '2026-10-28', firstReason: '' } };
  const good = checkSaved({ owned, moreRooms: { slots: [[id, 'unknown-cat', null]], known: 9 }, homeRoom: 1 });
  assert.deepEqual(good.saved.moreRooms, { slots: [[id, null, null]], known: 9 });
  assert.equal(good.saved.homeRoom, 1);
  assert.equal(good.repaired, false);
  const bad = checkSaved({ owned, moreRooms: { slots: [1], known: 9 }, homeRoom: -1 });
  assert.equal(bad.repaired, true);
  assert.equal('moreRooms' in bad.saved, false);
  assert.equal('homeRoom' in bad.saved, false);
});
