import { daysBetween } from './dates';

// App Storeのレビューをお願いする条件：入れてから3日以上たち、にゃこモビーを3体以上迎えていること。
// お願いは最大3回まで、前に出してから30日以上あけて出す（OSの標準ダイアログは出せる回数が限られている）
export const REVIEW_MIN_DAYS = 3;
export const REVIEW_MIN_CATS = 3;
export const REVIEW_MAX_ASKS = 3;
export const REVIEW_GAP_DAYS = 30;

export type ReviewLog = { count: number; last: number }; // 出した回数と、最後に出した時刻（ms）

export function shouldAskReview(s: { installDay: string; owned: Record<string, unknown> }, todayKey: string): boolean {
  return daysBetween(s.installDay, todayKey) >= REVIEW_MIN_DAYS && Object.keys(s.owned).length >= REVIEW_MIN_CATS;
}

export function canAskReview(log: ReviewLog, now: number): boolean {
  return log.count < REVIEW_MAX_ASKS && (log.count === 0 || now - log.last >= REVIEW_GAP_DAYS * 86400000);
}
