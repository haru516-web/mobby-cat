import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { CATS } from '../data/catalog';
import { Signals } from './conditions';
import { daysBetween } from './dates';
import { MAX_CANDIDATES, REVEAL_HOUR, buildDay, encounterDayKey, fmtDay, prevDayKey, singleReasons, isRareEncounter } from './encounter';
import { readBattery, readLaunchSteps, readSteps } from '../services/signals';
import { readWeather } from '../services/weather';
import { readWorldStats } from '../services/world';
import { ensureDailyNotification, scheduleMessReminder } from '../services/notify';
import { notice } from '../services/dialog';
import { readServerClockOffset } from '../services/clock';
import { checkSaved } from './saveShape';
import { isRealCat } from './recipes';
import { worldGifts } from './world';
import { retainDays } from './history';
import { canRegisterBirthday } from './birthday';
import { ROOM_SIZE, placeCat, roomsOf as roomsFrom, Slots } from './rooms';
import { BugMap, advanceBugs, squashBug as squashBugIn } from './bugs';
import { Pets, addBond, addPet, addPhotoBond, giftFromBond, setPetName, unnamedQueue, upgradePets } from './pets';
import { GOODS_BY_ID, GOODS_PER_ROOM, ROW_CAP, isGoodsId } from '../data/goods';
import { isBgKey } from '../data/homeBg';
import { NyaanDay, NyaanSource, STREAK_DAYS, earnNyaan as earnNyaanIn, earnSteps, emptyNyaan, spendNyaan as spendNyaanIn } from './nyaan';
import { CareStock, applyCareItem, buyCareItem as buyCareItemIn } from './items';
import { MessMap, MessItem, advanceMess, cleanItem, reminderAt } from './care';
import { accountChangeBlocked, applySpend, runSpend, serializedWriter, spendBlocked, exclusiveAccountChange, withPaid } from './spending';

// アプリ更新で猫が増えたかの判定に使う（増えた最初の日に「しんいりモビー」が来る）
const CATALOG_VERSION = String(CATS.length);
const KNOWN_CATS = new Set(CATS.map((c) => c.id));

// 出会いの日（encounterDayKey）ごとに、起動時に観測した端末の様子
type LaunchSample = NonNullable<Signals['launches']>[number];
type Obs = { battery: number[]; charging: boolean; hours: number[]; launches?: LaunchSample[] };

export type { Pet, Pets } from './pets';
export type Owned = { count: number; firstDay: string; firstReason: string };
export type DayRecord = {
  eligible?: string[]; // 新方式の条件達成猫。過去の日は変更しない。
  candidates: string[];
  reasons: Record<string, string>;
  baseCount: number; // 候補の数。記録の形を前の版とそろえるために残している
  freePick?: string;
  extraPicks: string[];
};
export type Notice = { day: string; text: string };
// 買った分。tickets：残っているお迎え券。buildings：買い足したマンションの棟（無料の1棟は数えない）
// items：買ったグッズ・背景の数（グッズの id、背景は 'bg:' を付けた id → 個数。サーバーが購入の記録から数える）
export type PaidWallet = { tickets: number; buildings: number; items?: Record<string, number> };
export type GameState = {
  owned: Record<string, Owned>;
  tickets: number;
  days: Record<string, DayRecord>;
  installDay: string;
  installLock?: boolean; // 入れた日の20時より前に始めた（最初の出会いは、その日の20時まで作らない）
  debugOffsetDays: number;
  notifyEnabled: boolean;
  favorites: string[];
  obs: Record<string, Obs>;
  lastOpenDay: string; // 最後に起動した暦日
  lastGap: number; // その起動が前回から何日空いていたか
  streak: number; // 連続起動日数
  encounterMisses: Record<string, number>;
  appearCounts: Record<string, number>; // 候補に現れた回数
  catalogVersion: string;
  birthday: { m: number; d: number } | null;
  starterChosen: boolean; // 初回の相棒選びを終えたか
  pets: Pets; // 迎えた猫を1匹ずつ（uid → 住民）。owned の count は、ここから数えた値と一致させる（core/pets.ts）
  homePets: (string | null)[] | null; // 101号室に出す猫の uid（1〜8番目。null のときは入手した順に8体まで）
  morePets: { slots: (string | null)[][]; known: number } | null; // 102号室から先を自分で並べたときの記録（core/rooms.ts）
  /** 旧い版の部屋の並び（種類 id）。読み込みのときに homePets / morePets へ移して、消える（保存し直すと残らない） */
  homeSlots?: (string | null)[] | null;
  moreRooms?: { slots: (string | null)[][]; known: number } | null;
  homeRoom: number; // ホームに表示している部屋（0 = 101号室）
  goods: Record<string, number>; // 持っているグッズ（id → 個数。data/goods.ts）
  homeGoods: Record<string, string[]>; // 部屋ごとに置いているグッズ（部屋の番号 → グッズの id。置く場所は並び順で決まる）
  starterOffer: string[]; // 相棒選びで見せている3匹（アプリを閉じても同じ子を見せる）
  starterRerolls: number; // 相棒を引き直した回数（最大 STARTER_REROLLS）
  tutorialDone: boolean; // 相棒選びのあとのチュートリアルを見終えた（スキップした）か
  petCount: number; // 猫をなでた回数
  photoCount: number; // 撮った写真の枚数
  totalSteps: number; // 出会いの候補を作った日の歩数の合計
  openDays: number; // 起動した日数（延べ）
  loginDays: string[]; // 起動した暦日（ログイン記録のスタンプ。直近400日）
  inbox: Notice[]; // お知らせ（新しい順）
  inboxRead: number; // 既読にした時点のお知らせ件数
  pendingSpend?: PendingSpend; // 買った分を引く途中の操作（終わると消える。クラウドには預けない）
  spendSalt: string; // 買った分を使う操作の番号に混ぜる、この記録だけの値（記録を消すと変わる。クラウドから戻すと同じ）
  paid: PaidWallet; // 買った分の残高の写し（正しい値はサーバー。表示と、使う前の確認に使う。クラウドには預けない）
  nyaan: number; // 無料通貨ニヤーンの残高（core/nyaan.ts）。有料の券（tickets / paid）とは別。クラウドに預ける
  nyaanDay: NyaanDay; // 今日のニヤーンの獲得記録（元ごとの日次上限の管理。日が変わると捨てる）
  mess: MessMap; // 部屋ごとの汚れ（部屋の番号 → 汚れ。core/care.ts）。閉じている間の分は、時間の経過から計算して足す。クラウドに預ける
  careStock: CareStock; // お世話アイテムの残りの使用回数（core/items.ts）。クラウドに預ける
  bugs: BugMap; // 部屋ごとの虫（core/bugs.ts）
  messNotify: boolean; // 掃除の通知（任意。既定はオフ。20時の出会いの通知とは別）
  clockSkewMs: number; // 端末の時計とサーバーの時計の差（端末の時刻を進めて先の日の猫に会えないよう、サーバーの時刻で日を決める。クラウドには預けない）
};

