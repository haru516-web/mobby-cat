/*
 * お世話：汚れの発生と掃除。画面に依存しない計算だけを置く（テストできるように）。
 * 汚れは部屋ごとに持つ。起動していない間も溜まるが、バックグラウンド処理はしない：
 * 「前に数えた時刻（lastTick）からの経過時間 × 部屋の猫の数」から、起動時と画面表示中の一定間隔に、まとめて追加する。
 * 時刻は呼び出し側がサーバー補正した時計（clockNow）で渡す。端末の時計を戻しても増えない。
 * 位置・種類は「部屋の番号＋連番」「した猫の uid＋連番」から決まる乱数（同じ状態なら同じ場所に見える）。
 * 汚れが上限に達した部屋の猫は「お出かけ中」（部屋に出ない）。何個か掃除すると1匹帰ってきて、そこから1個掃除するごとに1匹ずつ帰ってくる。
 * 猫も、図鑑も、なかよし度も、減らない。放置して汚れが多い部屋には、虫もまじる。
 * 発生ペース・上限・通知の条件は、ここの定数だけで調整する。
 */
import { earnNyaan, type NyaanSource } from './nyaan';
import { addBond, type Pets } from './pets';
import { ROOM_SIZE } from './rooms';

export type MessKind = 'dust' | 'poop' | 'fur' | 'bug'; // ほこり・うんち・毛玉・虫
export const MESS_KINDS: readonly MessKind[] = ['dust', 'poop', 'fur', 'bug'];

/** 汚れ1個。x・y は床の上の位置（0〜1。y は奥が 0、手前が 1）。uid は、した猫（うんちは、タップで名前を言う） */
export type MessItem = { id: number; kind: MessKind; x: number; y: number; uid: string };
/**
 * 1部屋ぶん。lastTick：数え始めの時刻（ms）。seq：これまでに出した汚れの連番（掃除しても戻らない。同じ場所に同じ汚れが出続けないため）。
 * back：猫が出ていってから掃除した数（全員いるときは無い）。
 * idle：数えるのを止めている（猫がいない・上限に達している）。止めている間は lastTick を書き換えない（保存の無駄な更新を避ける）
 */
export type RoomMess = { items: MessItem[]; lastTick: number; seq: number; idle?: boolean; back?: number };
export type MessMap = Record<string, RoomMess>; // 部屋の番号（0 = 101号室）→

// ---- 調整する定数（ここだけ） ----
export const MESS_CAP = 12; // 1部屋の上限。上限に達すると、その部屋の猫は「お出かけ中」
export const HOUR_MS = 3_600_000;
/** 猫1匹が汚れを1個出すまでの時間。平均で、うんちが5時間に1個＋ほこり・毛玉が6時間に1個（合わせて30時間に11個）。猫が増えると、この時間を匹数で割る */
export const MESS_MS_PER_CAT = Math.round((30 * HOUR_MS) / 11); // 整数のミリ秒にする（端数があると、ちょうどの時刻に出ない）
/** 汚れの種類の割合（合計1）。うんち 6/11、ほこり・毛玉 5/11 */
export const MESS_WEIGHTS: Record<MessKind, number> = { poop: 6 / 11, dust: 3 / 11, fur: 2 / 11, bug: 0 }; // 虫は、下の「放置」の決まりで出る
/** 汚れがこの数以上ある部屋（放置した部屋）では、次の汚れが MESS_BUG_CHANCE の割合で虫になる */
export const MESS_BUG_FROM = 5;
export const MESS_BUG_CHANCE = 0.4;
/** 出ていった猫は、この数だけ掃除すると1匹目が帰り、そこから1個ごとに1匹ずつ帰る */
export const MESS_RETURN_FIRST = 4;
/** 掃除1個ごとのなかよし度（段階は core/pets.ts の BOND_STEPS） */
export const CLEAN_BOND = 1;
/** 掃除ニヤーンの元（量と日次上限は core/nyaan.ts の NYAAN_RULES.clean） */
export const CLEAN_SOURCE: NyaanSource = 'clean';
/** 下のボタンのバッジ・マンションの窓の目印を出す、汚れの数（この数以上の部屋が「掃除が必要」） */
export const MESS_NEEDS_CLEAN = 3;
/** 任意の通知：全部屋の汚れがこの数以上になりそうな日だけ。夕方の決まった時刻に、1回だけ予約する（開き直すと予約し直す） */
export const MESS_NOTIFY_MIN = 6;
export const MESS_NOTIFY_HOUR = 18;
export const MESS_NOTIFY_MINUTE = 0;
export const MESS_NOTIFY_LOOKAHEAD_DAYS = 7;

