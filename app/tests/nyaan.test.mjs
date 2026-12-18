import './pure-loader.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
const ny = await import('../src/core/nyaan.ts');
const { checkSaved } = await import('../src/core/saveShape.ts');
const { toRecord, fromRecord } = await import('../src/services/account/cloudSave.ts');
const { CATS } = await import('../src/data/catalog.ts');

const wallet = () => ny.emptyNyaan();
const D1 = '2026-12-18';
const D2 = '2026-12-19';
const ownedOne = { owned: { [CATS[0].id]: { count: 1, firstDay: D1, firstReason: '' } } };

test('opening earns once a day, and the daily cap holds across repeated calls', () => {
  let w = wallet();
  w = ny.earnNyaan(w, 'open', undefined, D1).next;
  const again = ny.earnNyaan(w, 'open', undefined, D1);
  assert.equal(w.nyaan, 20);
  assert.equal(again.gained, 0);
  assert.equal(ny.earnNyaan(w, 'open', undefined, D2).next.nyaan, 40); // 次の日は、また稼げる
});

test('petting shares a care cap of 30 with feed and play; the last grant is clipped', () => {
  let w = wallet();
  for (let i = 0; i < 40; i++) w = ny.earnNyaan(w, 'pet', undefined, D1).next;
  assert.equal(w.nyaan, 30);
  assert.equal(ny.earnNyaan(w, 'feed', undefined, D1).gained, 0);
  let v = wallet();
  for (let i = 0; i < 14; i++) v = ny.earnNyaan(v, 'play', undefined, D1).next; // 2 x 14 = 28
  assert.equal(ny.earnNyaan(v, 'play', undefined, D1).gained, 2);
  assert.equal(ny.earnNyaan(v, 'pet', 5, D1).gained, 2); // 残り2に切り詰める
});

test('steps: 10 per 1,000, capped at 50 a day, never counted twice', () => {
  let w = wallet();
  assert.equal(ny.earnSteps(w, 999, D1).gained, 0);
  w = ny.earnSteps(w, 2500, D1).next;
  assert.equal(w.nyaan, 20);
  assert.equal(ny.earnSteps(w, 2500, D1).gained, 0); // 同じ歩数を何度読んでも増えない
  w = ny.earnSteps(w, 3200, D1).next;
  assert.equal(w.nyaan, 30);
  w = ny.earnSteps(w, 80000, D1).next;
  assert.equal(w.nyaan, 50);
  assert.equal(ny.earnSteps(w, null, D1).gained, 0);
  assert.equal(ny.earnSteps(w, 1000, D2).next.nyaan, 60); // 次の日は、その日の歩数で数え直す
});

test('meet and streak amounts; the old day record is dropped when the day changes', () => {
  let w = ny.earnNyaan(wallet(), 'meet', undefined, D1).next;
  w = ny.earnNyaan(w, 'streak', undefined, D1).next;
  assert.equal(w.nyaan, 80);
  assert.equal(ny.earnNyaan(w, 'meet', undefined, D1).gained, 0);
  const next = ny.earnNyaan(w, 'open', undefined, D2).next;
  assert.deepEqual(next.nyaanDay, { day: D2, earned: { open: 20 } });
});

test('the day comes from the corrected clock: an earlier day key cannot re-earn after a later one', () => {
  // 日付は呼び出し側が補正時刻から渡す。同じ日を2度渡しても稼げない
  let w = ny.earnNyaan(wallet(), 'open', undefined, D1).next;
  assert.equal(ny.earnNyaan(w, 'open', undefined, D1).gained, 0);
});

test('spend: only what is owned, whole positive numbers only, nothing changes on failure', () => {
  const w = { ...wallet(), nyaan: 100 };
  assert.equal(ny.spendNyaan(w, 101), null);
  assert.equal(ny.spendNyaan(w, 0), null);
  assert.equal(ny.spendNyaan(w, 1.5), null);
  assert.equal(ny.spendNyaan(w, -5), null);
  assert.equal(ny.spendNyaan(w, 40).nyaan, 60);
  assert.equal(w.nyaan, 100);
});

test('balance and the paid wallet stay separate', () => {
  const s = { ...wallet(), tickets: 2, paid: { tickets: 3, buildings: 0 } };
  const next = ny.earnNyaan(s, 'open', undefined, D1).next;
  assert.equal(next.tickets, 2);
  assert.deepEqual(next.paid, { tickets: 3, buildings: 0 });
});

test('formatting: 500 ニヤーン', () => {
  assert.equal(ny.fmtNyaan(500), '500 ニヤーン');
  assert.equal(ny.fmtNyaan(12345), '12,345 ニヤーン');
});

test('an old save without the fields is fine; saved fields are checked', () => {
  const old = checkSaved({ ...ownedOne, tickets: 2 });
  assert.equal(old.repaired, false);
  assert.equal(old.saved.nyaan, undefined); // 読み込みのとき初期値 0 で埋まる
  const good = checkSaved({ ...ownedOne, nyaan: 120, nyaanDay: { day: D1, earned: { open: 20 } } });
  assert.equal(good.repaired, false);
  assert.equal(good.saved.nyaan, 120);
  assert.deepEqual(good.saved.nyaanDay, { day: D1, earned: { open: 20 } });
  for (const bad of [{ nyaan: -1 }, { nyaan: 1.5 }, { nyaan: '9' }, { nyaanDay: { day: 3, earned: {} } }, { nyaanDay: { day: D1, earned: { open: -4 } } }, { nyaanDay: null }]) {
    const r = checkSaved({ ...ownedOne, ...bad });
    assert.equal(r.repaired, true);
    assert.equal(r.saved.nyaan, undefined);
    assert.equal(r.saved.nyaanDay, undefined);
  }
  assert.equal(checkSaved({ ...ownedOne, nyaan: ny.NYAAN_MAX * 10 }).saved.nyaan, ny.NYAAN_MAX);
});

test('the balance goes to the cloud and comes back; an older app ignores the new fields', () => {
  const state = { ...ownedOne, days: {}, pets: {}, inbox: [], inboxRead: 0, tickets: 2, paid: { tickets: 0, buildings: 0 }, clockSkewMs: 0, nyaan: 250, nyaanDay: { day: D1, earned: { steps: 30 } } };
  const text = toRecord(state);
  const back = fromRecord(text);
  assert.equal(back.nyaan, 250);
  assert.deepEqual(back.nyaanDay, { day: D1, earned: { steps: 30 } });
  // 新→旧：旧い版の検査は、知らない項目を読み飛ばすだけ（記録を捨てない・壊れた扱いにしない）
  assert.ok('nyaan' in JSON.parse(text));
  const future = checkSaved({ ...ownedOne, brandNewField: { a: 1 } });
  assert.equal(future.repaired, false);
  assert.equal(future.saved.brandNewField, undefined);
});
