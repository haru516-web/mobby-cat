import './pure-loader.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
const care = await import('../src/core/care.ts');
const { checkSaved } = await import('../src/core/saveShape.ts');
const { toRecord, fromRecord } = await import('../src/services/account/cloudSave.ts');
const { emptyNyaan } = await import('../src/core/nyaan.ts');
const { CATS } = await import('../src/data/catalog.ts');

const H = care.HOUR_MS;
const P = care.MESS_MS_PER_CAT; // 猫1匹が1個出すまで
const T0 = Date.UTC(2026, 11, 18, 0, 0, 0);
const ownedOne = { owned: { [CATS[0].id]: { count: 1, firstDay: '2026-12-18', firstReason: '' } } };
const adv = (room, cats, now) => care.advanceRoom(room, '0', cats, now);
const fresh = (cats) => adv(undefined, cats, T0); // 数え始め

test('no mess at the start; one mess per cat every 30/11 hours (poop 1 per 5h + other 1 per 6h)', () => {
  const r0 = fresh(['a']);
  assert.equal(r0.items.length, 0);
  assert.equal(adv(r0, ['a'], T0 + P - 1)?.items.length, 0);
  assert.equal(adv(r0, ['a'], T0 + P).items.length, 1);
  assert.equal(adv(r0, ['a'], T0 + 2 * P).items.length, 2);
  // 猫が増えると、その分だけ速い（2匹なら半分の時間に1個）
  assert.equal(adv(fresh(['a', 'b']), ['a', 'b'], T0 + P).items.length, 2);
});

test('time accrues while closed: one big jump equals many small ones, and the remainder carries over', () => {
  const cats = ['a', 'b'];
  let step = fresh(cats);
  for (let i = 1; i <= 192; i++) step = adv(step, cats, T0 + Math.round((4 * P * i) / 192));
  const jump = adv(fresh(cats), cats, T0 + 4 * P);
  assert.equal(step.items.length, 8);
  assert.deepEqual(jump.items, step.items); // 同じ状態なら同じ場所・同じ種類
});

test('capped at the room limit; no banking after the cap, and no mess without cats', () => {
  const full = adv(fresh(['a']), ['a'], T0 + 200 * P);
  assert.equal(full.items.length, care.MESS_CAP);
  assert.equal(full.idle, true);
  assert.equal(adv(full, ['a'], T0 + 400 * P), full); // 止めている間は書き換えない
  assert.equal(adv(fresh([]), [], T0 + 20 * P), undefined);
  assert.equal(adv(undefined, [], T0), undefined); // 猫のいない部屋は記録を作らない
});

test('clock set back never adds mess; time before the pause is not counted when counting resumes', () => {
  const r = adv(fresh(['a']), ['a'], T0 + 1.4 * P); // 1個
  const back = adv(r, ['a'], T0 + 0.2 * P);
  assert.equal(back.items.length, 1);
  assert.equal(back.lastTick, T0 + 0.2 * P);
  // 上限から掃除して数え直す：止めていた長い間は数えない
  const full = adv(fresh(['a']), ['a'], T0 + 20 * P);
  const cleaned = care.cleanItem({ mess: { 0: full }, pets: { a: { catId: 'x', name: '', adoptedAt: '', bond: 0, nameAsked: true } }, ...emptyNyaan() }, 0, full.items[0].id, '2026-12-18').next;
  const resumed = adv(cleaned.mess[0], ['a'], T0 + 1000 * P);
  assert.equal(resumed.items.length, care.MESS_CAP - 1);
  assert.equal(resumed.lastTick, T0 + 1000 * P);
});

test('kind, place and culprit come from the room and a running number; poop remembers who did it', () => {
  const cats = ['u1', 'u2', 'u3'];
  const a = care.makeItem('2', 7, cats);
  assert.deepEqual(a, care.makeItem('2', 7, cats));
  assert.notDeepEqual(a, care.makeItem('2', 8, cats));
  const items = Array.from({ length: 600 }, (_, i) => care.makeItem('0', i + 1, cats));
  for (const it of items) {
    assert.ok(cats.includes(it.uid));
    assert.ok(it.x >= 0 && it.x <= 1 && it.y >= 0 && it.y <= 1);
    assert.ok(['dust', 'poop', 'fur'].includes(it.kind));
  }
  const poop = items.filter((it) => it.kind === 'poop').length / items.length;
  assert.ok(poop > 0.42 && poop < 0.58, `poop share ${poop}`); // およそ2回に1回
});

