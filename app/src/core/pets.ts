// 迎えた猫を1匹ずつ別の存在（住民）として持つ。画面に依存しない計算だけを置く（テストできるように）。
// 図鑑・条件判定のための owned（種類ごとの数）は残し、count は pets から数えた値と一致させる。

import type { Owned } from './game';

export type Pet = {
  catId: string; // 猫の種類（data/catalog.ts の id）
  name: string; // つけた名前。空（未設定）のときはカタログの名前を使う
  adoptedAt: string; // 迎えた日（出会いの日のキー）
  bond: number; // 親密度の点数（段階は bondLevel）
  bondDay?: string; // 親密度が最後に増えた暦日
  bondToday?: number; // その日に増えた点数（1日の上限 BOND_DAILY）
  photoDay?: string; // 最後に一緒に写真を撮った暦日
  photoToday?: number; // その日に撮って親密度が上がった枚数（上限 PHOTO_DAILY）
  petDay?: string; // 最後になでて親密度が上がった暦日
  petToday?: number; // その日になでて上がった点数（上限 PET_BOND_DAILY）
  gifted?: boolean; // 親密度マックスのお礼（新しい子を連れてくる）を済ませた
  nameAsked: boolean; // 名前をつけるか聞いたか（false の間は、名前ポップを出す。移行した猫・贈られた猫は true）
  origin?: 'own' | 'visitor'; // 将来の「友達の猫の訪問」のための余地。いまは 'own' だけ
};
export type Pets = Record<string, Pet>;

export const NAME_MAX = 12;
export const BOND_MAX = 300;
/** 1匹が1日に上がる点数の上限。BOND_MAX / BOND_DAILY = 最短30日 */
export const BOND_DAILY = 10;
/** 親密度で解放されるもの（点数の小さい順） */
export const BOND_UNLOCKS = [
  { at: 30, key: 'sleep', label: '安心して眠る' },
  { at: 75, key: 'peekaboo', label: 'いないいないばあ' },
  { at: 150, key: 'fall', label: 'ひっくり返る・部屋でついてくる' },
  { at: 210, key: 'cover', label: '肉球で画面を覆う' },
  { at: 255, key: 'bug', label: '虫を退治してくれる' },
  { at: BOND_MAX, key: 'gift', label: '新しい子を連れてくる' },
] as const;
export type BondUnlock = (typeof BOND_UNLOCKS)[number]['key'];
export const unlocked = (bond: number, key: BondUnlock) => bond >= BOND_UNLOCKS.find((u) => u.key === key)!.at;
/** 段階が上がる点数 */
export const BOND_STEPS: readonly number[] = [0, ...BOND_UNLOCKS.map((u) => u.at)];

/** 段階（0〜6） */
export const bondLevel = (bond: number) => BOND_STEPS.reduce((lv, from, i) => (bond >= from ? i : lv), 0);

/** 名前の入力を整える（前後の空白・改行を除き、長さを切る）。空なら '' */
export const cleanName = (raw: string) => Array.from(raw.replace(/[\r\n\t]+/g, ' ').trim()).slice(0, NAME_MAX).join('');

/** 表示する名前。つけていなければ、カタログの名前 */
export const petLabel = (pet: Pick<Pet, 'name' | 'catId'>, catalogName: string) => pet.name || catalogName;

const rand = () => Math.random().toString(36).slice(2, 8);
/** 新しく迎えた1匹の uid。端末ごとに別になる（移行で作る uid は migratedUid で、同じ記録からは同じになる） */
export const newPetUid = (taken: Pets = {}, now = Date.now(), r: () => string = rand): string => {
  for (;;) {
    const uid = `p${now.toString(36)}${r()}`;
    if (!taken[uid]) return uid;
  }
};
export const migratedUid = (catId: string, n: number) => `m-${catId}-${n}`;

/** 住民を1匹増やす（owned の count も足す）。state は owned と pets だけを使う */
export function addPet<S extends { owned: Record<string, Owned>; pets?: Pets }>(
  s: S,
  catId: string,
  day: string,
  reason: string,
  opts: { nameAsked?: boolean; uid?: string } = {},
): S & { pets: Pets } {
  const pets = s.pets ?? {};
  const cur = s.owned[catId];
  const uid = opts.uid ?? newPetUid(pets);
  return {
    ...s,
    owned: { ...s.owned, [catId]: cur ? { ...cur, count: cur.count + 1 } : { count: 1, firstDay: day, firstReason: reason } },
    pets: { ...pets, [uid]: { catId, name: '', adoptedAt: day, bond: 0, nameAsked: opts.nameAsked ?? false } },
  };
}

/** 名前をつける。空欄は未設定（カタログの名前）。つけたら、名前の確認は済みにする */
export function setPetName(pets: Pets, uid: string, name: string): Pets {
  const p = pets[uid];
  return p ? { ...pets, [uid]: { ...p, name: cleanName(name), nameAsked: true } } : pets;
}

