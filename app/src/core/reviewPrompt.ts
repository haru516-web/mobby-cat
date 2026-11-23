import { daysBetween } from './dates';

// App Storeのレビューをお願いする条件：入れてから3日以上たち、にゃこモビーを3体以上迎えていること。
// お願いは一度きり（OSの標準ダイアログは年に数回しか出ないので、何度も呼んでも意味がない）
export const REVIEW_MIN_DAYS = 3;
export const REVIEW_MIN_CATS = 3;

export function shouldAskReview(s: { installDay: string; owned: Record<string, unknown> }, todayKey: string): boolean {
  return daysBetween(s.installDay, todayKey) >= REVIEW_MIN_DAYS && Object.keys(s.owned).length >= REVIEW_MIN_CATS;
}
