import { Image } from 'expo-image';
import { useEffect, useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import { ActKind, CAT_ACT } from '../data/catAct';
import { CAT_ROLL } from '../data/catRoll';
import { useReduceMotion } from './base';

// ごろごろスプライトシート：4列×2行・8ポーズ。0→7→1 と往復して、14コマで1周（元動画と同じ並び）
const COLS = 4;
const ROWS = 2;
const POSES = COLS * ROWS;
const CYCLE = [...Array.from({ length: POSES }, (_, i) => i), ...Array.from({ length: POSES - 2 }, (_, i) => POSES - 2 - i)];
export const ROLL_STEP_MS = 300;
export const ROLL_CYCLE_MS = CYCLE.length * ROLL_STEP_MS;

export const hasRoll = (id: string) => !!CAT_ROLL[id];

export type CatAction = 'roll' | ActKind;

const ONCE = Array.from({ length: POSES }, (_, i) => i);

// どの動きが使えるか。ごろごろは全員、そのほかは素材のある猫だけ
// 動きごとの、コマ送りの間隔とコマの並び（寝るは2周ループ、ほかは8コマを1回）
const ACT_PLAY: Record<ActKind, { stepMs: number; cycle: number[] }> = {
  sleep: { stepMs: 420, cycle: Array.from({ length: 16 }, (_, i) => i % POSES) },
  peekaboo: { stepMs: 250, cycle: Array.from({ length: POSES }, (_, i) => i) }, // 約2.0秒
  fall: { stepMs: 234, cycle: Array.from({ length: POSES }, (_, i) => i) }, // 約1.9秒
  angry: { stepMs: 200, cycle: Array.from({ length: POSES }, (_, i) => i) }, // 約1.6秒
  hiss: { stepMs: 220, cycle: Array.from({ length: POSES }, (_, i) => i) }, // 右向きで威嚇。約1.8秒
  cover: { stepMs: 250, cycle: Array.from({ length: POSES }, (_, i) => i) }, // 二足で構える→飛ぶ→肉球でレンズを覆う。約2.0秒
};

// 「肉球で画面を覆う」は画面いっぱいになるので、くじではなく専用の予定で出す：
// ホームを開いて最初の30秒以内に必ず1回、そのあとは1〜2分に1回（出た時刻から数える）
const COVER_FIRST_MS: [number, number] = [8000, 28000];
const COVER_NEXT_MS: [number, number] = [60000, 120000];

export const actionsOf = (id: string): CatAction[] => (hasRoll(id) ? ['roll', ...(Object.keys(CAT_ACT[id] ?? {}) as ActKind[])] : []);

// スプライトシートを cycle の順に1回だけ再生して onDone。onReady は最初のコマが描けたとき（それまでは静止画を残せるように）
function SheetSprite({ src, cycle, stepMs, size, onReady, onPose, onDone }: { src: number; cycle: number[]; stepMs: number; size: number; onReady?: () => void; onPose?: (pose: number) => void; onDone: () => void }) {
  const [step, setStep] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const cb = useRef({ onReady, onPose, onDone });
  useEffect(() => { cb.current = { onReady, onPose, onDone }; });
  useEffect(() => {
    if (!loaded) return;
    cb.current.onReady?.();
    cb.current.onPose?.(cycle[0]);
    let i = 0;
    const t = setInterval(() => {
      i += 1;
      if (i >= cycle.length) {
        clearInterval(t);
        cb.current.onDone();
        return;
      }
      setStep(i);
      cb.current.onPose?.(cycle[i]);
    }, stepMs);
    return () => clearInterval(t);
  }, [loaded, cycle, stepMs]);
  const pose = cycle[step];
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: size, height: size, overflow: 'hidden' }}>
      <Image
        source={src}
        onLoad={() => setLoaded(true)}
        contentFit="fill"
        style={{ position: 'absolute', width: size * COLS, height: size * ROWS, left: -(pose % COLS) * size, top: -Math.floor(pose / COLS) * size }}
      />
    </View>
  );
}

// 1周ぶんだけ再生して onDone。stepMs で、コマ送りの速さを変えられる
type SpriteProps = { id: string; size: number; stepMs?: number; onReady?: () => void; onPose?: (pose: number) => void; onDone: () => void };
export function RollSprite({ id, size, stepMs = ROLL_STEP_MS, onReady, onPose, onDone }: SpriteProps) {
  const src = CAT_ROLL[id];
  if (!src) return null;
  return <SheetSprite src={src} cycle={CYCLE} stepMs={stepMs} size={size} onReady={onReady} onPose={onPose} onDone={onDone} />;
}