// 持っているお迎え券 = 無料で得た分（端末内）+ 買った分（サーバーの残高の写し）
export const ticketsOf = (s: Pick<GameState, 'tickets' | 'paid'>) => s.tickets + (s.paid?.tickets ?? 0);

/** 買った分をサーバーの残高から使う（account.tsx が渡す）。使えたら ok、残高が足りない・つながらないときは false。 */
// 買った分を使った結果。short＝残高が足りない（何も引かれていない）、offline＝分からない（引かれたかもしれない。同じ番号で、もう一度確かめられる）、
// signed_out＝この端末の鍵が失効した（アカウントを戻すか新しく始めてから、同じ番号で確かめる）
export type SpendResult = 'ok' | 'short' | 'offline' | 'signed_out';
export type Spender = (currency: 'tickets', amount: number, requestId: string) => Promise<SpendResult>;
// 買った分を引く前に、端末へ書いておく操作。引けたのに、猫の追加を保存する前に落ちても、次の起動で同じ番号で確かめ、結果を確定する（A-04）
export type PendingSpend = { kind: 'extra'; day: string; ids: string[]; id: string; currency: 'tickets'; fromPaid: number; fromFree: number; record?: DayRecord; applied?: boolean };
const newSalt = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
// 買った分を使う操作の番号。同じ操作（同じ日・同じ猫）なら同じ番号になる。
// 通信が切れて結果が分からないまま、もう一度同じ操作をすると、サーバーは二重に引かず「使えた」と答える（A-04）
// サーバーが受け付ける番号は128文字まで。猫をまとめて迎えると長くなるので、中身を短い値にする
const fnv = (str: string) => {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36);
};
const spendId = (salt: string, what: string) => `use-${salt}-${fnv(what)}${fnv(`${what}:2`)}`;

// 初回の相棒は、実在の猫種から均等な確率で3種を引く。引き直しは最大3回（回数は端末に保存する）
export const STARTER_REROLLS = 3;
export function drawStarters(avoid: string[] = []): string[] {
  const pool = CATS.filter(isRealCat).map((c) => c.id);
  const fresh = pool.filter((id) => !avoid.includes(id)); // 直前に見た子は、できるだけ外す
  const from = fresh.length >= 3 ? fresh : pool;
  const out: string[] = [];
  while (out.length < 3) {
    const id = from[Math.floor(Math.random() * from.length)];
    if (!out.includes(id)) out.push(id);
  }
  return out;
}
const STREAK_GIFT_DAYS = STREAK_DAYS;

const KEY = 'mobby-cat/state/v1';
const BACKUP_KEY = 'mobby-cat/state/v1.corrupt'; // 読み込めなかった記録の退避先
const DAY_MS = 86400000;
// ゲームの中の「いま」：サーバーの時刻に合わせた時計（と、開発用の日付のずれ）
const clockNow = (s: Pick<GameState, 'clockSkewMs' | 'debugOffsetDays'>) => new Date(Date.now() + (s.clockSkewMs ?? 0) + s.debugOffsetDays * DAY_MS);

function initial(now: Date): GameState {
  return {
    owned: {},
    tickets: 2,
    days: {},
    installDay: encounterDayKey(now),
    installLock: now.getHours() < REVEAL_HOUR,
    debugOffsetDays: 0,
    notifyEnabled: false,
    favorites: [],
    obs: {},
    lastOpenDay: '',
    lastGap: 0,
    streak: 0,
    appearCounts: {},
    encounterMisses: {},
    catalogVersion: CATALOG_VERSION,
    birthday: null,
    starterChosen: false,
    pets: {},
    homePets: null,
    morePets: null,
    homeRoom: 0,
    goods: {},
    homeGoods: {},
    starterOffer: [],
    starterRerolls: 0,
    tutorialDone: false,
    petCount: 0,
    photoCount: 0,
    totalSteps: 0,
    openDays: 0,
    loginDays: [],
    inbox: [],
    inboxRead: 0,
    spendSalt: newSalt(),
    paid: { tickets: 0, buildings: 0 },
    ...emptyNyaan(),
    careStock: {},
    bugs: {},
    mess: {},
    messNotify: false,
    clockSkewMs: 0,
  };
}

// 保存された記録（端末の中のものも、クラウドから戻したものも）を、いまの形に直す（形は checkSaved で確かめたもの）
export function normalizeSaved(saved: Partial<GameState>, now: Date = new Date()): GameState {
  // 相棒選びの導入前から遊んでいた人には、選び直しを出さない
  const starterChosen = saved.starterChosen ?? Object.keys(saved.owned ?? {}).length > 0;
  // チュートリアルの導入前から遊んでいた人には出さない
  const tutorialDone = saved.tutorialDone ?? starterChosen;
  if (saved.days) singleReasons(saved.days);
  const { homeSlots: _oldHome, moreRooms: _oldMore, ...rest } = saved;
  const upgraded = upgradePets(saved, KNOWN_CATS);
  return retainDays({ ...initial(now), ...rest, ...upgraded, starterChosen, tutorialDone, paid: { ...initial(now).paid, ...saved.paid } });
}

const INBOX_MAX = 50;
// お知らせを先頭に追加。未読数 = inbox.length - inboxRead になるよう、溢れた分は既読数からも引く
const notify = (s: GameState, day: string, text: string): GameState => {
  const inbox = [{ day, text }, ...s.inbox];
  const over = Math.max(0, inbox.length - INBOX_MAX);
  return { ...s, inbox: inbox.slice(0, INBOX_MAX), inboxRead: Math.max(0, s.inboxRead - over) };
};

function observe(s: GameState, key: string, hour: number, battery: { level: number; charging: boolean } | null): GameState {
  const o = s.obs[key] ?? { battery: [], charging: false, hours: [], launches: [] };
  const next: Obs = {
    battery: battery && !o.battery.includes(battery.level) ? [...o.battery, battery.level] : o.battery,
    charging: o.charging || !!battery?.charging,
    hours: o.hours.includes(hour) ? o.hours : [...o.hours, hour],
    launches: o.launches ?? [],
  };
  // 3日より前の記録は捨てる
  const keep = prevDayKey(prevDayKey(key));
  const obs = Object.fromEntries(Object.entries({ ...s.obs, [key]: next }).filter(([k]) => k >= keep));
  return { ...s, obs };
}

