/*
 * ゲーム内通貨「ニヤーン」（表記：500 ニヤーン）。無料で貯まる通貨で、有料の券（paid / tickets）とは混ぜない。
 * 通貨は売らない。お迎え券・猫そのものは通貨で買えない。
 * 日が変わる基準は、サーバー補正した「いま」の暦日（端末の時計を進めても、先の日の分は稼げない）。
 * 貯まる量と上限は、ここの定数だけで調整する。
 */

export type NyaanSource = 'open' | 'steps' | 'pet' | 'meet' | 'streak' | 'clean' | 'feed' | 'play';

/** 日次上限は group ごとに数える（pet・feed・play は同じ「お世話」の枠を分け合う） */
export const NYAAN_RULES: Record<NyaanSource, { amount: number; group: string; dailyCap: number }> = {
  open: { amount: 20, group: 'open', dailyCap: 20 }, // 毎日初めて開く
  steps: { amount: 10, group: 'steps', dailyCap: 50 }, // 今日の歩数 STEPS_PER_UNIT ごとに amount
  pet: { amount: 1, group: 'care', dailyCap: 30 }, // なでる（1回ごと）
  feed: { amount: 2, group: 'care', dailyCap: 30 }, // ごはん（後続）
  play: { amount: 2, group: 'care', dailyCap: 30 }, // 遊ぶ（後続）
  clean: { amount: 10, group: 'clean', dailyCap: 100000 }, // 掃除1個ごと。汚れは時間でしか増えないので、日の上限は実質なし
  meet: { amount: 30, group: 'meet', dailyCap: 30 }, // 出会いの日の猫を迎えた
  streak: { amount: 50, group: 'streak', dailyCap: 50 }, // 連続起動 STREAK_DAYS ごと（その日の起動で1回）
};
export const STEPS_PER_UNIT = 1000;
export const STREAK_DAYS = 7;
/** 残高の上限（壊れた記録・不正な値で桁あふれしないため） */
export const NYAAN_MAX = 99_999_999;

/** 今日の獲得記録（日が変わったら捨てる）。earned は group ごとの今日の獲得量 */
export type NyaanDay = { day: string; earned: Record<string, number> };

type Wallet = { nyaan: number; nyaanDay: NyaanDay };
export const emptyNyaan = (): Wallet => ({ nyaan: 0, nyaanDay: { day: '', earned: {} } });

const today = (w: Wallet, day: string): Record<string, number> => (w.nyaanDay?.day === day ? w.nyaanDay.earned ?? {} : {});

/** 今日、あと何ニヤーン稼げるか（その元の group の上限まで） */
export function remainingToday(w: Wallet, source: NyaanSource, day: string): number {
  const rule = NYAAN_RULES[source];
  return Math.max(0, rule.dailyCap - (today(w, day)[rule.group] ?? 0));
}

/** 稼ぐ。amount を省くとその元の標準の量。日次上限を超える分は切り捨て。増えた量を gained で返す */
export function earnNyaan<T extends Wallet>(s: T, source: NyaanSource, amount: number | undefined, day: string): { next: T; gained: number } {
  const rule = NYAAN_RULES[source];
  const want = Math.floor(amount ?? rule.amount);
  const gained = Math.max(0, Math.min(want, remainingToday(s, source, day), NYAAN_MAX - (s.nyaan ?? 0)));
  if (!gained) return { next: s, gained: 0 };
  const earned = { ...today(s, day), [rule.group]: (today(s, day)[rule.group] ?? 0) + gained };
  return { next: { ...s, nyaan: (s.nyaan ?? 0) + gained, nyaanDay: { day, earned } }, gained };
}

/** 今日の歩数から、まだ受け取っていない分を稼ぐ（何度呼んでも二重に増えない） */
export function earnSteps<T extends Wallet>(s: T, steps: number | null, day: string): { next: T; gained: number } {
  if (steps === null || !Number.isFinite(steps) || steps < 0) return { next: s, gained: 0 };
  const target = Math.floor(steps / STEPS_PER_UNIT) * NYAAN_RULES.steps.amount;
  const have = today(s, day)[NYAAN_RULES.steps.group] ?? 0;
  return earnNyaan(s, 'steps', target - have, day);
}

/** 使う。足りなければ null（何も減らさない） */
export function spendNyaan<T extends Wallet>(s: T, amount: number): T | null {
  if (!Number.isInteger(amount) || amount <= 0 || (s.nyaan ?? 0) < amount) return null;
  return { ...s, nyaan: s.nyaan - amount };
}

/** 画面に出す表記：「500 ニヤーン」 */
export const fmtNyaan = (n: number) => `${n.toLocaleString('en-US')} ニヤーン`;
