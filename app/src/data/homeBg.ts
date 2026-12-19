// ホームの背景。ここに足せば、ホームの「ホームに出す子」画面の背景えらびに出る。
// top：背景の奥にいる人や像の足元の高さ（部屋の高さに対する割合）。猫は、遠近をつけて（奥ほど小さく）境目より下に並ぶ。
// いまは猫の大きさをそろえるため、どの背景でも「提灯の座敷」の top を使う（features/home/HomeScreen.tsx の CAT_TOP）
// paid：ショップで売る背景（買うまで、背景えらびに出ない）。持っているかどうかは、state.goods の bgKey(id) の個数で持つ
// wide：横長の版（左右にスワイプして見渡す）。3層は同じ速さで動かす。寸法は WIDE_BG（依頼書 docs/codex/WIDE_ROOM_BG_PROMPT.md）
export type HomeBg = { id: string; name: string; src: number; top: number; paid?: { yen: string; desc: string }; wide?: { far: number; mid: number; fore: number } };
export const WIDE_BG = { w: 1888, h: 1830, midY: 730, midH: 1100, foreY: 1470, foreH: 360 };

export const HOME_BGS: HomeBg[] = [
  { id: 'lantern', name: '提灯の座敷', src: require('../../assets/ui/bg/room-home-lantern.webp'), top: 0.41, wide: { far: require('../../assets/ui/bg-wide/lantern-far.webp'), mid: require('../../assets/ui/bg-wide/lantern-mid.webp'), fore: require('../../assets/ui/bg-wide/lantern-fore.webp') } },
  { id: 'room', name: 'おへや', src: require('../../assets/ui/bg/room-home-full.png'), top: 0.27 },
  { id: 'golden', name: '金の本堂', src: require('../../assets/ui/bg/room-home-golden.webp'), top: 0.42 },
  { id: 'monk', name: 'おつとめ', src: require('../../assets/ui/bg/room-home-monk.webp'), top: 0.42 },
  { id: 'morning', name: '朝の座敷', src: require('../../assets/ui/bg/room-home-morning.webp'), top: 0.41 },
  { id: 'moon', name: '月夜の縁側', src: require('../../assets/ui/bg/room-home-moon.webp'), top: 0.41 },
  { id: 'snow', name: '雪見の座敷', src: require('../../assets/ui/bg/room-home-snow.webp'), top: 0.41 },
  { id: 'summersea', name: '海辺の座敷', src: require('../../assets/ui/bg/room-home-summersea.webp'), top: 0.41 },
  { id: 'fireworks', name: '花火の夜', src: require('../../assets/ui/bg/room-home-fireworks.webp'), top: 0.41 },
  { id: 'onsen', name: '温泉宿', src: require('../../assets/ui/bg/room-home-onsen.webp'), top: 0.41 },
  { id: 'cafe', name: 'ひだまりカフェ', src: require('../../assets/ui/bg/room-home-cafe.webp'), top: 0.41 },
  { id: 'library', name: '本の部屋', src: require('../../assets/ui/bg/room-home-library.webp'), top: 0.41 },
  { id: 'bamboo', name: '竹林の茶室', src: require('../../assets/ui/bg/room-home-bamboo.webp'), top: 0.41 },
  { id: 'attic', name: '星空の屋根裏', src: require('../../assets/ui/bg/room-home-attic.webp'), top: 0.41 },
  { id: 'undersea', name: '海の中の部屋', src: require('../../assets/ui/bg/room-home-undersea.webp'), top: 0.41 },
  { id: 'sweets', name: 'お菓子の部屋', src: require('../../assets/ui/bg/room-home-sweets.webp'), top: 0.41 },
  { id: 'flowergarden', name: 'お花のサンルーム', src: require('../../assets/ui/bg/room-home-flowergarden.webp'), top: 0.41 },
  { id: 'kotatsu', name: 'こたつの雪見部屋', src: require('../../assets/ui/bg/room-home-kotatsu.webp'), top: 0.42 },
  { id: 'knit', name: '毛糸の部屋', src: require('../../assets/ui/bg/room-home-knit.webp'), top: 0.42 },
  { id: 'catwindow', name: 'ねこ窓の部屋', src: require('../../assets/ui/bg/room-home-catwindow.webp'), top: 0.42 },
  { id: 'xmas', name: 'クリスマスの座敷', src: require('../../assets/ui/bg/room-home-xmas.webp'), top: 0.43, paid: { yen: '¥100', desc: '雪の庭と、リースやツリーを飾った冬の夜の座敷' } },
  { id: 'newyear', name: 'お正月の座敷', src: require('../../assets/ui/bg/room-home-newyear.webp'), top: 0.43, paid: { yen: '¥100', desc: '朝日と鏡餅、しめ縄を飾った元日の朝の座敷' } },
];
// ショップで売る背景と、買った記録（state.goods のキー）
export const PAID_BGS = HOME_BGS.filter((b) => b.paid);
export const bgKey = (id: string) => `bg:${id}`;
export const isBgKey = (key: string) => PAID_BGS.some((b) => bgKey(b.id) === key);
// 「商店街」「桜の神社」「秋の縁側」は使わない（画像は assets に残すが、読み込まない）。選んでいた部屋は、初期の背景に戻る
// 部屋ごとの初期の背景は、この6枚を順にめぐる（あとから足した背景は、えらんだときだけ使う）
export const AUTO_HOME_BGS = HOME_BGS.slice(0, 6);
// 標準は「おへや」。1番目の部屋（101号室）で背景を選んでいないときと、不明な背景のときに使う
export const DEFAULT_HOME_BG = HOME_BGS.find((b) => b.id === 'room') ?? HOME_BGS[0];
export const homeBgOf = (id: string | null | undefined): HomeBg => HOME_BGS.find((b) => b.id === id) ?? DEFAULT_HOME_BG;