function observeStepLaunch(s: GameState, key: string, sample: LaunchSample): GameState {
  // ぞろめ条件に関係する起動だけを保存する。起動時の歩数は候補を作る20時の観測期間にひも付ける。
  if (sample.steps !== 2222) return s;
  const o = s.obs[key] ?? { battery: [], charging: false, hours: [], launches: [] };
  const launches = o.launches ?? [];
  if (launches.some((item) => item.steps === sample.steps && item.battery === sample.battery)) return s;
  const next: Obs = { ...o, launches: [...launches, sample] };
  const keep = prevDayKey(prevDayKey(key));
  const obs = Object.fromEntries(Object.entries({ ...s.obs, [key]: next }).filter(([k]) => k >= keep));
  return { ...s, obs };
}

type Ctx = {
  ready: boolean;
  state: GameState;
  now: Date;
  todayKey: string;
  availableDays: string[]; // [今日, (救済期間中の)きのう]
  pickFree: (day: string, id: string) => void;
  pickExtra: (day: string, ids: string | string[]) => Promise<boolean>;
  grant: (what: 'ticket', n: number) => void; // 開発用
  setPaid: (wallet: PaidWallet) => void;
  registerSpender: (fn: Spender | null) => void;
  /** クラウドから戻した記録で、いまの記録を置き換える */
  replaceState: (saved: Partial<GameState>) => boolean;
  canReplace: () => boolean;
  withAccountChange: <T>(work: () => Promise<T>, unavailable: T) => Promise<T>;
  setNotify: (v: boolean) => void;
  /** 誕生日を登録する。すでに登録してあるとき、日が正しくないときは、何もせず false（一度登録したら変えられない） */
  setBirthday: (b: { m: number; d: number }) => boolean;
  toggleFavorite: (id: string) => void;
  chooseStarter: (id: string) => void;
  rerollStarter: () => void;
  /** room 番目の部屋（0 = 101号室）の slot 番目に猫を置く（null なら空ける）。uid は迎えた1匹ずつの番号。すでにほかの場所にいる子は、その場所と入れ替える */
  placeHomeCat: (room: number, slot: number, uid: string | null) => void;
  /** グッズを1つ手に入れる（いまは、開発中の環境のボタンから。製品の購入は、サーバーが検証してから足す） */
  buyGood: (id: string) => void;
  /** room 番目の部屋にグッズを置く。持っている数を置ききっているとき、1部屋の上限のときは、何もしない */
  placeGood: (room: number, id: string) => void;
  /** room 番目の部屋の、index 番目のグッズをしまう */
  removeGood: (room: number, index: number) => void;
  /** 全部の部屋を、入手した順の並びにもどす */
  resetRooms: () => void;
  /** ホームに表示する部屋を切り替える */
  setHomeRoom: (room: number) => void;
  finishTutorial: () => void;
  /** 迎えた直後の猫に名前をつける。空欄は未設定（カタログの名前）。つけたあと、名前の確認は済みになる */
  nameCat: (uid: string, name: string) => void;
  /** なかよし度を足す（項目と加算だけ。段階の見た目は後で） */
  addBondTo: (uid: string, amount: number) => void;
  /** まだ名前を聞いていない猫の uid（迎えた順） */
  namingQueue: string[];
  pet: () => void;
  /** 汚れを1個そうじする（ニヤーン・なかよし度つき）。消した汚れを返す（無ければ null）。出ていった猫は、掃除した数に応じて帰ってくる */
  cleanMess: (room: number, itemId: number) => MessItem | null;
  /** お世話アイテムをニヤーンで1つ買う。足りなければ何も減らさず false */
  buyCareItem: (id: string) => boolean;
  /** お世話アイテムを1匹に1回使う（親密度が上がる）。使えなければ false */
  useCareItem: (id: string, uid: string) => boolean;
  /** 部屋の虫を追い払う。いなければ false */
  squashBug: (room: number) => boolean;
  /** 開発用：いまの部屋に虫を出す */
  devSpawnBug: () => void;
  /** 掃除の通知のオン・オフ（許可を求めるのは設定画面の側） */
  setMessNotify: (v: boolean) => void;
  /** ニヤーンを稼ぐ（日次上限つき。時刻はサーバー補正の時計）。増えた量を返す。掃除・ごはん・遊びは、後続でここに足す */
  earnNyaan: (source: NyaanSource, amount?: number) => number;
  /** ニヤーンを使う。足りなければ何も減らさず false */
  spendNyaan: (amount: number) => boolean;
  /** 直近に増えたニヤーン（獲得の演出用。保存しない。id が変わるたびに演出する） */
  nyaanGain: { id: number; n: number } | null;
  /** 写真を1枚撮った。uid の子の親密度が上がれば、その点数を返す（上がらなければ 0） */
  countPhoto: (uid?: string) => number;
  markInboxRead: () => void;
  /** サーバーの答え：加入中か、いまの期間がいつ終わるか（ms。分からなければ undefined） */
  shiftDays: (n: number) => void;
  unlockAll: () => void;
  /** 開発用：今日の候補を、試験用の6匹で作り直す（ブラウザでは歩数・天気が取れず、候補が0匹になるため） */
  devFillToday: () => void;
  reset: () => boolean;
  corruptBackup: string | null; // 読み込めずに退避した記録（無ければ null）
  discardBackup: () => void;
  saveBlocked: boolean; // 保存領域を読めず、記録を守るために保存を止めている
  saveFailed: boolean; // 最後の保存に失敗した（空き容量の不足など。次の変更と30秒ごとに、保存し直す）
};

