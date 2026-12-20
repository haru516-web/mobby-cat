import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Pic } from '../../ui/Slice';
import { tt } from '../../i18n';

// お迎え券の絵。買う枚数だけ並べる（4枚以上は2段）。置いた場所に収まる大きさにする。
// 素材は 150×150 なので、ぼやけない程度の大きさで止める
const MAX_ONE = 132; // 1枚だけのときの大きさ
const MAX_MANY = 88;
const TILT = ['-6deg', '4deg', '-3deg', '5deg', '-5deg', '3deg'];

export default function TicketArt({ count }: { count: number }) {
  const [box, setBox] = useState({ w: 0, h: 0 });
  const cols = count > 3 ? Math.ceil(count / 2) : count;
  const rows = Math.ceil(count / cols);
  const size = Math.floor(Math.min(count === 1 ? MAX_ONE : MAX_MANY, box.w / cols, box.h / rows));
  return (
    <View style={s.fill} onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      {size > 0 && (
        <View style={[s.grid, { width: size * cols }]} accessible accessibilityLabel={tt(`お迎え券${count}枚`)}>
          {Array.from({ length: count }, (_, i) => (
            <View key={i} style={{ transform: [{ rotate: TILT[i % TILT.length] }] }}>
              <Pic name="icon/ticket-paw" width={size} />
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
});
