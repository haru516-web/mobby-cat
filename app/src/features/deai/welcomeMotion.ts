// お迎えの瞬間に再生する猫の動きを、1つ選ぶ。React に依存しないので、Node でも確かめられる。
// 怒る・威嚇は、迎えた場面に合わないので入れない
export const WELCOME_MOTIONS = ['roll', 'sleep', 'peekaboo', 'fall', 'cover'] as const;
export type WelcomeMotion = (typeof WELCOME_MOTIONS)[number];

/** available（その猫が持っている動き）から、均等な確率で1つ。直前と同じ動きは、ほかに選べるものがあれば外す。1つもなければ null */
export function pickWelcomeMotion(available: readonly string[], previous: WelcomeMotion | null = null, random: () => number = Math.random): WelcomeMotion | null {
  const all = WELCOME_MOTIONS.filter((m) => available.includes(m));
  const fresh = all.filter((m) => m !== previous);
  const from = fresh.length > 0 ? fresh : all;
  return from[Math.floor(random() * from.length)] ?? null;
}