// ホームに出せる数。置き場所は ui/homeLayout.ts と同じ並び（1番目が手前の大きい場所）
export const HOME_SLOTS = ROOM_SIZE;
// 部屋に出せる、迎えた猫（入手した順 = pets の追加順）。新しい版で迎えた、知らない猫は出さない
export const roomPetsOf = (s: Pick<GameState, 'pets'>) => Object.entries(s.pets ?? {}).filter(([, p]) => KNOWN_CATS.has(p.catId)).map(([uid, p]) => ({ uid, catId: p.catId }));
type RoomsSource = Pick<GameState, 'pets' | 'homePets'> & Partial<Pick<GameState, 'morePets' | 'paid'>>;
// 使えるマンションの棟の数（無料の1棟 + 買った分）
// 持っているグッズ・背景の数：基本の無料のグッズは1つ＋（開発用の無料で手に入れた分）＋（買った分）
export const goodsCountOf = (s: Partial<Pick<GameState, 'goods' | 'paid'>>, id: string): number => (GOODS_BY_ID[id]?.free ? 1 : 0) + (s.goods?.[id] ?? 0) + (s.paid?.items?.[id] ?? 0);
export const buildingCountOf = (s: Partial<Pick<GameState, 'paid'>>) => 1 + (s.paid?.buildings ?? 0);
// 全部の部屋の並び（uid）。自分で選んでいなければ、入手した順に8体ずつ。お気に入りは関係しない
export function homeRoomsOf(s: RoomsSource): Slots[] {
  return roomsFrom(roomPetsOf(s), { homePets: s.homePets, morePets: s.morePets ?? null }, buildingCountOf(s));
}
// 101号室の猫の uid
export const homeSlotsOf = (s: RoomsSource): Slots => homeRoomsOf(s)[0];
// 101号室の猫の種類（さつえい・コレクション・出会いの画面に出る子は、ここから選ぶ）
export const homeCatIdsOf = (s: RoomsSource): (string | null)[] => homeSlotsOf(s).map((uid) => (uid ? s.pets[uid]?.catId ?? null : null));

const GameCtx = createContext<Ctx>(null as unknown as Ctx);
export const useGame = () => useContext(GameCtx);

// 迎える（住民を1匹つくり、owned の数も足す）。贈り物は、名前を聞かない（nameAsked）
const addCat = (s: GameState, id: string, day: string, reason: string, nameAsked = false): GameState => addPet(s, id, day, reason, { nameAsked });

