import { tt } from '../i18n';
import * as Notifications from 'expo-notifications';
import { REVEAL_HOUR } from '../core/encounter';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

// 予約には名前（identifier）をつける。20時の出会いの通知と、任意の掃除の通知は、別々に入れ替える・消す
// （全部を消す cancelAll は使わない。片方を操作して、もう片方の予約を壊さないため）
const MESS_ID = 'care-mess';
const DEAI_ID = 'daily-deai';

// 掃除の通知「以外」の予約を消す（20時の通知の入れ替え。名前をつける前の版が予約した分も、ここで消える）
async function cancelDeai() {
  const all = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(all.filter((n) => n.identifier !== MESS_ID).map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)));
}

async function ensurePermission(): Promise<boolean> {
  const cur = await Notifications.getPermissionsAsync();
  return cur.granted || (await Notifications.requestPermissionsAsync()).granted;
}

// 毎日20:00（端末のローカル時刻）に出会いを通知する。許可されなければ false。
export async function enableDailyNotification(): Promise<boolean> {
  try {
    if (!(await ensurePermission())) return false;
    await cancelDeai();
    await Notifications.scheduleNotificationAsync({
      identifier: DEAI_ID,
      // 候補の数は日によって変わるので、数は書かない
      content: { title: tt('にゃっコレ'), body: tt('今日の出会いが届きました。どの子を迎えますか？ 🐾') },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: REVEAL_HOUR, minute: 0 },
    });
    return true;
  } catch {
    return false;
  }
}

// 通知が許可されているか（設定画面の表示を、端末の設定に合わせるため）。分からないときは true（表示を勝手に変えない）
export async function hasNotifyAccess(): Promise<boolean> {
  try {
    return (await Notifications.getPermissionsAsync()).granted;
  } catch {
    return true;
  }
}

// 通知をオンにしている記録で、予約が無いとき（機種変更で記録を戻したあとなど）に、許可を求めずに予約し直す
export async function ensureDailyNotification(): Promise<void> {
  try {
    if (!(await Notifications.getPermissionsAsync()).granted) return;
    if ((await Notifications.getAllScheduledNotificationsAsync()).some((n) => n.identifier !== MESS_ID && n.content.title === tt('にゃっコレ'))) return; // 言語を変えたときは、予約し直す
    await enableDailyNotification();
  } catch {}
}

export async function disableDailyNotification() {
  try {
    await cancelDeai();
  } catch {}
}

// ---- 掃除の通知（任意。既定はオフ）。汚れが一定以上になりそうな日の夕方に、1回だけ。弱い文面 ----
// アプリを離れるときに「この時刻に鳴らす」を1件だけ予約し直す（開いている間は予約しない）。開き直せば、また予約し直す。
// 鳴ったあと、開かないままでも、続けて鳴らさない（1日1回まで）。

// 許可を求める。許可されなければ false
export async function enableMessNotification(): Promise<boolean> {
  try {
    return await ensurePermission();
  } catch {
    return false;
  }
}

// at（ms）に鳴らす予約を入れ替える。null なら予約を消すだけ
export async function scheduleMessReminder(at: number | null) {
  try {
    await Notifications.cancelScheduledNotificationAsync(MESS_ID);
    if (at === null || at <= Date.now() || !(await Notifications.getPermissionsAsync()).granted) return;
    await Notifications.scheduleNotificationAsync({
      identifier: MESS_ID,
      content: { title: tt('にゃっコレ'), body: tt('お部屋が、ちょっとちらかってきたみたい。') },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(at) },
    });
  } catch {}
}