test('the running number never goes back, so a cleaned spot does not repeat', () => {
  const cats = ['a'];
  let r = adv(fresh(cats), cats, T0 + P);
  const first = r.items[0];
  const s = { mess: { 0: r }, pets: { a: { catId: 'x', name: '', adoptedAt: '', bond: 0, nameAsked: true } }, ...emptyNyaan() };
  r = care.cleanItem(s, 0, first.id, '2026-12-18').next.mess[0];
  r = adv(r, cats, T0 + 2 * P);
  assert.equal(r.items.length, 1);
  assert.notEqual(r.items[0].id, first.id);
  assert.equal(r.seq, 2);
});

test('cleaning: 15 nyaan per mess and bond to the culprit; a missing item changes nothing; cats return at once', () => {
  const cats = ['a', 'b'];
  const pets = { a: { catId: 'x', name: 'みけ', adoptedAt: '', bond: 0, nameAsked: true }, b: { catId: 'y', name: '', adoptedAt: '', bond: 0, nameAsked: true } };
  const room = adv(fresh(cats), cats, T0 + 200 * P);
  assert.equal(care.isAway({ 0: room }, 0), true);
  let s = { mess: { 0: room }, pets, ...emptyNyaan() };
  const target = room.items[0];
  const { next, item } = care.cleanItem(s, 0, target.id, '2026-12-18');
  assert.deepEqual(item, target);
  assert.equal(next.nyaan, 15);
  assert.equal(next.pets[target.uid].bond, care.CLEAN_BOND);
  assert.equal(care.isAway(next.mess, 0), true); // 1個では、まだ帰ってこない
  assert.equal(next.mess[0].items.length, care.MESS_CAP - 1);
  const again = care.cleanItem(next, 0, target.id, '2026-12-18');
  assert.equal(again.item, null);
  assert.equal(again.next, next); // 二重に稼げない
  // 掃除した分だけ増える（日の上限は実質ない）
  s = next;
  for (const it of [...next.mess[0].items]) s = care.cleanItem(s, 0, it.id, '2026-12-18').next;
  assert.equal(s.nyaan, care.MESS_CAP * 15);
  assert.equal(s.mess[0].items.length, 0);
});

test('nothing is lost: away rooms keep every pet, and cleaning never lowers bond', () => {
  const pets = { a: { catId: 'x', name: '', adoptedAt: '', bond: 40, nameAsked: true } };
  const room = adv(fresh(['a']), ['a'], T0 + 200 * P);
  const s = { mess: { 0: room }, pets, ...emptyNyaan() };
  const out = care.cleanItem(s, 0, room.items[0].id, '2026-12-18').next;
  assert.equal(Object.keys(out.pets).length, 1);
  assert.ok(out.pets.a.bond >= 40);
});

test('badge counts rooms that need cleaning; away comes only at the cap', () => {
  const mk = (n) => ({ items: Array.from({ length: n }, (_, i) => ({ id: i + 1, kind: 'dust', x: 0.5, y: 0.5, uid: 'a' })), lastTick: T0, seq: n });
  const mess = { 0: mk(care.MESS_NEEDS_CLEAN), 1: mk(care.MESS_NEEDS_CLEAN - 1), 2: mk(care.MESS_CAP) };
  assert.equal(care.roomsNeedingClean(mess, 6), 2);
  assert.equal(care.isAway(mess, 2), true);
  assert.equal(care.isAway(mess, 0), false);
  assert.equal(care.roomsNeedingClean(undefined, 6), 0);
});

test('reminder: evening, only when enough mess is expected, never in the past', () => {
  const cats = [['a', 'b', 'c', 'd']];
  const now = new Date(2026, 11, 18, 9, 0, 0); // 朝9時
  const mess = { 0: { items: [], lastTick: now.getTime(), seq: 0 } };
  const at = care.reminderAt(mess, cats, now);
  assert.ok(at !== null && at > now.getTime());
  const d = new Date(at);
  assert.equal(d.getHours(), care.MESS_NOTIFY_HOUR);
  assert.ok(care.projectedTotal(mess, cats, at) >= care.MESS_NOTIFY_MIN);
  // 猫がいなければ、予約しない
  assert.equal(care.reminderAt({}, [[]], now), null);
  // 1匹だけ・汚れなしなら、6個たまる（30時間）後の夕方
  const one = care.reminderAt({ 0: { items: [], lastTick: now.getTime(), seq: 0 } }, [['a']], now);
  assert.ok(one - now.getTime() >= 30 * H);
});

