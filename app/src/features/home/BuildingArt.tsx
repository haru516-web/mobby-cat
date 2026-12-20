import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { BUILDING_ROOMS } from '../../core/rooms';
import { AUTO_HOME_BGS } from '../../data/homeBg';
import { MANSION as M, windowBgOf } from '../../data/mansionArt';
import { tt } from '../../i18n';

// マンション1棟の絵（屋根・3階・土台と、6つの窓）。置いた場所いっぱいに、形を崩さず収める。
// start は棟の最初の部屋の番号（0 始まり）で、窓には、その部屋にはじめに使う背景を出す
const FLOORS = BUILDING_ROOMS / 2;
const TALL = M.roof.eave + FLOORS * M.floor.h + M.base.h; // 屋根の上から土台の下まで（部品の座標）

export default function BuildingArt({ start }: { start: number }) {
  const [box, setBox] = useState({ w: 0, h: 0 });
  const width = Math.floor(Math.min(box.w, (box.h * M.width) / TALL));
  const k = width / M.width; // 部品の座標を画面の大きさにする倍率
  const at = (x: number, y: number, w: number, h: number) => ({ position: 'absolute' as const, left: x * k, top: y * k, width: w * k, height: h * k });
  const inset = M.frame.inset;
  return (
    <View style={s.fill} onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      {width > 0 && (
        <View style={{ width, height: TALL * k }} accessible accessibilityLabel={tt(`3階建て、${BUILDING_ROOMS}部屋のマンション`)}>
          {/* 上の階から順に積む */}
          {Array.from({ length: FLOORS }, (_, n) => FLOORS - 1 - n).map((floor, n) => {
            const top = M.roof.eave + n * M.floor.h;
            return (
              <View key={floor} style={at(0, top, M.width, M.floor.h)}>
                {/* 階どうしのすき間に線が出ないよう、1px だけ重ねる */}
                <Image source={M.floor.src} resizeMode="stretch" style={{ position: 'absolute', left: 0, top: 0, width, height: M.floor.h * k + 1 }} />
                {[0, 1].map((side) => (
                  <View key={side} style={at(M.room.x[side], M.room.y, M.room.w, M.room.windowH)}>
                    <Image source={windowBgOf(AUTO_HOME_BGS[(start + floor * 2 + side) % AUTO_HOME_BGS.length])} resizeMode="cover" style={[at(inset, inset, M.room.w - inset * 2, M.room.windowH - inset * 2), { borderRadius: 18 * k }]} />
                    <Image source={M.frame.src} resizeMode="stretch" style={at(0, 0, M.room.w, M.room.windowH)} />
                  </View>
                ))}
              </View>
            );
          })}
          <Image source={M.base.src} resizeMode="stretch" style={at(0, M.roof.eave + FLOORS * M.floor.h, M.width, M.base.h)} />
          {/* 屋根の下の透明な部分は、いちばん上の階に重ねるので、最後に置く */}
          <Image source={M.roof.src} resizeMode="stretch" style={at(0, 0, M.width, M.roof.h)} />
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
});
