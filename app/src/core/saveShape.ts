import { CATS } from '../data/catalog';
import { isBgKey } from '../data/homeBg';
import { GOODS_PER_ROOM, isGoodsId } from '../data/goods';
import type { DayRecord, GameState, Notice, Owned } from './game';
import { MESS_CAP, MESS_KINDS, type MessItem, type MessMap, type RoomMess } from './care';
import { NYAAN_MAX } from './nyaan';
import { CARE_STOCK_MAX, careItem } from './items';
import { BOND_MAX, cleanName, type Pet, type Pets } from './pets';

/*
 * 保存された記録（端末の中のもの、クラウドから戻したもの）の形を確かめる（B-02）。
 * JSON として読めても、型の違う値（null の配列など）がそのまま入ると、図鑑や出会いの画面が動かなくなる。
 * 形の合わない項目は捨てて、はじめの値に戻す（どこを直したかは `repaired` で分かる）。
 * 知らない猫（新しい版のアプリで迎えた子）は、迎えた記録には残し、候補・ホーム・お気に入りからは外す。
 */

const KNOWN = new Set(CATS.map((c) => c.id));
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isCount = (v: unknown): v is number => isNum(v) && Number.isInteger(v) && v >= 0;
const isStr = (v: unknown): v is string => typeof v === 'string';
const isBool = (v: unknown): v is boolean => typeof v === 'boolean';
const strList = (v: unknown): v is string[] => Array.isArray(v) && v.every(isStr);
const numList = (v: unknown): v is number[] => Array.isArray(v) && v.every(isNum);
// 部屋の並び。知らない猫の場所は空ける
const isSlots = (v: unknown): v is (string | null)[] => Array.isArray(v) && v.every((id) => id === null || isStr(id));
const knownSlots = (v: (string | null)[]) => v.map((id) => (id && KNOWN.has(id) ? id : null));

function owned(v: unknown): Record<string, Owned> | null {
  if (!isObj(v)) return null;
  const out: Record<string, Owned> = {};
  for (const [id, o] of Object.entries(v)) {
    if (!isObj(o) || !isCount(o.count) || o.count < 1 || !isStr(o.firstDay) || !isStr(o.firstReason)) return null;
    out[id] = { count: o.count, firstDay: o.firstDay, firstReason: o.firstReason };
  }
  return out;
}

// 住民（1匹ずつ）。形の合わない1匹は捨てる（owned の数に足りない分は、読み込みのときに作り直す）。知らない種類の猫も、そのまま残す
function pets(v: unknown): Pets | undefined {
  if (!isObj(v)) return undefined;
  const out: Pets = {};
  for (const [uid, p] of Object.entries(v)) {
    if (!uid || !isObj(p) || !isStr(p.catId) || !isStr(p.adoptedAt)) continue;
    const pet: Pet = {
      catId: p.catId,
      name: isStr(p.name) ? cleanName(p.name) : '',
      adoptedAt: p.adoptedAt,
      bond: isNum(p.bond) ? Math.max(0, Math.min(BOND_MAX, p.bond)) : 0,
      nameAsked: isBool(p.nameAsked) ? p.nameAsked : true,
      ...(p.origin === 'visitor' ? { origin: 'visitor' as const } : {}),
      ...(isStr(p.bondDay) && isCount(p.bondToday) ? { bondDay: p.bondDay, bondToday: p.bondToday } : {}),
      ...(isStr(p.photoDay) && isCount(p.photoToday) ? { photoDay: p.photoDay, photoToday: p.photoToday } : {}),
      ...(isStr(p.petDay) && isCount(p.petToday) ? { petDay: p.petDay, petToday: p.petToday } : {}),
      ...(p.gifted === true ? { gifted: true } : {}),
    };
    out[uid] = pet;
  }
  return out;
}
// 汚れ。形の合わない1個・1部屋は捨てる（捨てても、次に開いたときに時間の経過から溜め直す）。上限を超える分も切る
function mess(v: unknown): MessMap | undefined {
  if (!isObj(v)) return undefined;
  const out: MessMap = {};
  for (const [room, r] of Object.entries(v)) {
    if (!isCount(Number(room)) || !isObj(r) || !isNum(r.lastTick) || !Array.isArray(r.items)) continue;
    const items: MessItem[] = [];
    const seen = new Set<number>();
    for (const it of r.items) {
      if (!isObj(it) || !isCount(it.id) || seen.has(it.id) || !isStr(it.kind) || !(MESS_KINDS as readonly string[]).includes(it.kind) || !isNum(it.x) || !isNum(it.y) || !isStr(it.uid)) continue;
      seen.add(it.id);
      items.push({ id: it.id, kind: it.kind as MessItem['kind'], x: Math.max(0, Math.min(1, it.x)), y: Math.max(0, Math.min(1, it.y)), uid: it.uid });
    }
    const kept = items.slice(0, MESS_CAP);
    const seq = Math.max(isCount(r.seq) ? r.seq : 0, ...kept.map((it) => it.id));
    const one: RoomMess = { items: kept, lastTick: r.lastTick, seq, ...(r.idle === true ? { idle: true } : {}), ...(isCount(r.back) ? { back: r.back } : {}) };
    out[room] = one;
  }
  return out;
}
const isMore = (v: unknown): v is { slots: (string | null)[][]; known: number } => isObj(v) && isCount(v.known) && Array.isArray(v.slots) && v.slots.every(isSlots);

