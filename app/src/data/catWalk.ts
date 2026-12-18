// 通りを歩く猫のスプライトシート（4列×2行・8コマ・768×384・右向き。assets/cat-walk/<猫id>-walk.webp）。
// この表は assets/cat-walk の中身から作る（tools/build-cat-walk.mjs。素材を足したら作り直す）。
// ここに無い猫は、正面の絵を左右にゆすって進める簡易の歩きで代用する。
export const CAT_WALK: Record<string, number> = {
  'american-shorthair-calico': require('../../assets/cat-walk/american-shorthair-calico-walk.webp'),
  'bengal': require('../../assets/cat-walk/bengal-walk.webp'),
  'british-black': require('../../assets/cat-walk/british-black-walk.webp'),
  'maine-coon': require('../../assets/cat-walk/maine-coon-walk.webp'),
  'ragdoll': require('../../assets/cat-walk/ragdoll-walk.webp'),
  'scottish-fold': require('../../assets/cat-walk/scottish-fold-walk.webp'),
};
