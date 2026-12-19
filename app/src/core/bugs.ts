/*
 * 部屋に出る虫。画面に依存しない計算だけを置く（テストできるように）。
 * 部屋ごとに、平均2日に1回出る。出ているあいだは、部屋の猫が追いかけ回して、ほこりが少しずつ増える（1匹の虫につき6個まで。
 * それだけでは、猫が「お出かけ中」になる数には届かない）。虫は、タップで追い払うまで残る。
 * 親密度で「虫を退治してくれる」まで仲良くなった子がいる部屋では、出てすぐ退治する。
 * 時刻は呼び出し側がサーバー補正した時計で渡す。
 */
import { MESS_CAP, makeItem, type MessMap } from './care';
import { unlocked, type Pets } from './pets';

export type RoomBug = { next: number; since?: number; dust: number };
export type BugMap = Record<string, RoomBug>;

const HOUR = 3_600_000;
export const BUG_GAP_MIN_MS = 24 * HOUR;
export const BUG_GAP_MAX_MS = 72 * HOUR;
export const BUG_DUST_EVERY_MS = 10 * 60_000;
export const BUG_DUST_MAX = 6;

const nextAt = (now: number, rnd: () => number) => now + BUG_GAP_MIN_MS + Math.floor(rnd() * (BUG_GAP_MAX_MS - BUG_GAP_MIN_MS));

type Home = { bugs: BugMap; mess: MessMap; pets: Pets };

/** 全部屋を進める。変わらなければ同じ参照を返す。killed：虫を退治した猫の uid */
export function advanceBugs<S extends Home>(s: S, roomCats: string[][], now: number, rnd: () => number = Math.random): { next: S; killed: string[] } {
  const bugs: BugMap = { ...s.bugs };
  const mess: MessMap = { ...s.mess };
  const killed: string[] = [];
  let changed = false;
  roomCats.forEach((cats, i) => {
    const key = String(i);
    let b = bugs[key];
    if (!cats.length) {
      if (b) { delete bugs[key]; changed = true; }
      return;
    }
    if (!b) { bugs[key] = { next: nextAt(now, rnd), dust: 0 }; changed = true; return; }
    if (b.since === undefined) {
      if (now < b.next) return;
      b = { next: b.next, since: b.next, dust: 0 };
    }
    const hunter = cats.find((uid) => s.pets[uid] && unlocked(s.pets[uid].bond, 'bug'));
    if (hunter) {
      killed.push(hunter);
      bugs[key] = { next: nextAt(now, rnd), dust: 0 };
      changed = true;
      return;
    }
    const want = Math.min(BUG_DUST_MAX, Math.floor((now - b.since!) / BUG_DUST_EVERY_MS));
    if (want > b.dust) {
      const room = mess[key] ?? { items: [], lastTick: now, seq: 0 };
      const items = [...room.items];
      let seq = room.seq;
      for (let n = b.dust; n < want && items.length < MESS_CAP - 1; n++) items.push({ ...makeItem(key, ++seq, cats), kind: 'dust' });
      mess[key] = { ...room, items, seq };
      b = { ...b, dust: want };
    }
    if (b !== bugs[key]) { bugs[key] = b; changed = true; }
  });
  return { next: changed ? { ...s, bugs, mess } : s, killed };
}

/** 虫を追い払う。出ていなければ null */
export function squashBug<S extends Pick<Home, 'bugs'>>(s: S, room: number, now: number, rnd: () => number = Math.random): S | null {
  if (s.bugs[String(room)]?.since === undefined) return null;
  return { ...s, bugs: { ...s.bugs, [String(room)]: { next: nextAt(now, rnd), dust: 0 } } };
}

export const hasBug = (bugs: BugMap | undefined, room: number) => bugs?.[String(room)]?.since !== undefined;