/** 今日、あと何点上がるか */
export const bondRoom = (p: Pick<Pet, 'bond' | 'bondDay' | 'bondToday'>, day: string) => Math.max(0, Math.min(BOND_MAX - p.bond, BOND_DAILY - (p.bondDay === day ? p.bondToday ?? 0 : 0)));

/** 一緒に写真を撮ると上がる点数。どのお世話アイテム（最大10）よりも多い */
export const PHOTO_BOND = 12;
/** 1匹につき、1日に親密度が上がる写真の枚数。お世話の1日の上限（BOND_DAILY）とは別に数える */
export const PHOTO_DAILY = 1;
export const photosLeft = (p: Pick<Pet, 'photoDay' | 'photoToday'>, day: string) => Math.max(0, PHOTO_DAILY - (p.photoDay === day ? p.photoToday ?? 0 : 0));

/** その子と写真を1枚撮った。親密度が上がらないとき（今日の分を撮り終えた・マックス・いない子）は gain が 0 */
export function addPhotoBond(pets: Pets, uid: string, day: string): { pets: Pets; gain: number } {
  const p = pets[uid];
  if (!p || !photosLeft(p, day)) return { pets, gain: 0 };
  const gain = Math.max(0, Math.min(PHOTO_BOND, BOND_MAX - p.bond));
  if (!gain) return { pets, gain: 0 };
  return { pets: { ...pets, [uid]: { ...p, bond: p.bond + gain, photoDay: day, photoToday: PHOTO_DAILY - photosLeft(p, day) + 1 } }, gain };
}

/** なでて上がるのは、1匹につき1日にこの点数まで（BOND_DAILY の中に含む。お世話アイテムの分を残す） */
export const PET_BOND_DAILY = 3;

/** 1回なでた。上がらないとき（今日の分が済んだ・マックス・いない子）は同じ pets を返す */
export function addPetBond(pets: Pets, uid: string, day: string): Pets {
  const p = pets[uid];
  if (!p) return pets;
  const done = p.petDay === day ? p.petToday ?? 0 : 0;
  if (done >= PET_BOND_DAILY || bondRoom(p, day) <= 0) return pets;
  const next = addBond(pets, uid, 1, day);
  return { ...next, [uid]: { ...next[uid], petDay: day, petToday: done + 1 } };
}

/** 親密度を足す。1日の上限と BOND_MAX を超える分は切り捨て */
export function addBond(pets: Pets, uid: string, amount: number, day: string): Pets {
  const p = pets[uid];
  if (!p || !Number.isFinite(amount)) return pets;
  const gain = Math.min(Math.floor(amount), bondRoom(p, day));
  if (gain <= 0) return pets;
  return { ...pets, [uid]: { ...p, bond: p.bond + gain, bondDay: day, bondToday: (p.bondDay === day ? p.bondToday ?? 0 : 0) + gain } };
}

/** 親密度マックスの子が、まだ持っていない子を1匹連れてくる（1匹につき1回）。pool は連れてこられる猫の種類 */
export function giftFromBond<S extends { owned: Record<string, Owned>; pets: Pets }>(s: S, day: string, pool: string[], rnd: () => number = Math.random): { next: S; gifts: { from: string; catId: string }[] } {
  let next = s;
  const gifts: { from: string; catId: string }[] = [];
  for (const [uid, p] of Object.entries(s.pets)) {
    if (p.bond < BOND_MAX || p.gifted) continue;
    next = { ...next, pets: { ...next.pets, [uid]: { ...p, gifted: true } } };
    const fresh = pool.filter((id) => !next.owned[id]);
    if (!fresh.length) continue;
    const catId = fresh[Math.floor(rnd() * fresh.length)];
    next = addPet(next, catId, day, '親密度のお礼');
    gifts.push({ from: uid, catId });
  }
  return { next, gifts };
}

/** 名前をまだ聞いていない猫（迎えた順） */
export const unnamedQueue = (pets: Pets | undefined): string[] => Object.entries(pets ?? {}).filter(([, p]) => !p.nameAsked).map(([uid]) => uid);

/**
 * 旧い記録（owned の count だけ）から、住民を作る。uid は決まった形（migratedUid）なので、
 * 同じ記録からはどの端末でも同じ住民ができる。並びは「各種類の1匹目を入手順に、次に2匹目…」ではなく、種類ごとにまとめる
 * （部屋の並びの移行が、旧い「種類 → 数」の並びとそろうように）。名前は未設定、名前の確認は済みにする（移行で名前ポップを出さない）。
 */
export function petsFromOwned(owned: Record<string, Owned>): Pets {
  const pets: Pets = {};
  for (const [catId, o] of Object.entries(owned)) {
    for (let n = 1; n <= o.count; n++) pets[migratedUid(catId, n)] = { catId, name: '', adoptedAt: o.firstDay, bond: 0, nameAsked: true };
  }
  return pets;
}

