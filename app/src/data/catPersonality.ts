import type { ActKind } from './catAct';

// 猫の性格と、タップしたときの反応。性格は、猫種のイメージをもとに、7つの性格がかたよりすぎないように割り振った（あとで一匹ずつ直せる）。
// 反応は、既存の動き（ごろごろ・寝る（鼻ちょうちん）・いないいないばあ・ひっくり返る・怒る・威嚇）から選ぶ。
export type Personality = 'amaenbo' | 'tsundere' | 'okorinbo' | 'nebosuke' | 'yancha' | 'bibiri' | 'ottori';

export const PERSONALITY_NAME: Record<Personality, string> = {
  amaenbo: '甘えん坊',
  tsundere: 'ツンデレ',
  okorinbo: '怒りっぽい',
  nebosuke: 'ねぼすけ',
  yancha: 'やんちゃ',
  bibiri: 'びびり',
  ottori: 'おっとり',
};

// 名簿に出す、かんたんな性格の説明
export const PERSONALITY_DESC: Record<Personality, string> = {
  amaenbo: 'くっつくのが大好き。なでるとごろごろ喉を鳴らします。',
  tsundere: 'そっけないふりをしても、本当はかまってほしい子。',
  okorinbo: 'すぐにぷんぷん。気を許すまで、ゆっくり仲良くなろう。',
  nebosuke: 'いつでもうとうと。鼻ちょうちんがトレードマーク。',
  yancha: '遊ぶのが大好きで、じっとしていられない元気者。',
  bibiri: '物音にびくっとする恥ずかしがり屋。隠れて様子を見ています。',
  ottori: 'のんびりマイペース。そばにいると、ほっとする子。',
};

type Reaction = 'roll' | ActKind;
// タップしたとき、この中から重みつきで1つ選ぶ（同じものを重ねて書くと、出やすい）。使えない動き（素材がない猫）は、ごろごろにする
export const TAP_REACTIONS: Record<Personality, Reaction[]> = {
  amaenbo: ['roll', 'roll', 'roll', 'fall'], // ごろごろ、ときどきひっくり返って甘える
  tsundere: ['angry', 'angry', 'hiss', 'roll'], // たいてい怒る・威嚇。ごくまれにデレる
  okorinbo: ['angry', 'hiss', 'hiss', 'angry'],
  nebosuke: ['sleep', 'sleep', 'sleep', 'roll'], // 鼻ちょうちんで寝る
  yancha: ['fall', 'peekaboo', 'roll', 'fall'],
  bibiri: ['peekaboo', 'peekaboo', 'peekaboo', 'hiss'], // 隠れる
  ottori: ['roll', 'sleep', 'roll', 'peekaboo'],
};

// 性格の代表の仕草。タップの反応では、親密度の解放前でも出す（出さないと、解放まで多くの性格が「ごろごろ」だけになり、甘えん坊と見分けがつかない）。
// ひとりでにする動き（待っている間の寝る・いないいないばあ など）は、これまでどおり親密度で解放する
const SIGNATURE: Partial<Record<Personality, ActKind>> = { nebosuke: 'sleep', ottori: 'sleep', yancha: 'peekaboo', bibiri: 'peekaboo' };
export const signatureOf = (id: string): ActKind | undefined => SIGNATURE[personalityOf(id)];

