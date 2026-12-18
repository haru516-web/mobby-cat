// 通りの画面の寸法と素材を、ここ1か所にまとめる。
// 素材（docs/codex/STREET_ASSETS_PROMPT.md）が届いたら、下の STREET_SRC の3行を差し替えるだけでよい：
//   far:  require('../../../assets/street/street-far.webp')
//   mid:  require('../../../assets/street/street-mid.webp')
//   fore: require('../../../assets/street/street-fore.webp')
// （寸法が変わったら LAYERS と WALK_BAND も直す。今は仮素材として、マンションの空と地面を流用している）
export const LAYERS = {
  far: { w: 2900, h: 2868, speed: 0.5 }, // 空・遠景。ゆっくり動く
  mid: { w: 2900, h: 1500, speed: 1 }, // 歩道と通り。猫が歩く層（スクロールと同じ速さ）。画面の下端に合わせる
  fore: { w: 2900, h: 420, speed: 1.15 }, // 手前の草花。少し速く動く。画面の下端に合わせる
} as const;

export const STREET_SRC: { far: number; mid: number; fore: number | null } = {
  far: require('../../../assets/mansion/sky.webp'),
  mid: require('../../../assets/mansion/ground.webp'),
  fore: null,
};

// 猫が歩く地面の帯（mid の画像の y。手前ほど大きい）
export const WALK_BAND = { top: 480, bottom: 1300 } as const;

// 奥・中・手前の3段。size は猫の絵（正面）の1辺を、背景の基準高さ（LAYERS.far.h）で測った値。
// feet は歩く帯の中の位置（0=奥端 1=手前端）、pace は歩く速さの倍率
export const LANES = [
  { size: 270, feet: 0.12, pace: 0.7 },
  { size: 350, feet: 0.5, pace: 0.85 },
  { size: 450, feet: 0.86, pace: 1 },
] as const;

// 画面の幅に対する、通り全体の幅の最小の倍率（約2.2倍）
export const WORLD_MIN_RATIO = 2.2;
// 街灯の灯り（待機の画面で、ゆらゆら光らせる）。x は通り全体の幅に対する位置、y は mid の画像の y。仮素材のランタンの位置
export const LAMPS = [
  { x: 0.13, y: 300 },
  { x: 0.92, y: 300 },
] as const;
// 歩く速さ（猫の大きさ1つぶんを1秒に進む割合）と、歩きシートのコマ送り
export const WALK_SPEED = 0.45;
export const WALK_FRAME_MS = 110;
