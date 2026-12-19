import { forwardRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { cardReason, conditionTotal } from '../../core/conditions';
import { shownRarity } from '../../core/recipes';
import { footStill } from '../../data/catFeet';
import { HASHTAG, type ViewRef } from '../../services/share';
import { CAT_BY_ID, CatImage, T } from '../../ui/base';
import { RarityBadge } from '../../ui/kit';
import { Pic, Slice, Stretch } from '../../ui/Slice';

// SNS 向けの発見カード（4:5）。夕焼けの部屋に猫が立つ「1枚の写真」にして、下の札に名前と出会いの記録をのせる。
// 寸法は、幅 360 のときの値で書き、表示する幅に合わせて拡大・縮小する。画像にして出すので、文字は端末の文字サイズに合わせない
const W = 360;
const H = 450;
// 背景（opening/bg）は縦長。窓の下の床が、猫の足元に来るようにずらして切り出す
const BG_H = W * (2556 / 1179);
const BG_TOP = -248;
const CAT = 224; // 猫の絵の枠の大きさ
const FOOT = 306; // 猫の足元の高さ
const PANEL = 314; // 下の札の上端

// きらめきの位置（左, 上, 大きさ）。レア以上は数をふやす
const SPARKS: [number, number, number][] = [[34, 126, 30], [296, 150, 24], [46, 246, 18], [312, 252, 34]];
const RARE_SPARKS: [number, number, number][] = [[78, 92, 22], [262, 96, 30], [12, 190, 22], [328, 204, 18]];

export const DiscoveryCard = forwardRef<ViewRef, { id: string; day: string; reason?: string; width: number }>(function DiscoveryCard(
  { id, day, reason, width },
  ref,
) {
  const cat = CAT_BY_ID[id];
  if (!cat) return null;
  const k = width / W;
  const rare = shownRarity(cat) >= 3;
  const [y, m, d] = day.split('-').map(Number);
  const foot = footStill(id);
  const catTop = FOOT - foot[0] * CAT;
  const catLeft = (W - CAT) / 2;
  const shadowW = Math.min(CAT, Math.max(CAT * 0.4, CAT * foot[2] * 1.2));
  const shadowX = catLeft + CAT * foot[1];
  // 「ノルウェージャンフォレスト（ブラック＆ホワイト）」のような長い名前は、かっこの中を2行目に小さく分ける
  const [, main, sub] = cat.name.match(/^(.+?)(（.+）)?$/) ?? [null, cat.name, undefined];
  const nameSize = Math.min(25, 296 / (main?.length || 1));
  const total = conditionTotal(id, reason);
  const at = (left: number, top: number, w: number, h: number) => ({ position: 'absolute' as const, left: left * k, top: top * k, width: w * k, height: h * k });
  return (
    <View ref={ref} collapsable={false} style={{ width, height: H * k, overflow: 'hidden' }}>
      <Stretch name="opening/bg" style={at(0, BG_TOP, W, BG_H)} />
      {rare && (
        <View style={[at(W / 2 - 210, 200 - 210, 420, 420), { opacity: 0.75 }]}>
          <Pic name="deai/reveal-rays" width={420 * k} />
        </View>
      )}
      {(rare ? [...SPARKS, ...RARE_SPARKS] : SPARKS).map(([left, top, size]) => (
        <Pic key={`${left}-${top}`} name="opening/sparkle" width={size * k} style={{ position: 'absolute', left: left * k, top: top * k }} />
      ))}
      <Pic name="opening/logo-hero" width={178 * k} style={{ position: 'absolute', left: ((W - 178) / 2) * k, top: 8 * k }} />
      <Pic name="camera/shadow-soft" width={shadowW * k} style={{ position: 'absolute', left: (shadowX - shadowW / 2) * k, top: (FOOT - shadowW * (150 / 480) * 0.55) * k }} />
      <View style={at(catLeft, catTop, CAT, CAT)}>
        <CatImage id={id} size={CAT * k} />
      </View>

      <Slice name="panel/card-parchment" style={[at(10, PANEL, W - 20, H - PANEL - 8), s.panel, { paddingTop: 10 * k, paddingHorizontal: 20 * k }]}>
        <T w="title" size={nameSize * k} color="#422511" numberOfLines={1} allowFontScaling={false} style={s.center}>{main}</T>
        {!!sub && <T w="x" size={11 * k} color="#422511" numberOfLines={1} allowFontScaling={false} style={s.center}>{sub}</T>}
        <T w="m" size={(sub ? 9.5 : 10.5) * k} numberOfLines={2} allowFontScaling={false} style={[s.center, { marginTop: 2 * k }]}>
          {reason ? `出会えた条件${total > 1 ? `（全${total}つのうちの1つ）` : ''}：${cardReason(id, reason)}` : 'ふらりと遊びに来てくれた子'}
        </T>
        <View style={[s.foot, { gap: 10 * k, marginTop: 3 * k }]}>
          <T w="b" size={10 * k} color="#8C7A6B" allowFontScaling={false}>{`${y}年${m}月${d}日に出会いました`}</T>
          <T w="x" size={11 * k} color="#D96F0A" allowFontScaling={false}>{HASHTAG}</T>
        </View>
      </Slice>
      {/* レア度の札は、下の札の上の縁にかける */}
      <View style={[at(0, PANEL - 15, W, 30), s.rarity]}>
        <RarityBadge cat={cat} height={30 * k} />
      </View>
    </View>
  );
});

const s = StyleSheet.create({
  panel: { alignItems: 'center', justifyContent: 'center' },
  center: { textAlign: 'center' },
  foot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  rarity: { alignItems: 'center', justifyContent: 'center' },
});