/**
 * pets と owned の数をそろえる。古い版が足した猫（owned だけ増えた）は住民を足し、
 * owned に無い種類の住民があれば owned に足す。count は pets から数えた値にする。
 */
export function reconcilePets(owned: Record<string, Owned>, pets: Pets): { owned: Record<string, Owned>; pets: Pets } {
  const outPets: Pets = { ...pets };
  const outOwned: Record<string, Owned> = { ...owned };
  const have = new Map<string, number>();
  for (const p of Object.values(outPets)) have.set(p.catId, (have.get(p.catId) ?? 0) + 1);
  for (const [catId, o] of Object.entries(outOwned)) {
    let n = have.get(catId) ?? 0;
    let k = 0;
    while (n < o.count) {
      const uid = migratedUid(catId, ++k);
      if (outPets[uid]) continue;
      outPets[uid] = { catId, name: '', adoptedAt: o.firstDay, bond: 0, nameAsked: true };
      n++;
    }
  }
  const counts = new Map<string, number>();
  for (const p of Object.values(outPets)) counts.set(p.catId, (counts.get(p.catId) ?? 0) + 1);
  for (const [catId, count] of counts) {
    const first = Object.values(outPets).filter((p) => p.catId === catId).map((p) => p.adoptedAt).sort()[0] ?? '';
    outOwned[catId] = outOwned[catId] ? { ...outOwned[catId], count } : { count, firstDay: first, firstReason: '' };
  }
  return { owned: outOwned, pets: outPets };
}

/** 旧い部屋の並び（種類 id）を、住民の uid の並びにする。持っている数を超えた分は空ける */
export function layoutToUids(pets: Pets, slots: (string | null)[][], knownKinds: Set<string>): (string | null)[][] {
  const queue = new Map<string, string[]>();
  for (const [uid, p] of Object.entries(pets)) queue.set(p.catId, [...(queue.get(p.catId) ?? []), uid]);
  return slots.map((room) => room.map((id) => (id && knownKinds.has(id) ? queue.get(id)?.shift() ?? null : null)));
}

/** 住民の並びを、旧い版が読める種類 id の並びにする（クラウドの記録に、旧い版のための値として添える） */
export function layoutToCats(pets: Pets, slots: (string | null)[][]): (string | null)[][] {
  return slots.map((room) => room.map((uid) => (uid ? pets[uid]?.catId ?? null : null)));
}

/**
 * 旧い記録の部屋の並び（homeSlots / moreRooms。種類 id）を、住民の uid の並びにする。
 * 同じ種類は、並べた順に1匹ずつ割り当てる。known（種類の数）は、その種類までの住民の数にする。
 */
export function migrateLayout(
  pets: Pets,
  old: { homeSlots?: (string | null)[] | null; moreRooms?: { slots: (string | null)[][]; known: number } | null },
  knownKinds: Set<string>,
): { homePets: (string | null)[] | null; morePets: { slots: (string | null)[][]; known: number } | null } {
  const home = old.homeSlots ?? null;
  const more = old.moreRooms ?? null;
  const mapped = layoutToUids(pets, [...(home ? [home] : []), ...(more?.slots ?? [])], knownKinds);
  const homePets = home ? mapped.shift()! : null;
  let known = 0;
  if (more) {
    // 並べたときに迎えていた「種類の数」までの種類の、最後の住民の次から先が、あとから迎えた子
    const kinds: string[] = [];
    for (const p of Object.values(pets)) if (knownKinds.has(p.catId) && !kinds.includes(p.catId)) kinds.push(p.catId);
    const upto = new Set(kinds.slice(0, more.known));
    Object.values(pets).forEach((p, i) => { if (upto.has(p.catId)) known = i + 1; });
  }
  return { homePets, morePets: more ? { slots: mapped, known } : null };
}

type Slots2 = (string | null)[];
type More = { slots: Slots2[]; known: number };
/**
 * 保存された記録を、住民のある形にそろえる。
 * 住民のない記録（旧い版）：owned の数から住民を作り、部屋の並び（homeSlots / moreRooms）を住民の並びへ移す。
 * 住民のある記録：owned との数のずれ（旧い版が猫を足したあと）だけを直す。旧い版の部屋の並びは捨てる。
 */
export function upgradePets(
  saved: { owned?: Record<string, Owned>; pets?: Pets; homePets?: Slots2 | null; morePets?: More | null; homeSlots?: Slots2 | null; moreRooms?: More | null },
  knownKinds: Set<string>,
): { owned: Record<string, Owned>; pets: Pets; homePets: Slots2 | null; morePets: More | null } {
  const owned = saved.owned ?? {};
  if (!saved.pets) {
    const pets = petsFromOwned(owned);
    return { owned, pets, ...migrateLayout(pets, saved, knownKinds) };
  }
  const fixed = reconcilePets(owned, saved.pets);
  return { ...fixed, homePets: saved.homePets ?? null, morePets: saved.morePets ?? null };
}