// ---- 決まった乱数 ----
function seedOf(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}
function rngOf(text: string): () => number {
  let a = seedOf(text);
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function kindOf(r: number): MessKind {
  let acc = 0;
  for (const k of MESS_KINDS) {
    acc += MESS_WEIGHTS[k];
    if (r < acc) return k;
  }
  return 'dust';
}

/** seq 番目の汚れ。した猫は、部屋の猫から決まる。同じ（部屋・seq・猫の並び）なら、いつも同じ */
export function makeItem(roomKey: string, seq: number, cats: string[]): MessItem {
  const uid = cats[Math.floor(rngOf(`${roomKey}:${seq}`)() * cats.length)];
  const r = rngOf(`${uid}:${seq}`);
  const kind = kindOf(r());
  return { id: seq, kind, x: 0.04 + r() * 0.92, y: r(), uid };
}

const emptyRoom = (now: number): RoomMess => ({ items: [], lastTick: now, seq: 0 });

/** 1部屋ぶん進める。変わらなければ同じ参照を返す。cats：その部屋の猫の uid（お出かけ中の子も数える） */
export function advanceRoom(room: RoomMess | undefined, roomKey: string, cats: string[], now: number): RoomMess | undefined {
  const r = room ?? emptyRoom(now);
  const active = cats.length > 0 && r.items.length < MESS_CAP;
  if (!active) {
    if (!room) return undefined; // 空の部屋は、記録を作らない
    if (r.idle) return room;
    return { ...r, idle: true };
  }
  if (r.idle) { const { idle: _idle, ...rest } = r; return { ...rest, lastTick: now }; } // 数え直しの始まり（止めていた間は数えない）
  if (now < r.lastTick) return { ...r, lastTick: now }; // 時計が戻った：増やさず、いまから数え直す
  const per = MESS_MS_PER_CAT / cats.length;
  const n = Math.floor((now - r.lastTick) / per);
  if (n <= 0) return room ?? r;
  const add = Math.min(n, MESS_CAP - r.items.length);
  const items = [...r.items];
  for (let i = 1; i <= add; i++) {
    const it = makeItem(roomKey, r.seq + i, cats);
    const bug = items.length >= MESS_BUG_FROM && rngOf(`bug:${roomKey}:${it.id}`)() < MESS_BUG_CHANCE;
    items.push(bug ? { ...it, kind: 'bug' } : it);
  }
  const full = items.length >= MESS_CAP;
  // 上限に達したら止める（余りの時間は貯めない）。そうでなければ、余りの時間は次に持ち越す
  return full ? { items, seq: r.seq + add, lastTick: now, idle: true, back: 0 } : { ...r, items, seq: r.seq + add, lastTick: r.lastTick + n * per };
}

/** 全部屋を進める。roomCats[i]：i 番目の部屋の猫の uid。変わらなければ同じ参照 */
export function advanceMess(mess: MessMap | undefined, roomCats: string[][], now: number): MessMap {
  const cur = mess ?? {};
  let out: MessMap | null = null;
  roomCats.forEach((cats, i) => {
    const key = String(i);
    const next = advanceRoom(cur[key], key, cats, now);
    if (next === cur[key]) return;
    out = out ?? { ...cur };
    if (next) out[key] = next;
    else delete out[key];
  });
  return out ?? cur;
}

// ---- 見せ方・数え方 ----
export const messOf = (mess: MessMap | undefined, room: number): MessItem[] => mess?.[String(room)]?.items ?? [];
/** 出ていった猫のうち、何匹帰っているか。全員いる部屋は Infinity */
export function returned(mess: MessMap | undefined, room: number): number {
  const r = mess?.[String(room)];
  const back = r?.back ?? (r && r.items.length >= MESS_CAP ? 0 : undefined);
  return back === undefined ? Infinity : Math.max(0, back - (MESS_RETURN_FIRST - 1));
}
/** 次の1匹が帰ってくるまでの掃除の数 */
export const cleansToReturn = (mess: MessMap | undefined, room: number) => Math.max(1, MESS_RETURN_FIRST - (mess?.[String(room)]?.back ?? 0));
/** 部屋にいる猫（置き場所の順は保つ。まだ帰っていない子の場所は null） */
export function atHome(mess: MessMap | undefined, room: number, uids: (string | null)[]): (string | null)[] {
  let n = returned(mess, room);
  return uids.map((uid) => (uid && n-- > 0 ? uid : null));
}
/** お出かけ中（まだ1匹も帰っていない） */
export const isAway = (mess: MessMap | undefined, room: number) => returned(mess, room) === 0;
export const needsClean = (mess: MessMap | undefined, room: number) => messOf(mess, room).length >= MESS_NEEDS_CLEAN;
/** 掃除が必要な部屋の数（下のボタンのバッジ） */
export const roomsNeedingClean = (mess: MessMap | undefined, roomCount: number): number => {
  let n = 0;
  for (let i = 0; i < roomCount; i++) if (needsClean(mess, i)) n++;
  return n;
};
export const messTotal = (mess: MessMap | undefined, roomCount: number): number => {
  let n = 0;
  for (let i = 0; i < roomCount; i++) n += messOf(mess, i).length;
  return n;
};

type Cleaner = { mess: MessMap; pets: Pets; nyaan: number; nyaanDay: { day: string; earned: Record<string, number> } };
/**
 * 汚れを1個消す。ニヤーンとなかよし度（した猫に）を足す。無い汚れは何もしない（同じ汚れを2回タップしても二重に稼げない）。
 * 上限から下がったら、その部屋は数え直し（idle を外す）。出ていった猫は、掃除した数に応じて帰ってくる
 */
export function cleanItem<S extends Cleaner>(s: S, room: number, itemId: number, day: string): { next: S; item: MessItem | null } {
  const key = String(room);
  const r = s.mess?.[key];
  const item = r?.items.find((it) => it.id === itemId) ?? null;
  if (!r || !item) return { next: s, item: null };
  const { back: was = r.items.length >= MESS_CAP ? 0 : undefined, ...rest } = r;
  const left = r.items.filter((it) => it.id !== itemId);
  // 全部きれいにするか、部屋の定員ぶん帰ったら、数えるのをやめる
  const back = was === undefined || !left.length || was + 1 - (MESS_RETURN_FIRST - 1) >= ROOM_SIZE ? undefined : was + 1;
  const mess = { ...s.mess, [key]: { ...rest, items: left, ...(back === undefined ? {} : { back }) } };
  const earned = earnNyaan({ ...s, mess }, CLEAN_SOURCE, undefined, day).next;
  const pets = addBond(earned.pets, item.uid, CLEAN_BOND, day);
  return { next: { ...earned, pets }, item };
}

// ---- 任意の通知（夕方に1回） ----
/** t（ms）の時点で見込まれる汚れの数（全部屋）。数えるのを止めている部屋は増えない */
export function projectedTotal(mess: MessMap | undefined, roomCats: string[][], t: number): number {
  let n = 0;
  roomCats.forEach((cats, i) => {
    const r = mess?.[String(i)];
    const have = r?.items.length ?? 0;
    if (!cats.length || have >= MESS_CAP) { n += have; return; }
    const since = r && !r.idle ? Math.max(0, t - r.lastTick) : 0;
    n += Math.min(MESS_CAP, have + Math.floor((since * cats.length) / MESS_MS_PER_CAT));
  });
  return n;
}

/**
 * 通知を鳴らす時刻（ms。サーバー補正した時計の上の時刻）。これから MESS_NOTIFY_LOOKAHEAD_DAYS 日のうち、
 * 夕方の決まった時刻に、汚れが MESS_NOTIFY_MIN 個以上になっていそうな最初の日。無ければ null（予約しない）
 */
export function reminderAt(mess: MessMap | undefined, roomCats: string[][], now: Date): number | null {
  for (let d = 0; d <= MESS_NOTIFY_LOOKAHEAD_DAYS; d++) {
    const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d, MESS_NOTIFY_HOUR, MESS_NOTIFY_MINUTE, 0, 0).getTime();
    if (at <= now.getTime() + 60_000) continue;
    if (projectedTotal(mess, roomCats, at) >= MESS_NOTIFY_MIN) return at;
  }
  return null;
}
