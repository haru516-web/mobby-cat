// マンションの部屋。1部屋に ROOM_SIZE 匹まで住み、同じ猫は1つの部屋にだけいる。
// 部屋の数は、迎えた猫の数で決まる（ROOM_SIZE 匹増えるごとに1部屋）。
// 画面に依存しない計算だけを置く（テストできるように）

export const ROOM_SIZE = 8; // ホームに一度に出せる数と同じ

export type Slots = (string | null)[];
export type RoomsState = {
  homeSlots: Slots | null; // 101号室（null のときは、入手した順）
  // 102号室から先を自分で並べたときの記録。known：並べたときに迎えていた猫の数（それより後に迎えた子は、空いた場所へ入る）
  moreRooms: { slots: Slots[]; known: number } | null;
};

export const roomCountOf = (cats: number) => Math.max(1, Math.ceil(cats / ROOM_SIZE));
/** 次の部屋が開くまでに、あと何匹迎えるか */
export const catsToNextRoom = (cats: number) => roomCountOf(cats) * ROOM_SIZE + 1 - cats;
/** 部屋番号。下の階から 101・102、201・202…（index は 0 始まり） */
export const roomName = (index: number) => `${Math.floor(index / 2) + 1}0${(index % 2) + 1}`;

/** 全部の部屋の並び。ids は、迎えた猫（入手した順） */
export function roomsOf(ids: string[], { homeSlots, moreRooms }: RoomsState): Slots[] {
  const count = roomCountOf(ids.length);
  const has = new Set(ids);
  const used = new Set<string>();
  // 迎えていない子と、ほかの部屋にいる子は外して、部屋の大きさにそろえる
  const room = (from: Slots): Slots =>
    Array.from({ length: ROOM_SIZE }, (_, i) => {
      const id = from[i];
      if (!id || !has.has(id) || used.has(id)) return null;
      used.add(id);
      return id;
    });
  const first = room(homeSlots ?? ids.slice(0, ROOM_SIZE));
  if (!moreRooms) {
    const rest = ids.filter((id) => !used.has(id));
    return [first, ...Array.from({ length: count - 1 }, (_, n) => room(rest.slice(n * ROOM_SIZE, (n + 1) * ROOM_SIZE)))];
  }
  const kept = Array.from({ length: count - 1 }, (_, n) => room(moreRooms.slots[n] ?? []));
  const newcomers = ids.slice(moreRooms.known).filter((id) => !used.has(id));
  for (const slots of kept) {
    for (let i = 0; i < slots.length && newcomers.length > 0; i++) if (!slots[i]) slots[i] = newcomers.shift()!;
  }
  return [first, ...kept];
}

/**
 * room 号の slot 番目に id を置く（null なら空ける）。id がほかの場所にいれば、いま居る子と入れ替える。
 * 変えた時点の並びを全部の部屋について記録するので、ほかの部屋の並びは勝手に動かない。
 */
export function placeCat(ids: string[], state: RoomsState, room: number, slot: number, id: string | null): RoomsState {
  const rooms = roomsOf(ids, state);
  if (!rooms[room] || slot < 0 || slot >= ROOM_SIZE || (id !== null && !ids.includes(id))) return state;
  const old = rooms[room][slot];
  if (id !== null) {
    for (const slots of rooms) {
      const at = slots.indexOf(id);
      if (at >= 0) slots[at] = old;
    }
  }
  rooms[room][slot] = id;
  return { homeSlots: rooms[0], moreRooms: rooms.length > 1 ? { slots: rooms.slice(1), known: ids.length } : null };
}
