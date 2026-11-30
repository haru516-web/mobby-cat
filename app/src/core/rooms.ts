// マンションの部屋。1部屋に ROOM_SIZE 匹まで住む。同じ子は、持っている数だけ置ける（同じ部屋でも、別の部屋でもよい）。
// 1棟は BUILDING_ROOMS 部屋（2部屋ずつ、3階）で、持っている棟の部屋は、住む子がいなくても全部使える（空室）。
// 1棟目は無料。2棟目からは、1棟ずつ買う。棟の数に上限はない。
// 画面に依存しない計算だけを置く（テストできるように）

export const ROOM_SIZE = 8; // ホームに一度に出せる数と同じ
export const BUILDING_ROOMS = 6; // 画面にスクロールなしで全体が収まる高さ

export type Slots = (string | null)[];
export type CatStock = { id: string; count: number }; // 持っている子（入手した順）と、その数
export type RoomsState = {
  homeSlots: Slots | null; // 101号室（null のときは、入手した順）
  // 102号室から先を自分で並べたときの記録。known：並べたときに迎えていた子の種類の数（それより後に迎えた子は、空いた場所へ入る）
  moreRooms: { slots: Slots[]; known: number } | null;
};

export const roomCountOf = (buildings: number) => Math.max(1, buildings) * BUILDING_ROOMS;
/** 部屋番号。下の階から 101・102、201・202…（index は 0 始まり） */
export const roomName = (index: number) => `${Math.floor(index / 2) + 1}0${(index % 2) + 1}`;

/** 横に並ぶ棟。持っている棟の右どなりに、まだ買っていない棟（locked）を1つ見せる。start は棟の最初の部屋の番号（0 始まり） */
export const buildingsOf = (owned: number): { start: number; locked: boolean }[] =>
  Array.from({ length: Math.max(1, owned) + 1 }, (_, b) => ({ start: b * BUILDING_ROOMS, locked: b >= Math.max(1, owned) }));

/** 全部の部屋の並び。buildings は持っている棟の数 */
export function roomsOf(stock: CatStock[], { homeSlots, moreRooms }: RoomsState, buildings = 1): Slots[] {
  const left = new Map(stock.map((c) => [c.id, c.count])); // まだ置いていない数
  // 迎えていない子と、持っている数を超えた分は外して、部屋の大きさにそろえる
  const room = (from: Slots): Slots =>
    Array.from({ length: ROOM_SIZE }, (_, i) => {
      const id = from[i];
      const n = id ? left.get(id) ?? 0 : 0;
      if (!id || n < 1) return null;
      left.set(id, n - 1);
      return id;
    });
  const first = room(homeSlots ?? stock.slice(0, ROOM_SIZE).map((c) => c.id));
  const rest = Array.from({ length: roomCountOf(buildings) - 1 }, (_, n) => room(moreRooms?.slots[n] ?? []));
  // 自動で入るのは、まだどこにもいない子を1匹ずつ。2匹目からは、自分で置く
  const newcomers = stock.slice(moreRooms?.known ?? 0).filter((c) => left.get(c.id) === c.count).map((c) => c.id);
  for (const slots of rest) {
    for (let i = 0; i < slots.length && newcomers.length > 0; i++) if (!slots[i]) slots[i] = newcomers.shift()!;
  }
  return [first, ...rest];
}

/**
 * room 号の slot 番目に id を置く（null なら空ける）。持っている数に空きがあれば1匹増やして置き、
 * 全部どこかに置いてあるときは、ほかの場所（別の部屋を先に探す）の子と入れ替える。
 * 変えた時点の並びを全部の部屋について記録するので、ほかの部屋の並びは勝手に動かない。
 */
export function placeCat(stock: CatStock[], state: RoomsState, room: number, slot: number, id: string | null, buildings = 1): RoomsState {
  const rooms = roomsOf(stock, state, buildings);
  const count = stock.find((c) => c.id === id)?.count ?? 0;
  if (!rooms[room] || slot < 0 || slot >= ROOM_SIZE || (id !== null && count < 1)) return state;
  const old = rooms[room][slot];
  if (id !== null && old !== id) {
    const placed = rooms.flatMap((slots, r) => slots.flatMap((v, i) => (v === id ? [{ r, i }] : [])));
    if (placed.length >= count) {
      const from = placed.find((p) => p.r !== room) ?? placed[0];
      rooms[from.r][from.i] = old;
    }
  }
  rooms[room][slot] = id;
  // いま使えない部屋（棟の記録が戻る前など）の並びは、消さずに残す
  const hidden = state.moreRooms?.slots.slice(rooms.length - 1) ?? [];
  return { homeSlots: rooms[0], moreRooms: { slots: [...rooms.slice(1), ...hidden], known: stock.length } };
}