export function GameProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<GameState>(() => initial(new Date()));
  const [ready, setReady] = useState(false);
  const [tick, setTick] = useState(0);
  const [corruptBackup, setCorruptBackup] = useState<string | null>(null);
  const [saveBlocked, setSaveBlocked] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const stateRef = useRef(state);
  // eslint-disable-next-line react-hooks/refs -- 非同期の途中で最新の値を読むための写し。描画のたびに必ず更新する
  stateRef.current = state;
  const launchSampleCapture = useRef<Promise<void>>(Promise.resolve());
  const quiet = useRef(false); // 次の残高の変化を演出しない（クラウドから戻した・初期化したとき）

  const writeState = useMemo(() => serializedWriter((s: GameState) => AsyncStorage.setItem(KEY, JSON.stringify(s))), []);

  // 読み込みに失敗したときは、初期状態で上書き保存しない（全データが消えるため）。
  // 壊れた記録は別のキーに退避してから始め直す。形の一部だけが合わない記録は、直して使い、元の記録も退避しておく。
  // 保存領域そのものが読めないときは保存を止める。
  useEffect(() => {
    (async () => {
      let raw: string | null = null;
      try {
        raw = await AsyncStorage.getItem(KEY);
      } catch {
        setSaveBlocked(true);
        setReady(true);
        return;
      }
      if (raw) {
        let checked: ReturnType<typeof checkSaved> = null;
        try {
          checked = checkSaved(JSON.parse(raw));
        } catch {}
        if (checked) setState(normalizeSaved(checked.saved));
        if (!checked || checked.repaired) {
          try {
            await AsyncStorage.setItem(BACKUP_KEY, raw);
          } catch {
            if (!checked) setSaveBlocked(true); // 退避できないなら、壊れた記録を残すため保存しない
          }
        }
      }
      // 退避した記録があるかは、毎回の起動で調べる（退避したあとの起動でも、設定に案内を出し続ける）
      try {
        setCorruptBackup(await AsyncStorage.getItem(BACKUP_KEY));
      } catch {}
      setReady(true);
    })();
  }, []);

  useEffect(() => {
    const t = setInterval(() => setTick((x) => x + 1), 30000);
    return () => clearInterval(t);
  }, []);

  // 保存に失敗したら、知らせる（1回だけ）。次の変更と、30秒ごとの時計で、保存し直す
  const failNoticeShown = useRef(false);
  const retryTick = saveFailed ? tick : 0;
  useEffect(() => {
    if (!ready || saveBlocked) return;
    writeState(stateRef.current)
      .then(() => setSaveFailed(false))
      .catch(() => {
        setSaveFailed(true);
        if (failNoticeShown.current) return;
        failNoticeShown.current = true;
        notice('記録を保存できませんでした', '端末の空き容量が足りないかもしれません。空きを作ると、自動で保存し直します。保存できるまでは、アプリを閉じると、いまの記録が失われることがあります。');
      });
  }, [state, ready, saveBlocked, retryTick, writeState]);

  // 日付は、サーバーの時刻に合わせた時計で決める（端末の時刻を進めても、先の日の猫には会えない）
  const { debugOffsetDays, clockSkewMs } = state;
  const now = useMemo(
    () => clockNow({ debugOffsetDays, clockSkewMs }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- tick: 30秒ごとに時計を進める
    [debugOffsetDays, clockSkewMs, tick],
  );
  const todayKey = encounterDayKey(now);
  const yKey = prevDayKey(todayKey);
  // 入れた日の最初の出会い（その日の20時より前に入れた場合）は、20時までは作らない。1日の様子（歩数など）が出そろってから届ける
  const firstLocked = (s: GameState, k: string) => k === s.installDay && !s.days[k] && !!s.installLock;
  const yHas = !!state.days[yKey];
  const availableDays = useMemo(
    () => (yKey > state.installDay || (yKey === state.installDay && yHas) ? [todayKey, yKey] : [todayKey]),
    [todayKey, yKey, state.installDay, yHas],
  );

  // 起動の記録（連続日数・空いた日数）と、起動時刻・電池の観測
  const calendarDay = fmtDay(now);
  const hour = now.getHours();
  useEffect(() => {
    if (!ready) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 暦日が変わったときに一度だけ記録する
    setState((s) => {
      if (s.lastOpenDay === calendarDay) return s;
      const gap = s.lastOpenDay ? daysBetween(s.lastOpenDay, calendarDay) : 0;
      const streak = gap === 1 ? s.streak + 1 : 1;
      let next: GameState = { ...s, lastOpenDay: calendarDay, lastGap: gap, streak, openDays: (s.openDays ?? 0) + 1, loginDays: [...(s.loginDays ?? []), calendarDay].slice(-400) };
      // 7日続けて来てくれたらお迎え券を1枚。休んでも減るものはない
      if (streak % STREAK_GIFT_DAYS === 0) {
        next = notify({ ...next, tickets: next.tickets + 1 }, calendarDay, `${streak}日続けて会いに来てくれたお礼に、お迎え券を1枚どうぞ`);
      }
      if (gap >= 3) next = notify(next, calendarDay, `${gap}日ぶりですね。猫たちが待っていました`);
      // ニヤーン：毎日初めて開いた分と、連続起動 STREAK_DAYS 日ごとの分
      next = earnNyaanIn(next, 'open', undefined, calendarDay).next;
      if (streak % STREAK_DAYS === 0) next = earnNyaanIn(next, 'streak', undefined, calendarDay).next;
      return next;
    });
    let alive = true;
    readBattery().then((b) => alive && setState((s) => observe(s, todayKey, hour, b)));
    return () => {
      alive = false;
    };
  }, [ready, calendarDay, todayKey, hour]);

  // ニヤーン：今日の歩数（暦日の0時から今まで）1,000歩ごと。起動したときと、アプリに戻ってきたときに受け取る（新しい許可は要らない）
  useEffect(() => {
    if (!ready) return;
    const collect = () => {
      const at = clockNow(stateRef.current);
      void readLaunchSteps(at).then((steps) => {
        if (steps !== null) setState((s) => earnSteps(s, steps, fmtDay(at)).next);
      });
    };
    collect();
    const sub = AppState.addEventListener('change', (st) => { if (st === 'active') collect(); });
    return () => sub.remove();
  }, [ready]);

  // 増えたニヤーンの演出用（保存しない）。クラウドから戻した・初期化した変化は演出しない
  const [nyaanGain, setNyaanGain] = useState<{ id: number; n: number } | null>(null);
  const lastNyaan = useRef<number | null>(null);
  useEffect(() => {
    if (!ready) return;
    const prev = lastNyaan.current;
    lastNyaan.current = state.nyaan;
    if (prev !== null && state.nyaan > prev && !quiet.current) setNyaanGain((g) => ({ id: (g?.id ?? 0) + 1, n: state.nyaan - prev }));
    quiet.current = false;
  }, [ready, state.nyaan]);

  // 汚れ：起動したとき・30秒ごと・アプリに戻ってきたときに、前回から経過した分を計算して足す（閉じている間の処理はしない）
  const advance = useCallback(() => {
    setState((s) => {
      const cats = homeRoomsOf(s).map((r) => r.filter((uid): uid is string => !!uid && !!s.pets[uid]));
      const now = clockNow(s);
      const mess = advanceMess(s.mess, cats, now.getTime());
      const moved = mess === s.mess ? s : { ...s, mess };
      if (!s.tutorialDone) return moved;
      const { next, killed } = advanceBugs(moved, cats, now.getTime());
      return killed.reduce((acc, uid) => notify(acc, fmtDay(now), `${next.pets[uid]?.name || CATS.find((c) => c.id === next.pets[uid]?.catId)?.name || '猫'}が、部屋の虫を退治してくれました`), next);
    });
  }, []);
  useEffect(() => {
    if (!ready) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 時間の経過から計算した汚れを足す（起動時・30秒ごと・並びが変わったとき）
    advance();
  }, [ready, tick, debugOffsetDays, clockSkewMs, state.pets, state.homePets, state.morePets, state.paid?.buildings, advance]);
  useEffect(() => {
    if (!ready) return;
    const sub = AppState.addEventListener('change', (st) => { if (st === 'active') advance(); });
    return () => sub.remove();
  }, [ready, advance]);

  // 親密度がマックスになった子は、まだ持っていない実在の猫を1匹連れてくる（条件で会える猫は連れてこない）
  useEffect(() => {
    if (!ready) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 親密度が上がったときに一度だけ迎える
    setState((s) => {
      const day = encounterDayKey(clockNow(s));
      const { next, gifts } = giftFromBond(s, day, CATS.filter(isRealCat).map((c) => c.id));
      return gifts.reduce((acc, g) => {
        const from = next.pets[g.from]?.name || CATS.find((c) => c.id === next.pets[g.from]?.catId)?.name || '猫';
        return notify(acc, day, `${from}が、お友達の${CATS.find((c) => c.id === g.catId)?.name ?? '猫'}を連れてきてくれました`);
      }, next);
    });
  }, [ready, state.pets]);

  // 掃除の通知（任意）：アプリを離れるときに、汚れが溜まっていそうな日の夕方へ1件だけ予約する。使っている間は予約しない。オフなら消す
  const messNotify = state.messNotify;
  useEffect(() => {
    if (!ready) return;
    const arrange = () => {
      const s = stateRef.current;
      if (!s.messNotify) { void scheduleMessReminder(null); return; }
      const at = clockNow(s);
      const cats = homeRoomsOf(s).map((r) => r.filter((uid): uid is string => !!uid && !!s.pets[uid]));
      const when = reminderAt(s.mess, cats, at);
      void scheduleMessReminder(when === null ? null : Date.now() + (when - at.getTime()));
    };
    if (!messNotify) arrange();
    const sub = AppState.addEventListener('change', (st) => {
      if (st === 'active') void scheduleMessReminder(null);
      else arrange();
    });
    return () => sub.remove();
  }, [ready, messNotify]);

  // 通知をオンにしている記録なのに、この端末で予約が無いとき（機種変更で戻したあとなど）は、予約し直す
  useEffect(() => {
    if (ready && state.notifyEnabled) void ensureDailyNotification();
  }, [ready, state.notifyEnabled]);

  // 端末の時計のずれを、起動したときと、アプリに戻ってきたときに、サーバーの時刻で確かめる。
  // つながらないときは、前回のずれのまま（電波を切って時刻を進めた場合までは防げない）
  useEffect(() => {
    if (!ready) return;
    const captureLaunchSample = () => {
      const launchNow = clockNow(stateRef.current);
      const day = encounterDayKey(launchNow);
      const sample = Promise.all([readLaunchSteps(launchNow), readBattery()]).then(([steps, battery]) => {
        if (steps === 2222) setState((s) => observeStepLaunch(s, day, { steps, battery: battery?.level ?? null }));
      });
      launchSampleCapture.current = Promise.all([launchSampleCapture.current, sample]).then(() => undefined);
    };
    const check = () => {
      void readServerClockOffset().then((offset) => {
        if (offset !== null) setState((s) => (s.clockSkewMs === offset ? s : { ...s, clockSkewMs: offset }));
      });
      captureLaunchSample();
    };
    check();
    const sub = AppState.addEventListener('change', (next) => { if (next === 'active') check(); });
    return () => sub.remove();
  }, [ready]);

  // その日の候補を（未生成なら）確定させる。歩数・電池は非同期で読むので、生成中の日は記録しておく
  const building = useRef(new Set<string>());
  // 相棒を選ぶまでは作らない（所持猫の数で抽選が変わるのと、お知らせの順番を「ようこそ」が先になるようにするため）
  useEffect(() => {
    if (!ready || !state.starterChosen) return;
    for (const k of availableDays) {
      if (stateRef.current.days[k] || building.current.has(k) || firstLocked(stateRef.current, k)) continue;
      building.current.add(k);
      (async () => {
        await launchSampleCapture.current;
        const [steps, battery, wx] = await Promise.all([readSteps(k, now), readBattery(), readWeather(k, todayKey)]);
        setState((s) => {
          if (s.days[k]) return s;
          // 判定に使う「その日の様子」は、出会いの締め切り（20時）までの24時間（前日20時〜当日20時）の観測。
          // 歩数も同じ24時間（readSteps）。きょうの候補を作るときだけ、いまの電池と時刻も1回分として足す
          // （20時を過ぎて初めて開いた日にも、その日の様子が入るように）。きのうの分を遅れて作るときは、いまの値を足さない
          const w = s.obs[prevDayKey(k)];
          const o: Obs = { battery: [...(w?.battery ?? [])], charging: !!w?.charging, hours: [...(w?.hours ?? [])], launches: [...(w?.launches ?? [])] };
          if (k === todayKey) {
            if (battery && !o.battery.includes(battery.level)) o.battery.push(battery.level);
            if (battery?.charging) o.charging = true;
            if (!o.hours.includes(hour)) o.hours.push(hour);
          }
          const signals: Signals = {
            battery: o.battery,
            charging: o.charging,
            steps,
            gapDays: s.lastGap,
            streak: s.streak,
            openHours: o.hours,
            launches: o.launches,
            catalogUpdated: s.catalogVersion !== CATALOG_VERSION,
            birthday: s.birthday,
            weather: wx?.weather ?? null,
            temp: wx?.temp ?? null,
            favorites: s.favorites,
            homeConfigured: s.homePets !== null,
            installDay: s.installDay,
            totals: {
              steps: (s.totalSteps ?? 0) + (steps ?? 0),
              photos: s.photoCount ?? 0,
              pets: s.petCount,
              openDays: s.openDays ?? 0,
              cats: Object.values(s.owned).reduce((n, o) => n + o.count, 0),
            },
          };
          const { encounterMisses, ...d } = buildDay(k, signals, { owned: s.owned, appearCounts: s.appearCounts, encounterMisses: s.encounterMisses });
          const appearCounts = { ...s.appearCounts };
          for (const id of d.candidates) appearCounts[id] = (appearCounts[id] ?? 0) + 1;
          let next: GameState = {
            ...s,
            totalSteps: (s.totalSteps ?? 0) + (steps ?? 0),
            appearCounts,
            encounterMisses,
            catalogVersion: CATALOG_VERSION,
            days: { ...s.days, [k]: { ...d, extraPicks: [] } },
          };
          // 実在の猫の簡単な条件は通知しない。個性のある猫（特別な猫）が来た日だけ知らせる
          const special = d.candidates.some(isRareEncounter);
          if (special) next = notify(next, k, '珍しい猫の気配がする……');
          return retainDays(next);
        });
        building.current.delete(k);
      })();
    }
  }, [ready, state.starterChosen, availableDays, now, todayKey, hour]);

  // 世界みんなの記録で届く猫（国の数・旅猫の記録）。1日1回、静的JSONを読むだけ
  useEffect(() => {
    if (!ready || !state.starterChosen) return;
    let alive = true;
    readWorldStats().then((w) => {
      if (!alive || !w) return;
      setState((s) => {
        let next = s;
        for (const g of worldGifts(w, s.owned)) {
          next = notify(addCat(next, g.id, todayKey, g.reason, true), todayKey, `「${g.reason}」ので、世界の猫が届きました`);
        }
        return next;
      });
    });
    return () => {
      alive = false;
    };
  }, [ready, state.starterChosen, todayKey]);

  const pickFree = useCallback((day: string, id: string) => {
    setState((s) => {
      const r = s.days[day];
      if (!r || r.freePick || !r.candidates.includes(id)) return s;
      const added = addCat(s, id, day, r.reasons[id] ?? '');
      // 出会いの日の猫を迎えた分のニヤーン（日次上限は、サーバー補正した暦日で数える）
      const next = earnNyaanIn(added, 'meet', undefined, fmtDay(clockNow(s))).next;
      return { ...next, days: { ...next.days, [day]: { ...r, freePick: id } } };
    });
  }, []);

  // 買った分は、サーバーの残高から引く。引けたあとで、端末の中の記録を変える
  const spender = useRef<Spender | null>(null);
  const [spenderTick, setSpenderTick] = useState(0); // 買った分を引く窓口がつながったら、途中の操作を確かめ直す
  const registerSpender = useCallback((fn: Spender | null) => {
    spender.current = fn;
    if (fn) setSpenderTick((x) => x + 1);
  }, []);
  const accountChanging = useRef(false);
  const spending = useRef(false); // 通信を待っているあいだは、次の操作を受け付けない（二重に使わないため）
  const keyLost = useRef(false); // 最後の消費の確認で、この端末の鍵が失効していた

  const commitSpend = useCallback(async (p: PendingSpend): Promise<boolean> => runSpend(p, {
    get: () => stateRef.current,
    put: (s) => { stateRef.current = s; setState(s); },
    save: writeState,
    spend: async (currency, amount, id) => {
      const result = await (spender.current?.(currency, amount, id) ?? Promise.resolve<SpendResult>('offline'));
      keyLost.current = result === 'signed_out';
      return result;
    },
  }), [writeState]);

  // お迎え券で追加。複数指定時は全員分の券があるときだけまとめて迎える
  const pickExtra = useCallback(async (day: string, ids: string | string[]) => {
    const list = [...new Set(Array.isArray(ids) ? ids : [ids])];
    const check = (s: GameState) => {
      const r = s.days[day];
      if (!r || !r.freePick || list.length === 0 || ticketsOf(s) < list.length) return null;
      if (list.some((id) => r.freePick === id || r.extraPicks.includes(id) || !r.candidates.includes(id))) return null;
      return r;
    };
    if (saveBlocked || spendBlocked(stateRef.current, spending.current || accountChanging.current) || !check(stateRef.current)) return false;
    spending.current = true;
    try {
      const s = stateRef.current;
      const fromFree = Math.min(s.tickets, list.length);
      const p: PendingSpend = { kind: 'extra', day, ids: list, id: spendId(s.spendSalt, 'extra:' + day + ':' + list.join(',')), currency: 'tickets', fromPaid: list.length - fromFree, fromFree, record: s.days[day] };
      if (!p.fromPaid) { const next = applySpend(s, p); stateRef.current = next; setState(next); return true; }
      if (!spender.current) return false;
      return await commitSpend(p);
    } finally {
      spending.current = false;
    }
  }, [commitSpend, saveBlocked]);

  // 引く途中で落ちた操作（pendingSpend）を、起動したとき・つながったときに、同じ番号で確かめて確定する。
  // 引けていれば、猫の追加を反映する。残高が足りなければ（引かれていない）、捨てる。つながらなければ、あとでもう一度
  useEffect(() => {
    const p = state.pendingSpend;
    if (!ready || saveBlocked || !p || !spender.current || spending.current || accountChanging.current) return;
    spending.current = true;
    void commitSpend(p).finally(() => { spending.current = false; });
  }, [ready, saveBlocked, state.pendingSpend, spenderTick, tick, commitSpend]);

  // 開発用：無料で足す。製品の購入は、サーバーが検証してから残高に足す（account.tsx）
  const grant = useCallback((what: 'ticket', n: number) => {
    setState((s) => (what === 'ticket' ? { ...s, tickets: s.tickets + n } : s));
  }, []);
  const setPaid = useCallback((wallet: PaidWallet) => {
    // 消費の確定は stateRef から次の状態を作るので、描画を待たずに、ここにも写す（古い残高で上書きしないため）
    stateRef.current = withPaid(stateRef.current, wallet);
    setState((s) => withPaid(s, wallet));
  }, []);
  const canReplace = useCallback(() => !accountChangeBlocked(stateRef.current, spending.current, keyLost.current), []);
  const withAccountChange = useCallback(async <T,>(work: () => Promise<T>, unavailable: T): Promise<T> => {
    return exclusiveAccountChange(accountChanging, () => !canReplace(), work, unavailable);
  }, [canReplace]);
  const replaceState = useCallback((saved: Partial<GameState>) => {
    if (!canReplace()) { notice('操作を確認しています', '使ったアイテムの確認が終わってから、もう一度お試しください。'); return false; }
    // クラウドに預けない（端末の中だけの）情報は、この端末の値を残す
    const s = stateRef.current;
    const next = { ...normalizeSaved(saved), debugOffsetDays: s.debugOffsetDays, paid: s.paid, birthday: s.birthday, totalSteps: s.totalSteps, obs: s.obs, clockSkewMs: s.clockSkewMs, pendingSpend: s.pendingSpend };
    stateRef.current = next;
    quiet.current = true;
    setState(next);
    return true;
  }, [canReplace]);
  const setNotify = useCallback((v: boolean) => setState((s) => ({ ...s, notifyEnabled: v })), []);
  const setBirthday = useCallback((b: { m: number; d: number }): boolean => {
    if (!canRegisterBirthday(stateRef.current.birthday, b)) return false;
    const next = { ...stateRef.current, birthday: { m: b.m, d: b.d } };
    stateRef.current = next;
    setState(next);
    return true;
  }, []);
  const toggleFavorite = useCallback(
    (id: string) =>
      setState((s) => ({
        ...s,
        favorites: s.favorites.includes(id) ? s.favorites.filter((f) => f !== id) : [...s.favorites, id],
      })),
    [],
  );
  // 相棒選びの3匹を、まだ決まっていなければ引く（起動のたびに変わらないよう、引いた結果を保存する）
  useEffect(() => {
    if (!ready || saveBlocked) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 読み込みのあとに一度だけ引き、結果を保存する
    setState((s) => (s.starterChosen || s.starterOffer?.length === 3 ? s : { ...s, starterOffer: drawStarters() }));
  }, [ready, saveBlocked, state.starterChosen]);

  const rerollStarter = useCallback(() => {
    setState((s) =>
      s.starterChosen || (s.starterRerolls ?? 0) >= STARTER_REROLLS
        ? s
        : { ...s, starterOffer: drawStarters(s.starterOffer ?? []), starterRerolls: (s.starterRerolls ?? 0) + 1 },
    );
  }, []);

  const placeHomeCat = useCallback(
    (room: number, slot: number, uid: string | null) =>
      setState((s) => ({ ...s, ...placeCat(roomPetsOf(s), { homePets: s.homePets, morePets: s.morePets }, room, slot, uid, buildingCountOf(s)) })),
    [],
  );
  const buyGood = useCallback((id: string) => setState((s) => (isGoodsId(id) || isBgKey(id) ? { ...s, goods: { ...s.goods, [id]: (s.goods?.[id] ?? 0) + 1 } } : s)), []);
  const placeGood = useCallback((room: number, id: string) => setState((s) => {
    const here = s.homeGoods?.[room] ?? [];
    const used = Object.values(s.homeGoods ?? {}).reduce((n, list) => n + list.filter((g) => g === id).length, 0);
    if (!isGoodsId(id) || here.length >= GOODS_PER_ROOM || used >= goodsCountOf(s, id) || here.filter((g) => GOODS_BY_ID[g]?.row === GOODS_BY_ID[id].row).length >= ROW_CAP[GOODS_BY_ID[id].row]) return s;
    return { ...s, homeGoods: { ...s.homeGoods, [room]: [...here, id] } };
  }), []);
  const removeGood = useCallback((room: number, index: number) => setState((s) => {
    const here = s.homeGoods?.[room] ?? [];
    if (index < 0 || index >= here.length) return s;
    return { ...s, homeGoods: { ...s.homeGoods, [room]: here.filter((_, i) => i !== index) } };
  }), []);
  const resetRooms = useCallback(() => setState((s) => ({ ...s, homePets: null, morePets: null })), []);
  const setHomeRoom = useCallback((room: number) => setState((s) => (s.homeRoom === room ? s : { ...s, homeRoom: room })), []);

  const chooseStarter = useCallback(
    (id: string) =>
      setState((s) => {
        if (s.starterChosen) return s;
        const next = addCat({ ...s, starterChosen: true }, id, encounterDayKey(clockNow(s)), '最初の相棒');
        const day = next.owned[id].firstDay;
        // 記録は端末の中だけにある。機種変更やアプリの削除で消えないよう、早めに伝える（購入しない人にも届く）
        const saved = notify(next, day, '迎えた猫と記録は、いまこの端末の中だけにあります。機種変更やアプリの削除で消えないよう、設定の「アカウント」でAppleにサインインしておくと安心です（任意）');
        return notify(saved, day, 'ようこそ！毎日20時に、新しいにゃこモビーとの出会いが届きます');
      }),
    [],
  );
  const nameCat = useCallback((uid: string, name: string) => setState((s) => (s.pets[uid] ? { ...s, pets: setPetName(s.pets, uid, name) } : s)), []);
  const addBondTo = useCallback((uid: string, amount: number) => setState((s) => { const pets = addBond(s.pets, uid, amount, fmtDay(clockNow(s))); return pets === s.pets ? s : { ...s, pets }; }), []);
  const namingQueue = useMemo(() => unnamedQueue(state.pets), [state.pets]);
  const finishTutorial = useCallback(() => setState((s) => (s.tutorialDone ? s : { ...s, tutorialDone: true })), []);
  const markInboxRead = useCallback(() => setState((s) => (s.inboxRead === s.inbox.length ? s : { ...s, inboxRead: s.inbox.length })), []);
  const cleanMess = useCallback((room: number, itemId: number) => {
    const found = stateRef.current.mess?.[String(room)]?.items.find((it) => it.id === itemId) ?? null;
    if (!found) return null;
    setState((s) => cleanItem(s, room, itemId, fmtDay(clockNow(s))).next);
    return found;
  }, []);
  const setMessNotify = useCallback((v: boolean) => setState((s) => (s.messNotify === v ? s : { ...s, messNotify: v })), []);
  const pet = useCallback(() => setState((s) => ({ ...earnNyaanIn(s, 'pet', undefined, fmtDay(clockNow(s))).next, petCount: s.petCount + 1 })), []);
  const earnNyaan = useCallback((source: NyaanSource, amount?: number) => {
    const { next, gained } = earnNyaanIn(stateRef.current, source, amount, fmtDay(clockNow(stateRef.current)));
    if (gained) { stateRef.current = next; setState(next); }
    return gained;
  }, []);
  const spendNyaan = useCallback((amount: number) => {
    const next = spendNyaanIn(stateRef.current, amount);
    if (!next) return false;
    stateRef.current = next;
    setState(next);
    return true;
  }, []);
  const buyCareItem = useCallback((id: string) => {
    const next = buyCareItemIn(stateRef.current, id);
    if (!next) return false;
    stateRef.current = next;
    setState(next);
    return true;
  }, []);
  const useCareItem = useCallback((id: string, uid: string) => {
    const next = applyCareItem(stateRef.current, id, uid, fmtDay(clockNow(stateRef.current)));
    if (!next) return false;
    stateRef.current = next;
    setState(next);
    return true;
  }, []);
  const squashBug = useCallback((room: number) => {
    const next = squashBugIn(stateRef.current, room, clockNow(stateRef.current).getTime());
    if (!next) return false;
    stateRef.current = next;
    setState(next);
    return true;
  }, []);
  const devSpawnBug = useCallback(() => setState((s) => ({ ...s, bugs: { ...s.bugs, [String(s.homeRoom)]: { next: clockNow(s).getTime(), dust: 0 } } })), []);
  const countPhoto = useCallback((uid?: string) => {
    const s = stateRef.current;
    const bonded = uid ? addPhotoBond(s.pets, uid, fmtDay(clockNow(s))) : { pets: s.pets, gain: 0 };
    const next = { ...s, pets: bonded.pets, photoCount: (s.photoCount ?? 0) + 1 };
    stateRef.current = next;
    setState(next);
    return bonded.gain;
  }, []);
  const shiftDays = useCallback((n: number) => setState((s) => ({ ...s, debugOffsetDays: s.debugOffsetDays + n })), []);
  // 開発用: 全猫を図鑑に開放する
  const devFillToday = useCallback(
    () =>
      setState((s) => {
        const day = encounterDayKey(clockNow(s));
        const pool = CATS.filter(isRealCat).map((c) => c.id).sort(() => Math.random() - 0.5).slice(0, MAX_CANDIDATES);
        const reasons = Object.fromEntries(pool.map((id) => [id, '開発用の試験']));
        const rec: DayRecord = { candidates: pool, reasons, baseCount: pool.length, extraPicks: [] };
        return { ...s, days: { ...s.days, [day]: rec } };
      }),
    [],
  );
  const unlockAll = useCallback(
    () =>
      setState((s) => {
        const day = encounterDayKey(clockNow(s));
        const owned = { ...s.owned };
        let next: GameState = { ...s, starterChosen: true, owned };
        for (const c of CATS) if (!owned[c.id]) next = addCat(next, c.id, day, '開発用に開放', true);
        return next;
      }),
    [],
  );
  const reset = useCallback(() => {
    if (!canReplace()) { notice('操作を確認しています', '使ったアイテムの確認が終わってから、もう一度お試しください。'); return false; }
    const next = { ...initial(new Date()), clockSkewMs: stateRef.current.clockSkewMs };
    stateRef.current = next;
    quiet.current = true;
    setState(next);
    return true;
  }, [canReplace]);
  const discardBackup = useCallback(() => {
    AsyncStorage.removeItem(BACKUP_KEY).catch(() => {});
    setCorruptBackup(null);
  }, []);

  const value: Ctx = {
    ready, state, now, todayKey, availableDays,
    earnNyaan, spendNyaan, nyaanGain,
    pickFree, pickExtra, grant, setPaid, registerSpender, replaceState, canReplace, withAccountChange, setNotify, setBirthday, toggleFavorite, chooseStarter, rerollStarter, placeHomeCat, buyGood, placeGood, removeGood, resetRooms, setHomeRoom, finishTutorial, nameCat, addBondTo, namingQueue, pet, countPhoto, cleanMess, buyCareItem, useCareItem, squashBug, devSpawnBug, setMessNotify, markInboxRead, shiftDays, unlockAll, devFillToday, reset,
    corruptBackup, discardBackup, saveBlocked, saveFailed,
  };
  return <GameCtx.Provider value={value}>{children}</GameCtx.Provider>;
}