function day(v: unknown): DayRecord | null {
  if (!isObj(v) || !strList(v.candidates) || !isObj(v.reasons) || !isCount(v.baseCount) || !strList(v.extraPicks)) return null;
  if (v.freePick !== undefined && !isStr(v.freePick)) return null;
  const reasons: Record<string, string> = {};
  for (const [id, r] of Object.entries(v.reasons)) if (isStr(r)) reasons[id] = r;
  // 知らない猫は候補から外す
  const known = v.candidates.filter((id) => KNOWN.has(id));
  return {
    candidates: known,
    ...(strList(v.eligible) ? { eligible: v.eligible.filter((id) => KNOWN.has(id)) } : {}),
    reasons,
    baseCount: v.baseCount,
    extraPicks: v.extraPicks,
    ...(v.freePick !== undefined ? { freePick: v.freePick } : {}),
  };
}

type Checker = (v: unknown) => unknown | undefined; // 形が合わなければ undefined
const FIELDS: { [K in keyof GameState]?: Checker } = {
  tickets: (v) => (isCount(v) ? v : undefined),
  installDay: (v) => (isStr(v) ? v : undefined),
  installLock: (v) => (isBool(v) ? v : undefined),
  debugOffsetDays: (v) => (isNum(v) ? v : undefined),
  notifyEnabled: (v) => (isBool(v) ? v : undefined),
  favorites: (v) => (strList(v) ? v.filter((id) => KNOWN.has(id)) : undefined),
  obs: (v) => {
    if (!isObj(v)) return undefined;
    const out: GameState['obs'] = {};
    for (const [k, o] of Object.entries(v)) {
      if (isObj(o) && numList(o.battery) && isBool(o.charging) && numList(o.hours)) {
        const launches = Array.isArray(o.launches)
          ? o.launches.filter((sample): sample is { steps: number; battery: number | null } =>
              isObj(sample) && sample.steps === 2222 && (sample.battery === null || (isCount(sample.battery) && sample.battery <= 100)),
            )
          : [];
        out[k] = { battery: o.battery, charging: o.charging, hours: o.hours, launches };
      }
    }
    return out;
  },
  lastOpenDay: (v) => (isStr(v) ? v : undefined),
  lastGap: (v) => (isCount(v) ? v : undefined),
  streak: (v) => (isCount(v) ? v : undefined),
  encounterMisses: (v) => (isObj(v) && Object.values(v).every(isCount) ? Object.fromEntries(Object.entries(v).map(([id, n]) => [id, Math.min(20, n as number)])) : undefined),
  appearCounts: (v) => (isObj(v) && Object.values(v).every(isCount) ? v : undefined),
  catalogVersion: (v) => (isStr(v) ? v : undefined),
  birthday: (v) => (v === null ? null : isObj(v) && isCount(v.m) && isCount(v.d) && v.m >= 1 && v.m <= 12 && v.d >= 1 && v.d <= 31 ? { m: v.m, d: v.d } : undefined),
  starterChosen: (v) => (isBool(v) ? v : undefined),
  // 旧い版の部屋の並び（種類 id）。読み込みのときに住民の並びへ移す（pets が無い記録だけ）
  homeSlots: (v) => (v === null ? null : isSlots(v) ? knownSlots(v) : undefined),
  moreRooms: (v) => (v === null ? null : isObj(v) && isCount(v.known) && Array.isArray(v.slots) && v.slots.every(isSlots) ? { slots: v.slots.map(knownSlots), known: v.known } : undefined),
  pets: pets,
  homePets: (v) => (v === null ? null : isSlots(v) ? v : undefined),
  morePets: (v) => (v === null ? null : isMore(v) ? { slots: v.slots, known: v.known } : undefined),
  homeRoom: (v) => (isCount(v) ? v : undefined),
  goods: (v) => (isObj(v) ? Object.fromEntries(Object.entries(v).filter(([id, n]) => (isGoodsId(id) || isBgKey(id)) && isCount(n) && n > 0)) : undefined),
  homeGoods: (v) => (isObj(v) ? Object.fromEntries(Object.entries(v).filter(([room, list]) => isCount(Number(room)) && strList(list)).map(([room, list]) => [room, (list as string[]).filter(isGoodsId).slice(0, GOODS_PER_ROOM)])) : undefined),
  starterOffer: (v) => (strList(v) && v.every((id) => KNOWN.has(id)) ? v : undefined),
  starterRerolls: (v) => (isCount(v) ? v : undefined),
  tutorialDone: (v) => (isBool(v) ? v : undefined),
  petCount: (v) => (isCount(v) ? v : undefined),
  photoCount: (v) => (isCount(v) ? v : undefined),
  totalSteps: (v) => (isCount(v) ? v : undefined),
  openDays: (v) => (isCount(v) ? v : undefined),
  loginDays: (v) => (strList(v) ? v : undefined),
  inbox: (v) => (Array.isArray(v) && v.every((n) => isObj(n) && isStr(n.day) && isStr(n.text)) ? (v as Notice[]).map((n) => ({ day: n.day, text: n.text })) : undefined),
  inboxRead: (v) => (isCount(v) ? v : undefined),
  pendingSpend: (v) => (isObj(v) && v.kind === 'extra' && isStr(v.day) && strList(v.ids) && isStr(v.id) && v.currency === 'tickets' && isCount(v.fromPaid) && isCount(v.fromFree) ? { kind: v.kind, day: v.day, ids: v.ids, id: v.id, currency: v.currency, fromPaid: v.fromPaid, fromFree: v.fromFree, ...(v.record !== undefined && day(v.record) ? { record: day(v.record)! } : {}), ...(v.applied === true ? { applied: true } : {}) } : undefined),
  spendSalt: (v) => (isStr(v) && v.length > 0 ? v : undefined),
  paid: (v) => (isObj(v) && isCount(v.tickets) ? { tickets: v.tickets, buildings: isCount(v.buildings) ? v.buildings : 0, ...(isObj(v.items) ? { items: Object.fromEntries(Object.entries(v.items).filter(([id, n]) => (isGoodsId(id) || isBgKey(id)) && isCount(n) && n > 0)) as Record<string, number> } : {}) } : undefined),
  // ニヤーン：残高と、今日の獲得記録。項目が無い旧い記録は 0（読み込みの側が初期値で埋める）
  nyaan: (v) => (isCount(v) ? Math.min(v, NYAAN_MAX) : undefined),
  nyaanDay: (v) => (isObj(v) && isStr(v.day) && isObj(v.earned) && Object.values(v.earned).every(isCount) ? { day: v.day, earned: v.earned as Record<string, number> } : undefined),
  // お世話アイテムの残り回数。知らないアイテム・形の合わない数は捨てる
  careStock: (v) => (isObj(v) ? Object.fromEntries(Object.entries(v).filter(([id, n]) => careItem(id) && isCount(n)).map(([id, n]) => [id, Math.min(n as number, CARE_STOCK_MAX)])) : undefined),
  // 虫（部屋の番号 → 次に出る時刻・いま出ている虫）
  bugs: (v) => (isObj(v) ? Object.fromEntries(Object.entries(v).filter(([room, b]) => isCount(Number(room)) && isObj(b) && isNum(b.next) && (b.since === undefined || isNum(b.since)) && isCount(b.dust)).map(([room, b]) => { const o = b as { next: number; since?: number; dust: number }; return [room, { next: o.next, dust: o.dust, ...(o.since !== undefined ? { since: o.since } : {}) }]; })) : undefined),
  // お世話：汚れ（部屋の番号 → 汚れ）と、掃除の通知（任意。既定はオフ）
  mess: mess,
  messNotify: (v) => (isBool(v) ? v : undefined),
  clockSkewMs: (v) => (isNum(v) ? v : undefined),
};

/**
 * 記録の形を確かめる。迎えた猫（owned）が読めなければ null（記録として使えない）。
 * それ以外の項目は、形が合わなければ捨てる（呼び出し側が、はじめの値で埋める）。
 */
export function checkSaved(value: unknown): { saved: Partial<GameState>; repaired: boolean } | null {
  if (!isObj(value)) return null;
  const o = owned(value.owned);
  if (!o) return null;
  const saved: Partial<GameState> = { owned: o };
  let repaired = false;
  for (const [key, check] of Object.entries(FIELDS) as [keyof GameState, Checker][]) {
    if (!(key in value)) continue;
    const v = check(value[key]);
    if (v === undefined) repaired = true;
    else (saved as Record<string, unknown>)[key] = v;
  }
  if ('days' in value) {
    if (!isObj(value.days)) repaired = true;
    else {
      const days: Record<string, DayRecord> = {};
      for (const [k, d] of Object.entries(value.days)) {
        const r = day(d);
        if (r) days[k] = r;
        else repaired = true;
      }
      saved.days = days;
    }
  }
  return { saved, repaired };
}
