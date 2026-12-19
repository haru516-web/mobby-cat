// オリジナルにゃこモビー作成（仮）。中身は「うちの子をつくる」（写真から毛色・柄の候補を反映する版）。
// まだ保存しない（閉じると消える）。写真は端末の中で見るだけで、どこにも送らない。
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, T } from '../../ui/base';
import { Tap } from '../../ui/kit';
import MakerView from './MakerView';

export default function CatMakerScreen({ onClose }: { onClose: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    // 下地は色で塗る（後ろのホームが透けないように）
    <View style={{ flex: 1, paddingTop: insets.top + 8, paddingBottom: insets.bottom, backgroundColor: C.bg }}>
      <View style={s.head}>
        <Tap onPress={onClose} accessibilityLabel="とじる" style={s.close}>
          <T w="x" size={12} color={C.sub}>とじる</T>
        </Tap>
      </View>
      <MakerView />
    </View>
  );
}

const s = StyleSheet.create({
  head: { flexDirection: 'row', justifyContent: 'flex-end', paddingHorizontal: 16, paddingBottom: 8 },
  close: { minHeight: 36, justifyContent: 'center', paddingHorizontal: 16, borderRadius: 18, backgroundColor: '#fff', borderWidth: 1, borderColor: C.line },
});
