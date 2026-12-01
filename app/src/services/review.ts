import AsyncStorage from '@react-native-async-storage/async-storage';
import * as StoreReview from 'expo-store-review';
import { Platform } from 'react-native';
import { canAskReview, ReviewLog } from '../core/reviewPrompt';

const KEY = 'mobby-cat/review-asked/v2';

async function readLog(): Promise<ReviewLog> {
  try {
    const v = JSON.parse((await AsyncStorage.getItem(KEY)) ?? 'null');
    if (v && Number.isInteger(v.count) && v.count >= 0 && Number.isFinite(v.last)) return { count: v.count, last: v.last };
  } catch {
    // 読めない記録は、まだ出していないものとして扱う
  }
  return { count: 0, last: 0 };
}

// OS標準のレビューのお願いを、最大3回まで、間隔をあけて出す。出せない環境（Web・未対応）では何もしない。
// 出した記録は、ダイアログが開く前に残す（途中で落ちても、続けて出さない）
export async function askReview(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    const log = await readLog();
    const now = Date.now();
    if (!canAskReview(log, now)) return;
    if (!(await StoreReview.hasAction())) return;
    await AsyncStorage.setItem(KEY, JSON.stringify({ count: log.count + 1, last: now }));
    await StoreReview.requestReview();
  } catch {
    // レビューのお願いは、失敗しても遊びの邪魔をしない
  }
}
