import './pure-loader.mjs';
import assert from 'node:assert/strict';
import { test } from 'node:test';
const { PERSONAL_CAT_UID: uid, savePersonalCat, stripPersonalCat, keepLocalPersonalCat } = await import('../src/core/personalCat.ts');
const { roomsOf, placeCat } = await import('../src/core/rooms.ts');
const { reconcilePets } = await import('../src/core/pets.ts');
const { checkSaved } = await import('../src/core/saveShape.ts');
const { toRecord, fromRecord } = await import('../src/services/account/cloudSave.ts');
const day = '2026-12-18';
const image = 'data:image/png;base64,iVBORw0KGgoAAAA';
function appearance(id, model = 0) {
  const parts = Array.from({ length: 8 }, () => ({ color: null, size: 1, flat: false }));
  if (id === 'mike-neko') parts[0].base = id;
  else parts[0].model = model;
  return { id, recipe: JSON.stringify(parts), still: image, roll: image };
}
function initial() {
  return {
    owned: { 'maine-coon': { count: 1, firstDay: day, firstReason: '相棒' } },
    pets: { other: { catId: 'maine-coon', name: '先住', adoptedAt: day, bond: 12, nameAsked: true } },
    homePets: null, morePets: null, homeRoom: 0, paid: { tickets: 0, buildings: 0 },
    mess: {}, days: {}, inbox: [], inboxRead: 0, clockSkewMs: 0,
  };
}
const refs = s => Object.entries(s.pets).map(([uid, p]) => ({ uid, catId: p.catId }));
const layout = s => roomsOf(refs(s), s, 1);

test('adopting saves one resident, places it and survives the save validator', () => {
  const before = initial(), next = savePersonalCat(before, appearance('hachiware', 3), day);
  assert.equal(Object.keys(next.pets).length, 2);
  assert.equal(next.owned.hachiware, undefined);
  assert.ok(layout(next)[0].includes(uid));
  assert.ok(layout(next)[0].includes('other'));
  assert.deepEqual(checkSaved(JSON.parse(JSON.stringify(next))).saved.pets[uid].appearance, next.pets[uid].appearance);
  assert.equal(before.pets[uid], undefined);
});

test('editing keeps the resident, name, bond and position even when the base changes', () => {
  let s = savePersonalCat(initial(), appearance('hachiware', 3), day);
  s.pets[uid] = { ...s.pets[uid], name: 'ミケ', bond: 42, nameAsked: true };
  const slots = layout(s);
  s = savePersonalCat(s, appearance('mike-neko'), '2026-12-19');
  assert.equal(s.pets[uid].name, 'ミケ');
  assert.equal(s.pets[uid].bond, 42);
  assert.equal(s.pets[uid].adoptedAt, day);
  assert.equal(s.owned.hachiware, undefined);
  assert.equal(s.owned['mike-neko'], undefined);
  assert.deepEqual(layout(s), slots);
  const removed = stripPersonalCat(s);
  assert.equal(removed.pets[uid], undefined);
  assert.equal(removed.owned['mike-neko'], undefined);
  assert.equal(removed.pets.other.name, '先住');
});

test('a personal cat never unlocks or increases a catalog kind', () => {
  const s = savePersonalCat(initial(), appearance('maine-coon', 0), day);
  const reconciled = reconcilePets(s.owned, s.pets);
  assert.equal(reconciled.owned['maine-coon'].count, 1);
  assert.equal(Object.keys(reconciled.pets).length, 2);
  const custom = savePersonalCat(initial(), appearance('hachiware', 3), day);
  assert.equal(reconcilePets(custom.owned, custom.pets).owned.hachiware, undefined);
});

test('a full home never displaces existing residents and the new cat can be placed later', () => {
  const s = initial();
  for (let i = 1; i < 48; i++) s.pets['p' + i] = { ...s.pets.other };
  s.owned['maine-coon'].count = 48;
  const before = layout(s).flat();
  const next = savePersonalCat(s, appearance('hachiware', 3), day);
  assert.ok(next.pets[uid]);
  assert.deepEqual(layout(next).flat(), before);
  const cleared = { ...next, ...placeCat(refs(next), next, 0, 0, null, 1) };
  const placed = { ...cleared, ...placeCat(refs(cleared), cleared, 0, 0, uid, 1) };
  assert.equal(layout(placed)[0][0], uid);
});

test('cloud omits the private artwork and restores the local resident without duplicates', () => {
  let local = savePersonalCat(initial(), appearance('hachiware', 3), day);
  local.pets[uid] = { ...local.pets[uid], name: 'クロ', bond: 19, nameAsked: true };
  const text = toRecord(local, new Date(2026, 11, 18, 20));
  assert.ok(!text.includes(image) && !text.includes(uid) && !text.includes('"appearance"'));
  const remote = fromRecord(text);
  assert.ok(remote);
  assert.equal(remote.pets[uid], undefined);
  assert.equal(remote.owned.hachiware, undefined);
  const restored = keepLocalPersonalCat({ ...local, ...remote }, local);
  assert.deepEqual(restored.pets[uid], local.pets[uid]);
  assert.equal(restored.owned.hachiware, undefined);
  assert.equal(Object.keys(restored.pets).length, 2);
});