test('save shape: an old save without mess is fine; bad parts are dropped; it goes to the cloud and back', () => {
  const old = checkSaved({ ...ownedOne });
  assert.equal(old.repaired, false);
  assert.equal(old.saved.mess, undefined);
  const room = { items: [{ id: 1, kind: 'poop', x: 0.2, y: 0.6, uid: 'a' }, { id: 2, kind: 'slime', x: 0.2, y: 0.6, uid: 'a' }, { id: 3, kind: 'dust', x: 9, y: -1, uid: 'a' }, null], lastTick: T0, seq: 3 };
  const g = checkSaved({ ...ownedOne, mess: { 0: room, x: { items: [], lastTick: 1 }, 1: { items: 'no', lastTick: 1 } }, messNotify: true });
  assert.equal(g.repaired, false);
  assert.deepEqual(Object.keys(g.saved.mess), ['0']);
  assert.deepEqual(g.saved.mess[0].items.map((i) => i.id), [1, 3]);
  assert.deepEqual([g.saved.mess[0].items[1].x, g.saved.mess[0].items[1].y], [1, 0]);
  assert.equal(g.saved.messNotify, true);
  assert.equal(checkSaved({ ...ownedOne, mess: [1] }).repaired, true);
  assert.equal(checkSaved({ ...ownedOne, messNotify: 'yes' }).repaired, true);
  const state = { ...ownedOne, days: {}, pets: {}, inbox: [], inboxRead: 0, tickets: 2, paid: { tickets: 0, buildings: 0 }, clockSkewMs: 0, ...emptyNyaan(), mess: { 0: { items: [room.items[0]], lastTick: T0, seq: 5, idle: true } }, messNotify: false };
  const back = fromRecord(toRecord(state));
  assert.deepEqual(back.mess, state.mess);
  assert.equal(back.messNotify, false);
});

test("出ていった猫は、4個そうじすると1匹、そこから1個ごとに1匹ずつ帰ってくる", () => {
  const uids = ["a", null, "b", "c"];
  const full = adv(adv(undefined, ["a", "b", "c"], 0), ["a", "b", "c"], P * 100);
  assert.equal(full.back, 0);
  let s = { mess: { 0: full }, pets: {}, ...emptyNyaan() };
  const home = [];
  for (const it of full.items.slice(0, 6)) {
    s = care.cleanItem(s, 0, it.id, "2026-12-18").next;
    home.push(care.atHome(s.mess, 0, uids).filter(Boolean).length);
  }
  assert.deepEqual(home, [0, 0, 0, 1, 2, 3]);
  assert.deepEqual(care.atHome(s.mess, 0, uids), uids);
  for (const it of full.items.slice(6)) s = care.cleanItem(s, 0, it.id, "2026-12-18").next;
  assert.equal(s.mess[0].back, undefined);
});

test("放置した部屋には虫もまじる（汚れが少ないうちは出ない）", () => {
  const full = adv(adv(undefined, ["a", "b"], 0), ["a", "b"], P * 100);
  assert.ok(full.items.slice(0, care.MESS_BUG_FROM).every((it) => it.kind !== "bug"));
  const many = Array.from({ length: 20 }, (_, i) => care.advanceRoom(care.advanceRoom(undefined, String(i), ["a", "b"], 0), String(i), ["a", "b"], P * 100));
  assert.ok(many.some((r) => r.items.some((it) => it.kind === "bug")));
});

test('petting raises bond by 1, up to 3 a day per cat, inside the daily cap', async () => {
  const { addPetBond, addBond, PET_BOND_DAILY, BOND_DAILY } = await import('../src/core/pets.ts');
  let pets = { a: { catId: 'x', name: '', adoptedAt: '', bond: 0, nameAsked: true } };
  for (let i = 0; i < 20; i++) pets = addPetBond(pets, 'a', '2026-12-18');
  assert.equal(pets.a.bond, PET_BOND_DAILY);
  pets = addBond(pets, 'a', 100, '2026-12-18');
  assert.equal(pets.a.bond, BOND_DAILY);
  assert.equal(addPetBond(pets, 'a', '2026-12-18'), pets);
  assert.equal(addPetBond(pets, 'a', '2026-12-19').a.bond, BOND_DAILY + 1);
});
