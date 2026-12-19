import './pure-loader.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
const pets = await import('../src/core/pets.ts');
const { roomsOf } = await import('../src/core/rooms.ts');
const { checkSaved } = await import('../src/core/saveShape.ts');
const { toRecord, fromRecord } = await import('../src/services/account/cloudSave.ts');
const { applySpend } = await import('../src/core/spending.ts');
const { CATS } = await import('../src/data/catalog.ts');

const [A, B, C] = CATS.filter((c) => !c.id.startsWith('x')).slice(0, 3).map((c) => c.id);
const KNOWN = new Set(CATS.map((c) => c.id));
const own = (count, day = '2026-10-01') => ({ count, firstDay: day, firstReason: '' });
const catIds = (list) => list.map((uid) => (uid ? uid.split('-').slice(1, -1).join('-') : null));

test('an old save (owned counts only) becomes one resident per cat, unnamed, without asking for names', () => {
  const up = pets.upgradePets({ owned: { [A]: own(2), [B]: own(1, '2026-10-05') } }, KNOWN);
  assert.equal(Object.keys(up.pets).length, 3);
  assert.deepEqual(Object.values(up.pets).map((p) => p.catId), [A, A, B]);
  assert.ok(Object.values(up.pets).every((p) => p.name === '' && p.bond === 0 && p.nameAsked === true));
  assert.equal(up.pets[pets.migratedUid(B, 1)].adoptedAt, '2026-10-05');
  assert.deepEqual(pets.unnamedQueue(up.pets), []);
  assert.equal(up.homePets, null);
  assert.equal(up.morePets, null);
  // 同じ記録からは、どの端末でも同じ uid になる
  assert.deepEqual(Object.keys(pets.upgradePets({ owned: { [A]: own(2), [B]: own(1) } }, KNOWN).pets), Object.keys(up.pets));
});

test('an old room arrangement moves to residents, one by one for the same kind', () => {
  const owned = { [A]: own(2), [B]: own(1), [C]: own(1) };
  const up = pets.upgradePets({ owned, homeSlots: [B, A, null, A, A], moreRooms: { slots: [[C, A]], known: 2 } }, KNOWN);
  assert.deepEqual(up.homePets, [pets.migratedUid(B, 1), pets.migratedUid(A, 1), null, pets.migratedUid(A, 2), null]);
  // C は並べたときの種類の数（2 = A, B）より後に迎えた子。A は持っている数を超えるので空く
  assert.deepEqual(up.morePets.slots, [[pets.migratedUid(C, 1), null]]);
  assert.equal(up.morePets.known, 3); // A,A,B（種類 A・B の住民）の次から先があとから迎えた子
  const refs = Object.entries(up.pets).map(([uid, p]) => ({ uid, catId: p.catId }));
  const rooms = roomsOf(refs, { homePets: up.homePets, morePets: up.morePets });
  assert.equal(rooms[0][0], pets.migratedUid(B, 1));
  assert.equal(rooms[1][0], pets.migratedUid(C, 1));
});

test('a new save with residents is kept as it is; owned that an older version raised is reconciled', () => {
  const resident = { catId: A, name: 'モカ', adoptedAt: '2026-10-02', bond: 7, nameAsked: true };
  const saved = { owned: { [A]: own(3), [B]: own(1) }, pets: { p1: resident }, homePets: ['p1'], homeSlots: [B], moreRooms: null };
  const up = pets.upgradePets(saved, KNOWN);
  assert.equal(up.pets.p1.name, 'モカ');
  assert.equal(Object.values(up.pets).filter((p) => p.catId === A).length, 3);
  assert.equal(Object.values(up.pets).filter((p) => p.catId === B).length, 1);
  assert.deepEqual(up.homePets, ['p1']); // 旧い版の並びは使わない
  for (const [id, o] of Object.entries(up.owned)) assert.equal(o.count, Object.values(up.pets).filter((p) => p.catId === id).length);
});

test('residents whose kind is not in owned add it, and counts always follow the residents', () => {
  const r = pets.reconcilePets({}, { p1: { catId: A, name: '', adoptedAt: '2026-10-09', bond: 0, nameAsked: true }, p2: { catId: A, name: '', adoptedAt: '2026-10-03', bond: 0, nameAsked: true } });
  assert.deepEqual(r.owned[A], { count: 2, firstDay: '2026-10-03', firstReason: '' });
});

