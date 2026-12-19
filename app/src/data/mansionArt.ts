// 「にゃこマンション」の画像部品（作り方と寸法は assets/ui-records/provenance/mansion.md）。
// 座標は、建物の幅を 1260 としたときの値。画面では建物の幅に合わせて縮める
export const MANSION = {
  width: 1260,
  sky: require('../../assets/mansion/sky.webp') as number,
  // 屋根：下の 65 は透明なので、いちばん上の階を eave の高さまで重ねる
  roof: { src: require('../../assets/mansion/roof.webp') as number, h: 420, eave: 355 },
  floor: { src: require('../../assets/mansion/floor.webp') as number, h: 540 },
  // 土台：contact の高さで地面に接する
  base: { src: require('../../assets/mansion/base.webp') as number, h: 300, contact: 257 },
  // 庭：soil から下は横いっぱいの土。それより上の中央はならした地面なので、土台の後ろに隠す。下に続く土は fill の色
  ground: { src: require('../../assets/mansion/ground.webp') as number, w: 1500, h: 700, soil: 190, fill: '#632E1F' },
  // 土台の手前に重ねる灯籠と植え込み（庭の左端を切り出して、ふちをぼかしたもの）。post は灯籠の中心の位置
  garden: { src: require('../../assets/mansion/garden-side.webp') as number, w: 300, h: 260, post: 195 },
  // 1階分の中の部屋の位置
  room: { x: [60, 660], y: 30, w: 540, windowH: 360, plateY: 405, plateH: 90, h: 465 },
  frame: { src: require('../../assets/mansion/window-frame.webp') as number, inset: 14 }, // 部屋の絵は、枠の外にはみ出さないよう inset だけ内側に描く
  locked: require('../../assets/mansion/window-locked.webp') as number,
  current: { src: require('../../assets/mansion/window-current.webp') as number, x: -20, y: 10, w: 580, h: 505 },
  badge: require('../../assets/mansion/badge-current.webp') as number,
};

// 窓の中の部屋の絵（背景の id ごと。data/homeBg.ts と同じ id）
export const WINDOW_BGS: Record<string, number> = {
  lantern: require('../../assets/mansion/window-bg-lantern.webp'),
  room: require('../../assets/mansion/window-bg-room.webp'),
  street: require('../../assets/mansion/window-bg-street.webp'),
  golden: require('../../assets/mansion/window-bg-golden.webp'),
  monk: require('../../assets/mansion/window-bg-monk.webp'),
  shrine: require('../../assets/mansion/window-bg-shrine.webp'),
  kotatsu: require('../../assets/mansion/window-bg-kotatsu.webp'),
  knit: require('../../assets/mansion/window-bg-knit.webp'),
  catwindow: require('../../assets/mansion/window-bg-catwindow.webp'),
};
// 窓の絵が専用に無い背景は、背景そのものを窓に使う（cover で中央が見える）
export const windowBgOf = (b: { id: string; src: number }): number => WINDOW_BGS[b.id] ?? b.src;