// ごろごろ以外の動き。素材のない猫には何も描かない。once は、くり返す動き（寝る）も8コマを1回だけにする
export function ActSprite({ id, kind, size, stepMs, once, onReady, onPose, onDone }: SpriteProps & { kind: ActKind; once?: boolean }) {
  const src = CAT_ACT[id]?.[kind];
  if (!src) return null;
  return <SheetSprite src={src} cycle={once ? ONCE : ACT_PLAY[kind].cycle} stepMs={stepMs ?? ACT_PLAY[kind].stepMs} size={size} onReady={onReady} onPose={onPose} onDone={onDone} />;
}

// ホームの猫たちのごろごろの出番を決める。
// 猫ごとに「しばらく待つ→1周ごろごろ→また待つ」を別々のランダムな間隔でくり返す。
// 重なって同時に動くこともあれば、一緒に始まることもある。だれも動かない間ができそうなときは、
// すぐ別の子が始める（開いている間は常にどれか1匹は動く）
// acts を指定した猫は、その動きだけを再生する（まわりの猫に重なる動きを、配置の側で外す）。肉球カバーは画面全体の演出なので、いつでも出す。
// key は場所の名前。同じ子が2匹いても、1匹ずつ別に動く（active と done は key でやりとりする。省くと id）
// loop を付けた猫（タワー・座布団などで寝ている子）は、すき間なく、寝る（鼻ちょうちん）とごろごろをずっとくり返す（立ち姿を見せない）。
// play(key, kind) は、タップなどで、その場でその動きをさせる（いま動いている間は無視）
export function useRollDirector(cats: { id: string; key?: string; acts?: string[]; locked?: string[]; loop?: boolean }[]): { active: Map<string, { run: number; kind: CatAction }>; done: (key: string) => void; play: (key: string, kind: CatAction) => void; force: (key: string, kinds: CatAction[], onEnd?: () => void) => void; calm: (key: string, ms: number) => void } {
  // Webは開発用の確認画面なので、端末の「視差効果を減らす」に関係なく動かす（実機ではこの設定に従う）
  const reduce = useReduceMotion();
  const still = reduce && Platform.OS !== 'web';
  const [active, setActive] = useState<Map<string, { run: number; kind: CatAction }>>(new Map());
  const finish = useRef<(id: string) => void>(() => {});
  const playRef = useRef<(id: string, kind: CatAction) => void>(() => {});
  const key = cats.filter((c) => hasRoll(c.id)).map((c) => `${c.key ?? c.id}:${c.id}:${actionsOf(c.id).filter((k) => !c.locked?.includes(k) && (k === 'cover' || !c.acts || c.acts.includes(k))).join(',')}:${c.loop ? 'L' : ''}`).join('|');

  const forceRef = useRef<(id: string, kinds: CatAction[], onEnd?: () => void) => void>(() => {});

  // calm：この時刻まで、その猫は怒らない・威嚇しない（ごはんの間）。予定を組み直しても残るように ref に持つ
  const calmUntil = useRef(new Map<string, number>());
  const calmRef = useRef<(id: string) => void>(() => {});

  useEffect(() => {
    const parts = (key ? key.split('|') : []).map((part) => part.split(':'));
    const looping = new Set(parts.filter((p) => p[3] === 'L').map((p) => p[0]));
    const allowed = new Map(parts.map(([k, , list]) => [k, (list ? list.split(',') : []) as CatAction[]]));
    const pool = [...allowed.keys()];
    const movers = pool.filter((id) => allowed.get(id)!.some((k) => k !== 'cover')); // ふだんの動きがある猫
    const running = new Map<string, { run: number; kind: CatAction }>(); // 猫id → 何回目の再生か、何をするか（同じ猫がすぐ続けて始まっても、再生をやりなおせるように）
    let seq = 0;
    const queue = new Map<string, CatAction[]>(); // force で続けて再生する、残りの動き
    const ends = new Map<string, () => void>(); // force の動きが全部終わったら呼ぶもの
    const timers = new Set<ReturnType<typeof setTimeout>>();
    let dead = false;
    const rnd = (a: number, b: number) => a + Math.random() * (b - a);
    const isCalm = (id: string) => (calmUntil.current.get(id) ?? 0) > Date.now();
    const cross = (k: CatAction) => k === 'angry' || k === 'hiss';
    const start = (id: string, forced?: CatAction) => {
      if (dead || running.has(id)) return;
      const acts = isCalm(id) ? allowed.get(id)!.filter((k) => !cross(k)) : allowed.get(id)!;
      if (forced && isCalm(id) && cross(forced)) forced = 'roll';
      // ごろごろを半分、残りはその猫が持っている動きからランダムに（肉球カバーは別の予定で出すので、ここでは選ばない）
      const others = acts.filter((k) => k !== 'roll' && k !== 'cover');
      const canRoll = acts.includes('roll');
      const kind: CatAction | undefined = forced ?? (looping.has(id) ? (others.includes('sleep') && (!canRoll || Math.random() < 0.7) ? 'sleep' : canRoll ? 'roll' : undefined) : (others.length > 0 && (!canRoll || Math.random() < 0.5) ? others[Math.floor(Math.random() * others.length)] : canRoll ? 'roll' : undefined));
      if (!kind) return;
      running.set(id, { run: (seq += 1), kind });
      setActive(new Map(running));
    };
    const wait = (id: string, ms: number) => {
      const t = setTimeout(() => { timers.delete(t); start(id); }, ms);
      timers.add(t);
    };
    // 肉球カバー：いま動いていない猫（カバーのある子）から1匹選んで始める。みんな動いていたら1秒待つ。次の予定もここで立てる
    const scheduleCover = (ms: number) => {
      const t = setTimeout(function fire() {
        timers.delete(t);
        if (dead) return;
        const free = pool.filter((id) => !running.has(id) && allowed.get(id)!.includes('cover'));
        if (free.length === 0) {
          const r = setTimeout(() => { timers.delete(r); fire(); }, 1000);
          timers.add(r);
          return;
        }
        start(free[Math.floor(Math.random() * free.length)], 'cover');
        scheduleCover(rnd(...COVER_NEXT_MS));
      }, ms);
      timers.add(t);
    };
    finish.current = (id) => {
      if (dead || !running.delete(id)) return;
      setActive(new Map(running));
      const next = queue.get(id)?.shift();
      if (next) { start(id, next); return; }
      const end = ends.get(id);
      ends.delete(id);
      end?.();
      if (running.size === 0 && movers.length > 0) {
        const others = movers.length > 1 ? movers.filter((p) => p !== id) : movers;
        start(others[Math.floor(Math.random() * others.length)]);
      }
      if (looping.has(id)) start(id);
      else wait(id, rnd(1000, 3500));
    };
    playRef.current = (id, kind) => {
      if (!allowed.has(id) || running.has(id)) return;
      if (kind !== 'roll' && !allowed.get(id)!.includes(kind)) kind = 'roll';
      if (!allowed.get(id)!.includes(kind)) return;
      start(id, kind);
    };
    // force：いまの動きをやめて、順に再生する（ごはんのお礼など。解放していない動きも出る）
    forceRef.current = (id, kinds, onEnd) => {
      if (still || !allowed.has(id) || !kinds.length) { onEnd?.(); return; }
      // ごはんの間は、虫に怒る動きなどで食事のあとの仕草を上書きしない
      if (isCalm(id) && kinds.every(cross)) return;
      if (onEnd) ends.set(id, onEnd);
      else ends.delete(id);
      running.delete(id);
      queue.set(id, kinds.slice(1));
      start(id, kinds[0]);
    };
    // いま怒っていたら、その場でやめる
    calmRef.current = (id) => {
      const now = running.get(id);
      if (!now || !cross(now.kind)) return;
      running.delete(id);
      queue.delete(id);
      setActive(new Map(running));
      wait(id, 0);
    };
    if (!still && pool.length > 0) {
      const first = movers[Math.floor(Math.random() * movers.length)];
      if (first) start(first);
      for (const id of movers) if (id !== first) wait(id, looping.has(id) ? 0 : Math.random() < 0.4 ? rnd(0, 600) : rnd(600, 3000));
      if (pool.some((id) => allowed.get(id)!.includes('cover'))) scheduleCover(rnd(...COVER_FIRST_MS));
    }
    return () => {
      dead = true;
      timers.forEach(clearTimeout);
      setActive(new Map());
    };
  }, [key, still]);

  return { active, done: (id) => finish.current(id), play: (id, kind) => playRef.current(id, kind), force: (id, kinds, onEnd) => forceRef.current(id, kinds, onEnd), calm: (id, ms) => { calmUntil.current.set(id, Date.now() + ms); calmRef.current(id); } };
}
