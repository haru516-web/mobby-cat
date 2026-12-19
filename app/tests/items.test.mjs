import './pure-loader.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
const items = await import('../src/core/items.ts');
const { NYAAN_RULES } = await import('../src/core/nyaan.ts');
const { BOND_MAX } = await import('../src/core/pets.ts');
const { checkSaved } = await import('../src/core/saveShape.ts');

const D = '2026-12-19';
const base = (over = {}) => ({ nyaan: 100, nyaanDay: { day: '', earned: {} }, careStock: {}, pets: { a: { catId: 'x', name: '', adoptedAt: '2026-12-18', bond: 0, nameAsked: true } }, ...over });

test('a brush is bought with nyaan and lasts ten uses, one cat per use, up to the daily cap', () => {
  let s = items.buyCareItem(base(), 'tool-brush');
  assert.equal(s.nyaan, 60);
  assert.equal(s.careStock['tool-brush'], 10);
  for (let i = 0; i < 5; i++) s = items.applyCareItem(s, 'tool-brush', 'a', D);
  assert.equal(s.pets.a.bond, 10);
  assert.equal(items.applyCareItem(s, 'tool-brush', 'a', D), null); // 今日の上限
  assert.equal(s.careStock['tool-brush'], 5);
  for (let i = 0; i < 5; i++) s = items.applyCareItem(s, 'tool-brush', 'a', '2026-12-20');
  assert.equal(s.pets.a.bond, 20);
  assert.equal(s.careStock['tool-brush'], 0);
});

test('nothing changes without enough nyaan, a real cat, or room for more affinity', () => {
  assert.equal(items.buyCareItem(base({ nyaan: 39 }), 'tool-brush'), null);
  const stocked = base({ careStock: { 'food-tuna': 1 } });
  assert.equal(items.applyCareItem(stocked, 'food-tuna', 'missing', D), null);
  stocked.pets.a.bond = BOND_MAX;
  assert.equal(items.applyCareItem(stocked, 'food-tuna', 'a', D), null);
});

test('a player without steps or purchases can afford any two items each day', () => {
  const free = NYAAN_RULES.open.dailyCap + NYAAN_RULES.pet.dailyCap + NYAAN_RULES.meet.dailyCap;
  assert.ok(Math.max(...items.CARE_ITEMS.map((it) => it.price)) * 2 <= free);
});

test('saved stock survives loading and unknown items are dropped', () => {
  const { saved } = checkSaved({ owned: {}, careStock: { 'tool-brush': 3, nope: 5 } });
  assert.deepEqual(saved.careStock, { 'tool-brush': 3 });
});

test('three cats cared for together all max out on day 30, not before, within the step-free daily income', async () => {
  const { fmtDay } = await import('../src/core/dates.ts');
  const cat = base().pets.a;
  let s = base({ nyaan: 0, pets: { a: cat, b: { ...cat }, c: { ...cat } } });
  for (let day = 1; day <= 30; day++) {
    s.nyaan += 80;
    const d = fmtDay(new Date(2027, 0, day));
    for (const uid of ['a', 'b', 'c']) {
      while (items.applyCareItem({ ...s, careStock: { 'tool-brush': 1 } }, 'tool-brush', uid, d)) {
        if (!s.careStock['tool-brush']) s = items.buyCareItem(s, 'tool-brush');
        assert.ok(s, 'could not afford a brush');
        s = items.applyCareItem(s, 'tool-brush', uid, d);
      }
    }
    if (day === 29) assert.ok(Object.values(s.pets).every((p) => p.bond < BOND_MAX));
  }
  assert.ok(Object.values(s.pets).every((p) => p.bond === BOND_MAX));
});
