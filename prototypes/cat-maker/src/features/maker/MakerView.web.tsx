// Web版（開発の確認用）は、同じページを iframe で出す
import { Asset } from 'expo-asset';
import { MAKER_PAGE } from './makerPage';

export default function MakerView() {
  return <iframe src={Asset.fromModule(MAKER_PAGE).uri} title="うちの子をつくる" style={{ flex: 1, width: '100%', border: 0 }} />;
}
