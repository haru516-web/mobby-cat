// 作成ページを、アプリの中のWebビューで出す
import { DomWebView } from '@expo/dom-webview';
import { useAssets } from 'expo-asset';
import { MAKER_PAGE } from './makerPage';

export default function MakerView() {
  const [assets] = useAssets([MAKER_PAGE]); // 端末に書き出してから開く
  const uri = assets?.[0].localUri;
  return uri ? <DomWebView source={{ uri }} contentInsetAdjustmentBehavior="never" /> : null;
}
