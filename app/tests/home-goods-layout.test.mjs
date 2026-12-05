import './goods-loader.mjs';
globalThis.__DEV__ = false;
import test from 'node:test';
import assert from 'node:assert/strict';
const { fitHome } = await import('../src/ui/homeFit.ts');
const { extentOf, footStill, shapeOf } = await import('../src/data/catFeet.ts');
const feet = (await import('../src/data/catFeet.json', { with: { type: 'json' } })).default;

// ホーム画面（HomeScreen.tsx）と同じ入力で fitHome を呼び、「はみ出しも重なりも無く置けたか」と「猫が小さくなりすぎていないか」を調べる。
const SIDE_BTN = 52, SIDE_RIGHT = 14, SIDE_BOTTOM = 8 + SIDE_BTN * 2 + 12 + 8;
const CATS = Object.keys(feet.still).filter((id) => !id.includes('-')).slice(0, 12); // 横に広い猫（アビシニアンなど）も含む

// 端末の大きさ（幅×部屋の高さ）：小さいスマホから iPad まで
export const SIZES = [[320, 410, 0.4], [375, 480, 0.4], [390, 640, 0.4], [430, 700, 0.44], [440, 700, 0.42], [768, 850, 0.4], [820, 900, 0.4], [1024, 1150, 0.4]];
const GOODS_SETS = [[], ['cat-tower'], ['cat-tower-02', 'scratcher'], ['cat-tower-04', 'cat-bed-02', 'cushion-02'], ['cat-tower-06', 'scratcher', 'cat-bed-03', 'cushion-05'], ['cat-bed', 'cushion']];

export function run() {
  const rows = [];
  for (const [width, roomH, top] of SIZES) for (const goodsIds of GOODS_SETS) for (let n = 1; n <= 8; n++) {
    const fit = fitHome({
      roomSlots: CATS.slice(0, n), goodsIds, width, roomH, top: Math.max(top, SIDE_BOTTOM / roomH),
      footStill: (id) => [footStill(id)[0], footStill(id)[1]], extentOf, shapeOf,
      tower: { x: width - SIDE_RIGHT - SIDE_BTN - 56, y: 8 + SIDE_BTN * 2 + 12 + 6 }, isTower: (g) => g.startsWith('cat-tower'),
    });
    const sizes = fit.cats.filter((p) => p.size).map((p) => p.size / width);
    rows.push({ tag: `${width}x${roomH} goods=[${goodsIds}] cats=${n}`, width, clean: fit.clean, scale: fit.scale, avg: sizes.reduce((a, b) => a + b, 0) / sizes.length });
  }
  return rows;
}

test('home with goods: every size and combination fits with no overlap and nothing sticking out', () => {
  const bad = run().filter((r) => !r.clean).map((r) => `${r.tag} (scale ${r.scale.toFixed(2)})`);
  assert.deepEqual(bad, []);
});

test('home with goods: cats stay big (not shrunk more than needed)', () => {
  const rows = run();
  // 猫の大きさ（幅に対する割合の平均）。スマホの6匹のときは 0.28 前後、いちばん混むときで 0.19。どの組み合わせでも、これより小さくならない
  for (const r of rows) assert.ok(r.avg >= 0.18, `${r.tag}: cats are at least 18% of the width (got ${r.avg.toFixed(3)})`);
  // 猫もグッズも少ない（グッズなし・猫6匹まで）なら、スマホでも iPad でも、同じくらいの大きさ
  for (const r of rows.filter((x) => x.tag.includes('goods=[]') && /cats=[1-6]$/.test(x.tag))) assert.ok(r.avg >= 0.22, `${r.tag}: few cats are big (got ${r.avg.toFixed(3)})`);
});
