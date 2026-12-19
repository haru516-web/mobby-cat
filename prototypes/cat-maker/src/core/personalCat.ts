import { CATS } from '../data/catalog';
import type { GameState } from './game';
import { isAway } from './care';
import { PERSONAL_CAT_UID, type PetAppearance } from './pets';
import { placeCat, roomsOf, type PetRef } from './rooms';

export { PERSONAL_CAT_UID } from './pets';
const kinds = new Set(CATS.map(c => c.id));
const refs = (s: GameState): PetRef[] => Object.entries(s.pets)
  .filter(([, p]) => kinds.has(p.catId)).map(([uid, p]) => ({ uid, catId: p.catId }));
const buildings = (s: GameState) => 1 + (s.paid?.buildings ?? 0);
const rooms = (s: GameState) => roomsOf(refs(s), s, buildings(s));

/** 自作の子だけを外す。通常の住民と部屋の位置を維持する。 */
export function stripPersonalCat(s: GameState): GameState {
  if (!s.pets?.[PERSONAL_CAT_UID]) return s;
  const order = Object.keys(s.pets), index = order.indexOf(PERSONAL_CAT_UID);
  const pets = { ...s.pets }; delete pets[PERSONAL_CAT_UID];
  const without = (slots: (string | null)[]) => slots.map(uid => uid === PERSONAL_CAT_UID ? null : uid);
  const homePets = s.homePets ? without(s.homePets) : null;
  const morePets = s.morePets ? { ...s.morePets, slots: s.morePets.slots.map(without),
    known: s.morePets.known - (index < s.morePets.known ? 1 : 0) } : null;
  const mess = Object.fromEntries(Object.entries(s.mess ?? {}).map(([room, m]) =>
    [room, { ...m, items: m.items.filter(item => item.uid !== PERSONAL_CAT_UID) }]));
  return { ...s, pets, homePets, morePets, mess };
}

/** 初回は住民を1匹追加し、編集時は同じ住民の姿だけを更新する。 */
export function savePersonalCat(s: GameState, appearance: PetAppearance, day: string): GameState {
  const current = s.pets[PERSONAL_CAT_UID];
  if (current) return { ...s, pets: { ...s.pets, [PERSONAL_CAT_UID]: { ...current, catId: appearance.id, appearance } } };
  const before = rooms(s);
  const next = { ...s, pets: { ...s.pets, [PERSONAL_CAT_UID]: {
    catId: appearance.id, name: '', adoptedAt: day, bond: 0, nameAsked: false, appearance,
  } }, homePets: before[0] };
  next.morePets = { slots: [...before.slice(1), ...(s.morePets?.slots.slice(before.length - 1) ?? [])], known: refs(next).length };
  // 空きがあれば最初の部屋から配置する。満室なら名簿に迎えておく。
  const order = before.map((_, i) => i).sort((a, b) =>
    Number(isAway(s.mess, a)) - Number(isAway(s.mess, b)) ||
    Number(b === s.homeRoom) - Number(a === s.homeRoom) || a - b);
  for (const room of order) {
    const slot = before[room].indexOf(null);
    if (slot >= 0) return { ...next, homeRoom: room, ...placeCat(refs(next), next, room, slot, PERSONAL_CAT_UID, buildings(next)) };
  }
  return next;
}

/** クラウド復元時も、この端末で作った子の姿・名前・親密度を残す。 */
export function keepLocalPersonalCat(incoming: GameState, local: GameState): GameState {
  const base = stripPersonalCat(incoming), pet = local.pets[PERSONAL_CAT_UID];
  if (!pet?.appearance) return base;
  let next = savePersonalCat(base, pet.appearance, pet.adoptedAt);
  next = { ...next, homeRoom: base.homeRoom, pets: { ...next.pets, [PERSONAL_CAT_UID]: pet } };
  const localRooms = rooms(local);
  const room = localRooms.findIndex(slots => slots.includes(PERSONAL_CAT_UID));
  const slot = room < 0 ? -1 : localRooms[room].indexOf(PERSONAL_CAT_UID);
  const nextRooms = rooms(next);
  if (room >= 0 && nextRooms[room] && !nextRooms[room][slot]) {
    next = { ...next, ...placeCat(refs(next), next, room, slot, PERSONAL_CAT_UID, buildings(next)) };
  } else if (room < 0) {
    const at = nextRooms.findIndex(slots => slots.includes(PERSONAL_CAT_UID));
    if (at >= 0) next = { ...next, ...placeCat(refs(next), next, at, nextRooms[at].indexOf(PERSONAL_CAT_UID), null, buildings(next)) };
  }
  return next;
}
