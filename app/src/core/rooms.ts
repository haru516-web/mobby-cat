// マンションの部屋。1部屋に ROOM_SIZE 匹まで住む。住む子は、迎えた1匹ずつ（uid）で数える。同じ種類の子が何匹いても、それぞれ別の場所に置ける。
// 1棟は BUILDING_ROOMS 部屋（2部屋ずつ、3階）で、持っている棟の部屋は、住む子がいなくても全部使える（空室）。
// 1棟目は無料。2棟目からは、1棟ずつ買う。棟の数に上限はない。
// 画面に依存しない計算だけを置く（テストできるように）

export const ROOM_SIZE = 8; // ホームに一度に出せる数と同じ
export const BUILDING_ROOMS = 6; // 画面にスクロールなしで全体が収まる高さ

export type Slots = (string | null)[]; // 場所ごとの uid（core/pets.ts）
export type PetRef = { uid: string; catId: string }; // 迎えた1匹（入手した順に並べて渡す）
export type RoomsState = {
  homePets: Slots | null; // 101号室（null のときは、入手した順）
  // 102号室から先を自分で並べたときの記録。known：並べたときに迎えていた子の数（それより後に迎えた子は、空いた場所へ入る）
  morePets: { slots: Slots[]; known: number } | null;
};

export const roomCountOf = (buildings: number) => Math.max(1, buildings) * BUILDING_ROOMS;
/** 部屋番号。下の階から 101・102、201・202…（index は 0 始まり） */
export const roomName = (index: number) => `${Math.floor(index / 2) + 1}0${(index % 2) + 1}`;

/** 横に並ぶ棟。持っている棟の右どなりに、まだ買っていない棟（locked）を1つ見せる。start は棟の最初の部屋の番号（0 始まり） */
export const buildingsOf = (owned: number): { start: number; locked: boolean }[] =>
  Array.from({ length: Math.max(1, owned) + 1 }, (_, b) => ({ start: b * BUILDING_ROOMS, locked: b >= Math.max(1, owned) }));

/** 同じ種類の2匹目以降を後ろへ回した並び（1匹目だけを入手した順に、そのあとに2匹目…）。自動で入るときは、いろいろな子が先に出る */
const spread = (pets: PetRef[]): PetRef[] => {
  const seen = new Map<string, number>();
  return pets
    .map((p, i) => {
      const rank = (seen.get(p.catId) ?? 0) + 1;
      seen.set(p.catId, rank);
      return { p, i, rank };
    })
    .sort((a, b) => a.rank - b.rank || a.i - b.i)
    .map((x) => x.p);
};

/** 全部の部屋の並び（uid）。pets は入手した順。buildings は持っている棟の数 */
export function roomsOf(pets: PetRef[], { homePets, morePets }: RoomsState, buildings = 1): Slots[] {
  const alive = new Set(pets.map((p) => p.uid));
  const used = new Set<string>();
  // いない子と、すでにどこかに置いた子は外して、部屋の大きさにそろえる
  const room = (from: Slots): Slots =>
    Array.from({ length: ROOM_SIZE }, (_, i) => {
      const uid = from[i];
      if (!uid || !alive.has(uid) || used.has(uid)) return null;
      used.add(uid);
      return uid;
    });
  const first = room(homePets ?? spread(pets).slice(0, ROOM_SIZE).map((p) => p.uid));
  const rest = Array.from({ length: roomCountOf(buildings) - 1 }, (_, n) => room(morePets?.slots[n] ?? []));
  // 自動で入るのは、並べたあとに迎えた子（まだどこにもいない子）
  const newcomers = spread(pets.slice(morePets?.known ?? 0)).map((p) => p.uid).filter((uid) => !used.has(uid));
  for (const slots of rest) {
    for (let i = 0; i < slots.length && newcomers.length > 0; i++) if (!slots[i]) slots[i] = newcomers.shift()!;
  }
  return [first, ...rest];
}

/**
 * room 号の slot 番目に uid を置く（null なら空ける）。すでにほかの場所にいるときは、その場所と入れ替える。
 * 変えた時点の並びを全部の部屋について記録するので、ほかの部屋の並びは勝手に動かない。
 */
export function placeCat(pets: PetRef[], state: RoomsState, room: number, slot: number, uid: string | null, buildings = 1): RoomsState {
  const rooms = roomsOf(pets, state, buildings);
  if (!rooms[room] || slot < 0 || slot >= ROOM_SIZE || (uid !== null && !pets.some((p) => p.uid === uid))) return state;
  const old = rooms[room][slot];
  if (uid !== null && old !== uid) {
    for (const slots of rooms) {
      const at = slots.indexOf(uid);
      if (at >= 0) { slots[at] = old; break; }
    }
  }
  rooms[room][slot] = uid;
  // いま使えない部屋（棟の記録が戻る前など）の並びは、消さずに残す
  const hidden = state.morePets?.slots.slice(rooms.length - 1) ?? [];
  return { homePets: rooms[0], morePets: { slots: [...rooms.slice(1), ...hidden], known: pets.length } };
}
