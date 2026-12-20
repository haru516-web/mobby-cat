// 通りの猫の「居場所」と「動きの予定」を決める純粋な計算（画面を持たない）。
// 猫の id と出会いの日から決まる乱数だけで作るので、同じ日・同じ時刻なら、いつでも同じ場所で同じ動きになる。

export type SegKind = 'walk' | 'look' | 'roll' | 'sleep' | 'peekaboo' | 'angry' | 'hiss';
// u は、その猫の持ち場（range）の中での位置（0〜1）。face は向き（1=右、-1=左）
export type Seg = { kind: SegKind; ms: number; u0: number; u1: number; face: 1 | -1 };
export type Caps = { roll: boolean; sleep: boolean; peekaboo: boolean; angry: boolean; hiss: boolean }; // 使える動きシートがあるか

// 1回ぶんの長さ（ms）。シートの動きは、ホームと同じコマ送り（CatRoll.tsx）に合わせる
export const IDLE_MS = { look: 2400, roll: 14 * 300, sleep: 16 * 420, peekaboo: 8 * 250, angry: 8 * 200, hiss: 8 * 220 } as const;

export function hash32(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const MIN_CYCLE_MS = 36000;

// range: 持ち場の幅（pt）、speed: 歩く速さ（pt/秒）
export function buildSchedule(opts: { id: string; day: string; range: number; speed: number; caps: Caps }): Seg[] {
  const { id, day, range, speed, caps } = opts;
  const rnd = mulberry32(hash32(`${day}|${id}|street`));
  const u0 = rnd();
  let u = u0;
  let face: 1 | -1 = rnd() < 0.5 ? 1 : -1;
  const segs: Seg[] = [];
  let total = 0;
  // 歩くだけにならないように、仕草を多めにする
  const idle: SegKind[] = ['look'];
  if (caps.roll) idle.push('roll', 'roll', 'roll');
  if (caps.sleep) idle.push('sleep', 'sleep', 'sleep');
  if (caps.peekaboo) idle.push('peekaboo', 'peekaboo');
  if (caps.angry) idle.push('angry', 'angry');
  if (caps.hiss) idle.push('hiss');
  let wantWalk = rnd() < 0.3;
  let rests = 0; // 続けて仕草をした回数
  let last: SegKind | null = null;
  while (total < MIN_CYCLE_MS && segs.length < 24) {
    if (wantWalk) {
      let d = 0.12 + rnd() * 0.2;
      let dir = rnd() < 0.5 ? 1 : -1;
      if (u + dir * d > 1 || u + dir * d < 0) dir = -dir; // 端では折り返す
      let u1 = u + dir * d;
      u1 = Math.min(1, Math.max(0, u1));
      d = Math.abs(u1 - u);
      if (d < 0.08 || range < 8) { wantWalk = false; continue; }
      face = u1 > u ? 1 : -1;
      const ms = Math.round((d * range) / speed * 1000);
      segs.push({ kind: 'walk', ms, u0: u, u1, face });
      u = u1; total += ms; last = 'walk';
    } else {
      let kind = idle[Math.floor(rnd() * idle.length)];
      if (kind === last) kind = idle[(idle.indexOf(kind) + 3) % idle.length];
      const rep = kind === 'look' || kind === 'sleep' ? 1 : rnd() < 0.5 ? 1 : 2;
      const ms = IDLE_MS[kind as keyof typeof IDLE_MS] * rep;
      segs.push({ kind, ms, u0: u, u1: u, face });
      total += ms; last = kind;
    }
    // 歩いたあとは必ず仕草。仕草は2つまで続けてから歩く
    if (last === 'walk') { wantWalk = false; rests = 0; } else wantWalk = ++rests >= 2 || rnd() < 0.3;
  }
  // 最後は出発点に戻って、1周をなめらかにつなぐ
  if (Math.abs(u - u0) > 0.02 && range >= 8) {
    const f: 1 | -1 = u0 > u ? 1 : -1;
    segs.push({ kind: 'walk', ms: Math.round((Math.abs(u0 - u) * range) / speed * 1000), u0: u, u1: u0, face: f });
  }
  return segs;
}

export const cycleMs = (segs: Seg[]) => segs.reduce((a, s) => a + s.ms, 0);

// 時刻 t（ms）に、予定のどこにいるか
export function stateAt(segs: Seg[], t: number): { i: number; elapsed: number; u: number; face: 1 | -1 } {
  const total = cycleMs(segs) || 1;
  let r = ((t % total) + total) % total;
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i];
    if (r < s.ms) {
      const k = s.ms ? r / s.ms : 0;
      return { i, elapsed: r, u: s.u0 + (s.u1 - s.u0) * k, face: s.face };
    }
    r -= s.ms;
  }
  const last = segs[segs.length - 1];
  return { i: segs.length - 1, elapsed: last?.ms ?? 0, u: last?.u1 ?? 0, face: last?.face ?? 1 };
}

export type Placement = { id: string; lane: 0 | 1 | 2; x0: number; x1: number }; // x0〜x1: 猫の中心が動ける範囲（通りの座標 pt）

// 候補を通りに散らす。幅を猫の数で等分した「枠」に並べ、隣の枠どうしは別の段（奥・中・手前）にする。
// 同じ段の猫は3枠ぶん離れていて、持ち場が重ならない（重ならない）
export function layoutCats(ids: string[], day: string, worldW: number, sizes: readonly number[], edge: number): Placement[] {
  const n = ids.length;
  if (n === 0) return [];
  const rnd = mulberry32(hash32(`${day}|street-layout`));
  const order = ids.slice().sort((a, b) => hash32(`${day}|${a}`) - hash32(`${day}|${b}`)); // 日ごとの並び
  const left = edge, right = worldW - edge;
  const slot = (right - left) / n;
  const laneOffset = Math.floor(rnd() * 3);
  return order.map((id, s) => {
    const lane = ((s + laneOffset) % 3) as 0 | 1 | 2;
    const cx = left + slot * (s + 0.5);
    const half = Math.min((slot * 3) / 2 - 1, worldW * 0.3);
    const reach = Math.max(8, half - sizes[lane] * 0.5); // 猫の体が持ち場からはみ出さない
    return { id, lane, x0: Math.max(left, cx - reach), x1: Math.min(right, cx + reach) };
  });
}