// 猫種（id の先頭の部分）ごとの性格
const BREED: Record<string, Personality> = {
  'british-shorthair': 'ottori', 'british-longhair': 'nebosuke', 'british': 'tsundere', 'highland': 'nebosuke', 'scottish': 'ottori',
  'siamese': 'amaenbo', 'tonkinese': 'amaenbo', 'thai': 'tsundere', 'javanese': 'tsundere', 'balinese': 'tsundere', 'oriental': 'tsundere', 'colorpoint': 'amaenbo',
  'bengal': 'okorinbo', 'abyssinian': 'yancha', 'somali': 'bibiri', 'egyptian': 'bibiri', 'ocicat': 'bibiri', 'savannah': 'okorinbo', 'chausie': 'okorinbo', 'serengeti': 'okorinbo', 'toyger': 'yancha', 'pixie': 'yancha', 'sokoke': 'bibiri', 'singapura': 'bibiri',
  'ragdoll': 'amaenbo', 'ragamuffin': 'ottori', 'birman': 'ottori', 'maine': 'nebosuke', 'siberian': 'okorinbo', 'norwegian': 'ottori',
  'american-shorthair': 'yancha', 'american-curl': 'amaenbo', 'american-bobtail': 'yancha', 'american-wirehair': 'okorinbo',
  'persian': 'nebosuke', 'exotic': 'nebosuke', 'himalayan': 'nebosuke', 'munchkin': 'yancha', 'napoleon': 'amaenbo', 'bambino': 'nebosuke', 'minskin': 'bibiri',
  'russian': 'tsundere', 'chartreux': 'ottori', 'korat': 'bibiri', 'nebelung': 'bibiri', 'bombay': 'tsundere', 'havana': 'tsundere', 'burmese': 'nebosuke', 'european-burmese': 'nebosuke',
  'turkish': 'yancha', 'cornish': 'yancha', 'devon': 'bibiri', 'selkirk': 'nebosuke', 'laperm': 'amaenbo', 'sphynx': 'bibiri', 'peterbald': 'bibiri', 'donskoy': 'bibiri',
  'japanese': 'yancha', 'manx': 'ottori', 'snowshoe': 'bibiri', 'burmilla': 'ottori', 'asian': 'ottori', 'european-shorthair': 'tsundere',
  'lykoi': 'bibiri', 'skookum': 'amaenbo', 'ural': 'ottori', 'german': 'ottori', 'tennessee': 'amaenbo', 'suffolk': 'ottori', 'highlander': 'yancha',
  'dragon': 'okorinbo', 'khao': 'tsundere', 'suphalak': 'tsundere', 'neva': 'okorinbo', 'ukrainian': 'bibiri', 'toybob': 'amaenbo', 'mekong': 'amaenbo',
  'karelian': 'yancha', 'kurilian': 'yancha', 'cymric': 'ottori', 'aegean': 'okorinbo', 'arabian': 'tsundere', 'australian': 'ottori',
  'kijitora': 'yancha', 'saba': 'yancha', 'chatora': 'amaenbo', 'sabi': 'tsundere', 'kuro': 'tsundere', 'shiro': 'ottori', 'hachiware': 'amaenbo', 'haiiro': 'ottori', 'kijishiro': 'yancha', 'mike': 'amaenbo',
};

// 条件で会える猫（○○モビー）は、名前のイメージで決める
const SPECIAL: Record<string, Personality> = {
  nebosuke: 'nebosuke', nemurio: 'nebosuke', yofukashi: 'nebosuke', mayonaka: 'nebosuke', hinata: 'nebosuke', asa: 'nebosuke',
  gorogoro: 'amaenbo', nikukyuu: 'amaenbo', samishigari: 'amaenbo', tomodachizure: 'amaenbo', hisashiburi: 'amaenbo', mainichi: 'amaenbo', juuden: 'amaenbo', mantan: 'amaenbo',
  ijike: 'tsundere', usotsuki: 'tsundere', himitsu: 'tsundere', yami: 'tsundere', 'maboroshi-kuroneko': 'tsundere', toumei: 'tsundere',
  noroware: 'okorinbo', shitsukoi: 'okorinbo', genkai: 'okorinbo', denchigire: 'okorinbo', ousama: 'okorinbo', shachou: 'okorinbo',
  pyonpyon: 'yancha', omatsuri: 'yancha', nyannyan: 'yancha', halloween: 'yancha', sakasama: 'yancha', osanpo: 'yancha', tekuteku: 'yancha', nyanpo: 'yancha', 'world-marathon': 'yancha', lucky: 'yancha',
  bishonure: 'bibiri', amayadori: 'bibiri', tsuyu: 'bibiri', mushoku: 'bibiri', hanbun: 'bibiri',
};

const cache = new Map<string, Personality>();
const ORDER: Personality[] = ['amaenbo', 'tsundere', 'okorinbo', 'nebosuke', 'yancha', 'bibiri', 'ottori'];

export function personalityOf(id: string): Personality {
  const hit = cache.get(id);
  if (hit) return hit;
  let p: Personality | undefined = SPECIAL[id];
  if (!p) {
    // 長い名前から順に合わせる（"british-shorthair" が "british" より先）
    const keys = Object.keys(BREED).sort((a, b) => b.length - a.length);
    const key = keys.find((k) => id === k || id.startsWith(`${k}-`));
    p = key ? BREED[key] : undefined;
  }
  if (!p) {
    // 決まっていない猫は、名前から決まった性格にする（毎回同じ）
    let h = 2166136261;
    for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
    p = ORDER[(h >>> 0) % ORDER.length];
  }
  cache.set(id, p);
  return p;
}

// タップの反応を1つ選ぶ。has：その猫が再生できる動き（ごろごろは全員）
export function tapReaction(id: string, has: (kind: string) => boolean, rnd: () => number = Math.random): Reaction {
  const list = TAP_REACTIONS[personalityOf(id)].filter((k) => k === 'roll' || has(k));
  return list.length > 0 ? list[Math.floor(rnd() * list.length)] : 'roll';
}