test('every way of welcoming a cat makes a resident and keeps owned in step', () => {
  let s = { owned: {}, pets: {} };
  s = pets.addPet(s, A, '2026-11-01', '最初の相棒');
  s = pets.addPet(s, A, '2026-11-02', '');
  s = pets.addPet(s, B, '2026-11-02', '', { nameAsked: true });
  assert.equal(s.owned[A].count, 2);
  assert.equal(s.owned[A].firstDay, '2026-11-01');
  assert.equal(Object.keys(s.pets).length, 3);
  assert.equal(pets.unnamedQueue(s.pets).length, 2);
  // 買った分の確定（お迎え券）も住民を作る。pets の無い古い形からでも動く
  const r = { candidates: [A, B], reasons: {}, baseCount: 2, extraPicks: [], freePick: C };
  const spent = applySpend({ owned: {}, tickets: 1, days: { d: r }, paid: { tickets: 1, buildings: 0 } }, { kind: 'extra', day: 'd', ids: [A, B], id: 'x', currency: 'tickets', fromPaid: 1, fromFree: 1 });
  assert.equal(Object.keys(spent.pets).length, 2);
  assert.equal(spent.owned[A].count + spent.owned[B].count, 2);
});

test('naming trims, caps the length, and an empty name means the catalog name', () => {
  let p = { u: { catId: A, name: '', adoptedAt: 'd', bond: 0, nameAsked: false } };
  p = pets.setPetName(p, 'u', '  モカ\n ');
  assert.deepEqual([p.u.name, p.u.nameAsked], ['モカ', true]);
  assert.equal(pets.setPetName(p, 'u', 'あ'.repeat(40)).u.name.length, pets.NAME_MAX);
  assert.equal(pets.setPetName(p, 'u', '   ').u.name, '');
  assert.equal(pets.setPetName(p, 'nobody', 'x'), p);
  assert.equal(pets.petLabel({ name: '', catId: A }, 'カタログ名'), 'カタログ名');
  assert.equal(pets.petLabel({ name: 'モカ', catId: A }, 'カタログ名'), 'モカ');
});

test('bond gains at most the daily amount, stops at the max and has levels', () => {
  let p = { u: { catId: A, name: '', adoptedAt: 'd', bond: 0, nameAsked: true } };
  p = pets.addBond(p, 'u', 6, 'd1');
  assert.equal(p.u.bond, 6);
  p = pets.addBond(p, 'u', 100, 'd1');
  assert.equal(p.u.bond, pets.BOND_DAILY);
  assert.equal(pets.addBond(p, 'u', 1, 'd1'), p);
  assert.equal(pets.addBond(p, 'u', -5, 'd2'), p);
  assert.equal(pets.addBond({ u: { ...p.u, bond: pets.BOND_MAX - 1 } }, 'u', 5, 'd2').u.bond, pets.BOND_MAX);
  assert.equal(Math.ceil(pets.BOND_MAX / pets.BOND_DAILY), 30);
  assert.deepEqual([0, 29, 30, 75, 150, 255, 300].map(pets.bondLevel), [0, 0, 1, 2, 3, 5, 6]);
});

test('save shape: residents are checked, bad ones dropped, unknown cats kept', () => {
  const owned = { [A]: own(1) };
  const ok = { catId: 'future-cat', name: 'x'.repeat(40), adoptedAt: '2026-10-01', bond: 5000, nameAsked: false };
  const checked = checkSaved({ owned, pets: { good: ok, bad1: null, bad2: { catId: 3 } } });
  assert.deepEqual(Object.keys(checked.saved.pets), ['good']);
  assert.equal(checked.saved.pets.good.name.length, pets.NAME_MAX);
  assert.equal(checked.saved.pets.good.bond, pets.BOND_MAX);
  assert.equal(checked.saved.pets.good.catId, 'future-cat');
  assert.equal(checkSaved({ owned, pets: 5 }).repaired, true);
});

const stateWith = () => {
  const p = (catId, name, day) => ({ catId, name, adoptedAt: day, bond: 3, nameAsked: true });
  const resident = { u1: p(A, 'モカ', '2026-10-28'), u2: p(A, '', '2026-10-29'), u3: p(B, 'ミケ', '2026-10-30') };
  return {
    owned: { [A]: { count: 2, firstDay: '2026-10-28', firstReason: '誕生日' }, [B]: own(1, '2026-10-30') },
    pets: resident, homePets: ['u3', null, 'u1'], morePets: { slots: [['u2']], known: 3 }, days: {}, birthday: { m: 10, d: 28 }, clockSkewMs: 0,
  };
};

