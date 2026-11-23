import AsyncStorage from '@react-native-async-storage/async-storage';
import * as StoreReview from 'expo-store-review';
import { Platform } from 'react-native';

const KEY = 'mobby-cat/review-asked/v1';

// OS標準のレビューのお願いを、端末ごとに一度だけ出す。出せない環境（Web・未対応）では何もしない。
// 出したかどうかは、ダイアログが開く前に記録する（途中で落ちても、くり返し出さない）
export async function askReviewOnce(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    if (await AsyncStorage.getItem(KEY)) return;
    if (!(await StoreReview.hasAction())) return;
    await AsyncStorage.setItem(KEY, new Date().toISOString());
    await StoreReview.requestReview();
  } catch {
    // レビューのお願いは、失敗しても遊びの邪魔をしない
  }
}
