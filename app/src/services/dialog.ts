// 短い案内と確認のダイアログ。Web の Alert は何も出ないので、ブラウザの標準ダイアログを使う
import { Alert, Platform } from 'react-native';
import { tt } from '../i18n';

const isWeb = Platform.OS === 'web';
type WebDialogs = { alert?: (m: string) => void; confirm?: (m: string) => boolean };
const web = globalThis as WebDialogs;

export function notice(titleJa: string, messageJa?: string) {
  const title = tt(titleJa);
  const message = messageJa && tt(messageJa);
  if (isWeb) web.alert?.(message ? `${title}\n${message}` : title);
  else Alert.alert(title, message);
}

// 取り消せない操作の確認。OK のときだけ onOk を呼ぶ
export function confirmAction(titleJa: string, messageJa: string, okLabel: string, onOk: () => void, style: 'destructive' | 'default' = 'destructive') {
  const title = tt(titleJa);
  const message = tt(messageJa);
  if (isWeb) {
    if (web.confirm?.(`${title}\n${message}`)) onOk();
    return;
  }
  Alert.alert(title, message, [
    { text: tt('キャンセル'), style: 'cancel' },
    { text: tt(okLabel), style, onPress: onOk },
  ]);
}