test('cloud round trip keeps residents, names and rooms; birthday cats lose the day', () => {
  const text = toRecord(stateWith(), new Date(2026, 9, 30, 20));
  const saved = JSON.parse(text);
  assert.equal(saved.pets.u1.name, 'モカ');
  assert.equal(saved.pets.u1.adoptedAt, '2026-01-01'); // 誕生日の猫
  assert.equal(saved.pets.u3.adoptedAt, '2026-10-30');
  const back = fromRecord(text);
  assert.ok(back);
  const up = pets.upgradePets(back, KNOWN);
  assert.deepEqual(Object.keys(up.pets), ['u1', 'u2', 'u3']);
  assert.deepEqual(up.homePets, ['u3', null, 'u1']);
  assert.deepEqual(up.morePets, { slots: [['u2']], known: 3 });
  assert.equal(up.owned[A].count, 2);
  // もう一度預けても同じ
  assert.equal(toRecord({ ...stateWith(), ...up, birthday: null }, new Date(2026, 9, 30, 20)), toRecord({ ...stateWith(), ...up }, new Date(2026, 9, 30, 20)));
});

test('new → old: an older version reads the record, ignores what it does not know, and keeps the rooms', async () => {
  const saved = JSON.parse(toRecord(stateWith(), new Date(2026, 9, 30, 20)));
  // 旧い版の読み方：知らない項目（pets / homePets / morePets）は捨て、homeSlots / moreRooms は種類 id の並びで読める
  assert.deepEqual(saved.homeSlots, [B, null, A]);
  assert.deepEqual(saved.moreRooms, { slots: [[A]], known: 2 });
  const oldView = { ...saved };
  for (const k of ['pets', 'homePets', 'morePets']) delete oldView[k];
  const checked = checkSaved(oldView);
  assert.equal(checked.repaired, false);
  assert.deepEqual(checked.saved.homeSlots, [B, null, A]);
  assert.equal(checked.saved.owned[A].count, 2);
  // 旧い版が猫を足して預け直した記録（pets は古いまま）を新しい版が読むと、足りない住民を足す
  const grown = { ...saved, owned: { ...saved.owned, [A]: { ...saved.owned[A], count: 3 } } };
  const up = pets.upgradePets(checkSaved(grown).saved, KNOWN);
  assert.equal(Object.values(up.pets).filter((p) => p.catId === A).length, 3);
  assert.equal(up.pets.u1.name, 'モカ');
});

test('a large collection stays well under the cloud size limit (400,000 characters)', () => {
  const many = {};
  for (let i = 0; i < 1500; i++) many[`p${i.toString(36)}abcdef`] = { catId: CATS[i % CATS.length].id, name: 'なまえなまえなまえなま', adoptedAt: '2026-10-28', bond: 100, nameAsked: true };
  const text = toRecord({ ...stateWith(), pets: many, homePets: null, morePets: null }, new Date(2026, 9, 30, 20));
  assert.ok(text.length < 400_000 / 2, `size ${text.length}`);
});

test('写真は、どのお世話アイテムより多く上がり、1匹につき1日1枚まで（お世話の上限とは別）', async () => {
  const { addPhotoBond, addBond, PHOTO_BOND, BOND_MAX } = await import('../src/core/pets.ts');
  const { CARE_ITEMS } = await import('../src/core/items.ts');
  assert.ok(CARE_ITEMS.every((it) => PHOTO_BOND > it.bond));
  let pets = addBond({ a: { catId: 'x', name: '', adoptedAt: '', bond: 0, nameAsked: true } }, 'a', 10, '2026-12-20');
  const gains = [];
  for (let i = 0; i < 2; i++) { const r = addPhotoBond(pets, 'a', '2026-12-20'); pets = r.pets; gains.push(r.gain); }
  assert.deepEqual(gains, [PHOTO_BOND, 0]);
  assert.equal(pets.a.bond, 10 + PHOTO_BOND);
  assert.equal(addPhotoBond(pets, 'a', '2026-12-21').gain, PHOTO_BOND);
  assert.equal(addPhotoBond({ a: { ...pets.a, bond: BOND_MAX - 1 } }, 'a', '2026-12-22').gain, 1);
});
